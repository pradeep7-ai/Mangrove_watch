"""
step4_indicator_extraction.py
================================
Implementation.pdf - Step 4: Extract vulnerability indicators (10 indicators,
grouped per your pptx slides 13-14):

  1. NDVI                     -> vegetation greenness
  2. NDMI                     -> canopy moisture / water stress
  3. Mangrove-cover change    -> % gain/loss between years
  4. Fragmentation            -> patch count, mean/largest patch area, connectivity
  5. Edge density             -> total patch-edge length / mangrove area
  6. Shoreline exposure       -> shoreline retreat rate & distance to shoreline
  7. Inundation exposure      -> frequency a pixel is classed as water
  8. Built-up pressure        -> % built-up / distance to built-up land nearby
  9. Aquaculture pressure     -> pond expansion & distance from mangroves
 10. Disturbance & recovery   -> # disturbance years + recovery rate

Indicators 1-3, 6-9 use GEE server-side zonal stats (reduceRegions) over the
Step-3 grid -- fast and scales to the whole AOI.
Indicators 4-5 (fragmentation/edge density) are patch-shape metrics that are
awkward to compute server-side, so they're done locally on an exported
classified raster using scipy/rasterio (see `local_fragmentation_metrics`).
Indicator 10 combines a per-year NDVI/NDMI time series pulled from the
zonal-stats table.
"""

import ee
import numpy as np
import pandas as pd
import config


# ---------------------------------------------------------------------------
# Indicators 1-2: NDVI / NDMI  (mean per unit, most recent year)
# ---------------------------------------------------------------------------
def extract_ndvi_ndmi(composite: ee.Image, grid_fc: ee.FeatureCollection, scale=30):
    stats = composite.select(["NDVI", "NDMI"]).reduceRegions(
        collection=grid_fc, reducer=ee.Reducer.mean(), scale=scale
    )
    return stats  # properties: unit_id, NDVI, NDMI


# ---------------------------------------------------------------------------
# Indicator 3: Mangrove-cover change (%) between two classified years
# ---------------------------------------------------------------------------
def extract_cover_change(classified_t1: ee.Image, classified_t2: ee.Image,
                          grid_fc: ee.FeatureCollection, scale=30):
    """classified_* = 'mangrove_class' band (1=mangrove, 0=non-mangrove) from Step 2."""
    area_img = ee.Image.pixelArea()
    area_t1 = classified_t1.eq(1).multiply(area_img).rename("area_t1")
    area_t2 = classified_t2.eq(1).multiply(area_img).rename("area_t2")
    combined = area_t1.addBands(area_t2)

    stats = combined.reduceRegions(collection=grid_fc, reducer=ee.Reducer.sum(), scale=scale)

    def _pct_change(feat):
        feat = ee.Feature(feat)
        a1 = ee.Number(feat.get("area_t1"))
        a2 = ee.Number(feat.get("area_t2"))
        pct = ee.Algorithms.If(
            a1.gt(0), a2.subtract(a1).divide(a1).multiply(100), 0
        )
        return feat.set("cover_change_pct", pct)

    return stats.map(_pct_change)


# ---------------------------------------------------------------------------
# Indicators 4-5: Fragmentation & Edge density (LOCAL raster processing)
# ---------------------------------------------------------------------------
def local_fragmentation_metrics(mangrove_raster_path: str, grid_gdf, pixel_size_m=30.0):
    """
    Compute fragmentation + edge-density metrics per grid unit from a locally
    exported binary mangrove raster (1=mangrove, 0=other), e.g. exported from
    Step 2 via ee.batch.Export.image.toDrive(classified_image, region=AOI,
    scale=30) and downloaded.

    Requires: rasterio, scipy, geopandas (pip install rasterio scipy geopandas)
    """
    import rasterio
    from rasterio.mask import mask as rio_mask
    from scipy import ndimage

    rows = []
    with rasterio.open(mangrove_raster_path) as src:
        for _, unit in grid_gdf.iterrows():
            try:
                clipped, _ = rio_mask(src, [unit.geometry], crop=True, filled=True, nodata=0)
            except ValueError:
                # geometry doesn't overlap the raster
                rows.append(_empty_fragmentation_row(unit["unit_id"]))
                continue

            band = (clipped[0] == 1).astype(np.uint8)
            if band.sum() == 0:
                rows.append(_empty_fragmentation_row(unit["unit_id"]))
                continue

            labeled, n_patches = ndimage.label(band, structure=np.ones((3, 3)))  # 8-connectivity
            patch_sizes_px = ndimage.sum(band, labeled, index=range(1, n_patches + 1))
            patch_areas_m2 = np.array(patch_sizes_px) * (pixel_size_m ** 2)

            mangrove_area_m2 = band.sum() * (pixel_size_m ** 2)

            # Edge length: count boundary pixel-faces (4-neighbour edges between
            # mangrove and non-mangrove / raster edge), each face = pixel_size_m.
            edges = 0
            edges += np.sum(band[:, :-1] != band[:, 1:])   # vertical boundaries
            edges += np.sum(band[:-1, :] != band[1:, :])   # horizontal boundaries
            edge_length_m = edges * pixel_size_m
            edge_density = edge_length_m / mangrove_area_m2 if mangrove_area_m2 > 0 else 0.0

            rows.append({
                "unit_id": unit["unit_id"],
                "n_patches": int(n_patches),
                "mean_patch_area_m2": float(np.mean(patch_areas_m2)) if n_patches else 0.0,
                "largest_patch_area_m2": float(np.max(patch_areas_m2)) if n_patches else 0.0,
                "connectivity_index": float(n_patches / mangrove_area_m2 * 1e6) if mangrove_area_m2 else 0.0,
                "edge_density_m_per_m2": float(edge_density),
            })

    return pd.DataFrame(rows)


def _empty_fragmentation_row(unit_id):
    return {"unit_id": unit_id, "n_patches": 0, "mean_patch_area_m2": 0.0,
            "largest_patch_area_m2": 0.0, "connectivity_index": 0.0,
            "edge_density_m_per_m2": 0.0}


# ---------------------------------------------------------------------------
# Indicator 6: Shoreline exposure (retreat rate + distance to shoreline)
# ---------------------------------------------------------------------------
def extract_shoreline_exposure(mndwi_t1: ee.Image, mndwi_t2: ee.Image,
                                grid_fc: ee.FeatureCollection, scale=30):
    water_t1 = mndwi_t1.gt(config.MNDWI_WATER_THRESHOLD).rename("water_t1")
    water_t2 = mndwi_t2.gt(config.MNDWI_WATER_THRESHOLD).rename("water_t2")

    # Distance (m) from each pixel to the nearest shoreline (water/land edge).
    shoreline_t2 = water_t2.subtract(water_t2.focal_min(1)).abs()  # crude edge proxy
    distance_to_shore = shoreline_t2.fastDistanceTransform(30).sqrt().multiply(30).rename("dist_to_shore_m")

    retreat = water_t2.subtract(water_t1).rename("shoreline_retreat")  # +1 = newly flooded

    combined = distance_to_shore.addBands(retreat)
    stats = combined.reduceRegions(
        collection=grid_fc,
        reducer=ee.Reducer.mean(),
        scale=scale,
    )
    return stats  # properties: unit_id, dist_to_shore_m, shoreline_retreat


# ---------------------------------------------------------------------------
# Indicator 7: Inundation exposure (frequency classed as water across dates)
# ---------------------------------------------------------------------------
def extract_inundation_frequency(mndwi_series: list, grid_fc: ee.FeatureCollection, scale=30):
    """mndwi_series: list of per-date ee.Image (single MNDWI band) across a year/period."""
    water_masks = [img.gt(config.MNDWI_WATER_THRESHOLD) for img in mndwi_series]
    freq = ee.ImageCollection(water_masks).mean().rename("inundation_frequency")  # 0-1
    stats = freq.reduceRegions(collection=grid_fc, reducer=ee.Reducer.mean(), scale=scale)
    return stats


# ---------------------------------------------------------------------------
# Indicator 8: Built-up pressure (NDBI-based)
# ---------------------------------------------------------------------------
def extract_builtup_pressure(composite: ee.Image, grid_fc: ee.FeatureCollection, scale=30):
    builtup_mask = composite.select("NDBI").gt(config.NDBI_BUILTUP_THRESHOLD).rename("builtup")
    distance_to_builtup = (
        builtup_mask.Not()
        .fastDistanceTransform(50)
        .sqrt()
        .multiply(30)
        .rename("dist_to_builtup_m")
    )
    combined = builtup_mask.addBands(distance_to_builtup)
    stats = combined.reduceRegions(
        collection=grid_fc,
        reducer=ee.Reducer.mean().combine(ee.Reducer.mean(), sharedInputs=False),
        scale=scale,
    )
    return stats  # properties: unit_id, builtup (fraction built-up), dist_to_builtup_m


# ---------------------------------------------------------------------------
# Indicator 9: Aquaculture pressure (regular/rectangular pond detection)
# ---------------------------------------------------------------------------
def extract_aquaculture_pressure(composite: ee.Image, grid_fc: ee.FeatureCollection, scale=30):
    """
    Heuristic pond detector: water (MNDWI>0) AND low NDVI AND NOT tidal
    channel-like. True rectangularity filtering is best done as a local
    post-process (Hu moments / min-bounding-rectangle fill ratio on the
    exported water mask) -- this GEE-side version flags *candidate* aquaculture
    water and should be refined manually or with a shape classifier.
    """
    water = composite.select("MNDWI").gt(config.MNDWI_WATER_THRESHOLD)
    low_veg = composite.select("NDVI").lt(0.1)
    candidate_ponds = water.And(low_veg).rename("candidate_pond")

    stats = candidate_ponds.reduceRegions(
        collection=grid_fc, reducer=ee.Reducer.mean(), scale=scale
    )
    return stats  # properties: unit_id, candidate_pond (fraction of unit area)


# ---------------------------------------------------------------------------
# Indicator 10: Disturbance frequency + recovery rate (from a time series)
# ---------------------------------------------------------------------------
def compute_disturbance_and_recovery(ndvi_ndmi_timeseries: pd.DataFrame,
                                      value_col: str = "NDVI",
                                      years_col: str = "year",
                                      unit_col: str = "unit_id",
                                      threshold: float = None) -> pd.DataFrame:
    """
    `ndvi_ndmi_timeseries` = long-format DataFrame with columns
    [unit_id, year, NDVI, NDMI] built by concatenating extract_ndvi_ndmi()
    results across all years in config.YEARS.

    disturbance = a year where value drops by more than `threshold` vs. the
    prior year in the series (Implementation.pdf: "count years in which the
    index decreases beyond a selected threshold").
    recovery_rate = (VI_recovery - VI_disturbance) / recovery_time, averaged
    across all disturbance events found for that unit.
    """
    threshold = threshold if threshold is not None else config.DISTURBANCE_DROP_THRESHOLD
    out_rows = []
    for unit_id, grp in ndvi_ndmi_timeseries.sort_values(years_col).groupby(unit_col):
        vals = grp[value_col].to_numpy()
        years = grp[years_col].to_numpy()
        diffs = np.diff(vals)

        disturbance_idx = np.where(diffs < -threshold)[0]  # index into `vals` for the drop-FROM year
        n_disturbances = len(disturbance_idx)

        recovery_rates = []
        for idx in disturbance_idx:
            vi_disturbance = vals[idx + 1]  # the post-drop (low) value
            # find the next year where value recovers back to >= pre-drop level
            recovered = np.where(vals[idx + 2:] >= vals[idx])[0]
            if len(recovered) > 0:
                recovery_year_idx = idx + 2 + recovered[0]
                vi_recovery = vals[recovery_year_idx]
                recovery_time = years[recovery_year_idx] - years[idx + 1]
                if recovery_time > 0:
                    recovery_rates.append((vi_recovery - vi_disturbance) / recovery_time)

        out_rows.append({
            "unit_id": unit_id,
            f"n_disturbances_{value_col}": n_disturbances,
            f"mean_recovery_rate_{value_col}": float(np.mean(recovery_rates)) if recovery_rates else 0.0,
        })

    return pd.DataFrame(out_rows)


if __name__ == "__main__":
    print("Import this module's functions from run_pipeline.py after Steps 1-3.")
