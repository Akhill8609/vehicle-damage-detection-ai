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
- `cost_matrix.json`: Empirical repair cost matrices for Authorized Service Centers vs. Local Workshops.
- `saved_models/`: Directory where trained `.keras` / `.h5` model files reside.
- `colab_training_notebook.ipynb`: (Scheduled Phase 2) Google Colab GPU training pipeline with data augmentation, transfer learning, confusion matrix, and `.keras` model export.
- `train.py`: Local or headless training and evaluation script.
