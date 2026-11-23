import pytest
from app.services.cost_service import RepairCostService, cost_service


def test_cost_service_supported_categories():
    categories = cost_service.get_supported_categories()
    assert set(categories.keys()) == {"hatchback", "sedan", "suv", "luxury"}
    assert categories["hatchback"]["multiplier"] == 1.0
    assert categories["sedan"]["multiplier"] == 1.25
    assert categories["suv"]["multiplier"] == 1.55
    assert categories["luxury"]["multiplier"] == 2.80


def test_cost_service_supported_severities():
    severities = cost_service.get_supported_severities()
    assert severities == ["undamaged", "minor", "moderate", "severe"]


@pytest.mark.parametrize("severity", ["undamaged", "minor", "moderate", "severe"])
@pytest.mark.parametrize("category", ["hatchback", "sedan", "suv", "luxury"])
def test_all_severities_and_categories_arithmetic(severity, category):
    result = cost_service.calculate_repair_cost(severity, category)

    assert result["currency"] == "INR"
    assert result["severity"] == severity
    assert result["vehicle_category"] == category
    assert result["is_authoritative_calculation"] is True
    assert "estimate_disclaimer" in result

    auth = result["authorized"]
    local = result["local"]

    # Subtotals arithmetic check
    assert auth["total_cost"] == auth["inspection_fee"] + auth["parts_cost"] + auth["labor_cost"]
    assert local["total_cost"] == local["inspection_fee"] + local["parts_cost"] + local["labor_cost"]

    # Non-negative check
    assert auth["total_cost"] >= 0
    assert local["total_cost"] >= 0
    assert auth["inspection_fee"] >= 0
    assert local["inspection_fee"] >= 0
    assert auth["parts_cost"] >= 0
    assert local["parts_cost"] >= 0

    # Turnaround days check
    if severity == "undamaged":
        assert auth["turnaround_days"] == 0
        assert local["turnaround_days"] == 0
        assert auth["total_cost"] == 0
        assert local["total_cost"] == 0
    else:
        assert auth["turnaround_days"] >= 1
        assert local["turnaround_days"] >= 1

    # Insurance claim advisor check
    assert "insurance_guidance" in result
    assert "recommendation" in result["insurance_guidance"]
    assert "compulsory_deductible_inr" in result["insurance_guidance"]

    # Comparative savings
    expected_savings = max(0, auth["total_cost"] - local["total_cost"])
    assert result["savings_amount"] == expected_savings
    if auth["total_cost"] > 0:
        expected_pct = round((expected_savings / auth["total_cost"]) * 100.0, 2)
        assert result["savings_percentage"] == expected_pct


def test_undamaged_vehicle_zero_repair_cost():
    """Undamaged vehicles must strictly incur ₹0 parts, labor, inspection fee, and turnaround days."""
    for category in ["hatchback", "sedan", "suv", "luxury"]:
        result = cost_service.calculate_repair_cost("undamaged", category)
        assert result["authorized"]["inspection_fee"] == 0
        assert result["authorized"]["parts_cost"] == 0
        assert result["authorized"]["labor_cost"] == 0
        assert result["authorized"]["total_cost"] == 0
        assert result["authorized"]["turnaround_days"] == 0

        assert result["local"]["inspection_fee"] == 0
        assert result["local"]["parts_cost"] == 0
        assert result["local"]["labor_cost"] == 0
        assert result["local"]["total_cost"] == 0
        assert result["local"]["turnaround_days"] == 0

        assert result["savings_amount"] == 0
        assert result["savings_percentage"] == 0.0

        # Undamaged wording assertions
        assert result["is_repair_required"] is False
        assert result["estimate_type"] == "inspection_only"
        assert result["comparison_label"] == "Zero Visible Damage"
        assert "zero visible exterior damage detected" in result["summary_notes"].lower()

        # Insurance claim advisor assertion
        assert "insurance_guidance" in result
        assert result["insurance_guidance"]["recommendation"] == "no_claim_needed"


def test_damaged_vehicles_repair_required_wording():
    """Damaged vehicles (minor, moderate, severe) must indicate repair requirement and savings."""
    for sev in ["minor", "moderate", "severe"]:
        result = cost_service.calculate_repair_cost(sev, "suv")
        assert result["is_repair_required"] is True
        assert result["estimate_type"] == "repair_estimate"
        assert result["comparison_label"] == "Potential Repair Savings"
        assert "baseline algorithmic repair estimate" in result["summary_notes"].lower()


def test_vehicle_category_multipliers_scaling():
    """Verify that sedan, suv, luxury scale relative to hatchback (1.0x baseline)."""
    hatch = cost_service.calculate_repair_cost("moderate", "hatchback")
    sedan = cost_service.calculate_repair_cost("moderate", "sedan")
    suv = cost_service.calculate_repair_cost("moderate", "suv")
    lux = cost_service.calculate_repair_cost("moderate", "luxury")

    assert hatch["category_multiplier"] == 1.0
    assert sedan["category_multiplier"] == 1.25
    assert suv["category_multiplier"] == 1.55
    assert lux["category_multiplier"] == 2.80

    # Total cost should strictly scale with multiplier
    assert hatch["authorized"]["total_cost"] < sedan["authorized"]["total_cost"]
    assert sedan["authorized"]["total_cost"] < suv["authorized"]["total_cost"]
    assert suv["authorized"]["total_cost"] < lux["authorized"]["total_cost"]


def test_invalid_severity_raises_value_error():
    with pytest.raises(ValueError, match="Invalid severity class"):
        cost_service.calculate_repair_cost("total_loss", "sedan")


def test_invalid_vehicle_category_raises_value_error():
    with pytest.raises(ValueError, match="Invalid vehicle category"):
        cost_service.calculate_repair_cost("minor", "aeroplane")


def test_case_insensitive_inputs():
    res1 = cost_service.calculate_repair_cost("MODERATE", "SEDAN")
    res2 = cost_service.calculate_repair_cost("moderate", "sedan")
    assert res1["authorized"]["total_cost"] == res2["authorized"]["total_cost"]
    assert res1["local"]["total_cost"] == res2["local"]["total_cost"]
