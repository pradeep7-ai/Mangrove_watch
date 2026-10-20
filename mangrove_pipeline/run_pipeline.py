"""
run_pipeline.py
================
End-to-end orchestrator: Steps 1 -> 5.

Run this in an environment with `earthengine-api` authenticated
(`earthengine authenticate` once, or in Colab: `ee.Authenticate()`), plus
rasterio/geopandas/scipy installed. See README.md for the full setup.

NOTE ON WHAT RUNS WHERE:
  Steps 1-2 and most of Step 4 run server-side on Earth Engine (no data
  leaves Google's servers until you explicitly export/getInfo).
  Step 3's grid and Step 4's fragmentation/edge-density metrics run locally
  and require you to have exported the classified mangrove rasters from
  Step 2 to Drive/local disk first (see the EXPORT block below).
"""

import ee
import pandas as pd
import geopandas as gpd

import config
import step1_collect_landsat as step1
import step2_mangrove_mapping as step2
import step3_assessment_units as step3
import step4_indicator_extraction as step4
import step5_vulnerability_scoring as step5


def main():
    ee.Initialize(project=config.GEE_PROJECT)

    # ---------------- Step 1: collect same-season composites per year -----
    print("Step 1: collecting Landsat composites...")
    composites = step1.collect_all_years()

    # ---------------- Step 2: classify mangrove / non-mangrove ------------
    print("Step 2: classifying mangrove extent (Random Forest)...")
    classification_results = step2.run_step2(composites)

    # >>> EXPORT the classified images for the earliest and latest year to
    # Drive here if you haven't already, e.g.:
    #   task = ee.batch.Export.image.toDrive(
    #       image=classification_results[config.YEARS[-1]]["classified"],
    #       description="mangrove_class_latest",
    #       folder=config.EXPORT_DRIVE_FOLDER, region=config.AOI,
    #       scale=30, maxPixels=1e13)
    #   task.start()
    # Download the resulting GeoTIFF locally before running Step 4's
    # fragmentation metrics.

    # ---------------- Step 3: build assessment units (grid) ---------------
    print("Step 3: building assessment-unit grid...")
    grid_gdf = step3.build_fishnet_grid()
    grid_fc = step3.to_ee_featurecollection(grid_gdf)

    # ---------------- Step 4: extract indicators ---------------------------
    print("Step 4: extracting indicators...")
    first_year, last_year = config.YEARS[0], config.YEARS[-1]

    # Indicators 1-2 (NDVI/NDMI), per year, for the disturbance/recovery series
    timeseries_frames = []
    for year in config.YEARS:
        stats_fc = step4.extract_ndvi_ndmi(composites[year], grid_fc)
        df = fc_to_df(stats_fc, ["unit_id", "NDVI", "NDMI"])
        df["year"] = year
        timeseries_frames.append(df)
    ndvi_ndmi_timeseries = pd.concat(timeseries_frames, ignore_index=True)

    # Indicator 3: cover change first -> last year
    cover_change_fc = step4.extract_cover_change(
        classification_results[first_year]["classified"],
        classification_results[last_year]["classified"],
        grid_fc,
    )
    cover_change_df = fc_to_df(cover_change_fc, ["unit_id", "cover_change_pct"])

    # Indicators 4-5: fragmentation/edge density -- LOCAL, needs the exported
    # raster path from the EXPORT step above.
    # fragmentation_df = step4.local_fragmentation_metrics(
    #     "path/to/downloaded_mangrove_class_latest.tif", grid_gdf)

    # Indicator 6: shoreline exposure
    shoreline_fc = step4.extract_shoreline_exposure(
        composites[first_year].select("MNDWI"), composites[last_year].select("MNDWI"), grid_fc,
    )
    shoreline_df = fc_to_df(shoreline_fc, ["unit_id", "dist_to_shore_m", "shoreline_retreat"])

    # Indicator 8: built-up pressure (latest year)
    builtup_fc = step4.extract_builtup_pressure(composites[last_year], grid_fc)
    builtup_df = fc_to_df(builtup_fc, ["unit_id", "builtup", "dist_to_builtup_m"])

    # Indicator 9: aquaculture pressure (latest year)
    aqua_fc = step4.extract_aquaculture_pressure(composites[last_year], grid_fc)
    aqua_df = fc_to_df(aqua_fc, ["unit_id", "candidate_pond"])

    # Indicator 10: disturbance + recovery, from the multi-year NDVI series
    disturbance_df = step4.compute_disturbance_and_recovery(ndvi_ndmi_timeseries, value_col="NDVI")
    disturbance_ndmi_df = step4.compute_disturbance_and_recovery(ndvi_ndmi_timeseries, value_col="NDMI")

    # Latest-year NDVI/NDMI snapshot for scoring
    latest_ndvi_ndmi = ndvi_ndmi_timeseries[ndvi_ndmi_timeseries["year"] == last_year][
        ["unit_id", "NDVI", "NDMI"]
    ]

    # ---------------- merge everything on unit_id --------------------------
    indicator_df = latest_ndvi_ndmi
    for other in [cover_change_df, shoreline_df, builtup_df, aqua_df,
                  disturbance_df, disturbance_ndmi_df]:
        indicator_df = indicator_df.merge(other, on="unit_id", how="left")
    # indicator_df = indicator_df.merge(fragmentation_df, on="unit_id", how="left")

    indicator_df.to_csv("output/indicator_table.csv", index=False)
    print(f"Wrote output/indicator_table.csv ({len(indicator_df)} units)")

    # ---------------- Step 5: vulnerability scoring -------------------------
    print("Step 5: computing vulnerability index...")
    scored_df = step5.compute_vulnerability_index(indicator_df)
    scored_df.to_csv("output/vulnerability_scores.csv", index=False)

    summary = step5.summarise(scored_df)
    print(summary)
    summary.to_csv("output/vulnerability_summary.csv", index=False)

    scored_gdf = grid_gdf.merge(scored_df, on="unit_id", how="inner")
    step5.export_vulnerability_map(scored_gdf, "output/vulnerability_map.geojson")

    print("Done.")


def fc_to_df(fc: ee.FeatureCollection, columns: list) -> pd.DataFrame:
    """Pull an ee.FeatureCollection's properties into a local pandas DataFrame."""
    features = fc.select(columns).getInfo()["features"]
    rows = [f["properties"] for f in features]
    return pd.DataFrame(rows)[columns]


if __name__ == "__main__":
    import os
    os.makedirs("output", exist_ok=True)
    main()
