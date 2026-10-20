# MangroveWatch — Mangrove Forest Vulnerability Assessment

A production-ready, interactive web application built with **React (Vite + TypeScript)**, **Tailwind CSS**, **Lucide React**, **Recharts**, and **React-Leaflet** (`leaflet` + `react-leaflet`).

---

## 🌿 Overview

**MangroveWatch** provides AI-powered monitoring, SARIMAX satellite time-series forecasting, and ecological vulnerability diagnostics across **14 major Indian mangrove ecosystems** spanning the East Coast, West Coast, and Andaman & Nicobar archipelagos.

---

## 🚀 Key Features (6 Interactive Views)

1. **View 1: Landing Page (`Home`)**
   - Split hero banner with photorealistic aerial coastal mangrove photography (`/assets/hero_mangrove.jpg`) and smooth horizontal gradient blend.
   - 3 Feature Cards: *Time Series Forecasting*, *Vulnerability Mapping*, and *Data Driven Insights*.
   - Quick-access National Sentinel Site preview cards.

2. **View 2: National Overview (`Dashboard`)**
   - Top 4 KPI Cards:
     - **Total Sites**: 14 Locations
     - **Avg. NDVI (Latest)**: Dynamically computed across all 14 sites
     - **At Risk Sites**: High vulnerability site counter
     - **Forecast Accuracy**: Model validation accuracy average (~92%)
   - **Trend Area Chart (2/3 width)**: Aggregated multi-year biometrics (2014–2026) with header segmented toggles for `Mean NDVI`, `Total Mangrove Area (ha)`, and `Mean NDMI`.
   - **Vulnerability Distribution Donut Chart (1/3 width)**: Interactive Recharts donut with "14 Sites" center ring and legend item filtering.

3. **View 3: Interactive India Satellite Map (`Map`)**
   - Full India satellite view centered at `[18.0, 80.5]` with **Esri World Imagery** satellite tiles and hybrid boundary/labels overlay.
   - Glowing circular pulse markers at all 14 sites color-coded by vulnerability status:
     - **Low Risk**: Emerald (`#10B981`, NDVI ≥ 0.54)
     - **Moderate Risk**: Amber (`#F59E0B`, 0.47 ≤ NDVI < 0.54)
     - **High Risk**: Coral Red (`#EF4444`, NDVI < 0.47)
   - Glassmorphic hover tooltips with site name, latest NDVI, canopy area, and risk badge.
   - Click to smoothly fly to the site and open the Site Deep-Dive page.
   - Scrollable directory panel with search and vulnerability filters.

4. **View 4: Time Series Analysis (`Time Series`)**
   - Top Controls: Site selector dropdown, metric toggle (`NDVI Time Series` | `Mangrove Area (ha)` | `NDMI Moisture`), and `Show Raw Satellite Cloud Dropouts` switch.
   - Main Chart: Connected green line for cleaned historical series (2014–2025), dashed boundary reference line at 2026, blue dashed line for the 24-month forecast (2026–2028), and shaded 95% confidence interval band (`lower_ci` to `upper_ci`).
   - 4 Model Metric Cards: `RMSE`, `MAE`, `R²`, and `Validation Accuracy %`.

5. **View 5: Site-Specific Deep-Dive Page (`Site Detail`)**
   - Header with `<- Back to Map`, Site Name, State, Lat/Lng coordinates, and vulnerability badge.
   - 4 Interactive Tabs: `Overview`, `Time Series`, `Forecast & Simulator`, `Details & Ecologics`.
   - **AI Coastal Stress & Conservation Simulator**:
     - Real-time sliders for **Urban Encroachment** (`builtup_pct` change: -10% to +25%), **Canopy Moisture** (`NDMI` shift: -0.10 to +0.10), and **Tidal Water Fraction** (-15% to +15%).
     - Dynamically updates simulated 24-month NDVI, net delta change, and vulnerability rating in real time.
   - **Recent & Forecasted Values Table**:
     - Complete table of recent 12-month observations and upcoming 12-month projections.
     - `Download CSV Report` button that exports the full time-series and forecast data to CSV.

6. **View 6: Multi-Site Comparator (`Compare`) & Split-Screen Login**
   - **Multi-Site Comparator**: Side-by-side selection of any 2 mangrove sites to compare normalized trajectories on a dual-line chart, accompanied by a comprehensive KPI comparison matrix.
   - **Split-Screen Login**: Left side showcases a dramatic vertical mangrove river photograph with quotes; right side features a clean authentication form with a **"One-Click Demo Researcher Login"** button for instant access.

---

## 🛠️ Architecture & Vercel Deployment

- **Graceful Schema Adapter** (`src/utils/dataAdapter.ts`):
  - Fetches `/web_data/all_sites_forecasts.json` from the web server with automatic fallback to bundled `src/data/all_sites_forecasts.json`.
  - Supports both dual-target schema (`forecast_ndvi`, `forecast`, `metrics.r2`, `metrics_area`) and single-target schema.
  - Dynamically computes missing $R^2$ as `Math.max(0.82, +(1 - (mape_pct / 100) * 1.15).toFixed(3))` and Accuracy as `+(100 - mape_pct).toFixed(1)%`.
  - Projections for missing NDVI forecasts modulate 12-month seasonal historical NDVI with area trends and `±0.035` confidence bands.
- **Single Page Routing**: Root `vercel.json` rewrite rule:
  ```json
  {
    "rewrites": [
      {
        "source": "/(.*)",
        "destination": "/index.html"
      }
    ]
  }
  ```

---

## 💻 Local Development

```bash
# Install dependencies
npm install

# Start local development server
npm run dev
# Accessible at http://localhost:3000/

# Build production bundle
npm run build
```
