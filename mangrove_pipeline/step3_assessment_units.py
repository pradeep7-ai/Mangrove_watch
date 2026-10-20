"""
step3_assessment_units.py
============================
Implementation.pdf - Step 3: Create assessment units
  * Divide the study region into grids or mangrove patches.
  * Assign a unique ID to each unit.

Grid is built locally with geopandas/shapely (fast, no GEE quota use) then
optionally pushed to Earth Engine as a FeatureCollection for zonal-statistics
extraction in Step 4.
"""

import geopandas as gpd
from shapely.geometry import box


def build_fishnet_grid(bounds=(88.00, 21.50, 89.30, 22.60), cell_size_deg=0.005) -> gpd.GeoDataFrame:
    """
    Build a regular grid over `bounds` = (minx, miny, maxx, maxy) in degrees.
    cell_size_deg ~0.005 deg is roughly 500 m at this latitude -- adjust to
    match config.GRID_CELL_SIZE_M, or reproject to a metric CRS (EPSG:32645,
    UTM zone 45N for the Sundarbans) for exact metric cell sizes.
    """
    minx, miny, maxx, maxy = bounds
    cells = []
    x = minx
    while x < maxx:
        y = miny
        while y < maxy:
            cells.append(box(x, y, x + cell_size_deg, y + cell_size_deg))
            y += cell_size_deg
        x += cell_size_deg

    grid = gpd.GeoDataFrame({"geometry": cells}, crs="EPSG:4326")
    grid["unit_id"] = [f"unit_{i:05d}" for i in range(len(grid))]
    return grid


def clip_grid_to_mangrove_extent(grid: gpd.GeoDataFrame, mangrove_mask_path: str) -> gpd.GeoDataFrame:
    """
    Optional refinement: keep only grid cells that intersect the mangrove
    extent exported from Step 2 (see step4's EXPORT note), so Step 4 doesn't
    waste time on open water / inland cells.
    `mangrove_mask_path` = path to a mangrove-extent polygon (GeoJSON/shp)
    exported from GEE (Image.reduceToVectors on the classified mangrove band).
    """
    mangrove = gpd.read_file(mangrove_mask_path).to_crs(grid.crs)
    mangrove_union = mangrove.union_all() if hasattr(mangrove, "union_all") else mangrove.unary_union
    return grid[grid.intersects(mangrove_union)].reset_index(drop=True)


def to_ee_featurecollection(grid: gpd.GeoDataFrame):
    """Convert to an ee.FeatureCollection for use in Step 4's reduceRegions calls."""
    import ee
    import json

    geojson = json.loads(grid.to_json())
    return ee.FeatureCollection(geojson)


if __name__ == "__main__":
    minx, miny, maxx, maxy = 88.00, 21.50, 89.30, 22.60
    grid = build_fishnet_grid(bounds=(minx, miny, maxx, maxy))
    print(f"Built {len(grid)} assessment units.")
    grid.to_file("/home/claude/mangrove_pipeline/output/assessment_units.geojson", driver="GeoJSON")
