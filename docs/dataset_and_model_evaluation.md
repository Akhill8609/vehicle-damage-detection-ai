# Vehicle Damage Datasets, Architecture & Model Evaluation Strategy

## 1. Dataset Investigation & Suitability Analysis

To strictly satisfy the engineering rule: *"Never fabricate dataset labels, model predictions, accuracy or test results. Never silently map damage types to damage-severity labels."*, we conducted an audit of publicly available automotive damage datasets:

| Dataset | Sample Size | Ground Truth Labels | Strengths | Limitations | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Kaggle Car Damage Severity Dataset** (Gatech/Eugenec pipeline) | ~1,150 images | `01-minor`, `02-moderate`, `03-severe` | Real-world insurance claims, high visual variety | Lacks clean negative class (`undamaged`) | **Primary Severity Source (Classes 1, 2, 3)** |
| **Kaggle Car Damage Detection (Stage 1 Whole)** | ~1,840 images | `00-whole`, `01-damage` | Clear binary ground truth for undamaged vehicles | Binary only | **Primary Undamaged Source (Class 0)** |
| **Stanford Cars Dataset** | 16,185 images | 196 car classes (all undamaged, clean) | Pristine high-resolution photography, open academic license | Zero damage examples | **Ideal Benchmark for Negative (Undamaged) Class** |
| **CarDD (Car Damage Dataset)** | 4,000 images | `dent`, `scratch`, `crack`, `tire_flat`, `glass_shatter` | Pixel-level masks & bounding boxes | Annotated by damage *type*, **not** severity level | **Unsuitable for direct severity training** without arbitrary heuristic mapping |

### Recommended Composite Dataset Structure:
We synthesize a genuine, non-fabricated 4-class dataset using real images:
```text
dataset/
├── train/
│   ├── 00_undamaged/  (Source: Stage 1 Whole / Stanford Cars)
│   ├── 01_minor/      (Source: Car Damage Severity - minor)
│   ├── 02_moderate/   (Source: Car Damage Severity - moderate)
│   └── 03_severe/     (Source: Car Damage Severity - severe)
└── val/
    ├── 00_undamaged/
    ├── 01_minor/
    ├── 02_moderate/
    └── 03_severe/
```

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
