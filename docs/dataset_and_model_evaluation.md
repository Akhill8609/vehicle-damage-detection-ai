# Vehicle Damage Datasets, Architecture & Model Evaluation Strategy

## 1. Verified Data Source Audit & Ground-Truth Defensibility

To strictly comply with academic and engineering guidelines (*"Never fabricate dataset labels, model predictions, accuracy or test results. Do not assume Stanford Cars images are undamaged merely because they depict vehicles. Do not map damage types to severity classes without defensible ground truth"*), we audited publicly available automotive datasets:

| Candidate Dataset | Ground-Truth Labels | Accessibility & License | Analysis & Defensibility | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **`anujms/car-damage-detection`** (Kaggle) | `data1a/01-whole` (intact), `data3a/01-minor`, `data3a/02-moderate`, `data3a/03-severe` | Public Domain / CC0 (~180 MB archive) | Originates from the Gatech insurance assessment pipeline. Both the control whole vehicles and damage severity subsets share identical real-world contexts (parking lots, body shops, driveways). No domain shift. | **APPROVED: Primary Source for all 4 classes** |
| **`prajwalbhamere/car-damage-severity-dataset`** (Kaggle) | `01-minor`, `02-moderate`, `03-severe` | ODbL / Open (~14 MB) | Identical to `data3a` above, but lacks the undamaged class entirely. | **APPROVED: Valid for severity classes only** |
| **Stanford Cars Dataset** | 196 make/model classes (e.g. BMW M3, Audi A4) | CC-BY-NC (Academic) | Images are promotional and studio car photographs scraped from consumer websites. They were **never** inspected or labeled by insurance assessors. Using them introduces artificial covariate shift. | **REJECTED: Excluded to prevent domain mismatch** |
| **CarDD (Car Damage Dataset)** | `dent`, `scratch`, `crack`, `tire_flat`, `glass_shatter` | Academic License | Annotates damage **type**, not severity. A scratch may be negligible or severe; equating types to severities is scientifically indefensible. | **REJECTED: Incompatible label taxonomy** |

### Verified 4-Class Canonical Assembly:
Our automated pipeline (`ml/data_prep.py` and `ml/colab_training_notebook.ipynb`) maps:
1. `data1a/training/01-whole` & `data1a/validation/01-whole` -> **`00_undamaged`**
2. `data3a/training/01-minor` & `data3a/validation/01-minor` -> **`01_minor`**
3. `data3a/training/02-moderate` & `data3a/validation/02-moderate` -> **`02_moderate`**
4. `data3a/training/03-severe` & `data3a/validation/03-severe` -> **`03_severe`**

All files pass PIL structural verification, truncated/corrupt files are rejected, and splits are strictly deterministic (70% Train, 15% Validation, 15% Held-Out Test, Seed 42).

---

## 2. Model Architecture: MobileNetV2 Transfer Learning

In strict adherence to the submitted IEEE paper:
- **Base Backbone:** `tf.keras.applications.MobileNetV2(weights='imagenet', include_top=False, input_shape=(224, 224, 3))`
- **Preprocessing:** `tf.keras.applications.mobilenet_v2.preprocess_input` (scales pixel values to `[-1, 1]`)
- **Data Augmentation:**
  - Random Horizontal Flip
  - Random Rotation (`±15°`)
  - Random Zoom (`±10%`)
  - Subtle brightness & contrast jitter
- **Classification Head:**
  ```python
  x = base_model.output
  x = tf.keras.layers.GlobalAveragePooling2D()(x)
  x = tf.keras.layers.BatchNormalization()(x)
  x = tf.keras.layers.Dropout(0.3)(x)
  x = tf.keras.layers.Dense(128, activation='relu')(x)
  x = tf.keras.layers.Dropout(0.2)(x)
  outputs = tf.keras.layers.Dense(4, activation='softmax')(x)
  ```
- **Loss Function:** `CategoricalCrossentropy(label_smoothing=0.05)`
- **Optimizer:** `Adam(learning_rate=1e-4)` with `ReduceLROnPlateau` and `EarlyStopping`

---

## 3. Evaluation Protocol
The trained model will be evaluated on a held-out test split (20% of dataset). The evaluation script (`ml/evaluate.py`) computes:
1. **Per-class Metrics:** Precision, Recall, F1-Score for each of the 4 classes.
2. **Confusion Matrix:** Normalized across ground-truth rows to identify edge-case confusion (e.g. Minor vs. Moderate).
3. **Macro-Average Accuracy & AUC-ROC:** Multi-class One-vs-Rest ROC curve.

All metrics will be recorded directly from actual execution—no fabricated values.
