"""
step1_collect_landsat.py
=========================
Implementation.pdf - Step 1: Collect Landsat images
  * Select images from the same season for multiple years.
  * Apply cloud masking, reflectance correction, clipping and image alignment.

Output: dict {year: ee.Image}  -- one cloud-free, same-season, AOI-clipped,
reflectance-corrected composite per year, with harmonised band names.
"""

import ee
import config
import utils


def get_season_composite(year: int, aoi: ee.Geometry) -> ee.Image:
    """Build a same-season, cloud-masked, reflectance-corrected composite for one year."""
    collection_id = config.collection_id_for_year(year)

    start = ee.Date.fromYMD(year, config.SEASON_START_MONTH, 1)
    end = start.advance(config.SEASON_WINDOW_DAYS, "day")

    col = (
        ee.ImageCollection(collection_id)
        .filterBounds(aoi)
        .filterDate(start, end)
        .filter(ee.Filter.lt("CLOUD_COVER", 40))
        .map(utils.mask_landsat_c2_clouds)
        .map(utils.scale_c2_sr)
        .map(lambda img: utils.harmonize_bands(img, collection_id))
    )

    count = col.size().getInfo()
    if count == 0:
        raise RuntimeError(
            f"No cloud-filtered scenes found for {year} in the configured season "
            f"window. Widen SEASON_WINDOW_DAYS or relax the CLOUD_COVER filter."
        )

    # Median composite = image alignment/mosaicking across same-season passes,
    # further reduces residual cloud/noise.
    composite = col.median().clip(aoi)
    composite = utils.add_indices(composite)
    return composite.set({"year": year, "n_scenes": count, "collection_id": collection_id})


def collect_all_years(years=None, aoi=None) -> dict:
    years = years or config.YEARS
    aoi = aoi or config.AOI
    return {y: get_season_composite(y, aoi) for y in years}


if __name__ == "__main__":
    # Example usage (requires: ee.Initialize(project=config.GEE_PROJECT))
    ee.Initialize(project=config.GEE_PROJECT)
    composites = collect_all_years()
    for year, img in composites.items():
        info = img.getInfo()
        print(f"{year}: bands={[b['id'] for b in info['bands']]}")
