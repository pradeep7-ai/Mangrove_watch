# Mangrove Vulnerability Assessment Pipeline — Indian Sundarbans

Implements the 4-step workflow from **Implementation.pdf**, matching the
methodology already described in your **Mangrove_Final_Pjt1.pptx** (slides
12–17): Landsat collection → mangrove mapping (RF) → assessment units →
10-indicator vulnerability scoring (Exposure + Sensitivity − Adaptive
Capacity).

## Why this can't run in this sandbox

This code needs the **Google Earth Engine Python API**, which requires
interactive OAuth against `earthengine.googleapis.com` — that domain isn't
reachable from this container, and there's no way to authenticate here. The
code is written and ready to run, but you'll need to execute it yourself in
Colab or a local Python environment. Everything below tells you exactly how.

## Setup

```bash
pip install -r requirements.txt
earthengine authenticate      # one-time; or in Colab: ee.Authenticate()
```

Then in `config.py`, set:
- `GEE_PROJECT` — your Earth Engine cloud project id
- `TRAINING_POINTS_ASSET` — a GEE FeatureCollection asset of labeled points
  (`class` property: 1 = mangrove, 0 = non-mangrove). You need to create this
  yourself, e.g. digitize ~150–300 points in the GEE Code Editor or QGIS
  against Sentinel-2 true-colour / Google Earth imagery, and upload as an
  asset. This is the one manual step the pipeline can't do for you.

## Run order

```bash
python step1_collect_landsat.py      # sanity-check composites build correctly
python step2_mangrove_mapping.py     # sanity-check RF classification + F1
python step3_assessment_units.py     # writes output/assessment_units.geojson
python run_pipeline.py               # full Steps 1-5, writes output/ CSVs + GeoJSON
```

`run_pipeline.py` is the main entry point — it chains all five steps and
writes:
- `output/indicator_table.csv` — raw values for all 10 indicators per unit
- `output/vulnerability_scores.csv` — normalised E/S/AC scores + final index
- `output/vulnerability_summary.csv` — unit counts per vulnerability class
  (Low/Moderate/High/Very High) — same shape as BasePaper3's Table 3
- `output/vulnerability_map.geojson` — the scored grid, ready for QGIS or a
  `geopandas.plot()` choropleth

## Two things you must do manually before `run_pipeline.py` finishes cleanly

1. **Fragmentation & edge density (indicators 4–5)** need a downloaded
   raster. After Step 2 runs, export the classified image:
   ```python
   task = ee.batch.Export.image.toDrive(
       image=classification_results[2024]["classified"],
       description="mangrove_class_2024",
       folder=config.EXPORT_DRIVE_FOLDER, region=config.AOI,
       scale=30, maxPixels=1e13)
   task.start()
   ```
   Download the GeoTIFF from Drive, then uncomment the
   `step4.local_fragmentation_metrics(...)` lines in `run_pipeline.py`.

2. **Training points** (see Setup above) — without them, `step2` has
   nothing to train the Random Forest on.

## Tuning notes

- `config.YEARS` / `SEASON_START_MONTH`: currently 4 years, December anchor
  (dry season, matches BasePaper3's approach). Add more years for a more
  reliable disturbance/recovery signal (indicator 10).
- `config.GRID_CELL_SIZE_M`: 500 m default. Smaller cells → finer spatial
  resolution but noisier per-unit statistics at 30 m Landsat resolution;
  don't go much below ~200 m (roughly 7×7 Landsat pixels).
- `step5.EXPOSURE_COLS` / `SENSITIVITY_COLS` / `ADAPTIVE_CAPACITY_COLS`:
  the E/S/AC groupings are a starting point based on your slide 16 formula —
  revisit them once you have real output, and consider justifying the
  weighting scheme in your report the way BasePaper2 justifies its Mangrove
  Threat Index (validated by comparing 2010 vs 2020 classification against
  observed loss — you can replicate that validation step directly, since you
  already have multi-year classified output from Step 2).
- Aquaculture detection (indicator 9) is a rough spectral heuristic in GEE.
  For a stronger version, export the water mask and add a rectangularity
  filter locally (fill-ratio of each water blob against its minimum bounding
  rectangle) — real ponds are far more rectangular than tidal creeks.

## File map

| File | Implementation.pdf step |
|---|---|
| `config.py` | shared config (AOI, years, sensors) |
| `utils.py` | cloud mask, reflectance scaling, band harmonisation, indices |
| `step1_collect_landsat.py` | Step 1 |
| `step2_mangrove_mapping.py` | Step 2 |
| `step3_assessment_units.py` | Step 3 |
| `step4_indicator_extraction.py` | Step 4 (all 10 indicators) |
| `step5_vulnerability_scoring.py` | E+S−AC scoring → vulnerability classes |
| `run_pipeline.py` | orchestrates Steps 1–5 end to end |
