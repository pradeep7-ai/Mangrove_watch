import { SiteData } from '../types/mangrove';
import { classifyVulnerability } from './dataAdapter';

export function exportSiteDataToCsv(site: SiteData) {
  const rows: Array<Record<string, string | number>> = [];

  // Historical rows
  const hDates = site.historical.dates || [];
  for (let i = 0; i < hDates.length; i++) {
    const ndviVal = site.historical.ndvi[i] ?? 0;
    rows.push({
      Date: hDates[i],
      Type: 'Historical Observed',
      'NDVI (Canopy)': ndviVal.toFixed(4),
      'Mangrove Area (ha)': (site.historical.clean_target[i] ?? 0).toFixed(2),
      'NDMI (Moisture)': (site.historical.ndmi[i] ?? 0).toFixed(4),
      'Water Fraction': (site.historical.water_fraction[i] ?? 0).toFixed(4),
      'Urban Built-up %': (site.historical.builtup_pct[i] ?? 0).toFixed(2),
      'Vulnerability Level': classifyVulnerability(ndviVal),
    });
  }

  // Forecast rows
  const fDates = site.forecast.dates || [];
  for (let i = 0; i < fDates.length; i++) {
    const fNdvi = site.forecast_ndvi.values[i] ?? 0;
    rows.push({
      Date: fDates[i],
      Type: 'SARIMAX Model Forecast',
      'NDVI (Canopy)': fNdvi.toFixed(4),
      'Mangrove Area (ha)': (site.forecast.values[i] ?? 0).toFixed(2),
      'NDMI (Moisture)': 'Model Exogenous',
      'Water Fraction': 'Model Exogenous',
      'Urban Built-up %': 'Model Exogenous',
      'Vulnerability Level': classifyVulnerability(fNdvi),
    });
  }

  if (rows.length === 0) return;

  const headers = Object.keys(rows[0]);
  const csvContent = [
    `# MangroveWatch Time Series & Forecast Export`,
    `# Site: ${site.displayName} (${site.id})`,
    `# State: ${site.coordinates.state}, Region: ${site.coordinates.region}`,
    `# Export Date: ${new Date().toISOString()}`,
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h];
          return typeof val === 'string' && val.includes(',') ? `"${val}"` : val;
        })
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${site.id}_mangrove_assessment_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
