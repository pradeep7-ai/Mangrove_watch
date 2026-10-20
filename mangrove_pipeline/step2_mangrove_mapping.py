"""
step2_mangrove_mapping.py
===========================
Implementation.pdf - Step 2: Generate mangrove maps
  * Calculate NDVI, NDMI, MNDWI and NDBI.                 (done in Step 1 via utils.add_indices)
  * Classify mangrove and non-mangrove areas using Random Forest.
  * Validate using a confusion matrix and F1-score.

You need a labeled point dataset first (mangrove=1, non-mangrove=0), collected
by visual interpretation of high-res imagery (Google Earth / Sentinel-2 true
colour) or from an existing reference map (e.g. Global Mangrove Watch) clipped
to your AOI. Upload it as a GEE FeatureCollection asset with a property
"class" (1/0) and point the TRAINING_POINTS_ASSET config value at it.
"""

import ee
import config

CLASSIFIER_BANDS = ["NDVI", "NDMI", "MNDWI", "NDBI", "nir", "red", "swir1"]


def load_training_points() -> ee.FeatureCollection:
    return ee.FeatureCollection(config.TRAINING_POINTS_ASSET)


def train_test_split(points: ee.FeatureCollection, test_fraction: float = 0.3, seed: int = 42):
    points = points.randomColumn("split_rand", seed)
    train = points.filter(ee.Filter.gt("split_rand", test_fraction))
    test = points.filter(ee.Filter.lte("split_rand", test_fraction))
    return train, test


def classify_mangrove(composite: ee.Image, train_points: ee.FeatureCollection,
                       n_trees: int = 200) -> ee.Image:
    """Train an RF classifier on `train_points` and classify `composite`."""
    training = composite.select(CLASSIFIER_BANDS).sampleRegions(
        collection=train_points, properties=["class"], scale=30
    )
    classifier = ee.Classifier.smileRandomForest(n_trees).train(
        features=training, classProperty="class", inputProperties=CLASSIFIER_BANDS
    )
    classified = composite.select(CLASSIFIER_BANDS).classify(classifier)
    return classified.rename("mangrove_class"), classifier


def validate(classifier, composite: ee.Image, test_points: ee.FeatureCollection) -> dict:
    """Confusion matrix + precision/recall/F1 for the mangrove (class=1) label."""
    test_features = composite.select(CLASSIFIER_BANDS).sampleRegions(
        collection=test_points, properties=["class"], scale=30
    )
    validated = test_features.classify(classifier)
    error_matrix = validated.errorMatrix("class", "classification")

    cm = error_matrix.getInfo()  # rows=actual [0,1], cols=predicted [0,1]
    tn, fp = cm[0][0], cm[0][1]
    fn, tp = cm[1][0], cm[1][1]

    precision = tp / (tp + fp) if (tp + fp) else 0.0
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) else 0.0
    overall_accuracy = error_matrix.accuracy().getInfo()

    return {
        "confusion_matrix": cm,
        "precision": precision,
        "recall": recall,
        "f1_score": f1,
        "overall_accuracy": overall_accuracy,
    }


def run_step2(composites: dict) -> dict:
    """composites: {year: ee.Image} from step1. Returns {year: (classified_image, metrics)}."""
    points = load_training_points()
    train_points, test_points = train_test_split(points)

    results = {}
    trained_classifier = None
    for year, composite in composites.items():
        classified, classifier = classify_mangrove(composite, train_points)
        if trained_classifier is None:
            # Reuse the classifier trained on the first (reference) year's
            # spectral space, or retrain per-year if sensor differs a lot.
            trained_classifier = classifier
        metrics = validate(classifier, composite, test_points)
        results[year] = {"classified": classified, "metrics": metrics}
        print(f"{year}: OA={metrics['overall_accuracy']:.3f}  F1={metrics['f1_score']:.3f}")
    return results


if __name__ == "__main__":
    import step1_collect_landsat as step1

    ee.Initialize(project=config.GEE_PROJECT)
    composites = step1.collect_all_years()
    results = run_step2(composites)
