"""
Data Preparation and Validation Pipeline for Vehicle Damage Severity Classification.

Prepares a scientifically defensible 4-class dataset:
  - Class 0: Undamaged
  - Class 1: Minor
  - Class 2: Moderate
  - Class 3: Severe

Enforces:
  1. Corrupt and truncated image detection.
  2. Prevention of data leakage via deterministic stratified splits (train/val/test).
  3. Strict class mapping without fabricating labels.
  4. Machine-readable manifest export (manifest.json).
"""

import argparse
import hashlib
import json
import os
import random
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

from PIL import Image

# Canonical target severity classes
TARGET_CLASSES = ["undamaged", "minor", "moderate", "severe"]
CLASS_TO_IDX = {cls_name: idx for idx, cls_name in enumerate(TARGET_CLASSES)}

# Directory name aliases mapped strictly to canonical classes
# Sources: anujms/car-damage-detection (data1a/01-whole, data3a/01-minor, 02-moderate, 03-severe)
SOURCE_DIR_MAPPING = {
    # Undamaged aliases (Stage 1 Whole cars)
    "01-whole": "undamaged",
    "00-whole": "undamaged",
    "whole": "undamaged",
    "undamaged": "undamaged",
    # Minor damage aliases
    "01-minor": "minor",
    "minor": "minor",
    # Moderate damage aliases
    "02-moderate": "moderate",
    "moderate": "moderate",
    # Severe damage aliases
    "03-severe": "severe",
    "severe": "severe",
}

VALID_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def compute_file_sha256(file_path: Path) -> str:
    """Computes SHA-256 hash of a file for integrity tracking and deduplication."""
    sha256 = hashlib.sha256()
    with open(file_path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            sha256.update(chunk)
    return sha256.hexdigest()


def validate_image(file_path: Path, min_dimension: int = 32) -> Tuple[bool, Optional[str], Optional[Tuple[int, int]]]:
    """
    Validates an image file for integrity, non-zero length, valid format, and readable pixels.

    Returns:
        (is_valid, error_reason, (width, height))
    """
    if not file_path.exists():
        return False, "File does not exist", None

    file_size = file_path.stat().st_size
    if file_size == 0:
        return False, "File is zero bytes (empty file)", None

    if file_path.suffix.lower() not in VALID_IMAGE_EXTENSIONS:
        return False, f"Unsupported extension: {file_path.suffix}", None

    try:
        # Step 1: Structural verification using PIL verify()
        with Image.open(file_path) as img:
            img.verify()

        # Step 2: Pixel-level decoding check (verify() closes file and does not load pixels)
        with Image.open(file_path) as img:
            img.load()
            width, height = img.size
            if width < min_dimension or height < min_dimension:
                return False, f"Dimensions ({width}x{height}) below minimum {min_dimension}px", (width, height)

            # Ensure image can be converted to RGB without errors
            if img.mode not in ("RGB", "L", "RGBA"):
                return False, f"Unsupported color mode: {img.mode}", (width, height)

            return True, None, (width, height)

    except Exception as e:
        return False, f"Corrupted or invalid image: {type(e).__name__}: {str(e)}", None


def discover_source_images(source_root: Path) -> Tuple[Dict[str, List[Path]], List[Dict[str, Any]]]:
    """
    Recursively scans the source directory for images and maps them to canonical target classes.
    Rejects images belonging to unmapped folders (e.g. data1a/00-damage or data2a location folders)
    to prevent noisy or ambiguous label contamination.
    """
    class_images: Dict[str, List[Path]] = {cls: [] for cls in TARGET_CLASSES}
    rejected_files: List[Dict[str, Any]] = []

    for root, _, files in os.walk(source_root):
        folder_name = os.path.basename(root).lower()
        if folder_name not in SOURCE_DIR_MAPPING:
            # Check parent folder if nested (e.g. data3a/training/01-minor)
            parent_name = os.path.basename(os.path.dirname(root)).lower()
            if parent_name in SOURCE_DIR_MAPPING:
                folder_name = parent_name

        canonical_class = SOURCE_DIR_MAPPING.get(folder_name)

        for file in files:
            file_path = Path(root) / file
            if file_path.suffix.lower() not in VALID_IMAGE_EXTENSIONS:
                continue

            if not canonical_class:
                rejected_files.append({
                    "path": str(file_path),
                    "reason": f"Folder '{folder_name}' has no defensible 4-class mapping"
                })
                continue

            # Validate image file integrity
            is_valid, reason, _ = validate_image(file_path)
            if is_valid:
                class_images[canonical_class].append(file_path)
            else:
                rejected_files.append({
                    "path": str(file_path),
                    "reason": reason
                })

    return class_images, rejected_files


def prepare_dataset(
    source_dir: Path,
    output_dir: Path,
    train_ratio: float = 0.70,
    val_ratio: float = 0.15,
    test_ratio: float = 0.15,
    seed: int = 42,
    copy_files: bool = True
) -> Dict[str, Any]:
    """
    Organizes source images into deterministic, stratified train/val/test splits.
    Generates a full machine-readable manifest (manifest.json).
    """
    total_ratio = train_ratio + val_ratio + test_ratio
    if abs(total_ratio - 1.0) > 1e-4:
        raise ValueError(f"Split ratios must sum to 1.0, got {total_ratio}")

    source_images, rejected_files = discover_source_images(source_dir)

    rng = random.Random(seed)
    manifest_records: List[Dict[str, Any]] = []
    split_counts: Dict[str, Dict[str, int]] = {
        "train": {cls: 0 for cls in TARGET_CLASSES},
        "val": {cls: 0 for cls in TARGET_CLASSES},
        "test": {cls: 0 for cls in TARGET_CLASSES},
    }

    # Create destination directories
    for split in ["train", "val", "test"]:
        for cls in TARGET_CLASSES:
            (output_dir / split / cls).mkdir(parents=True, exist_ok=True)

    for cls in TARGET_CLASSES:
        images = sorted(source_images[cls], key=lambda p: p.name)
        # Deterministic shuffle with fixed seed
        rng.shuffle(images)

        n_total = len(images)
        n_train = int(n_total * train_ratio)
        n_val = int(n_total * val_ratio)

        splits = {
            "train": images[:n_train],
            "val": images[n_train:n_train + n_val],
            "test": images[n_train + n_val:],
        }

        for split_name, split_imgs in splits.items():
            for img_path in split_imgs:
                _, _, dimensions = validate_image(img_path)
                file_hash = compute_file_sha256(img_path)
                dest_filename = f"{cls}_{file_hash[:10]}_{img_path.name}"
                dest_path = output_dir / split_name / cls / dest_filename

                if copy_files:
                    shutil.copy2(img_path, dest_path)

                split_counts[split_name][cls] += 1
                manifest_records.append({
                    "id": f"{cls}_{file_hash[:10]}",
                    "original_path": str(img_path),
                    "split_path": str(dest_path.relative_to(output_dir)),
                    "class": cls,
                    "class_idx": CLASS_TO_IDX[cls],
                    "split": split_name,
                    "sha256": file_hash,
                    "width": dimensions[0] if dimensions else None,
                    "height": dimensions[1] if dimensions else None,
                })

    manifest = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "random_seed": seed,
        "classes": TARGET_CLASSES,
        "class_to_idx": CLASS_TO_IDX,
        "split_ratios": {
            "train": train_ratio,
            "val": val_ratio,
            "test": test_ratio,
        },
        "summary": {
            "total_valid_images": len(manifest_records),
            "total_rejected_files": len(rejected_files),
            "counts_by_split": {
                split: sum(split_counts[split].values()) for split in split_counts
            },
            "detailed_counts": split_counts,
        },
        "rejected_files_sample": rejected_files[:50],
        "records": manifest_records,
    }

    manifest_path = output_dir / "manifest.json"
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    return manifest


def generate_verification_sample_dataset(output_dir: Path, count_per_class: int = 6) -> Path:
    """
    Generates a synthetic mock dataset mimicking the authentic Kaggle directory structure
    (data1a/01-whole, data3a/01-minor, data3a/02-moderate, data3a/03-severe) plus 1 corrupt file.
    Used for local pipeline verification and automated unit testing.
    """
    output_dir.mkdir(parents=True, exist_ok=True)

    folder_structure = {
        "data1a/training/01-whole": "undamaged",
        "data1a/validation/01-whole": "undamaged",
        "data3a/training/01-minor": "minor",
        "data3a/validation/01-minor": "minor",
        "data3a/training/02-moderate": "moderate",
        "data3a/validation/02-moderate": "moderate",
        "data3a/training/03-severe": "severe",
        "data3a/validation/03-severe": "severe",
    }

    colors = {
        "undamaged": (34, 197, 94),   # Emerald green
        "minor": (59, 130, 246),       # Sky blue
        "moderate": (245, 158, 11),    # Amber
        "severe": (239, 68, 68),       # Red
    }

    for subpath, cls in folder_structure.items():
        folder = output_dir / subpath
        folder.mkdir(parents=True, exist_ok=True)
        for i in range(count_per_class):
            img = Image.new("RGB", (224, 224), color=colors[cls])
            img_path = folder / f"sample_{cls}_{i}.jpg"
            img.save(img_path, format="JPEG")

    # Add a deliberately corrupt zero-byte file to verify corruption filtering
    corrupt_folder = output_dir / "data3a/training/01-minor"
    with open(corrupt_folder / "corrupt_zero_byte.jpg", "w") as f:
        pass  # 0 bytes

    # Add a truncated invalid file
    with open(corrupt_folder / "corrupt_garbage.jpg", "wb") as f:
        f.write(b"NOT_AN_IMAGE_HEADER_CONTENT")

    return output_dir


def main():
    parser = argparse.ArgumentParser(description="Vehicle Damage Dataset Preparation & Validation Pipeline")
    parser.add_argument("--source-dir", type=str, help="Path to raw downloaded Kaggle dataset directory")
    parser.add_argument("--output-dir", type=str, default="./ml/dataset", help="Output directory for processed splits")
    parser.add_argument("--seed", type=int, default=42, help="Deterministic random seed")
    parser.add_argument("--train-ratio", type=float, default=0.70, help="Train split fraction")
    parser.add_argument("--val-ratio", type=float, default=0.15, help="Validation split fraction")
    parser.add_argument("--test-ratio", type=float, default=0.15, help="Test split fraction")
    parser.add_argument("--generate-sample", action="store_true", help="Generate mock verification dataset for unit tests")
    parser.add_argument("--sample-dir", type=str, default="./ml/data/sample_raw", help="Dir for generated sample dataset")

    args = parser.parse_args()

    if args.generate_sample:
        sample_path = Path(args.sample_dir)
        print(f"Generating synthetic verification dataset at {sample_path}...")
        generate_verification_sample_dataset(sample_path)
        print("Sample dataset generated successfully.")
        source_path = sample_path
    elif args.source_dir:
        source_path = Path(args.source_dir)
    else:
        print("Error: Specify either --source-dir or --generate-sample")
        sys.exit(1)

    out_path = Path(args.output_dir)
    print(f"Preparing dataset from {source_path} -> {out_path} (Seed: {args.seed})...")
    manifest = prepare_dataset(
        source_dir=source_path,
        output_dir=out_path,
        train_ratio=args.train_ratio,
        val_ratio=args.val_ratio,
        test_ratio=args.test_ratio,
        seed=args.seed
    )

    print("\n--- Dataset Preparation Summary ---")
    print(f"Total Valid Images: {manifest['summary']['total_valid_images']}")
    print(f"Total Rejected/Corrupted: {manifest['summary']['total_rejected_files']}")
    print(f"Split Breakdown: {manifest['summary']['counts_by_split']}")
    print(f"Manifest written to: {out_path / 'manifest.json'}")


if __name__ == "__main__":
    main()
