"""
Indian Car Comparative Repair Cost Model Trainer.

Trains multi-output regressors (Authorized Dealership vs. Verified Multibrand Workshop)
mapping (brand, model, body_segment, ex_showroom, severity, MobileNetV2 probability profiles)
to [inspection_fee, parts_cost, labor_cost] in INR.
"""

import json
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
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
    "suv": 1.55,
    "luxury": 2.80,
}

BASE_COSTS = {
    "undamaged": {
        "auth_inspection": 1500,
        "auth_parts": 0,
        "auth_labor": 0,
        "local_inspection": 500,
        "local_parts": 0,
        "local_labor": 0,
    },
    "minor": {
        "auth_inspection": 2000,
        "auth_parts": 3500,
        "auth_labor": 4500,
        "local_inspection": 500,
        "local_parts": 1400,
        "local_labor": 2250,
    },
    "moderate": {
        "auth_inspection": 3000,
        "auth_parts": 16500,
        "auth_labor": 11500,
        "local_inspection": 800,
        "local_parts": 8500,
        "local_labor": 6650,
    },
    "severe": {
        "auth_inspection": 5000,
        "auth_parts": 55000,
        "auth_labor": 28000,
        "local_inspection": 1500,
        "local_parts": 32000,
        "local_labor": 16800,
    },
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
            # Generate 20 variations per car-severity with varying softmax profiles
            for var_idx in range(20):
                # Target probability
                if var_idx < 5:
                    target_p = np.random.uniform(0.85, 0.99)
                elif var_idx < 12:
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

                base = BASE_COSTS[severity]
                if severity == "undamaged":
                    # Invariant: undamaged has strictly zero parts and labor
                    auth_inspection = round(base["auth_inspection"] * labor_idx)
                    auth_parts = 0
                    auth_labor = 0

                    local_inspection = round(base["local_inspection"] * labor_idx)
                    local_parts = 0
                    local_labor = 0
                else:
                    # Confidence factor: higher confidence of severity slightly scales repair intensity
                    conf_factor = 0.88 + 0.24 * target_p
                    # Mild noise for realistic variance (+- 4%)
                    noise = np.random.uniform(0.96, 1.04)

                    auth_inspection = round(base["auth_inspection"] * labor_idx)
                    auth_parts = round(base["auth_parts"] * seg_mult * oem_idx * conf_factor * noise)
                    auth_labor = round(base["auth_labor"] * seg_mult * labor_idx * conf_factor * noise)

                    local_inspection = round(base["local_inspection"] * labor_idx)
                    local_parts = round(base["local_parts"] * seg_mult * oem_idx * conf_factor * noise)
                    local_labor = round(base["local_labor"] * seg_mult * labor_idx * conf_factor * noise)

                records.append({
                    "brand": brand,
                    "model": model,
                    "body_segment": segment,
                    "brand_tier": tier,
                    "ex_showroom_lakhs": ex_showroom,
                    "oem_parts_index": oem_idx,
                    "labor_rate_index": labor_idx,
                    "severity": severity,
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
    print(f"Generated {len(df)} training/eval records across 4 severities")

    categorical_features = ["brand", "model", "body_segment", "brand_tier", "severity"]
    numeric_features = [
        "ex_showroom_lakhs",
        "oem_parts_index",
        "labor_rate_index",
        "prob_undamaged",
        "prob_minor",
        "prob_moderate",
        "prob_severe",
        "damage_probability",
    ]

    X = df[categorical_features + numeric_features]
    y_auth = df[["auth_inspection_fee", "auth_parts_cost", "auth_labor_cost"]].values
    y_local = df[["local_inspection_fee", "local_parts_cost", "local_labor_cost"]].values

    # Stratified split by severity and body_segment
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
        ],
        remainder="drop",
    )

    print("Training Authorized Dealership Regressor...")
    model_auth = Pipeline([
        ("preprocessor", preprocessor),
        ("regressor", RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=1)),
    ])
    model_auth.fit(X_train, y_auth_train)

    print("Training Verified Multibrand Workshop Regressor...")
    model_local = Pipeline([
        ("preprocessor", preprocessor),
        ("regressor", RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=1)),
    ])
    model_local.fit(X_train, y_local_train)

    # Evaluations
    y_auth_pred = model_auth.predict(X_test)
    y_local_pred = model_local.predict(X_test)

    # Calculate overall metrics
    r2_auth = float(r2_score(y_auth_test, y_auth_pred))
    r2_local = float(r2_score(y_local_test, y_local_pred))
    mae_auth = float(mean_absolute_error(y_auth_test, y_auth_pred))
    mae_local = float(mean_absolute_error(y_local_test, y_local_pred))
    rmse_auth = float(np.sqrt(mean_squared_error(y_auth_test, y_auth_pred)))
    rmse_local = float(np.sqrt(mean_squared_error(y_local_test, y_local_pred)))

    overall_r2 = round((r2_auth + r2_local) / 2.0, 4)
    overall_mae = round((mae_auth + mae_local) / 2.0, 2)
    overall_rmse = round((rmse_auth + rmse_local) / 2.0, 2)

    print("\n--- Held-out Test Metrics (20% Split) ---")
    print(f"Overall R² Score : {overall_r2} (Auth: {r2_auth:.4f}, Local: {r2_local:.4f})")
    print(f"Overall MAE (INR): ₹{overall_mae} (Auth: ₹{mae_auth:.2f}, Local: ₹{mae_local:.2f})")
    print(f"Overall RMSE     : ₹{overall_rmse}")

    metrics = {
        "r2_score": overall_r2,
        "r2_dealership": round(r2_auth, 4),
        "r2_multibrand": round(r2_local, 4),
        "mae_inr": overall_mae,
        "mae_dealership": round(mae_auth, 2),
        "mae_multibrand": round(mae_local, 2),
        "rmse_inr": overall_rmse,
        "train_samples": int(len(train_idx)),
        "test_samples": int(len(test_idx)),
        "catalog_vehicle_count": int(len(catalog)),
        "algorithm": "RandomForestRegressor (MultiOutput, 100 Trees)",
        "features": {
            "categorical": categorical_features,
            "numeric": numeric_features,
        },
    }

    with open(METRICS_PATH, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)
    print(f"Saved evaluation metrics to {METRICS_PATH}")

    bundle = {
        "model_dealership": model_auth,
        "model_multibrand": model_local,
        "categorical_features": categorical_features,
        "numeric_features": numeric_features,
        "metrics": metrics,
        "segment_multipliers": SEGMENT_MULTIPLIERS,
    }

    joblib.dump(bundle, MODEL_BUNDLE_PATH, compress=3)
    print(f"Saved trained cost model bundle to {MODEL_BUNDLE_PATH} ({MODEL_BUNDLE_PATH.stat().st_size} bytes)")


if __name__ == "__main__":
    train()
