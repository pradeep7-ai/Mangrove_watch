import React, { useState, useMemo } from 'react';
import { ActiveView, AllSitesPayload, SiteData } from '../types/mangrove';
import { RiskBadge } from '../components/RiskBadge';
import { 
  GitCompare, 
  ArrowRight, 
  Leaf, 
  MapPin, 
  Layers, 
  Building2, 
  TrendingUp, 
  Target,
  Sparkles
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';

interface CompareViewProps {
  payload: AllSitesPayload;
  setActiveView: (view: ActiveView) => void;
  setSelectedSiteId: (siteId: string) => void;
}

type CompareMetric = 'ndvi' | 'area' | 'ndmi';

export const CompareView: React.FC<CompareViewProps> = ({
  payload,
  setActiveView,
  setSelectedSiteId,
}) => {
  const siteList = useMemo(() => Object.values(payload.sites), [payload]);

  // Default sites: Sundarbans_WB vs Pichavaram_TN
  const [site1Id, setSite1Id] = useState<string>(
    siteList.find((s) => s.id === 'Sundarbans_WB')?.id || siteList[0]?.id || ''
  );
  const [site2Id, setSite2Id] = useState<string>(
    siteList.find((s) => s.id === 'Pichavaram_TN')?.id || siteList[1]?.id || ''
  );

  const [compareMetric, setCompareMetric] = useState<CompareMetric>('ndvi');

  const site1: SiteData = payload.sites[site1Id] || siteList[0];
  const site2: SiteData = payload.sites[site2Id] || siteList[1] || siteList[0];

  // Combined dual-line time series data
  const comparisonData = useMemo(() => {
    if (!site1 || !site2) return [];

    // Map by date
    const dateMap: Record<string, { date: string; site1Val?: number; site2Val?: number }> = {};

    // Helper to get series
    const extractSeries = (site: SiteData) => {
      const dates = [
        ...(site.historical.dates || []),
        ...(site.forecast.dates || []),
      ];

      let vals: number[] = [];
      if (compareMetric === 'ndvi') {
        vals = [
          ...(site.historical.ndvi || []),
          ...(site.forecast_ndvi.values || []),
        ];
      } else if (compareMetric === 'area') {
        vals = [
          ...(site.historical.clean_target || []),
          ...(site.forecast.values || []),
        ];
      } else {
        // NDMI
        vals = [
          ...(site.historical.ndmi || []),
          ...(site.forecast_ndvi.values.map((v) => +(v * 0.35).toFixed(4))),
        ];
      }

      return { dates, vals };
    };

    const s1 = extractSeries(site1);
    const s2 = extractSeries(site2);

    for (let i = 0; i < s1.dates.length; i++) {
      const d = s1.dates[i];
      if (!dateMap[d]) dateMap[d] = { date: d };
      if (s1.vals[i] != null) dateMap[d].site1Val = +s1.vals[i].toFixed(4);
    }

    for (let i = 0; i < s2.dates.length; i++) {
      const d = s2.dates[i];
      if (!dateMap[d]) dateMap[d] = { date: d };
      if (s2.vals[i] != null) dateMap[d].site2Val = +s2.vals[i].toFixed(4);
    }

    return Object.values(dateMap).sort((a, b) => a.date.localeCompare(b.date));
  }, [site1, site2, compareMetric]);

  return (
    <div className="space-y-8">
      {/* Header and Site Selectors */}
      <div className="bg-white rounded-2xl border border-border-subtle p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-800 text-xs font-bold mb-2">
              <GitCompare size={14} className="text-brand-600" />
              <span>Multi-Site Biometric Comparator</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Compare Mangrove Ecosystems
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Side-by-side trajectory evaluation, seasonal monsoon response, and SARIMAX projected growth.
            </p>
          </div>

          {/* Metric Selector */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600 self-start sm:self-auto">
            <button
              onClick={() => setCompareMetric('ndvi')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                compareMetric === 'ndvi'
                  ? 'bg-white text-brand-700 shadow-sm font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              NDVI Trajectory
            </button>
            <button
              onClick={() => setCompareMetric('area')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                compareMetric === 'area'
                  ? 'bg-white text-brand-700 shadow-sm font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              Canopy Area (ha)
            </button>
            <button
              onClick={() => setCompareMetric('ndmi')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                compareMetric === 'ndmi'
                  ? 'bg-white text-brand-700 shadow-sm font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              NDMI Moisture
            </button>
          </div>
        </div>

        {/* Dual Selectors Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
          {/* Site 1 Box */}
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/20 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                Site 1 (Primary)
              </label>
              <RiskBadge level={site1.summary.vulnerability_level} size="sm" />
            </div>
            <select
              value={site1Id}
              onChange={(e) => setSite1Id(e.target.value)}
              className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-brand-500/20"
            >
              {siteList.map((s) => (
                <option key={s.id} value={s.id} disabled={s.id === site2Id}>
                  {s.displayName} ({s.coordinates.state})
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500">
              {site1.coordinates.region} &bull; Lat {site1.coordinates.lat}&deg;
            </p>
          </div>

          {/* Site 2 Box */}
          <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/20 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-blue-800 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                Site 2 (Comparison)
              </label>
              <RiskBadge level={site2.summary.vulnerability_level} size="sm" />
            </div>
            <select
              value={site2Id}
              onChange={(e) => setSite2Id(e.target.value)}
              className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-blue-500/20"
            >
              {siteList.map((s) => (
                <option key={s.id} value={s.id} disabled={s.id === site1Id}>
                  {s.displayName} ({s.coordinates.state})
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500">
              {site2.coordinates.region} &bull; Lat {site2.coordinates.lat}&deg;
            </p>
          </div>
        </div>
      </div>

      {/* Dual Line Chart Card */}
      <div className="bg-white rounded-2xl border border-border-subtle p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Normalized Comparative Trajectory (2014 &ndash; 2028)
            </h3>
            <p className="text-xs text-slate-500">
              Comparing {site1.displayName} (<span className="text-emerald-700 font-semibold">Green</span>) against {site2.displayName} (<span className="text-blue-700 font-semibold">Blue</span>)
            </p>
          </div>
        </div>

        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={comparisonData}
              margin={{ top: 15, right: 15, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(d) => d.slice(0, 4)}
                stroke="#94A3B8"
                fontSize={11}
                interval={12}
              />
              <YAxis
                stroke="#94A3B8"
                fontSize={11}
                domain={
                  compareMetric === 'ndvi'
                    ? [0.35, 0.85]
                    : compareMetric === 'area'
                    ? ['auto', 'auto']
                    : [-0.05, 0.45]
                }
                tickFormatter={(v) =>
                  compareMetric === 'area'
                    ? `${(v / 1000).toFixed(0)}k`
                    : v.toFixed(2)
                }
              />
              <ReferenceLine
                x="2026-01-01"
                stroke="#64748B"
                strokeDasharray="4 4"
                label={{
                  value: 'Forecast 2026 →',
                  position: 'top',
                  fill: '#64748B',
                  fontSize: 10,
                }}
              />
              <Tooltip
                formatter={(val: any, name: string) => [
                  compareMetric === 'area' ? `${Number(val).toLocaleString()} ha` : val,
                  name === 'site1Val' ? site1.displayName : site2.displayName,
                ]}
              />
              <Legend
                formatter={(value) =>
                  value === 'site1Val' ? site1.displayName : site2.displayName
                }
              />
              <Line
                type="monotone"
                dataKey="site1Val"
                name="site1Val"
                stroke="#16A34A"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="site2Val"
                name="site2Val"
                stroke="#2563EB"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Side-by-Side Comparative KPI Matrix */}
      <div className="bg-white rounded-2xl border border-border-subtle p-6 shadow-card">
        <h3 className="text-lg font-bold text-slate-900 mb-4">
          Ecological &amp; Model Metric Comparison Matrix
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 uppercase font-bold text-slate-500">
              <tr>
                <th className="py-3 px-4">Parameter</th>
                <th className="py-3 px-4 text-emerald-800 font-bold">
                  {site1.displayName}
                </th>
                <th className="py-3 px-4 text-blue-800 font-bold">
                  {site2.displayName}
                </th>
                <th className="py-3 px-4 text-slate-500">Difference / Variance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">Vulnerability Rating</td>
                <td className="py-3 px-4">
                  <RiskBadge level={site1.summary.vulnerability_level} size="sm" />
                </td>
                <td className="py-3 px-4">
                  <RiskBadge level={site2.summary.vulnerability_level} size="sm" />
                </td>
                <td className="py-3 px-4 text-slate-500">
                  {site1.summary.vulnerability_level === site2.summary.vulnerability_level
                    ? 'Equivalent Risk'
                    : 'Disparate Vulnerability'}
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">Latest NDVI (Canopy Health)</td>
                <td className="py-3 px-4 font-bold text-slate-800">
                  {site1.summary.latest_ndvi.toFixed(4)}
                </td>
                <td className="py-3 px-4 font-bold text-slate-800">
                  {site2.summary.latest_ndvi.toFixed(4)}
                </td>
                <td className="py-3 px-4 font-semibold text-slate-700">
                  {Math.abs(site1.summary.latest_ndvi - site2.summary.latest_ndvi).toFixed(4)} delta
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">Mangrove Forest Area</td>
                <td className="py-3 px-4 text-slate-800">
                  {site1.summary.latest_area_ha.toLocaleString()} ha
                </td>
                <td className="py-3 px-4 text-slate-800">
                  {site2.summary.latest_area_ha.toLocaleString()} ha
                </td>
                <td className="py-3 px-4 text-slate-600">
                  {(site1.summary.latest_area_ha / (site2.summary.latest_area_ha || 1)).toFixed(1)}x ratio
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">Urban Built-up Pressure</td>
                <td className="py-3 px-4 text-slate-800">{site1.summary.latest_builtup_pct}%</td>
                <td className="py-3 px-4 text-slate-800">{site2.summary.latest_builtup_pct}%</td>
                <td className="py-3 px-4 text-slate-600">
                  {Math.abs(site1.summary.latest_builtup_pct - site2.summary.latest_builtup_pct).toFixed(1)}% gap
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">NDMI Foliar Moisture</td>
                <td className="py-3 px-4 text-slate-800">{site1.summary.latest_ndmi}</td>
                <td className="py-3 px-4 text-slate-800">{site2.summary.latest_ndmi}</td>
                <td className="py-3 px-4 text-slate-600">
                  {Math.abs(site1.summary.latest_ndmi - site2.summary.latest_ndmi).toFixed(3)}
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">SARIMAX Accuracy</td>
                <td className="py-3 px-4 font-bold text-emerald-700">
                  {site1.metrics.accuracy_pct}%
                </td>
                <td className="py-3 px-4 font-bold text-blue-700">
                  {site2.metrics.accuracy_pct}%
                </td>
                <td className="py-3 px-4 text-slate-600">
                  {Math.abs(site1.metrics.accuracy_pct - site2.metrics.accuracy_pct).toFixed(1)}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
