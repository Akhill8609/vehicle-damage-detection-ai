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

    # Generate synthetic samples with 2 corrupt files
    dp.generate_verification_sample_dataset(raw_dir, count_per_class=4)

    manifest = dp.prepare_dataset(
        source_dir=raw_dir,
        output_dir=processed_dir,
        train_ratio=0.70,
        val_ratio=0.15,
        test_ratio=0.15,
        seed=42
    )

    assert manifest["summary"]["total_rejected_files"] == 2
    assert manifest["summary"]["total_valid_images"] == 32  # 8 folders * 4 images = 32 valid
    assert (processed_dir / "manifest.json").is_file()

    # Verify manifest JSON loadability
    with open(processed_dir / "manifest.json", "r", encoding="utf-8") as f:
        loaded = json.load(f)
    assert loaded["classes"] == ["undamaged", "minor", "moderate", "severe"]
    assert "train" in loaded["summary"]["counts_by_split"]
    assert "val" in loaded["summary"]["counts_by_split"]
    assert "test" in loaded["summary"]["counts_by_split"]
