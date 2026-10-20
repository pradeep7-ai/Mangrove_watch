"""
utils.py
========
Shared helper functions used across every pipeline step.
"""

import ee
import config


# ---------------------------------------------------------------------------
# Step 1 helpers: cloud masking + reflectance scaling
# ---------------------------------------------------------------------------
def mask_landsat_c2_clouds(image: ee.Image) -> ee.Image:
    """Cloud/shadow/cirrus/snow mask using the Collection-2 QA_PIXEL band."""
    qa = image.select("QA_PIXEL")
    # Bits: 1=dilated cloud, 2=cirrus, 3=cloud, 4=cloud shadow, 5=snow
    dilated_cloud = 1 << 1
    cirrus = 1 << 2
    cloud = 1 << 3
    shadow = 1 << 4
    snow = 1 << 5
    mask = (
        qa.bitwiseAnd(dilated_cloud).eq(0)
        .And(qa.bitwiseAnd(cirrus).eq(0))
        .And(qa.bitwiseAnd(cloud).eq(0))
        .And(qa.bitwiseAnd(shadow).eq(0))
        .And(qa.bitwiseAnd(snow).eq(0))
    )
    return image.updateMask(mask)


def scale_c2_sr(image: ee.Image) -> ee.Image:
    """Convert Collection-2 L2 SR DN values to physical reflectance (0-1)."""
    optical = image.select("SR_B.").multiply(0.0000275).add(-0.2)
    return image.addBands(optical, None, True)


def harmonize_bands(image: ee.Image, collection_id: str) -> ee.Image:
    """Rename sensor-specific band names to common roles: blue/green/red/nir/swir1/swir2."""
    band_map = config.BAND_MAP[collection_id]
    src = [band_map[k] for k in ["blue", "green", "red", "nir", "swir1", "swir2"]]
    dst = ["blue", "green", "red", "nir", "swir1", "swir2"]
    return image.select(src, dst).copyProperties(image, image.propertyNames())


# ---------------------------------------------------------------------------
# Step 2 helpers: spectral indices (Step 2 + Step 4, Table in Implementation.pdf)
# ---------------------------------------------------------------------------
def add_indices(image: ee.Image) -> ee.Image:
    """Adds NDVI, NDMI, MNDWI, NDBI bands, per Implementation.pdf Step 2/4."""
    ndvi = image.normalizedDifference(["nir", "red"]).rename("NDVI")
    ndmi = image.normalizedDifference(["nir", "swir1"]).rename("NDMI")
    mndwi = image.normalizedDifference(["green", "swir1"]).rename("MNDWI")
    ndbi = image.normalizedDifference(["swir1", "nir"]).rename("NDBI")
    return image.addBands([ndvi, ndmi, mndwi, ndbi])


# ---------------------------------------------------------------------------
# Grid helper (Step 3): unique ID assignment for a FeatureCollection
# ---------------------------------------------------------------------------
def assign_unit_ids(fc: ee.FeatureCollection, prefix: str = "unit") -> ee.FeatureCollection:
    fc_list = fc.toList(fc.size())
    indices = ee.List.sequence(0, fc.size().subtract(1))

    def _tag(i):
        i = ee.Number(i)
        feat = ee.Feature(fc_list.get(i))
        return feat.set("unit_id", ee.String(prefix).cat("_").cat(i.format("%05d")))

    return ee.FeatureCollection(indices.map(_tag))
