"""
Automotive Comparative Repair Cost Estimation Service.

Computes algorithmic repair cost estimates comparing Authorized Service Centers
against Local Reputable Workshops based on:
  - Classified damage severity tier (undamaged, minor, moderate, severe)
  - Vehicle body segment multipliers (hatchback: 1.0x, sedan: 1.25x, suv: 1.55x, luxury: 2.80x)
  - Configurable cost matrix baselines (ml/cost_matrix.json)

Disclaimer:
  Cost amounts are configurable algorithmic estimates intended for comparative
  academic evaluation. They do not represent formal insurance claim adjustments
  or binding commercial repair quotations.
"""

import json
from pathlib import Path
from typing import Any, Dict, Optional

from app.config import PROJECT_ROOT

COST_MATRIX_DEFAULT_PATH = PROJECT_ROOT / "ml" / "cost_matrix.json"

DEFAULT_COST_MATRIX: Dict[str, Any] = {
    "currency": "INR",
    "vehicle_categories": {
        "hatchback": {"display_name": "Hatchback (e.g. Swift, i20, Polo)", "multiplier": 1.0},
        "sedan": {"display_name": "Compact / Mid-size Sedan (e.g. City, Verna, Ciaz)", "multiplier": 1.25},
        "suv": {"display_name": "Compact / Full SUV (e.g. Creta, Harrier, Fortuner)", "multiplier": 1.55},
        "luxury": {"display_name": "Premium / Luxury (e.g. Mercedes C-Class, BMW 3-Series)", "multiplier": 2.80},
    },
    "severity_baselines": {
        "undamaged": {
            "authorized": {
                "inspection_fee": 1500,
                "parts_cost": 0,
                "labor_cost": 0,
                "turnaround_days": 1,
                "recommended_action": "Standard multi-point safety & body inspection. No repairs required.",
            },
            "local": {
                "inspection_fee": 500,
                "parts_cost": 0,
                "labor_cost": 0,
                "turnaround_days": 1,
                "recommended_action": "Visual inspection. Panel and paintwork intact.",
            },
        },
        "minor": {
            "authorized": {
                "inspection_fee": 2000,
                "parts_cost": 3500,
                "labor_cost": 4500,
                "turnaround_days": 2,
                "recommended_action": "OEM clear-coat rubbing, buffing, localized bumper refinishing with factory paint code.",
            },
            "local": {
                "inspection_fee": 500,
                "parts_cost": 1200,
                "labor_cost": 2200,
                "turnaround_days": 1,
                "recommended_action": "Spot polish, quick PDR (paintless dent removal) or touch-up blending.",
            },
        },
        "moderate": {
            "authorized": {
                "inspection_fee": 3000,
                "parts_cost": 16500,
                "labor_cost": 11500,
                "turnaround_days": 5,
                "recommended_action": "OEM bumper replacement or heavy panel beating, multi-stage baking booth repaint, bracket alignment.",
            },
            "local": {
                "inspection_fee": 800,
                "parts_cost": 8500,
                "labor_cost": 6500,
                "turnaround_days": 3,
                "recommended_action": "Panel repair beating, plastic welding, high-grade 2K paint refinishing.",
            },
        },
        "severe": {
            "authorized": {
                "inspection_fee": 5000,
                "parts_cost": 55000,
                "labor_cost": 28000,
                "turnaround_days": 14,
                "recommended_action": "Complete structural chassis alignment, multiple OEM body panels replacement, full booth respray, suspension/radiator check.",
            },
            "local": {
                "inspection_fee": 1500,
                "parts_cost": 32000,
                "labor_cost": 16000,
                "turnaround_days": 8,
                "recommended_action": "Chassis pulling jig, OES panel replacement, welding, comprehensive repainting.",
            },
        },
    },
}

ESTIMATE_DISCLAIMER = (
    "All repair cost figures are algorithmic baseline estimates derived from configurable "
    "industry assumptions for comparative academic evaluation. They do not constitute binding "
    "commercial quotations, formal insurance claim adjustments, or physical component defect verifications."
)


class RepairCostService:
    def __init__(self, matrix_path: Optional[Path] = None):
        self.matrix_path = matrix_path or COST_MATRIX_DEFAULT_PATH
        self._matrix = self._load_matrix()

    def _load_matrix(self) -> Dict[str, Any]:
        """Loads cost matrix from JSON file or falls back to verified defaults."""
        if self.matrix_path and self.matrix_path.is_file():
            try:
                with open(self.matrix_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass
        return DEFAULT_COST_MATRIX

    def get_supported_categories(self) -> Dict[str, Dict[str, Any]]:
        return self._matrix.get("vehicle_categories", DEFAULT_COST_MATRIX["vehicle_categories"])

    def get_supported_severities(self) -> list:
        return ["undamaged", "minor", "moderate", "severe"]

    def calculate_repair_cost(self, severity: str, vehicle_category: str = "sedan") -> Dict[str, Any]:
        """
        Authoritative calculation of comparative repair cost estimates.
        Applies vehicle segment multipliers to baseline repair parameters.
        Returns itemized costs, totals, turnaround times, and academic disclaimers.
        """
        sev = str(severity).strip().lower()
        cat = str(vehicle_category).strip().lower()

        categories = self.get_supported_categories()
        severities = self.get_supported_severities()

        if sev not in severities:
            raise ValueError(
                f"Invalid severity class '{severity}'. Supported classes: {', '.join(severities)}"
            )

        if cat not in categories:
            raise ValueError(
                f"Invalid vehicle category '{vehicle_category}'. Supported categories: {', '.join(categories.keys())}"
            )

        cat_info = categories[cat]
        mult = float(cat_info.get("multiplier", 1.0))
        currency = self._matrix.get("currency", "INR")

        baselines = self._matrix.get("severity_baselines", DEFAULT_COST_MATRIX["severity_baselines"])
        sev_data = baselines.get(sev, DEFAULT_COST_MATRIX["severity_baselines"][sev])

        auth_base = sev_data["authorized"]
        local_base = sev_data["local"]

        # Itemized cost computation with multiplier
        if sev == "undamaged":
            # Undamaged vehicles: Zero repair cost, inspection fee only
            auth_fee = int(round(auth_base["inspection_fee"] * mult))
            auth_parts = 0
            auth_labor = 0
            auth_total = auth_fee

            local_fee = int(round(local_base["inspection_fee"] * mult))
            local_parts = 0
            local_labor = 0
            local_total = local_fee
        else:
            auth_fee = int(round(auth_base["inspection_fee"] * mult))
            auth_parts = int(round(auth_base["parts_cost"] * mult))
            auth_labor = int(round(auth_base["labor_cost"] * mult))
            auth_total = auth_fee + auth_parts + auth_labor

            local_fee = int(round(local_base["inspection_fee"] * mult))
            local_parts = int(round(local_base["parts_cost"] * mult))
            local_labor = int(round(local_base["labor_cost"] * mult))
            local_total = local_fee + local_parts + local_labor

        savings_amount = max(0, auth_total - local_total)
        savings_percentage = (
            round((savings_amount / auth_total) * 100.0, 2) if auth_total > 0 else 0.0
        )

        is_repair_required = (sev != "undamaged")
        estimate_type = "repair_estimate" if is_repair_required else "inspection_only"
        comparison_label = (
            "Potential Repair Savings" if is_repair_required else "Inspection Fee Difference"
        )
        summary_notes = (
            "Baseline algorithmic repair estimate based on predicted damage severity and vehicle segment multiplier."
            if is_repair_required
            else "No vehicle repair indicated by model. Figures reflect standard multi-point safety & body inspection assessment fees only. Parts and labor repair costs are zero (Rs. 0)."
        )

        return {
            "currency": currency,
            "severity": sev,
            "vehicle_category": cat,
            "category_display_name": cat_info.get("display_name", cat.capitalize()),
            "category_multiplier": mult,
            "is_repair_required": is_repair_required,
            "estimate_type": estimate_type,
            "comparison_label": comparison_label,
            "summary_notes": summary_notes,
            "authorized": {
                "provider_name": "Authorized Dealership & Service Center",
                "inspection_fee": auth_fee,
                "parts_cost": auth_parts,
                "labor_cost": auth_labor,
                "total_cost": auth_total,
                "turnaround_days": int(auth_base.get("turnaround_days", 1)),
                "repair_scope": auth_base.get("recommended_action", ""),
            },
            "local": {
                "provider_name": "Verified Multibrand Workshop",
                "inspection_fee": local_fee,
                "parts_cost": local_parts,
                "labor_cost": local_labor,
                "total_cost": local_total,
                "turnaround_days": int(local_base.get("turnaround_days", 1)),
                "repair_scope": local_base.get("recommended_action", ""),
            },
            "savings_amount": savings_amount,
            "savings_percentage": savings_percentage,
            "pricing_basis": f"Configurable Automotive Repair Cost Matrix Baseline ({self.matrix_path.name})",
            "estimate_disclaimer": ESTIMATE_DISCLAIMER,
            "is_authoritative_calculation": True,
        }


# Singleton service instance
cost_service = RepairCostService()
