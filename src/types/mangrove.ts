export type VulnerabilityLevel = 'Low' | 'Moderate' | 'High';

export interface SiteCoordinate {
  id: string;
  name: string;
  lat: number;
  lng: number;
  state: string;
  region: 'East Coast' | 'West Coast' | 'Island';
  description?: string;
}

export interface SiteSummary {
  latest_area_ha: number;
  mean_area_ha: number;
  max_area_ha: number;
  latest_ndvi: number;
  latest_ndmi: number;
  latest_builtup_pct: number;
  vulnerability_level: VulnerabilityLevel;
}

export interface ModelMetrics {
  mae: number;
  rmse: number;
  mape_pct: number;
  r2: number;
  accuracy_pct: number;
}

export interface HistoricalData {
  dates: string[];
  raw_ndvi: (number | null)[];
  ndvi: number[];
  raw_target: (number | null)[];
  clean_target: number[];
  ndmi: number[];
  water_fraction: number[];
  builtup_pct: number[];
}

export interface ForecastData {
  dates: string[];
  values: number[];
  lower_ci: number[];
  upper_ci: number[];
}

export interface SiteData {
  id: string;
  displayName: string;
  coordinates: SiteCoordinate;
  summary: SiteSummary;
  metrics: ModelMetrics;
  metrics_area: ModelMetrics;
  historical: HistoricalData;
  forecast_ndvi: ForecastData;
  forecast: ForecastData; // Mangrove Area forecast
}

export interface AllSitesPayload {
  metadata: {
    forecast_horizon_months: number;
    total_sites: number;
  };
  sites: Record<string, SiteData>;
}

export type ActiveView = 
  | 'home' 
  | 'dashboard' 
  | 'map' 
  | 'timeseries' 
  | 'compare' 
  | 'sitedetail' 
  | 'login';
