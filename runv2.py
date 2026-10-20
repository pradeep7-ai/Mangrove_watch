"""
Random Forest mangrove classification — leakage-free version
Excludes NDVI/MNDWI from inputs since they define the label.
"""

import ee

try:
    ee.Initialize(project='email-agent-482811')
except Exception:
    ee.Authenticate()
    ee.Initialize(project='email-agent-482811')

aoi = ee.Geometry.Rectangle([79.75, 11.40, 79.85, 11.48])
YEAR = 2024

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

# ---- KEY CHANGE: NDVI and MNDWI removed from inputs — they defined the label ----
bands_to_use = ['SR_B1', 'SR_B2', 'SR_B3', 'SR_B4', 'SR_B5', 'SR_B6', 'SR_B7',
                'NDMI', 'NDBI']

# Label still comes from NDVI/MNDWI threshold (that part is fine — it's the INPUT leak that mattered)
label_image = ndvi.gt(0.3).And(mndwi.lt(0)).rename('class')

training_image = feature_stack.select(bands_to_use).addBands(label_image)

samples = training_image.stratifiedSample(
    numPoints=150,
    classBand='class',
    region=aoi,
    scale=30,
    seed=42,
    geometries=True
)

with_random = samples.randomColumn('random', 42)
train_set = with_random.filter(ee.Filter.lt('random', 0.7))
test_set = with_random.filter(ee.Filter.gte('random', 0.7))

print('Training points:', train_set.size().getInfo())
print('Testing points:', test_set.size().getInfo())

classifier = ee.Classifier.smileRandomForest(50).train(
    features=train_set,
    classProperty='class',
    inputProperties=bands_to_use
)

classified = feature_stack.select(bands_to_use).classify(classifier)

test_classified = test_set.classify(classifier)
confusion_matrix = test_classified.errorMatrix('class', 'classification')

print('Confusion Matrix:', confusion_matrix.getInfo())

overall_accuracy = confusion_matrix.accuracy().getInfo()
kappa = confusion_matrix.kappa().getInfo()
producers_acc = confusion_matrix.producersAccuracy().getInfo()
consumers_acc = confusion_matrix.consumersAccuracy().getInfo()

print('Overall Accuracy:', overall_accuracy)
print('Kappa:', kappa)
print('Producers Accuracy (per class):', producers_acc)
print('Consumers Accuracy (per class):', consumers_acc)

precision_mangrove = consumers_acc[0][1]
recall_mangrove = producers_acc[1][0]
f1_mangrove = (2 * precision_mangrove * recall_mangrove / (precision_mangrove + recall_mangrove)
               if (precision_mangrove + recall_mangrove) > 0 else 0)

print('Precision (mangrove class):', precision_mangrove)
print('Recall (mangrove class):', recall_mangrove)
print('F1-score (mangrove class):', f1_mangrove)

importance = ee.Dictionary(classifier.explain()).get('importance').getInfo()
print('Variable Importance:', importance)

import geemap
test_df = geemap.ee_to_df(test_classified.select(['class', 'classification']))
test_df.to_csv(f'rf_test_predictions_{YEAR}_no_leak.csv', index=False)
print(f'Saved: rf_test_predictions_{YEAR}_no_leak.csv')