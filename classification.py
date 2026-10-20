import os
import glob
import json
import joblib
import numpy as np
import pandas as pd
import rasterio

from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report
)

import matplotlib.pyplot as plt


# ============================================================
# 1. CONFIGURATION
# ============================================================

MANGROVE_DIR = "data/mangrove"
NON_MANGROVE_DIR = "data/non_mangrove"

OUTPUT_DIR = "output"

MODEL_PATH = os.path.join(
    OUTPUT_DIR,
    "random_forest_mangrove_model.joblib"
)

RANDOM_STATE = 42

# Maximum number of pixels taken from each TIFF.
# Increase this if your computer has enough RAM.
MAX_PIXELS_PER_IMAGE = 50000

# Number of Random Forest trees
N_ESTIMATORS = 300


# ============================================================
# 2. CREATE OUTPUT DIRECTORY
# ============================================================

os.makedirs(OUTPUT_DIR, exist_ok=True)


# ============================================================
# 3. FIND TIFF FILES
# ============================================================

mangrove_files = (
    glob.glob(os.path.join(MANGROVE_DIR, "*.tif")) +
    glob.glob(os.path.join(MANGROVE_DIR, "*.tiff"))
)

non_mangrove_files = (
    glob.glob(os.path.join(NON_MANGROVE_DIR, "*.tif")) +
    glob.glob(os.path.join(NON_MANGROVE_DIR, "*.tiff"))
)


print("=" * 70)
print("RANDOM FOREST MANGROVE CLASSIFICATION")
print("=" * 70)

print(f"\nMangrove TIFF files     : {len(mangrove_files)}")
print(f"Non-mangrove TIFF files : {len(non_mangrove_files)}")


if len(mangrove_files) == 0:
    raise FileNotFoundError(
        f"No TIFF files found in {MANGROVE_DIR}"
    )

if len(non_mangrove_files) == 0:
    raise FileNotFoundError(
        f"No TIFF files found in {NON_MANGROVE_DIR}"
    )


# ============================================================
# 4. FUNCTION TO EXTRACT PIXELS FROM TIFF
# ============================================================

def extract_pixels(file_list, class_label):
    """
    Reads TIFF files and converts valid pixels into samples.

    Each pixel becomes one training sample.

    class_label:
        1 = Mangrove
        0 = Non-mangrove
    """

    all_samples = []

    for file in file_list:

        print(f"\nReading: {file}")

        with rasterio.open(file) as src:

            image = src.read().astype(np.float32)

            # Shape:
            # (bands, height, width)

            bands, height, width = image.shape

            print(f"  Bands  : {bands}")
            print(f"  Size   : {height} x {width}")

            # Convert:
            # (bands, height, width)
            #
            # to:
            # (pixels, bands)

            pixels = image.reshape(
                bands,
                height * width
            ).T

            # Remove NaN and infinite values

            valid_mask = np.all(
                np.isfinite(pixels),
                axis=1
            )

            pixels = pixels[valid_mask]

            print(f"  Valid pixels: {len(pixels):,}")

            # Randomly sample pixels if there are too many

            if len(pixels) > MAX_PIXELS_PER_IMAGE:

                rng = np.random.default_rng(
                    RANDOM_STATE
                )

                selected = rng.choice(
                    len(pixels),
                    MAX_PIXELS_PER_IMAGE,
                    replace=False
                )

                pixels = pixels[selected]

                print(
                    f"  Sampled pixels: "
                    f"{len(pixels):,}"
                )

            # Add samples

            all_samples.append(pixels)

    if len(all_samples) == 0:
        return np.empty((0, 0))

    return np.vstack(all_samples)


# ============================================================
# 5. EXTRACT MANGROVE PIXELS
# ============================================================

print("\n" + "=" * 70)
print("EXTRACTING MANGROVE PIXELS")
print("=" * 70)

X_mangrove = extract_pixels(
    mangrove_files,
    class_label=1
)

print(
    f"\nTotal mangrove samples: "
    f"{len(X_mangrove):,}"
)


# ============================================================
# 6. EXTRACT NON-MANGROVE PIXELS
# ============================================================

print("\n" + "=" * 70)
print("EXTRACTING NON-MANGROVE PIXELS")
print("=" * 70)

X_non_mangrove = extract_pixels(
    non_mangrove_files,
    class_label=0
)

print(
    f"\nTotal non-mangrove samples: "
    f"{len(X_non_mangrove):,}"
)


# ============================================================
# 7. CHECK BAND COMPATIBILITY
# ============================================================

if X_mangrove.shape[1] != X_non_mangrove.shape[1]:

    raise ValueError(
        "Mangrove and non-mangrove TIFF files "
        "do not have the same number of bands."
    )


n_bands = X_mangrove.shape[1]


# ============================================================
# 8. CREATE LABELS
# ============================================================

y_mangrove = np.ones(
    len(X_mangrove),
    dtype=np.uint8
)

y_non_mangrove = np.zeros(
    len(X_non_mangrove),
    dtype=np.uint8
)


# ============================================================
# 9. COMBINE DATA
# ============================================================

X = np.vstack([
    X_mangrove,
    X_non_mangrove
])

y = np.concatenate([
    y_mangrove,
    y_non_mangrove
])


print("\n" + "=" * 70)
print("DATASET SUMMARY")
print("=" * 70)

print(f"Total samples : {len(X):,}")
print(f"Number bands  : {n_bands}")
print(f"Mangrove      : {np.sum(y == 1):,}")
print(f"Non-mangrove  : {np.sum(y == 0):,}")


# ============================================================
# 10. TRAIN / TEST SPLIT
# ============================================================

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=RANDOM_STATE,
    stratify=y
)


print("\nTraining samples:", len(X_train))
print("Testing samples :", len(X_test))


# ============================================================
# 11. CREATE RANDOM FOREST MODEL
# ============================================================

print("\n" + "=" * 70)
print("TRAINING RANDOM FOREST")
print("=" * 70)

model = RandomForestClassifier(
    n_estimators=N_ESTIMATORS,
    max_depth=None,
    min_samples_split=2,
    min_samples_leaf=1,
    max_features="sqrt",
    bootstrap=True,
    class_weight="balanced",
    random_state=RANDOM_STATE,
    n_jobs=-1
)


# ============================================================
# 12. TRAIN MODEL
# ============================================================

model.fit(
    X_train,
    y_train
)

print("\nModel training completed.")


# ============================================================
# 13. PREDICTION
# ============================================================

y_pred = model.predict(X_test)


# ============================================================
# 14. CALCULATE METRICS
# ============================================================

accuracy = accuracy_score(
    y_test,
    y_pred
)

precision = precision_score(
    y_test,
    y_pred,
    zero_division=0
)

recall = recall_score(
    y_test,
    y_pred,
    zero_division=0
)

f1 = f1_score(
    y_test,
    y_pred,
    zero_division=0
)

cm = confusion_matrix(
    y_test,
    y_pred
)

report = classification_report(
    y_test,
    y_pred,
    target_names=[
        "Non-Mangrove",
        "Mangrove"
    ],
    zero_division=0
)


# ============================================================
# 15. PRINT RESULTS
# ============================================================

print("\n" + "=" * 70)
print("MODEL PERFORMANCE")
print("=" * 70)

print(f"\nAccuracy  : {accuracy:.4f}")
print(f"Precision : {precision:.4f}")
print(f"Recall    : {recall:.4f}")
print(f"F1 Score  : {f1:.4f}")

print("\nClassification Report:")
print(report)

print("\nConfusion Matrix:")
print(cm)


# ============================================================
# 16. SAVE MODEL
# ============================================================

joblib.dump(
    model,
    MODEL_PATH
)

print(
    f"\nModel saved to:\n{MODEL_PATH}"
)


# ============================================================
# 17. SAVE MODEL DETAILS
# ============================================================

model_details = {

    "model": "Random Forest Classifier",

    "task": "Binary Mangrove Classification",

    "classes": {
        "0": "Non-Mangrove",
        "1": "Mangrove"
    },

    "number_of_trees": N_ESTIMATORS,

    "number_of_features": n_bands,

    "training_samples": int(len(X_train)),

    "testing_samples": int(len(X_test)),

    "total_samples": int(len(X)),

    "mangrove_samples": int(np.sum(y == 1)),

    "non_mangrove_samples": int(np.sum(y == 0)),

    "test_size": 0.20,

    "random_state": RANDOM_STATE,

    "accuracy": float(accuracy),

    "precision": float(precision),

    "recall": float(recall),

    "f1_score": float(f1),

    "confusion_matrix": cm.tolist(),

    "feature_importance": (
        model.feature_importances_.tolist()
    )
}


with open(
    os.path.join(
        OUTPUT_DIR,
        "model_details.json"
    ),
    "w"
) as f:

    json.dump(
        model_details,
        f,
        indent=4
    )


# ============================================================
# 18. SAVE CLASSIFICATION REPORT
# ============================================================

with open(
    os.path.join(
        OUTPUT_DIR,
        "classification_report.txt"
    ),
    "w"
) as f:

    f.write(
        "RANDOM FOREST MANGROVE CLASSIFICATION\n"
    )

    f.write("=" * 60 + "\n\n")

    f.write(
        f"Accuracy  : {accuracy:.4f}\n"
    )

    f.write(
        f"Precision : {precision:.4f}\n"
    )

    f.write(
        f"Recall    : {recall:.4f}\n"
    )

    f.write(
        f"F1 Score  : {f1:.4f}\n\n"
    )

    f.write(
        "Confusion Matrix:\n"
    )

    f.write(
        str(cm)
    )

    f.write(
        "\n\nClassification Report:\n"
    )

    f.write(report)


# ============================================================
# 19. SAVE CONFUSION MATRIX
# ============================================================

cm_df = pd.DataFrame(
    cm,
    index=[
        "Actual_NonMangrove",
        "Actual_Mangrove"
    ],
    columns=[
        "Predicted_NonMangrove",
        "Predicted_Mangrove"
    ]
)

cm_df.to_csv(
    os.path.join(
        OUTPUT_DIR,
        "confusion_matrix.csv"
    )
)


# ============================================================
# 20. FEATURE IMPORTANCE
# ============================================================

feature_names = [
    f"Band_{i + 1}"
    for i in range(n_bands)
]

importance_df = pd.DataFrame({

    "Feature": feature_names,

    "Importance":
        model.feature_importances_

}).sort_values(
    "Importance",
    ascending=False
)


importance_df.to_csv(
    os.path.join(
        OUTPUT_DIR,
        "feature_importance.csv"
    ),
    index=False
)


# ============================================================
# 21. FEATURE IMPORTANCE GRAPH
# ============================================================

plt.figure(
    figsize=(10, 6)
)

plt.bar(
    importance_df["Feature"],
    importance_df["Importance"]
)

plt.xlabel("Spectral Band")

plt.ylabel(
    "Importance"
)

plt.title(
    "Random Forest Feature Importance"
)

plt.xticks(
    rotation=45
)

plt.tight_layout()

plt.savefig(
    os.path.join(
        OUTPUT_DIR,
        "feature_importance.png"
    ),
    dpi=300
)

plt.close()


# ============================================================
# 22. FINAL SUMMARY
# ============================================================

print("\n" + "=" * 70)
print("FILES SAVED")
print("=" * 70)

print(
    "\n1. random_forest_mangrove_model.joblib"
)

print(
    "2. model_details.json"
)

print(
    "3. classification_report.txt"
)

print(
    "4. confusion_matrix.csv"
)

print(
    "5. feature_importance.csv"
)

print(
    "6. feature_importance.png"
)

print("\nClassification completed successfully.")