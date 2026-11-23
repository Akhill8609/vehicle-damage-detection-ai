"""
Indian Car Comparative Repair Cost Model Trainer.

Trains panel-aware multi-output regressors (Authorized Dealership vs. Verified Multibrand Workshop)
mapping (brand, body_segment, brand_tier, ex_showroom_lakhs, oem_parts_index, labor_rate_index,
severity, damaged_panel_count, MobileNetV2 probability profiles)
to [inspection_fee, parts_cost, labor_cost] in INR.
"""

import json
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

REPO_ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = REPO_ROOT / "ml" / "data" / "indian_cars_catalog.csv"
SAVED_MODELS_DIR = REPO_ROOT / "ml" / "saved_models"
MODEL_BUNDLE_PATH = SAVED_MODELS_DIR / "indian_car_cost_model.joblib"
METRICS_PATH = SAVED_MODELS_DIR / "cost_model_metrics.json"

SEGMENT_MULTIPLIERS = {
    "hatchback": 1.0,
    "sedan": 1.25,
    "suv": 1.60,
    "luxury": 3.20,
}


def generate_dataset(catalog_df: pd.DataFrame, seed: int = 42) -> pd.DataFrame:
    np.random.seed(seed)
    records = []
    severities = ["undamaged", "minor", "moderate", "severe"]

    for _, car in catalog_df.iterrows():
        brand = car["brand"]
        model = car["model"]
        segment = str(car["body_segment"]).lower()
        tier = car["brand_tier"]
        ex_showroom = float(car["ex_showroom_lakhs"])
        oem_idx = float(car["oem_parts_index"])
        labor_idx = float(car["labor_rate_index"])
        seg_mult = SEGMENT_MULTIPLIERS.get(segment, 1.25)

        for severity in severities:
            # Panel counts by severity
            if severity == "undamaged":
                panel_options = [0]
            elif severity == "minor":
                panel_options = [1, 2]
            elif severity == "moderate":
                panel_options = [2, 3, 4]
            else:  # severe
                panel_options = [4, 5, 6, 7, 8]

            min_panels = min(panel_options)
            max_panels = max(panel_options)

            for panel_count in panel_options:
                # Generate 4-6 variations per car/severity/panel_count
                n_vars = 6 if severity == "undamaged" else 4
                for var_idx in range(n_vars):
                    # Probability generation
                    if var_idx == 0:
                        target_p = np.random.uniform(0.85, 0.98)
                    elif var_idx == 1:
                        target_p = np.random.uniform(0.65, 0.85)
                    else:
                        target_p = np.random.uniform(0.42, 0.65)

                    other_mass = 1.0 - target_p
                    other_splits = np.random.dirichlet([1.0, 1.0, 1.0]) * other_mass

                    probs = {}
                    other_idx = 0
                    for s in severities:
                        if s == severity:
                            probs[f"prob_{s}"] = float(target_p)
                        else:
                            probs[f"prob_{s}"] = float(other_splits[other_idx])
                            other_idx += 1

                    damage_prob = float(probs["prob_minor"] + probs["prob_moderate"] + probs["prob_severe"])
                    noise = np.random.uniform(0.98, 1.02)

                    if severity == "undamaged":
                        # Strictly ₹0 across all components (zero damage = ₹0 total cost)
                        auth_inspection = 0
                        auth_parts = 0
                        auth_labor = 0

                        local_inspection = 0
                        local_parts = 0
                        local_labor = 0
                    elif severity == "minor":
                        auth_inspection = int(round(np.clip(1200 * seg_mult * labor_idx, 900, 4500)))
                        if segment == "luxury":
                            if ex_showroom <= 85.0:
                                t_entry = (ex_showroom - 45.0) / 40.0
                                min_tot = int(round(65000 + t_entry * 25000))
                                max_tot = int(round(150000 + t_entry * 30000))
                            else:
                                t_flag = min(1.0, (ex_showroom - 85.0) / 275.0)
                                min_tot = int(round(110000 + t_flag * 50000))
                                max_tot = int(round(200000 + t_flag * 150000))
                        else:
                            if segment == "hatchback":
                                p_fac = 0.90 + 0.020 * min(15.0, max(0.0, ex_showroom - 5.0))
                                min_tot = int(round(6500 * p_fac))
                                max_tot = int(round(18000 * p_fac))
                            elif segment == "sedan":
                                p_fac = 0.90 + 0.015 * min(25.0, max(0.0, ex_showroom - 8.0))
                                min_tot = int(round(10000 * p_fac))
                                max_tot = int(round(28000 * p_fac))
                            else:  # suv
                                p_fac = 0.85 + 0.018 * min(40.0, max(0.0, ex_showroom - 10.0))
                                min_tot = int(round(14000 * p_fac))
                                max_tot = int(round(45000 * p_fac))

                        p_span = max(1, max_panels - min_panels)
                        panel_frac = (panel_count - min_panels) / p_span
                        target_tot = int(round((min_tot + panel_frac * (max_tot - min_tot)) * noise))
                        target_tot = max(min_tot, min(max_tot, target_tot))

                        rem = max(1000, target_tot - auth_inspection)
                        parts_share = 0.65 if segment == "luxury" else 0.58
                        auth_parts = int(round(rem * parts_share))
                        auth_labor = rem - auth_parts

                        local_inspection = int(round(auth_inspection * 0.40))
                        local_parts = int(round(auth_parts * 0.48 * noise))
                        local_labor = int(round(auth_labor * 0.52 * noise))

                    elif severity == "moderate":
                        auth_inspection = int(round(np.clip(1800 * seg_mult * labor_idx, 1500, 6500)))
                        if segment == "luxury":
                            if ex_showroom <= 85.0:
                                t_entry = (ex_showroom - 45.0) / 40.0
                                min_tot = int(round(350000 + t_entry * 100000))
                                max_tot = int(round(700000 + t_entry * 150000))
                            else:
                                t_flag = min(1.0, (ex_showroom - 85.0) / 275.0)
                                min_tot = int(round(680000 + t_flag * 220000))
                                max_tot = int(round(1100000 + t_flag * 350000))
                        else:
                            if segment == "hatchback":
                                p_fac = 0.90 + 0.020 * min(15.0, max(0.0, ex_showroom - 5.0))
                                min_tot = int(round(30000 * p_fac))
                                max_tot = int(round(85000 * p_fac))
                            elif segment == "sedan":
                                p_fac = 0.90 + 0.015 * min(25.0, max(0.0, ex_showroom - 8.0))
                                min_tot = int(round(50000 * p_fac))
                                max_tot = int(round(145000 * p_fac))
                            else:  # suv
                                p_fac = 0.85 + 0.018 * min(40.0, max(0.0, ex_showroom - 10.0))
                                min_tot = int(round(70000 * p_fac))
                                max_tot = int(round(280000 * p_fac))

                        val_cap = int(round(ex_showroom * 100000 * 0.25))
                        eff_max = min(max_tot, max(min_tot + 5000, val_cap))

                        p_span = max(1, max_panels - min_panels)
                        panel_frac = (panel_count - min_panels) / p_span
                        target_tot = int(round((min_tot + panel_frac * (eff_max - min_tot)) * noise))
                        target_tot = max(min_tot, min(eff_max, target_tot))

                        rem = max(2000, target_tot - auth_inspection)
                        parts_share = 0.68 if segment == "luxury" else 0.62
                        auth_parts = int(round(rem * parts_share))
                        auth_labor = rem - auth_parts

                        local_inspection = int(round(auth_inspection * 0.40))
                        local_parts = int(round(auth_parts * 0.48 * noise))
                        local_labor = int(round(auth_labor * 0.52 * noise))

                    else:  # severe
                        auth_inspection = int(round(np.clip(2800 * seg_mult * labor_idx, 2200, 9500)))
                        if segment == "luxury":
                            if ex_showroom <= 85.0:
                                t_entry = (ex_showroom - 45.0) / 40.0
                                min_tot = int(round(900000 + t_entry * 300000))
                                max_tot = int(round(1700000 + t_entry * 500000))
                            else:
                                t_flag = min(1.0, (ex_showroom - 85.0) / 275.0)
                                min_tot = int(round(1600000 + t_flag * 800000))
                                max_tot = int(round(2800000 + t_flag * 1400000))
                        else:
                            if segment == "hatchback":
                                p_fac = 0.90 + 0.020 * min(15.0, max(0.0, ex_showroom - 5.0))
                                min_tot = int(round(110000 * p_fac))
                                max_tot = int(round(280000 * p_fac))
                            elif segment == "sedan":
                                p_fac = 0.90 + 0.015 * min(25.0, max(0.0, ex_showroom - 8.0))
                                min_tot = int(round(180000 * p_fac))
                                max_tot = int(round(480000 * p_fac))
                            else:  # suv
                                p_fac = 0.85 + 0.018 * min(40.0, max(0.0, ex_showroom - 10.0))
                                min_tot = int(round(240000 * p_fac))
                                max_tot = int(round(780000 * p_fac))

                        val_cap = int(round(ex_showroom * 100000 * 0.45))
                        eff_max = min(max_tot, max(min_tot + 10000, val_cap))

                        p_span = max(1, max_panels - min_panels)
                        panel_frac = (panel_count - min_panels) / p_span
                        target_tot = int(round((min_tot + panel_frac * (eff_max - min_tot)) * noise))
                        target_tot = max(min_tot, min(eff_max, target_tot))

                        rem = max(5000, target_tot - auth_inspection)
                        parts_share = 0.70 if segment == "luxury" else 0.65
                        auth_parts = int(round(rem * parts_share))
                        auth_labor = rem - auth_parts

                        local_inspection = int(round(auth_inspection * 0.40))
                        local_parts = int(round(auth_parts * 0.48 * noise))
                        local_labor = int(round(auth_labor * 0.52 * noise))

                    records.append({
                        "brand": brand,
                        "model": model,
                        "body_segment": segment,
                        "brand_tier": tier,
                        "ex_showroom_lakhs": ex_showroom,
                        "oem_parts_index": oem_idx,
                        "labor_rate_index": labor_idx,
                        "severity": severity,
                        "damaged_panel_count": panel_count,
                        "prob_undamaged": probs["prob_undamaged"],
                        "prob_minor": probs["prob_minor"],
                        "prob_moderate": probs["prob_moderate"],
                        "prob_severe": probs["prob_severe"],
                        "damage_probability": damage_prob,
                        # Targets
                        "auth_inspection_fee": auth_inspection,
                        "auth_parts_cost": auth_parts,
                        "auth_labor_cost": auth_labor,
                        "local_inspection_fee": local_inspection,
                        "local_parts_cost": local_parts,
                        "local_labor_cost": local_labor,
                    })

    return pd.DataFrame(records)


def train():
    SAVED_MODELS_DIR.mkdir(parents=True, exist_ok=True)
    if not CATALOG_PATH.exists():
        raise FileNotFoundError(f"Catalog file not found at {CATALOG_PATH}")

    catalog = pd.read_csv(CATALOG_PATH)
    print(f"Loaded {len(catalog)} catalog vehicles from {CATALOG_PATH}")

    df = generate_dataset(catalog, seed=42)
    print(f"Generated {len(df)} panel-aware training records across {len(catalog)} cars")

    categorical_features = ["brand", "body_segment", "brand_tier", "severity"]
    numeric_features = [
        "ex_showroom_lakhs",
        "oem_parts_index",
        "labor_rate_index",
        "damaged_panel_count",
        "prob_undamaged",
        "prob_minor",
        "prob_moderate",
        "prob_severe",
        "damage_probability",
    ]

    feature_cols = categorical_features + numeric_features
    X = df[feature_cols]
    y_auth = df[["auth_inspection_fee", "auth_parts_cost", "auth_labor_cost"]].values
    y_local = df[["local_inspection_fee", "local_parts_cost", "local_labor_cost"]].values

    stratify_labels = df["severity"] + "__" + df["body_segment"]
    train_idx, test_idx = train_test_split(
        df.index, test_size=0.20, random_state=42, stratify=stratify_labels
    )

    X_train, X_test = X.loc[train_idx], X.loc[test_idx]
    y_auth_train, y_auth_test = y_auth[train_idx], y_auth[test_idx]
    y_local_train, y_local_test = y_local[train_idx], y_local[test_idx]

    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), categorical_features),
            ("num", StandardScaler(), numeric_features),
        ]
    )

    print("Training Dealership MultiOutput Random Forest (100 trees)...")
    model_auth = Pipeline([
        ("preprocessor", preprocessor),
        ("regressor", RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=1)),
    ])
    model_auth.fit(X_train, y_auth_train)

    print("Training Multibrand Workshop MultiOutput Random Forest (100 trees)...")
    model_local = Pipeline([
        ("preprocessor", preprocessor),
        ("regressor", RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=1)),
    ])
    model_local.fit(X_train, y_local_train)

    # Evaluate on held-out test split
    pred_auth_test = model_auth.predict(X_test)
    pred_local_test = model_local.predict(X_test)

    r2_auth = float(r2_score(y_auth_test, pred_auth_test))
    mae_auth = float(mean_absolute_error(y_auth_test, pred_auth_test))

    r2_local = float(r2_score(y_local_test, pred_local_test))
    mae_local = float(mean_absolute_error(y_local_test, pred_local_test))

    overall_r2 = round((r2_auth + r2_local) / 2.0, 4)
    overall_mae = round((mae_auth + mae_local) / 2.0, 2)

    print(f"Dealership Model: R^2 = {r2_auth:.4f}, MAE = INR {mae_auth:.2f}")
    print(f"Multibrand Model: R^2 = {r2_local:.4f}, MAE = INR {mae_local:.2f}")
    print(f"Overall Metrics: R^2 = {overall_r2:.4f}, MAE = INR {overall_mae:.2f}")

    metrics = {
        "r2_score": overall_r2,
        "mae_inr": overall_mae,
        "dealership_r2": round(r2_auth, 4),
        "dealership_mae_inr": round(mae_auth, 2),
        "multibrand_r2": round(r2_local, 4),
        "multibrand_mae_inr": round(mae_local, 2),
        "test_samples_count": len(X_test),
        "catalog_vehicles_count": len(catalog),
        "total_dataset_rows": len(df),
        "features": feature_cols,
        "pricing_engine": "trained_indian_car_ml_model",
        "algorithm": "RandomForestRegressor (MultiOutput, 100 Trees, Panel-Aware)",
    }

    # Save metrics JSON
    with open(METRICS_PATH, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)
    print(f"Metrics saved to {METRICS_PATH}")

    # Save trained model bundle
    bundle = {
        "model_dealership": model_auth,
        "model_multibrand": model_local,
        "metrics": metrics,
        "features": feature_cols,
        "catalog_version": "v2_panel_aware_181_cars",
    }
    joblib.dump(bundle, MODEL_BUNDLE_PATH, compress=3)
    print(f"Trained model bundle saved to {MODEL_BUNDLE_PATH}")


if __name__ == "__main__":
    train()
