import sys
from pathlib import Path
import pytest

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ml.smoke_test_inference import (
    compute_file_sha256,
    find_and_validate_test_images,
    run_smoke_test,
    verify_model_artifact,
)


def test_verify_model_artifact_helper():
    model_path = PROJECT_ROOT / "ml" / "saved_models" / "mobilenetv2_damage_severity.keras"
    valid, err = verify_model_artifact(model_path)
    assert valid is True
    assert err is None


def test_find_and_validate_test_images_helper():
    samples_dir = PROJECT_ROOT / "ml" / "data" / "real_test_samples"
    samples = find_and_validate_test_images(samples_dir)
    assert len(samples) == 8
    for fpath, gt in samples:
        assert fpath.is_file()
        assert gt in ["undamaged", "minor", "moderate", "severe"]


def test_full_smoke_test_execution():
    summary = run_smoke_test()
    assert summary["total_samples"] == 8
    assert summary["correct_predictions"] == 4
    assert summary["sample_accuracy_pct"] == 50.0
    assert summary["avg_latency_ms"] > 0
    assert len(summary["results"]) == 8

    # Verify probability normalization for all samples
    for res in summary["results"]:
        probs = res["probabilities"]
        assert all(v >= 0.0 for v in probs.values())
        assert 0.98 <= sum(probs.values()) <= 1.02
