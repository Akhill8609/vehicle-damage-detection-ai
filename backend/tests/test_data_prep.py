import json
import shutil
import sys
import tempfile
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))

import pytest
from PIL import Image

import ml.data_prep as dp


@pytest.fixture
def temp_workspace():
    temp_dir = tempfile.mkdtemp()
    yield Path(temp_dir)
    shutil.rmtree(temp_dir, ignore_errors=True)


def test_validate_image_file(temp_workspace):
    # Valid image
    valid_file = temp_workspace / "valid.jpg"
    img = Image.new("RGB", (100, 100), color=(128, 128, 128))
    img.save(valid_file, "JPEG")

    is_valid, err, dims = dp.validate_image(valid_file)
    assert is_valid is True
    assert err is None
    assert dims == (100, 100)

    # Empty zero-byte file
    empty_file = temp_workspace / "empty.jpg"
    empty_file.touch()
    is_valid_empty, err_empty, _ = dp.validate_image(empty_file)
    assert is_valid_empty is False
    assert "empty" in err_empty.lower()

    # Corrupt content
    corrupt_file = temp_workspace / "corrupt.jpg"
    with open(corrupt_file, "wb") as f:
        f.write(b"NOT_JPEG_BYTES")
    is_valid_corrupt, err_corrupt, _ = dp.validate_image(corrupt_file)
    assert is_valid_corrupt is False


def test_prepare_dataset_pipeline(temp_workspace):
    raw_dir = temp_workspace / "raw"
    processed_dir = temp_workspace / "processed"

    # Generate synthetic samples with 1 duplicate and 2 corrupt files
    dp.generate_verification_sample_dataset(raw_dir, count_per_class=4)

    manifest = dp.prepare_dataset(
        source_dir=raw_dir,
        output_dir=processed_dir,
        train_ratio=0.70,
        val_ratio=0.15,
        test_ratio=0.15,
        seed=42
    )

    assert manifest["summary"]["duplicates_removed"] == 1
    assert manifest["summary"]["total_rejected_files"] >= 3  # 1 duplicate + 2 corrupt
    assert (processed_dir / "manifest.json").is_file()

    # Verify zero-padded directory names lock class ordering
    assert (processed_dir / "train" / "00_undamaged").is_dir()
    assert (processed_dir / "train" / "01_minor").is_dir()
    assert (processed_dir / "train" / "02_moderate").is_dir()
    assert (processed_dir / "train" / "03_severe").is_dir()

    # Verify manifest JSON loadability
    with open(processed_dir / "manifest.json", "r", encoding="utf-8") as f:
        loaded = json.load(f)
    assert loaded["classes"] == ["undamaged", "minor", "moderate", "severe"]
    assert "train" in loaded["summary"]["counts_by_split"]
    assert "val" in loaded["summary"]["counts_by_split"]
    assert "test" in loaded["summary"]["counts_by_split"]


def test_prepare_dataset_missing_class_fails_fast(temp_workspace):
    raw_dir = temp_workspace / "incomplete_raw"
    processed_dir = temp_workspace / "processed"
    raw_dir.mkdir(parents=True, exist_ok=True)

    # Create only undamaged and minor (missing moderate and severe)
    (raw_dir / "data1a/training/01-whole").mkdir(parents=True, exist_ok=True)
    img = Image.new("RGB", (100, 100), color=(0, 255, 0))
    img.save(raw_dir / "data1a/training/01-whole/car1.jpg", "JPEG")

    (raw_dir / "severity/01-minor").mkdir(parents=True, exist_ok=True)
    img.save(raw_dir / "severity/01-minor/car2.jpg", "JPEG")

    with pytest.raises(RuntimeError) as exc_info:
        dp.prepare_dataset(source_dir=raw_dir, output_dir=processed_dir)

    assert "Missing images for class(es)" in str(exc_info.value)
    assert "moderate" in str(exc_info.value)
    assert "severe" in str(exc_info.value)
