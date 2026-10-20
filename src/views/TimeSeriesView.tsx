import React, { useState, useMemo } from 'react';
import { ActiveView, AllSitesPayload, SiteData } from '../types/mangrove';
import { MetricCard } from '../components/MetricCard';
import { RiskBadge } from '../components/RiskBadge';
import { 
  TrendingUp, 
  Target, 
  Calendar, 
  CloudRain, 
  Cpu, 
  HelpCircle,
  Activity,
  Layers,
  ArrowRight,
  Sparkles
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
  ReferenceLine,
  Legend,
  Scatter
} from 'recharts';

interface TimeSeriesViewProps {
  payload: AllSitesPayload;
  selectedSiteId: string;
  setSelectedSiteId: (siteId: string) => void;
  setActiveView: (view: ActiveView) => void;
}

type TimeSeriesMetric = 'ndvi' | 'area' | 'ndmi';

export const TimeSeriesView: React.FC<TimeSeriesViewProps> = ({
  payload,
  selectedSiteId,
  setSelectedSiteId,
  setActiveView,
}) => {
  const [metric, setMetric] = useState<TimeSeriesMetric>('ndvi');
  const [showRawDropouts, setShowRawDropouts] = useState(false);

  const siteList = useMemo(() => Object.values(payload.sites), [payload]);
  const currentSite: SiteData = payload.sites[selectedSiteId] || siteList[0];

  // Dynamic metrics depending on active view (NDVI vs Area vs NDMI)
  const activeMetrics = useMemo(() => {
    if (metric === 'area') {
      return currentSite.metrics_area || currentSite.metrics;
    }
    return currentSite.metrics;
  }, [currentSite, metric]);

  // Combine historical and forecast into continuous chart data array
  const chartData = useMemo(() => {
    const rows: Array<{
      date: string;
      displayDate: string;
      historical?: number | null;
      raw?: number | null;
      forecast?: number | null;
      lower_ci?: number | null;
      upper_ci?: number | null;
      ci_band?: number | null; // For stacked area rendering if needed
      isForecast?: boolean;
    }> = [];

    const hDates = currentSite.historical.dates || [];
    const fDates =
      metric === 'area'
        ? currentSite.forecast.dates || []
        : currentSite.forecast_ndvi.dates || [];

    // Historical records
    for (let i = 0; i < hDates.length; i++) {
      const d = hDates[i];
      let histVal: number | null = null;
      let rawVal: number | null = null;

      if (metric === 'ndvi') {
        histVal = currentSite.historical.ndvi[i] ?? null;
        rawVal = currentSite.historical.raw_ndvi[i] ?? null;
      } else if (metric === 'area') {
        histVal = currentSite.historical.clean_target[i] ?? null;
        rawVal = currentSite.historical.raw_target[i] ?? null;
      } else {
        // NDMI
        histVal = currentSite.historical.ndmi[i] ?? null;
        rawVal = null;
      }

      rows.push({
        date: d,
        displayDate: d.slice(0, 7),
        historical: histVal != null ? +histVal.toFixed(4) : null,
        raw: rawVal != null ? +rawVal.toFixed(4) : null,
        forecast: null,
        lower_ci: null,
        upper_ci: null,
        isForecast: false,
      });
    }

    // Bridge the gap at boundary so forecast connects to historical
    const lastHist = rows[rows.length - 1];
    if (lastHist && fDates.length > 0) {
      lastHist.forecast = lastHist.historical;
      lastHist.lower_ci = lastHist.historical;
      lastHist.upper_ci = lastHist.historical;
    }

    // Forecast records
    const fObj = metric === 'area' ? currentSite.forecast : currentSite.forecast_ndvi;
    for (let i = 0; i < fDates.length; i++) {
      const d = fDates[i];
      const fVal = fObj.values[i];
      const lVal = fObj.lower_ci[i];
      const uVal = fObj.upper_ci[i];

      rows.push({
        date: d,
        displayDate: d.slice(0, 7),
        historical: null,
        raw: null,
        forecast: fVal != null ? +fVal.toFixed(4) : null,
        lower_ci: lVal != null ? +lVal.toFixed(4) : null,
        upper_ci: uVal != null ? +uVal.toFixed(4) : null,
        isForecast: true,
      });
    }

    return rows;
  }, [currentSite, metric]);

  const boundaryDate = useMemo(() => {
    const fDates = currentSite.forecast.dates || [];
    return fDates[0] || '2026-01-01';
  }, [currentSite]);

  return (
    <div className="space-y-8">
      {/* Top Controls Header */}
      <div className="bg-white rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Site Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label
              htmlFor="site-select"
              className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0"
            >
              Select Site:
            </label>
            <div className="relative min-w-[260px]">
              <select
                id="site-select"
                value={selectedSiteId}
                onChange={(e) => setSelectedSiteId(e.target.value)}
                className="w-full pl-3.5 pr-8 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all cursor-pointer"
              >
                {siteList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.displayName} ({s.coordinates.state})
                  </option>
                ))}
              </select>
            </div>
            <RiskBadge level={currentSite.summary.vulnerability_level} size="md" />
          </div>

          {/* Metric Switcher & Cloud Dropout Toggle */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Metric Segmented Control */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600">
              <button
                onClick={() => setMetric('ndvi')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  metric === 'ndvi'
                    ? 'bg-white text-brand-700 shadow-sm font-bold'
                    : 'hover:text-slate-900'
                }`}
              >
                NDVI Time Series
              </button>
              <button
                onClick={() => setMetric('area')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  metric === 'area'
                    ? 'bg-white text-brand-700 shadow-sm font-bold'
                    : 'hover:text-slate-900'
                }`}
              >
                Mangrove Area (ha)
              </button>
              <button
                onClick={() => setMetric('ndmi')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  metric === 'ndmi'
                    ? 'bg-white text-brand-700 shadow-sm font-bold'
                    : 'hover:text-slate-900'
                }`}
              >
                NDMI Moisture
              </button>
            </div>

            {/* Cloud Dropout Toggle */}
            <label className="flex items-center gap-2 cursor-pointer bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 select-none">
              <input
                type="checkbox"
                checked={showRawDropouts}
                onChange={(e) => setShowRawDropouts(e.target.checked)}
                className="w-4 h-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500 cursor-pointer"
              />
              <span className="flex items-center gap-1.5">
                <CloudRain size={14} className="text-amber-500" />
                Raw Satellite Dropouts
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Main Forecast Chart Card */}
      <div className="bg-white rounded-2xl border border-border-subtle p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900">
                {currentSite.displayName} &mdash;{' '}
                {metric === 'ndvi' && 'NDVI Vegetation Health & SARIMAX Projection'}
                {metric === 'area' && 'Mangrove Forest Area Extent & SARIMAX Projection'}
                {metric === 'ndmi' && 'Normalized Difference Moisture Index (NDMI)'}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Historical Series (2014 &ndash; 2025) &bull; 24-Month Forecast Horizon with 95% Confidence Bounds (2026 &ndash; 2028)
            </p>
          </div>

          {/* Model Status Pill */}
          <div className="flex items-center gap-2 bg-brand-50 border border-brand-100 px-3 py-1.5 rounded-xl text-xs font-bold text-brand-800 self-start sm:self-auto">
            <Sparkles size={14} className="text-brand-600" />
            <span>SARIMAX(1,1,1)(1,1,1)[12]</span>
          </div>
        </div>

        {/* Legend strip */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-0.5 bg-[#16A34A] rounded-full inline-block" />
            <span>Historical Observed Series (Cleaned)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-0.5 bg-[#2563EB] border-b-2 border-dashed border-[#2563EB] inline-block" />
            <span>SARIMAX Forecast (2026-2028)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-2 bg-blue-100 border border-blue-300 rounded inline-block" />
            <span>95% Confidence Interval (±2σ)</span>
          </div>
          {showRawDropouts && (
            <div className="flex items-center gap-2 text-amber-700 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
              <span>Raw Uncleaned Cloud Dropouts</span>
            </div>
          )}
        </div>

        {/* Interactive Chart */}
        <div className="h-[420px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 15, right: 15, left: 0, bottom: 5 }}
            >
              <defs>
                {/* Confidence interval gradient */}
                <linearGradient id="ciGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity={0.06} />
                </linearGradient>
              </defs>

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
                  metric === 'ndvi'
                    ? [0.35, 0.85]
                    : metric === 'area'
                    ? ['auto', 'auto']
                    : [-0.1, 0.45]
                }
                tickFormatter={(v) =>
                  metric === 'area' ? `${(v / 1000).toFixed(0)}k` : v.toFixed(2)
                }
              />

              {/* Forecast start vertical boundary line */}
              <ReferenceLine
                x={boundaryDate}
                stroke="#64748B"
                strokeDasharray="4 4"
                label={{
                  value: 'Forecast 2026 →',
                  position: 'top',
                  fill: '#2563EB',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              />

              <Tooltip
                content={({ active, payload: tPayload }) => {
                  if (active && tPayload && tPayload.length) {
                    const row = tPayload[0].payload;
                    const isF = row.isForecast;
                    return (
                      <div className="bg-slate-900/95 backdrop-blur text-white text-xs p-3.5 rounded-xl shadow-2xl border border-white/10 space-y-1.5 min-w-[200px]">
                        <div className="flex items-center justify-between pb-1.5 border-b border-white/10">
                          <span className="font-bold text-slate-200">{row.date}</span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              isF ? 'bg-blue-600 text-white' : 'bg-emerald-600 text-white'
                            }`}
                          >
                            {isF ? 'Forecast' : 'Historical'}
                          </span>
                        </div>

                        {row.historical != null && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">Observed Value:</span>
                            <span className="font-bold text-emerald-400">
                              {metric === 'area'
                                ? `${row.historical.toLocaleString()} ha`
                                : row.historical}
                            </span>
                          </div>
                        )}

                        {row.raw != null && showRawDropouts && (
                          <div className="flex justify-between text-amber-300">
                            <span>Raw Dropout:</span>
                            <span className="font-bold">
                              {metric === 'area'
                                ? `${row.raw.toLocaleString()} ha`
                                : row.raw}
                            </span>
                          </div>
                        )}

                        {row.forecast != null && (
                          <>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Model Forecast:</span>
                              <span className="font-bold text-blue-400">
                                {metric === 'area'
                                  ? `${row.forecast.toLocaleString()} ha`
                                  : row.forecast}
                              </span>
                            </div>
                            {row.lower_ci != null && row.upper_ci != null && (
                              <div className="flex justify-between text-[11px] text-slate-400 pt-1 border-t border-white/10">
                                <span>95% CI Range:</span>
                                <span>
                                  {metric === 'area'
                                    ? `${(row.lower_ci / 1000).toFixed(1)}k - ${(row.upper_ci / 1000).toFixed(1)}k`
                                    : `${row.lower_ci} - ${row.upper_ci}`}
                                </span>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />

              {/* Shaded 95% Confidence Interval Band (Area) */}
              <Area
                type="monotone"
                dataKey="upper_ci"
                stroke="none"
                fill="url(#ciGradient)"
                name="Confidence Upper"
              />
              <Area
                type="monotone"
                dataKey="lower_ci"
                stroke="none"
                fill="#FFFFFF"
                name="Confidence Lower"
              />

              {/* Historical Cleaned Line (Connected Green Line) */}
              <Line
                type="monotone"
                dataKey="historical"
                name="Historical"
                stroke="#16A34A"
                strokeWidth={2.2}
                dot={{ r: 2, fill: '#16A34A' }}
                activeDot={{ r: 5, stroke: '#FFFFFF', strokeWidth: 2 }}
                connectNulls={false}
              />

              {/* Forecast Blue Dashed Line */}
              <Line
                type="monotone"
                dataKey="forecast"
                name="Forecast"
                stroke="#2563EB"
                strokeWidth={2.4}
                strokeDasharray="5 3"
                dot={{ r: 2.5, fill: '#2563EB' }}
                activeDot={{ r: 5, stroke: '#FFFFFF', strokeWidth: 2 }}
                connectNulls={false}
              />

              {/* Raw Satellite Observations (Cloud Dropouts) as Scatter Dots */}
              {showRawDropouts && (
                <Line
                  type="monotone"
                  dataKey="raw"
                  name="Raw Cloud Dropouts"
                  stroke="none"
                  dot={{ r: 3, fill: '#F59E0B', stroke: '#B45309', strokeWidth: 1 }}
                  isAnimationActive={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom 4 Model Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <MetricCard
          label="Root Mean Squared Error (RMSE)"
          value={activeMetrics.rmse.toFixed(metric === 'area' ? 1 : 4)}
          unit={metric === 'area' ? 'ha' : ''}
          subtext="Validation error variance"
          icon={Activity}
          iconColor="text-blue-600"
          iconBg="bg-blue-50"
        />

        <MetricCard
          label="Mean Absolute Error (MAE)"
          value={activeMetrics.mae.toFixed(metric === 'area' ? 1 : 4)}
          unit={metric === 'area' ? 'ha' : ''}
          subtext="Average prediction residual"
          icon={Cpu}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50"
        />

        <MetricCard
          label="Coefficient of Determination (R²)"
          value={activeMetrics.r2.toFixed(3)}
          subtext="Spectral variance explained"
          icon={TrendingUp}
          iconColor="text-purple-600"
          iconBg="bg-purple-50"
          trend={{ value: 'Strong Fit', isPositive: true }}
        />

        <MetricCard
          label="Model Validation Accuracy"
          value={`${activeMetrics.accuracy_pct}%`}
          subtext={`100 - MAPE (${activeMetrics.mape_pct}%)`}
          icon={Target}
          iconColor="text-brand-600"
          iconBg="bg-brand-50"
          trend={{ value: 'Robust', isPositive: true }}
        />
      </div>

      {/* Deep-Dive Site Jump CTA */}
      <div className="bg-brand-50/60 rounded-2xl border border-brand-100 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="font-bold text-slate-900 text-sm">
            Want to simulate coastal stress factors on {currentSite.displayName}?
          </h4>
          <p className="text-xs text-slate-600">
            Run the interactive Urban Encroachment and Moisture stress simulator on this estuary.
          </p>
        </div>
        <button
          onClick={() => setActiveView('sitedetail')}
          className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm shrink-0"
        >
          <span>Open Site Deep-Dive &amp; Simulator</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
};
