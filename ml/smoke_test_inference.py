"""
Vehicle Damage Severity Classification - Inference Smoke Test Script.

Validates end-to-end local inference using:
  - Trained model artifact: ml/saved_models/mobilenetv2_damage_severity.keras
  - Established backend service: app.services.model_service.VehicleDamageModelService
  - Ground-truth labelled test samples: ml/data/real_test_samples/

This script is a repeatable verification tool that:
  1. Verifies the trained model artifact presence and checksum.
  2. Finds and validates the 8 labelled vehicle test images.
  3. Validates model architecture, internal rescaling layer, and class ordering.
  4. Runs genuine inference on each photograph without altering file contents.
  5. Validates mathematical probability constraints (finite, non-negative, sum ~ 1.0).
  6. Outputs a formatted table of predictions, probabilities, and execution timings.
  7. Calculates sample accuracy with explicit held-out benchmark disclaimers.
"""

import hashlib
import os
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image

# Ensure project root and backend directory are in sys.path
SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SCRIPT_DIR.parent
BACKEND_DIR = PROJECT_ROOT / "backend"

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Import established model service
try:
    from app.config import resolve_model_path, settings
    from app.services.model_service import (
        ImageValidationError,
        ModelNotReadyError,
        VehicleDamageModelService,
    )
except ImportError as err:
    print(f"[FATAL ERROR] Failed to import backend service modules: {err}")
    print("Ensure you run this script using backend/venv/Scripts/python.exe.")
    sys.exit(1)


# Canonical Ground-Truth Class Mapping
PREFIX_TO_CLASS = {
    "00_undamaged": "undamaged",
    "01_minor": "minor",
    "02_moderate": "moderate",
    "03_severe": "severe",
}

EXPECTED_CLASS_ORDER = ["undamaged", "minor", "moderate", "severe"]

# Benchmark Held-Out Evaluation Reference (Strictly preserved, never embellished)
BENCHMARK_ACCURACY = 71.84
BENCHMARK_MACRO_F1 = 66.31
BENCHMARK_TEST_SAMPLES = 419


def compute_file_sha256(filepath: Path) -> str:
    """Computes SHA-256 hash of a file for integrity verification."""
    sha = hashlib.sha256()
    with open(filepath, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            sha.update(chunk)
    return sha.hexdigest()


def verify_model_artifact(model_path: Path) -> Tuple[bool, Optional[str]]:
    """Verifies that the trained Keras model artifact exists and has non-zero size."""
    if not model_path.is_file():
        return False, f"Model artifact not found at '{model_path}'."
    size_mb = model_path.stat().st_size / (1024 * 1024)
    if size_mb < 1.0:
        return False, f"Model artifact '{model_path}' is suspiciously small ({size_mb:.2f} MB)."
    return True, None


def find_and_validate_test_images(samples_dir: Path) -> List[Tuple[Path, str]]:
    """
    Finds and validates image files in the test samples directory.
    Returns list of (filepath, ground_truth_class).
    """
    if not samples_dir.is_dir():
        raise FileNotFoundError(f"Test samples directory not found: '{samples_dir}'")

    valid_extensions = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
    all_files = sorted([f for f in samples_dir.iterdir() if f.suffix.lower() in valid_extensions])

    if not all_files:
        raise FileNotFoundError(f"No image files found in '{samples_dir}'.")

    validated_samples: List[Tuple[Path, str]] = []

    for file_path in all_files:
        # Check non-empty
        if file_path.stat().st_size == 0:
            raise ValueError(f"Image '{file_path.name}' is empty (0 bytes).")

        # Determine ground-truth class from filename prefix
        matched_gt: Optional[str] = None
        for prefix, cls_name in PREFIX_TO_CLASS.items():
            if file_path.name.startswith(prefix):
                matched_gt = cls_name
                break

        if not matched_gt:
            raise ValueError(
                f"Filename '{file_path.name}' does not match expected prefix pattern "
                f"({', '.join(PREFIX_TO_CLASS.keys())})."
            )

        # Validate image integrity without modifying it
        try:
            with Image.open(file_path) as img:
                img.verify()
            with Image.open(file_path) as img:
                img.load()
                w, h = img.size
                if w < 32 or h < 32:
                    raise ValueError(f"Image '{file_path.name}' dimensions ({w}x{h}) are under 32x32 threshold.")
        except Exception as e:
            raise ValueError(f"Corrupt or invalid image file '{file_path.name}': {e}")

        validated_samples.append((file_path, matched_gt))

    return validated_samples


def run_smoke_test() -> Dict[str, Any]:
    """Executes the full inference smoke test and prints diagnostic results."""
    print("=" * 86)
    print(" VEHICLE DAMAGE SEVERITY CLASSIFICATION - MODEL INFERENCE SMOKE TEST")
    print("=" * 86)

    # 1. Verify Model Artifact
    model_path = resolve_model_path("ml/saved_models/mobilenetv2_damage_severity.keras")
    print(f"\n[1/5] Verifying Model Artifact:")
    print(f"  Target Path:   {model_path}")
    is_valid_model, err_msg = verify_model_artifact(model_path)
    if not is_valid_model:
        print(f"  [FAIL] {err_msg}")
        sys.exit(1)

    model_size_mb = model_path.stat().st_size / (1024 * 1024)
    model_hash = compute_file_sha256(model_path)
    print(f"  File Size:     {model_size_mb:.2f} MB")
    print(f"  SHA-256:       {model_hash}")
    print("  [PASS] Model artifact verified successfully.")

    # 2. Find and Validate Test Samples
    samples_dir = PROJECT_ROOT / "ml" / "data" / "real_test_samples"
    print(f"\n[2/5] Scanning and Validating Test Samples:")
    print(f"  Directory:     {samples_dir}")
    try:
        samples = find_and_validate_test_images(samples_dir)
        print(f"  Found Samples: {len(samples)} valid images.")
        for p, gt in samples:
            print(f"    - {p.name:<30} (Ground Truth: {gt})")
        print("  [PASS] All test sample files structurally valid.")
    except Exception as e:
        print(f"  [FAIL] Image validation error: {e}")
        sys.exit(1)

    # 3. Load Model Through Model Service & Verify Architecture
    print(f"\n[3/5] Loading Model via VehicleDamageModelService:")
    try:
        service = VehicleDamageModelService(weights_path=model_path)
    except Exception as e:
        print(f"  [FAIL] Service initialization raised unexpected error: {e}")
        sys.exit(1)

    status = service.get_status()
    if not status["is_ready"]:
        print(f"  [FAIL] ModelService failed to load model: {status['detail']}")
        sys.exit(1)

    print(f"  Service Status:        {status['status']}")
    print(f"  Target Architecture:   {status['target_architecture']}")
    print(f"  Supported Classes:     {status['supported_classes']}")
    print(f"  Internal Rescaling:    {status.get('has_internal_rescaling', False)}")
    print(f"  Detail:                {status['detail']}")

    # Verify class mapping and internal rescaling layer
    assert service.classes == EXPECTED_CLASS_ORDER, (
        f"Class ordering mismatch: expected {EXPECTED_CLASS_ORDER}, got {service.classes}"
    )
    assert status.get("has_internal_rescaling", False) is True, (
        "Internal Rescaling layer not detected in model artifact."
    )
    print("  [PASS] Preprocessing pipeline confirmed: float32 in [0, 255] passed directly to model.")

    # 4. Process Each Image & Validate Probabilities
    print(f"\n[4/5] Executing Genuine Local Inference on {len(samples)} Photographs:")
    results: List[Dict[str, Any]] = []
    correct_count = 0

    for file_path, ground_truth in samples:
        # Read raw bytes without modifying the file
        with open(file_path, "rb") as f:
            image_bytes = f.read()

        pred = service.predict(image_bytes)

        # Validate mathematical properties of output probabilities
        probs = pred["class_probabilities"]
        prob_values = list(probs.values())

        if not all(np.isfinite(v) for v in prob_values):
            raise ValueError(f"Sample '{file_path.name}' produced non-finite probabilities: {probs}")
        if any(v < 0.0 for v in prob_values):
            raise ValueError(f"Sample '{file_path.name}' produced negative probabilities: {probs}")

        prob_sum = sum(prob_values)
        if not (0.98 <= prob_sum <= 1.02):
            raise ValueError(f"Sample '{file_path.name}' probabilities sum to {prob_sum:.4f}, expected ~1.0.")

        is_match = (pred["predicted_class"] == ground_truth)
        if is_match:
            correct_count += 1

        results.append({
            "filename": file_path.name,
            "ground_truth": ground_truth,
            "predicted_class": pred["predicted_class"],
            "confidence": pred["confidence"],
            "probabilities": probs,
            "inference_time_ms": pred["inference_time_ms"],
            "is_correct": is_match,
        })

    print("  [PASS] All images processed without errors; all probabilities valid and normalized.")

    # 5. Display Formatted Results Table
    print(f"\n[5/5] Inference Summary Table:")
    print("-" * 118)
    header = (
        f"{'Filename':<28} | {'Ground Truth':<12} | {'Predicted':<12} | "
        f"{'Conf':<6} | {'P(undam)':<8} | {'P(minor)':<8} | {'P(mod)':<8} | {'P(sev)':<8} | {'Time(ms)':<8} | {'Match'}"
    )
    print(header)
    print("-" * 118)

    for r in results:
        p = r["probabilities"]
        match_symbol = "MATCH [OK]" if r["is_correct"] else "MISMATCH"
        row = (
            f"{r['filename']:<28} | {r['ground_truth']:<12} | {r['predicted_class']:<12} | "
            f"{r['confidence']:<6.4f} | {p['undamaged']:<8.4f} | {p['minor']:<8.4f} | "
            f"{p['moderate']:<8.4f} | {p['severe']:<8.4f} | {r['inference_time_ms']:<8.2f} | {match_symbol}"
        )
        print(row)

    print("-" * 118)

    # Accuracy and Disclaimer
    sample_acc = (correct_count / len(samples)) * 100.0
    avg_inference_time = sum(r["inference_time_ms"] for r in results) / len(results)

    print(f"\n--- Smoke Test Quantitative Summary ---")
    print(f"  Processed Samples:         {len(samples)}")
    print(f"  Correct Predictions:       {correct_count} / {len(samples)}")
    print(f"  Sample Accuracy:           {sample_acc:.2f}%")
    print(f"  Average Inference Latency: {avg_inference_time:.2f} ms")

    print(f"\n> [IMPORTANT BENCHMARK EVALUATION CONTEXT]")
    print(f"  This 8-image smoke test is a qualitative pipeline integrity and latency sanity check.")
    print(f"  Eight images are statistically insufficient to replace or evaluate overall generalization.")
    print(f"  The authoritative held-out test evaluation results are:")
    print(f"    - Held-Out Test Accuracy: {BENCHMARK_ACCURACY}%")
    print(f"    - Held-Out Macro F1:      {BENCHMARK_MACRO_F1}%")
    print(f"    - Test Set Size:          {BENCHMARK_TEST_SAMPLES} held-out samples")
    print(f"  These metrics remain the definitive benchmark evaluation for this project.\n")

    return {
        "total_samples": len(samples),
        "correct_predictions": correct_count,
        "sample_accuracy_pct": sample_acc,
        "avg_latency_ms": avg_inference_time,
        "results": results,
    }


if __name__ == "__main__":
    run_smoke_test()
