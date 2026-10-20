"""
Random Forest mangrove classification + accuracy assessment
Run in VS Code (Python). Requires a Google Earth Engine account
and a registered GEE Cloud Project.
"""

import ee

# ---- 0. Authenticate & initialize ----
try:
    ee.Initialize(project='email-agent-482811')  # <-- replace with your GEE project ID
except Exception:
    ee.Authenticate()  # opens a browser the first time only
    ee.Initialize(project='email-agent-482811')

# ---- 1. Define AOI and year ----
aoi = ee.Geometry.Rectangle([79.75, 11.40, 79.85, 11.48])  # Pichavaram — change as needed
YEAR = 2024

# ---- 2. Build Landsat composite ----
col = (ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
       .filterBounds(aoi)
       .filterDate(f'{YEAR}-01-01', f'{YEAR}-03-31')
       .filter(ee.Filter.lt('CLOUD_COVER', 30)))

image = col.median().clip(aoi)
optical = image.select('SR_B.').multiply(0.0000275).add(-0.2)

ndvi  = optical.normalizedDifference(['SR_B5', 'SR_B4']).rename('NDVI')
ndmi  = optical.normalizedDifference(['SR_B5', 'SR_B6']).rename('NDMI')
mndwi = optical.normalizedDifference(['SR_B3', 'SR_B6']).rename('MNDWI')
ndbi  = optical.normalizedDifference(['SR_B6', 'SR_B5']).rename('NDBI')

feature_stack = optical.addBands([ndvi, ndmi, mndwi, ndbi])
bands_to_use = ['SR_B2', 'SR_B3', 'SR_B4', 'SR_B5', 'SR_B6', 'SR_B7',
                'NDVI', 'NDMI', 'MNDWI', 'NDBI']

# ---- 3. Pseudo-labels (no field ground-truth yet — same threshold rule as before) ----
label_image = ndvi.gt(0.3).And(mndwi.lt(0)).rename('class')

training_image = feature_stack.select(bands_to_use).addBands(label_image)

# ---- 4. Stratified sample: 150 points per class ----
samples = training_image.stratifiedSample(
    numPoints=150,
    classBand='class',
    region=aoi,
    scale=30,
    seed=42,
    geometries=True
)

# ---- 5. Train/test split (70/30) ----
with_random = samples.randomColumn('random', 42)
train_set = with_random.filter(ee.Filter.lt('random', 0.7))
test_set = with_random.filter(ee.Filter.gte('random', 0.7))

print('Training points:', train_set.size().getInfo())
print('Testing points:', test_set.size().getInfo())

# ---- 6. Train Random Forest ----
classifier = ee.Classifier.smileRandomForest(50).train(
    features=train_set,
    classProperty='class',
    inputProperties=bands_to_use
)

# ---- 7. Classify the full image ----
classified = feature_stack.select(bands_to_use).classify(classifier)

# ---- 8. Accuracy assessment on held-out test set ----
test_classified = test_set.classify(classifier)
confusion_matrix = test_classified.errorMatrix('class', 'classification')

print('Confusion Matrix:')
print(confusion_matrix.getInfo())

overall_accuracy = confusion_matrix.accuracy().getInfo()
kappa = confusion_matrix.kappa().getInfo()
producers_acc = confusion_matrix.producersAccuracy().getInfo()
consumers_acc = confusion_matrix.consumersAccuracy().getInfo()

print('Overall Accuracy:', overall_accuracy)
print('Kappa:', kappa)
print('Producers Accuracy (per class):', producers_acc)
print('Consumers Accuracy (per class):', consumers_acc)

# ---- 9. F1-score for the mangrove class (index 1) ----
precision_mangrove = consumers_acc[0][1]
recall_mangrove = producers_acc[1][0]

if (precision_mangrove + recall_mangrove) > 0:
    f1_mangrove = 2 * precision_mangrove * recall_mangrove / (precision_mangrove + recall_mangrove)
else:
    f1_mangrove = 0

print('Precision (mangrove class):', precision_mangrove)
print('Recall (mangrove class):', recall_mangrove)
print('F1-score (mangrove class):', f1_mangrove)

# ---- 10. Variable importance ----
importance = ee.Dictionary(classifier.explain()).get('importance').getInfo()
print('Variable Importance:', importance)

# ---- 11. Save test predictions locally as CSV (no need to route through Drive) ----
import geemap

test_df = geemap.ee_to_df(test_classified.select(['class', 'classification']))
test_df.to_csv('rf_test_predictions_{}.csv'.format(YEAR), index=False)
print('Saved: rf_test_predictions_{}.csv'.format(YEAR))

#---- 12. Optional: visualize with geemap (interactive map in a Jupyter/VS Code notebook cell) ----
Map = geemap.Map()
Map.centerObject(aoi, 12)
Map.addLayer(classified, {'min': 0, 'max': 1, 'palette': ['white', 'darkgreen']}, 'RF Classified Mangrove')
Map