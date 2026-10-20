import React, { useState, useMemo } from 'react';
import { ActiveView, AllSitesPayload, SiteData, VulnerabilityLevel } from '../types/mangrove';
import { RiskBadge } from '../components/RiskBadge';
import { exportSiteDataToCsv } from '../utils/exportCsv';
import { classifyVulnerability } from '../utils/dataAdapter';
import { 
  ArrowLeft, 
  Sprout, 
  Download, 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Sliders, 
  RotateCcw, 
  Droplet, 
  Building2, 
  Waves, 
  ShieldCheck, 
  Target, 
  Info,
  Calendar,
  Layers,
  Sparkles,
  MapPin
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';

interface SiteDetailViewProps {
  payload: AllSitesPayload;
  selectedSiteId: string;
  setSelectedSiteId: (siteId: string) => void;
  setActiveView: (view: ActiveView) => void;
}

type TabKey = 'overview' | 'timeseries' | 'simulator' | 'details';

export const SiteDetailView: React.FC<SiteDetailViewProps> = ({
  payload,
  selectedSiteId,
  setSelectedSiteId,
  setActiveView,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [metricMode, setMetricMode] = useState<'ndvi' | 'area'>('ndvi');

  // Simulator Sliders State
  const [builtupDelta, setBuiltupDelta] = useState<number>(0); // -10 to +25 %
  const [ndmiShift, setNdmiShift] = useState<number>(0); // -0.10 to +0.10
  const [waterShift, setWaterShift] = useState<number>(0); // -15 to +15 %

  const siteList = useMemo(() => Object.values(payload.sites), [payload]);
  const site: SiteData = payload.sites[selectedSiteId] || siteList[0];

  // Expected 12-24 month forecast metrics
  const expectedForecastStats = useMemo(() => {
    const fNdviVals = site.forecast_ndvi.values || [];
    const fAreaVals = site.forecast.values || [];
    const n = Math.min(12, fNdviVals.length);

    if (n === 0) {
      return {
        expNdvi: site.summary.latest_ndvi,
        expArea: site.summary.latest_area_ha,
        trend: 'Stable' as const,
        trendDelta: 0,
        level: site.summary.vulnerability_level,
        confidencePct: site.metrics.accuracy_pct || 91.5,
      };
    }

    const next12Ndvi = fNdviVals.slice(0, n);
    const avgNdvi = +(next12Ndvi.reduce((a, b) => a + b, 0) / n).toFixed(4);

    const next12Area = fAreaVals.slice(0, n);
    const avgArea = +(next12Area.reduce((a, b) => a + b, 0) / n).toFixed(1);

    const delta = avgNdvi - site.summary.latest_ndvi;
    let trend: 'Upward' | 'Downward' | 'Stable' = 'Stable';
    if (delta > 0.008) trend = 'Upward';
    else if (delta < -0.008) trend = 'Downward';

    const level = classifyVulnerability(avgNdvi);
    const confidencePct = site.metrics.accuracy_pct || 92.0;

    return {
      expNdvi: avgNdvi,
      expArea: avgArea,
      trend,
      trendDelta: +delta.toFixed(4),
      level,
      confidencePct,
    };
  }, [site]);

  // Dynamic Coastal Stress Simulation Calculation
  const simulationResults = useMemo(() => {
    // Builtup encroachment exerts negative pressure on canopy health
    const builtupEffect = -(builtupDelta / 100) * 0.18;
    // NDMI (moisture) has strong positive correlation with canopy resilience
    const moistureEffect = ndmiShift * 0.45;
    // Water fraction shifts (tidal flooding / sea rise)
    const waterEffect = -(Math.abs(waterShift) / 100) * 0.08;

    const netImpact = +(builtupEffect + moistureEffect + waterEffect).toFixed(4);
    const simulatedNdvi = +Math.max(
      0.15,
      Math.min(0.92, expectedForecastStats.expNdvi + netImpact)
    ).toFixed(4);

    const simulatedLevel = classifyVulnerability(simulatedNdvi);

    return {
      netImpact,
      simulatedNdvi,
      simulatedLevel,
      builtupEffect: +builtupEffect.toFixed(4),
      moistureEffect: +moistureEffect.toFixed(4),
      waterEffect: +waterEffect.toFixed(4),
    };
  }, [builtupDelta, ndmiShift, waterShift, expectedForecastStats.expNdvi]);

  const resetSimulator = () => {
    setBuiltupDelta(0);
    setNdmiShift(0);
    setWaterShift(0);
  };

  // Prepare chart series
  const chartData = useMemo(() => {
    const list: Array<{
      date: string;
      historical?: number | null;
      forecast?: number | null;
      lower_ci?: number | null;
      upper_ci?: number | null;
      simulatedForecast?: number | null;
    }> = [];

    const hDates = site.historical.dates || [];
    for (let i = 0; i < hDates.length; i++) {
      const d = hDates[i];
      const hVal =
        metricMode === 'ndvi'
          ? site.historical.ndvi[i]
          : site.historical.clean_target[i];

      list.push({
        date: d,
        historical: hVal != null ? +hVal.toFixed(4) : null,
      });
    }

    const last = list[list.length - 1];
    const fObj = metricMode === 'ndvi' ? site.forecast_ndvi : site.forecast;
    const fDates = fObj.dates || [];

    if (last && fDates.length > 0) {
      last.forecast = last.historical;
      last.lower_ci = last.historical;
      last.upper_ci = last.historical;
      last.simulatedForecast = last.historical;
    }

    for (let i = 0; i < fDates.length; i++) {
      const d = fDates[i];
      const fVal = fObj.values[i];
      const lVal = fObj.lower_ci[i];
      const uVal = fObj.upper_ci[i];

      let simVal = fVal;
      if (metricMode === 'ndvi') {
        simVal = +Math.max(0.1, (fVal ?? 0.6) + simulationResults.netImpact).toFixed(4);
      }

      list.push({
        date: d,
        historical: null,
        forecast: fVal != null ? +fVal.toFixed(4) : null,
        lower_ci: lVal != null ? +lVal.toFixed(4) : null,
        upper_ci: uVal != null ? +uVal.toFixed(4) : null,
        simulatedForecast: simVal != null ? +simVal.toFixed(4) : null,
      });
    }

    return list;
  }, [site, metricMode, simulationResults.netImpact]);

  // Combined Table Rows (Last 12 historical + first 12 forecast)
  const tableRows = useMemo(() => {
    const rows: Array<{
      date: string;
      isForecast: boolean;
      ndvi: number;
      area: number;
      ndmi: string | number;
      water: string | number;
      level: VulnerabilityLevel;
    }> = [];

    const hLen = site.historical.dates.length;
    const hStart = Math.max(0, hLen - 12);
    for (let i = hStart; i < hLen; i++) {
      const ndvi = site.historical.ndvi[i] ?? 0;
      rows.push({
        date: site.historical.dates[i],
        isForecast: false,
        ndvi: +ndvi.toFixed(4),
        area: Math.round(site.historical.clean_target[i] ?? 0),
        ndmi: (site.historical.ndmi[i] ?? 0).toFixed(3),
        water: (site.historical.water_fraction[i] ?? 0).toFixed(3),
        level: classifyVulnerability(ndvi),
      });
    }

    const fLen = site.forecast.dates.length;
    for (let i = 0; i < Math.min(12, fLen); i++) {
      const fNdvi = site.forecast_ndvi.values[i] ?? 0;
      rows.push({
        date: site.forecast.dates[i],
        isForecast: true,
        ndvi: +fNdvi.toFixed(4),
        area: Math.round(site.forecast.values[i] ?? 0),
        ndmi: 'Exogenous',
        water: 'Exogenous',
        level: classifyVulnerability(fNdvi),
      });
    }

    return rows;
  }, [site]);

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="bg-white rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <button
              onClick={() => setActiveView('map')}
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors shrink-0"
              title="Return to India Map"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
              <Sprout size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {site.displayName}
                </h1>
                <RiskBadge level={site.summary.vulnerability_level} size="md" />
              </div>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                <MapPin size={12} />
                <span>
                  {site.coordinates.state} &bull; {site.coordinates.region} &bull; Lat{' '}
                  {site.coordinates.lat.toFixed(4)}&deg; N, Lng{' '}
                  {site.coordinates.lng.toFixed(4)}&deg; E
                </span>
              </p>
            </div>
          </div>

          {/* Quick Switch Site Dropdown */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs text-slate-400 font-medium hidden sm:inline">Jump:</span>
            <select
              value={selectedSiteId}
              onChange={(e) => setSelectedSiteId(e.target.value)}
              className="text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              {siteList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.displayName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Interactive Tabs */}
        <div className="flex items-center gap-1 sm:gap-2 border-t border-slate-100 mt-5 pt-4 overflow-x-auto">
          {[
            { key: 'overview', label: 'Overview' },
            { key: 'timeseries', label: 'Time Series' },
            { key: 'simulator', label: 'Forecast & Simulator' },
            { key: 'details', label: 'Details & Ecologics' },
          ].map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as TabKey)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Grid (Left 2/3 Chart, Right 1/3 Summary Card) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (2/3 width = 8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-border-subtle p-6 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {metricMode === 'ndvi'
                  ? 'NDVI Time Series & SARIMAX Forecast'
                  : 'Mangrove Canopy Area (ha) & SARIMAX Forecast'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Observed satellite baseline with projected multi-year trajectory
              </p>
            </div>

            {/* Toggle between NDVI & Area */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600 self-start sm:self-auto">
              <button
                onClick={() => setMetricMode('ndvi')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  metricMode === 'ndvi'
                    ? 'bg-white text-brand-700 shadow-sm font-bold'
                    : 'hover:text-slate-900'
                }`}
              >
                NDVI Health
              </button>
              <button
                onClick={() => setMetricMode('area')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  metricMode === 'area'
                    ? 'bg-white text-brand-700 shadow-sm font-bold'
                    : 'hover:text-slate-900'
                }`}
              >
                Canopy Area (ha)
              </button>
            </div>
          </div>

          {/* Chart */}
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="detailCiGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563EB" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(val) => val.slice(0, 4)}
                  stroke="#94A3B8"
                  fontSize={11}
                  interval={12}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={11}
                  domain={metricMode === 'ndvi' ? [0.35, 0.85] : ['auto', 'auto']}
                  tickFormatter={(v) =>
                    metricMode === 'area' ? `${(v / 1000).toFixed(0)}k` : v.toFixed(2)
                  }
                />
                <ReferenceLine
                  x="2026-01-01"
                  stroke="#64748B"
                  strokeDasharray="4 4"
                  label={{
                    value: '2026 Forecast',
                    fill: '#2563EB',
                    fontSize: 10,
                    fontWeight: 700,
                  }}
                />
                <Tooltip
                  formatter={(val: any, name: string) => [
                    metricMode === 'area' ? `${Number(val).toLocaleString()} ha` : val,
                    name,
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="upper_ci"
                  stroke="none"
                  fill="url(#detailCiGrad)"
                  name="95% CI Upper"
                />
                <Area
                  type="monotone"
                  dataKey="lower_ci"
                  stroke="none"
                  fill="#FFFFFF"
                  name="95% CI Lower"
                />
                <Line
                  type="monotone"
                  dataKey="historical"
                  name="Historical Observed"
                  stroke="#16A34A"
                  strokeWidth={2.4}
                  dot={{ r: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="forecast"
                  name="SARIMAX Forecast"
                  stroke="#2563EB"
                  strokeWidth={2.4}
                  strokeDasharray="5 3"
                  dot={{ r: 2.5 }}
                />
                {/* Simulated forecast line if simulator was touched */}
                {simulationResults.netImpact !== 0 && metricMode === 'ndvi' && (
                  <Line
                    type="monotone"
                    dataKey="simulatedForecast"
                    name="Simulated Stress Scenario"
                    stroke="#EF4444"
                    strokeWidth={2.2}
                    strokeDasharray="2 2"
                    dot={false}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right (1/3 width = 4 cols) — Forecast Summary Card */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-border-subtle p-6 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">
                Forecast (Next 12&ndash;24 Months)
              </h3>
              <RiskBadge level={expectedForecastStats.level} size="sm" />
            </div>

            <div className="space-y-4 my-5">
              {/* Expected NDVI */}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 block font-medium">
                    Expected NDVI
                  </span>
                  <span className="text-2xl font-black text-slate-900">
                    {expectedForecastStats.expNdvi}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 block font-medium">Current</span>
                  <span className="text-sm font-bold text-slate-600">
                    {site.summary.latest_ndvi.toFixed(3)}
                  </span>
                </div>
              </div>

              {/* Expected Area */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div>
                  <span className="text-xs text-slate-400 block font-medium">
                    Expected Area (ha)
                  </span>
                  <span className="text-2xl font-black text-slate-900">
                    {expectedForecastStats.expArea.toLocaleString()}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 block font-medium">Mean Area</span>
                  <span className="text-sm font-bold text-slate-600">
                    {site.summary.mean_area_ha.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Trend */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-xs text-slate-500 font-semibold">Projected Trend</span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                    expectedForecastStats.trend === 'Upward'
                      ? 'bg-emerald-50 text-emerald-700'
                      : expectedForecastStats.trend === 'Downward'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {expectedForecastStats.trend === 'Upward' && <TrendingUp size={14} />}
                  {expectedForecastStats.trend === 'Downward' && <TrendingDown size={14} />}
                  {expectedForecastStats.trend === 'Stable' && <Minus size={14} />}
                  <span>{expectedForecastStats.trend}</span>
                </span>
              </div>

              {/* Confidence */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-xs text-slate-500 font-semibold">Model Confidence</span>
                <span className="text-sm font-black text-blue-600">
                  {expectedForecastStats.confidencePct}%
                </span>
              </div>
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs text-slate-600">
            <span className="font-bold text-slate-800 block mb-0.5">Ecological Outlook:</span>
            {site.coordinates.description}
          </div>
        </div>
      </div>

      {/* Interactive Bonus Feature: AI Coastal Stress & Conservation Simulator */}
      {(activeTab === 'simulator' || activeTab === 'overview') && (
        <section className="bg-white rounded-2xl border border-border-subtle p-6 shadow-card">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold mb-1">
                <Sparkles size={14} className="text-emerald-600" />
                <span>AI Coastal Stress &amp; Conservation Simulator</span>
              </div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">
                Simulate Environmental Pressures on {site.displayName}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust anthropogenic urbanization, canopy moisture shifts, and tidal water factors in real-time.
              </p>
            </div>

            <button
              onClick={resetSimulator}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors self-start md:self-auto"
            >
              <RotateCcw size={14} />
              <span>Reset Parameters</span>
            </button>
          </div>

          {/* Simulator Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Sliders Column (8 cols) */}
            <div className="lg:col-span-8 space-y-6">
              {/* Slider 1: Urban Encroachment */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 flex items-center gap-2">
                    <Building2 size={16} className="text-rose-500" />
                    Urban Encroachment (`builtup_pct` change)
                  </span>
                  <span className="font-extrabold text-sm px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                    {builtupDelta > 0 ? `+${builtupDelta}%` : `${builtupDelta}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min="-10"
                  max="25"
                  step="1"
                  value={builtupDelta}
                  onChange={(e) => setBuiltupDelta(Number(e.target.value))}
                  className="w-full accent-rose-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>-10% (Urban greening/buffer)</span>
                  <span>Baseline: 0%</span>
                  <span>+25% (High urbanization pressure)</span>
                </div>
              </div>

              {/* Slider 2: Canopy Moisture NDMI Shift */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 flex items-center gap-2">
                    <Droplet size={16} className="text-blue-500" />
                    Canopy Moisture (`NDMI` shift)
                  </span>
                  <span className="font-extrabold text-sm px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                    {ndmiShift > 0 ? `+${ndmiShift.toFixed(2)}` : ndmiShift.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="-0.10"
                  max="0.10"
                  step="0.01"
                  value={ndmiShift}
                  onChange={(e) => setNdmiShift(Number(e.target.value))}
                  className="w-full accent-blue-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>-0.10 (Severe saline drought)</span>
                  <span>Baseline: 0.00</span>
                  <span>+0.10 (Optimal freshwater inflow)</span>
                </div>
              </div>

              {/* Slider 3: Tidal Water Fraction Shift */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 flex items-center gap-2">
                    <Waves size={16} className="text-teal-500" />
                    Tidal Water Fraction Shift
                  </span>
                  <span className="font-extrabold text-sm px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                    {waterShift > 0 ? `+${waterShift}%` : `${waterShift}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min="-15"
                  max="15"
                  step="1"
                  value={waterShift}
                  onChange={(e) => setWaterShift(Number(e.target.value))}
                  className="w-full accent-teal-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>-15% (Sedimentation/desiccation)</span>
                  <span>Baseline: 0%</span>
                  <span>+15% (Submergence / sea-level surge)</span>
                </div>
              </div>
            </div>

            {/* Results Score Gauge (4 cols) */}
            <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-2xl p-5 text-center flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Simulated 24-Month NDVI
                </p>
                <div className="text-4xl font-black text-slate-900 tracking-tight">
                  {simulationResults.simulatedNdvi}
                </div>
                <div className="mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold">
                  <span className="text-slate-500">Net Delta:</span>
                  <span
                    className={
                      simulationResults.netImpact >= 0
                        ? 'text-emerald-700 font-bold'
                        : 'text-rose-700 font-bold'
                    }
                  >
                    {simulationResults.netImpact >= 0
                      ? `+${simulationResults.netImpact}`
                      : simulationResults.netImpact}
                  </span>
                </div>
              </div>

              <div className="my-4 pt-4 border-t border-slate-200">
                <p className="text-xs text-slate-500 mb-2 font-medium">
                  Resulting Vulnerability Level:
                </p>
                <div className="flex justify-center">
                  <RiskBadge level={simulationResults.simulatedLevel} size="lg" />
                </div>
              </div>

              <div className="text-[11px] text-slate-500 bg-white p-2.5 rounded-xl border border-slate-200/80 text-left space-y-1">
                <div className="flex justify-between">
                  <span>Urban Stress:</span>
                  <span className="font-semibold text-slate-700">
                    {simulationResults.builtupEffect}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Canopy Moisture:</span>
                  <span className="font-semibold text-slate-700">
                    {simulationResults.moistureEffect > 0 ? `+${simulationResults.moistureEffect}` : simulationResults.moistureEffect}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tidal Impact:</span>
                  <span className="font-semibold text-slate-700">
                    {simulationResults.waterEffect}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Details & Ecologics Tab Content */}
      {activeTab === 'details' && (
        <section className="bg-white rounded-2xl border border-border-subtle p-6 shadow-card space-y-6">
          <h3 className="text-lg font-bold text-slate-900">
            Biophysical &amp; Estuarine Metadata &mdash; {site.displayName}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-400 font-bold uppercase">Peak Historical Canopy</span>
              <p className="text-2xl font-black text-slate-900 mt-1">
                {site.summary.max_area_ha.toLocaleString()} ha
              </p>
              <p className="text-xs text-slate-500 mt-1">Multi-decadal maximum satellite extent</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-400 font-bold uppercase">Latest Built-up Pressure</span>
              <p className="text-2xl font-black text-slate-900 mt-1">
                {site.summary.latest_builtup_pct}%
              </p>
              <p className="text-xs text-slate-500 mt-1">Impervious &amp; infrastructure footprint</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-400 font-bold uppercase">Current NDMI Moisture</span>
              <p className="text-2xl font-black text-slate-900 mt-1">
                {site.summary.latest_ndmi}
              </p>
              <p className="text-xs text-slate-500 mt-1">Hydrologic foliar water saturation</p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-brand-50/50 border border-brand-100 text-xs text-slate-700 leading-relaxed">
            <strong className="text-brand-900 block mb-1">Ecological Zone Summary:</strong>
            {site.coordinates.description} Monitored under national coastal zone regulation guidelines (CRZ-I) with remote sensing verification.
          </div>
        </section>
      )}

      {/* Bottom Section: Recent & Forecasted Values Table with CSV Download */}
      <section className="bg-white rounded-2xl border border-border-subtle p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Recent &amp; Forecasted Telemetry Values
            </h3>
            <p className="text-xs text-slate-500">
              Recent 12-month observations and upcoming 12-month SARIMAX projections
            </p>
          </div>

          <button
            onClick={() => exportSiteDataToCsv(site)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition-all self-start sm:self-auto"
          >
            <Download size={14} />
            <span>Download CSV Report</span>
          </button>
        </div>

        {/* Scrollable Clean Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">NDVI (Canopy)</th>
                <th className="px-4 py-3">Mangrove Area (ha)</th>
                <th className="px-4 py-3">NDMI (Moisture)</th>
                <th className="px-4 py-3">Water Fraction</th>
                <th className="px-4 py-3">Vulnerability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tableRows.map((row, idx) => (
                <tr
                  key={idx}
                  className={`hover:bg-slate-50 transition-colors ${
                    row.isForecast ? 'bg-blue-50/20' : ''
                  }`}
                >
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {row.date}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        row.isForecast
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {row.isForecast ? 'Forecast' : 'Observed'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-bold text-slate-800">
                    {row.ndvi}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">
                    {row.area.toLocaleString()} ha
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{row.ndmi}</td>
                  <td className="px-4 py-2.5 text-slate-600">{row.water}</td>
                  <td className="px-4 py-2.5">
                    <RiskBadge level={row.level} size="sm" showIcon={false} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
