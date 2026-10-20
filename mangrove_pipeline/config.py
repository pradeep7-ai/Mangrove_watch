"""
config.py
=========
Central configuration for the Mangrove Vulnerability Assessment pipeline
(Indian Sundarbans deltaic region), matching Implementation.pdf Steps 1-4.

Edit this file first before running anything else.
"""

import ee

# ---------------------------------------------------------------------------
# 1. STUDY AREA (Indian Sundarbans + surrounding C.D. blocks)
#    Rough bounding box based on the extent used in BasePaper3
#    (Ghosh & Mondal, 2025, Sci Rep 15:44250 — Fig. 1: ~21.5-22.5N, 88.0-89.3E).
#    Replace with a precise shapefile/asset of the C.D. blocks if you have one
#    (e.g. Dept. of Sundarban Affairs boundary) for a tighter, publication-grade AOI.
# ---------------------------------------------------------------------------
AOI = ee.Geometry.Rectangle([88.00, 21.50, 89.30, 22.60])

# ---------------------------------------------------------------------------
# 2. YEARS TO ANALYSE
#    Pick same-season, multi-year snapshots (Step 1). December is used here
#    to mirror BasePaper3 (low cloud, post-monsoon, dry-season canopy).
#    Add/remove years as needed -- more years = better disturbance/recovery
#    detection (Indicator 10) but more GEE processing time.
# ---------------------------------------------------------------------------
YEARS = [2015, 2018, 2021, 2024]
SEASON_START_MONTH = 12  # December
SEASON_END_MONTH = 1     # through early January (wraps into next year)
SEASON_WINDOW_DAYS = 45  # +/- window around the season anchor date

# ---------------------------------------------------------------------------
# 3. SENSOR SELECTION (Landsat Collection 2, Level-2, Surface Reflectance)
#    Landsat 5 TM retired 2013, Landsat 7 has SLC-off gaps post-2003 (avoid
#    if possible), Landsat 8 OLI from 2013, Landsat 9 OLI-2 from 2021.
# ---------------------------------------------------------------------------
def collection_id_for_year(year: int) -> str:
    if year < 2013:
        return "LANDSAT/LT05/C02/T1_L2"       # Landsat 5 TM
    elif year < 2022:
        return "LANDSAT/LC08/C02/T1_L2"       # Landsat 8 OLI
    else:
        return "LANDSAT/LC09/C02/T1_L2"       # Landsat 9 OLI-2

# Band name harmonisation: map each sensor's native bands to common roles.
# Collection 2 L2 SR band names differ slightly between TM/ETM+ and OLI.
BAND_MAP = {
    "LANDSAT/LT05/C02/T1_L2": {
        "blue": "SR_B1", "green": "SR_B2", "red": "SR_B3",
        "nir": "SR_B4", "swir1": "SR_B5", "swir2": "SR_B7",
        "qa_pixel": "QA_PIXEL",
    },
    "LANDSAT/LC08/C02/T1_L2": {
        "blue": "SR_B2", "green": "SR_B3", "red": "SR_B4",
        "nir": "SR_B5", "swir1": "SR_B6", "swir2": "SR_B7",
        "qa_pixel": "QA_PIXEL",
    },
    "LANDSAT/LC09/C02/T1_L2": {
        "blue": "SR_B2", "green": "SR_B3", "red": "SR_B4",
        "nir": "SR_B5", "swir1": "SR_B6", "swir2": "SR_B7",
        "qa_pixel": "QA_PIXEL",
    },
}

# ---------------------------------------------------------------------------
# 4. GRID / ASSESSMENT UNITS (Step 3)
# ---------------------------------------------------------------------------
GRID_CELL_SIZE_M = 500  # 500 m x 500 m patches; tune to your patch sizes

# ---------------------------------------------------------------------------
# 5. THRESHOLDS used across Step 2 / Step 4
# ---------------------------------------------------------------------------
MANGROVE_NDVI_MIN = 0.20      # rough pre-filter before RF classification
MNDWI_WATER_THRESHOLD = 0.0   # MNDWI > 0 => water
NDBI_BUILTUP_THRESHOLD = 0.0  # NDBI > 0 => built-up
DISTURBANCE_DROP_THRESHOLD = 0.10  # YoY NDVI/NDMI drop counted as a disturbance

# ---------------------------------------------------------------------------
# 6. GEE ASSET / EXPORT PATHS  -- EDIT THESE to your own GEE assets/Drive
# ---------------------------------------------------------------------------
GEE_PROJECT = "your-gee-project-id"          # earthengine project id
TRAINING_POINTS_ASSET = "users/yourname/sundarbans_training_points"
EXPORT_DRIVE_FOLDER = "mangrove_vulnerability_sundarbans"
