# Machine Learning Pipeline: MobileNetV2 Damage Severity Classification

## Model Overview
- **Backbone Architecture:** MobileNetV2 pretrained on ImageNet
- **Input Resolution:** `224 × 224 × 3` (RGB normalized to `[-1, 1]`)
- **Output:** 4 Softmax Probabilities:
  1. `undamaged`
  2. `minor`
  3. `moderate`
  4. `severe`

## Directory Contents
- `data_prep.py`: CLI tool for dataset validation, corrupt file detection, stratified 70/15/15 train/val/test splitting, and `manifest.json` generation.
- `colab_training_notebook.ipynb`: Google Colab GPU notebook executing Kaggle download, 4-class assembly, MobileNetV2 transfer learning, callbacks, confusion matrix, and `.keras` model export.
- `cost_matrix.json`: Empirical parts & labor cost matrices for Authorized Service Centers vs. Local Workshops.
- `saved_models/`: Target directory for the trained `mobilenetv2_damage_severity.keras` artifact.

## Workflow & Model Training Instructions

### 1. Training on Google Colab GPU (Recommended)
1. Open [Google Colab](https://colab.research.google.com).
2. Upload `ml/colab_training_notebook.ipynb`.
3. Set runtime to **GPU**: `Runtime` -> `Change runtime type` -> `T4 GPU`.
4. Upload your `kaggle.json` (or set credentials) to download `anujms/car-damage-detection` (~180 MB).
5. Run all cells sequentially. The notebook evaluates the model on the held-out test split, plots the normalized confusion matrix, and exports `mobilenetv2_damage_severity.keras`.
6. Download the `.keras` file and place it in `ml/saved_models/mobilenetv2_damage_severity.keras`.

### 2. Local Dataset Preparation Testing
To verify image validation, corrupt-file rejection, and manifest creation locally:
```powershell
backend\venv\Scripts\python.exe ml\data_prep.py --generate-sample --output-dir ml\dataset
```
Outputs `ml/dataset/manifest.json` with deterministic class allocations and integrity hashes.
