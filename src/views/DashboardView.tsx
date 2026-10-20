import React, { useState, useMemo } from 'react';
import { ActiveView, AllSitesPayload, VulnerabilityLevel } from '../types/mangrove';
import { MetricCard } from '../components/MetricCard';
import { RiskBadge } from '../components/RiskBadge';
import { 
  MapPin, 
  Leaf, 
  AlertTriangle, 
  Target, 
  Filter, 
  ArrowUpRight,
  TrendingUp,
  Droplets,
  Calendar
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

interface DashboardViewProps {
  payload: AllSitesPayload;
  setActiveView: (view: ActiveView) => void;
  setSelectedSiteId: (siteId: string) => void;
}

type AggregatedMetricType = 'ndvi' | 'area' | 'ndmi';

export const DashboardView: React.FC<DashboardViewProps> = ({
  payload,
  setActiveView,
  setSelectedSiteId,
}) => {
  const [selectedMetric, setSelectedMetric] = useState<AggregatedMetricType>('ndvi');
  const [riskFilter, setRiskFilter] = useState<VulnerabilityLevel | 'All'>('All');

  const sites = useMemo(() => Object.values(payload.sites), [payload]);

  // Top 4 KPI calculations
  const totalSites = sites.length;
  
  const avgNdvi = useMemo(() => {
    if (!totalSites) return 0;
    const sum = sites.reduce((acc, s) => acc + s.summary.latest_ndvi, 0);
    return +(sum / totalSites).toFixed(3);
  }, [sites, totalSites]);

  const highRiskCount = useMemo(() => {
    return sites.filter((s) => s.summary.vulnerability_level === 'High').length;
  }, [sites]);

  const moderateRiskCount = useMemo(() => {
    return sites.filter((s) => s.summary.vulnerability_level === 'Moderate').length;
  }, [sites]);

  const lowRiskCount = useMemo(() => {
    return sites.filter((s) => s.summary.vulnerability_level === 'Low').length;
  }, [sites]);

  const avgAccuracy = useMemo(() => {
    if (!totalSites) return 92.4;
    const sum = sites.reduce((acc, s) => acc + (s.metrics.accuracy_pct || 92), 0);
    return +(sum / totalSites).toFixed(1);
  }, [sites, totalSites]);

  // Vulnerability Distribution Donut Chart Data
  const donutData = useMemo(() => {
    return [
      { name: 'Low Risk', value: lowRiskCount, color: '#10B981', key: 'Low' as const },
      { name: 'Moderate Risk', value: moderateRiskCount, color: '#F59E0B', key: 'Moderate' as const },
      { name: 'High Risk', value: highRiskCount, color: '#EF4444', key: 'High' as const },
    ];
  }, [lowRiskCount, moderateRiskCount, highRiskCount]);

  // Aggregate monthly time series data across all 14 sites
  const aggregatedSeries = useMemo(() => {
    if (!sites.length) return [];
    const dateCountMap: Record<string, { ndviSum: number; areaSum: number; ndmiSum: number; count: number }> = {};

    sites.forEach((site) => {
      const dates = site.historical.dates || [];
      const ndviArr = site.historical.ndvi || [];
      const areaArr = site.historical.clean_target || [];
      const ndmiArr = site.historical.ndmi || [];

      for (let i = 0; i < dates.length; i++) {
        const d = dates[i];
        if (!dateCountMap[d]) {
          dateCountMap[d] = { ndviSum: 0, areaSum: 0, ndmiSum: 0, count: 0 };
        }
        if (ndviArr[i] != null && !isNaN(ndviArr[i])) {
          dateCountMap[d].ndviSum += ndviArr[i];
        }
        if (areaArr[i] != null && !isNaN(areaArr[i])) {
          dateCountMap[d].areaSum += areaArr[i];
        }
        if (ndmiArr[i] != null && !isNaN(ndmiArr[i])) {
          dateCountMap[d].ndmiSum += ndmiArr[i];
        }
        dateCountMap[d].count += 1;
      }
    });

    const sortedDates = Object.keys(dateCountMap).sort();
    return sortedDates.map((date) => {
      const item = dateCountMap[date];
      const n = item.count || 1;
      return {
        date,
        year: date.slice(0, 4),
        displayDate: date.slice(0, 7),
        meanNdvi: +(item.ndviSum / n).toFixed(4),
        totalAreaHa: Math.round(item.areaSum),
        meanNdmi: +(item.ndmiSum / n).toFixed(4),
      };
    });
  }, [sites]);

  // Filtered sites for list
  const filteredSites = useMemo(() => {
    if (riskFilter === 'All') return sites;
    return sites.filter((s) => s.summary.vulnerability_level === riskFilter);
  }, [sites, riskFilter]);

  return (
    <div className="space-y-8">
      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <MetricCard
          label="Total Sites"
          value={totalSites}
          unit="Locations"
          subtext="Indian East &amp; West Coasts"
          icon={MapPin}
          iconColor="text-emerald-700"
          iconBg="bg-emerald-50"
        />

        <MetricCard
          label="Avg. NDVI (Latest)"
          value={avgNdvi}
          subtext="Healthy vegetation threshold: &ge; 0.54"
          icon={Leaf}
          iconColor="text-brand-600"
          iconBg="bg-brand-50"
          trend={{ value: 'Stable', isPositive: true }}
        />

        <MetricCard
          label="At Risk Sites"
          value={highRiskCount}
          unit={`of ${totalSites}`}
          subtext="High vulnerability priority"
          icon={AlertTriangle}
          iconColor="text-rose-600"
          iconBg="bg-rose-50"
          trend={highRiskCount > 0 ? { value: `${highRiskCount} Vulnerable`, isPositive: false } : undefined}
        />

        <MetricCard
          label="Forecast Accuracy"
          value={`${avgAccuracy}%`}
          subtext="Cross-validated SARIMAX"
          icon={Target}
          iconColor="text-blue-600"
          iconBg="bg-blue-50"
          trend={{ value: 'High Fidelity', isPositive: true }}
        />
      </div>

      {/* 2-Column Chart Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (2/3 width) — NDVI Trend (All Sites - Average) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-border-subtle p-6 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {selectedMetric === 'ndvi' && 'NDVI Trend (All Sites — National Average)'}
                {selectedMetric === 'area' && 'Total Mangrove Canopy Area (All Sites Combined)'}
                {selectedMetric === 'ndmi' && 'Moisture Index (NDMI All Sites — National Average)'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Multi-year satellite monthly biometrics across 14 Indian estuaries (2014 &ndash; 2026)
              </p>
            </div>

            {/* Segmented Pill Toggle in Card Header */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600 self-start sm:self-auto">
              <button
                onClick={() => setSelectedMetric('ndvi')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  selectedMetric === 'ndvi'
                    ? 'bg-white text-brand-700 shadow-sm font-bold'
                    : 'hover:text-slate-900'
                }`}
              >
                Mean NDVI
              </button>
              <button
                onClick={() => setSelectedMetric('area')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  selectedMetric === 'area'
                    ? 'bg-white text-brand-700 shadow-sm font-bold'
                    : 'hover:text-slate-900'
                }`}
              >
                Total Area (ha)
              </button>
              <button
                onClick={() => setSelectedMetric('ndmi')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  selectedMetric === 'ndmi'
                    ? 'bg-white text-brand-700 shadow-sm font-bold'
                    : 'hover:text-slate-900'
                }`}
              >
                Mean NDMI
              </button>
            </div>
          </div>

          {/* Area Chart Container */}
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={aggregatedSeries}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorGreen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorBlue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorTeal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0.0} />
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
                  domain={
                    selectedMetric === 'ndvi'
                      ? [0.4, 0.75]
                      : selectedMetric === 'area'
                      ? ['auto', 'auto']
                      : [-0.05, 0.4]
                  }
                  tickFormatter={(v) =>
                    selectedMetric === 'area'
                      ? `${(v / 1000).toFixed(0)}k`
                      : v.toFixed(2)
                  }
                />
                <Tooltip
                  content={({ active, payload: tPayload }) => {
                    if (active && tPayload && tPayload.length) {
                      const data = tPayload[0].payload;
                      return (
                        <div className="bg-slate-900/95 backdrop-blur text-white text-xs p-3 rounded-xl shadow-xl border border-white/10">
                          <p className="font-bold text-slate-200 mb-1 flex items-center gap-1.5">
                            <Calendar size={12} /> {data.date}
                          </p>
                          <div className="space-y-1">
                            <p className="flex justify-between gap-4">
                              <span className="text-slate-400">Mean NDVI:</span>
                              <span className="font-bold text-emerald-400">{data.meanNdvi}</span>
                            </p>
                            <p className="flex justify-between gap-4">
                              <span className="text-slate-400">Total Area:</span>
                              <span className="font-bold text-blue-300">
                                {data.totalAreaHa.toLocaleString()} ha
                              </span>
                            </p>
                            <p className="flex justify-between gap-4">
                              <span className="text-slate-400">Mean NDMI:</span>
                              <span className="font-bold text-teal-300">{data.meanNdmi}</span>
                            </p>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                {selectedMetric === 'ndvi' && (
                  <Area
                    type="monotone"
                    dataKey="meanNdvi"
                    name="Mean NDVI"
                    stroke="#16A34A"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorGreen)"
                  />
                )}
                {selectedMetric === 'area' && (
                  <Area
                    type="monotone"
                    dataKey="totalAreaHa"
                    name="Total Area (ha)"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorBlue)"
                  />
                )}
                {selectedMetric === 'ndmi' && (
                  <Area
                    type="monotone"
                    dataKey="meanNdmi"
                    name="Mean NDMI"
                    stroke="#0D9488"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorTeal)"
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right (1/3 width) — Vulnerability Distribution Donut Chart */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-border-subtle p-6 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-bold text-slate-900">
                Vulnerability Distribution
              </h2>
              <span className="text-xs text-slate-400">India Total</span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Breakdown based on canopy health classification. Click a segment to filter sites.
            </p>

            {/* Donut Chart with '14 Sites' in Center Ring */}
            <div className="relative h-[220px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={4}
                    dataKey="value"
                    onClick={(entry) => {
                      setRiskFilter((prev) => (prev === entry.key ? 'All' : entry.key));
                    }}
                    cursor="pointer"
                  >
                    {donutData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.color}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: number, name: string) => [
                      `${val} Sites (${((val / totalSites) * 100).toFixed(0)}%)`,
                      name,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Ring Label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-black text-slate-900">
                  {totalSites}
                </span>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Sites
                </span>
              </div>
            </div>

            {/* Interactive Legend Items */}
            <div className="space-y-2 mt-4 pt-4 border-t border-slate-100">
              {donutData.map((d) => {
                const isSelected = riskFilter === d.key;
                const pct = ((d.value / totalSites) * 100).toFixed(0);
                return (
                  <button
                    key={d.name}
                    onClick={() =>
                      setRiskFilter((prev) => (prev === d.key ? 'All' : d.key))
                    }
                    className={`w-full flex items-center justify-between p-2 rounded-xl text-xs transition-colors ${
                      isSelected
                        ? 'bg-slate-100 font-bold text-slate-900 ring-1 ring-slate-300'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: d.color }}
                      />
                      <span>{d.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800">{d.value}</span>
                      <span className="text-slate-400">({pct}%)</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {riskFilter !== 'All' && (
            <button
              onClick={() => setRiskFilter('All')}
              className="mt-4 text-xs font-semibold text-brand-600 hover:text-brand-700 text-center block w-full py-1.5 rounded-lg bg-brand-50"
            >
              Reset filter &bull; Show all sites
            </button>
          )}
        </div>
      </div>

      {/* Quick Jump Sites Directory */}
      <div className="bg-white rounded-2xl border border-border-subtle p-6 shadow-card">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Mangrove Estuary Directory ({filteredSites.length})
            </h3>
            <p className="text-xs text-slate-500">
              Select any site to fly directly to its satellite map pin or view SARIMAX time series models.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Filter:</span>
            <div className="flex gap-1.5">
              {(['All', 'Low', 'Moderate', 'High'] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setRiskFilter(lvl)}
                  className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    riskFilter === lvl
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSites.map((site) => (
            <div
              key={site.id}
              onClick={() => {
                setSelectedSiteId(site.id);
                setActiveView('sitedetail');
              }}
              className="p-4 rounded-xl border border-slate-100 hover:border-brand-500/50 hover:bg-brand-50/20 transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500">
                    {site.coordinates.state} &bull; {site.coordinates.region}
                  </span>
                  <RiskBadge level={site.summary.vulnerability_level} size="sm" />
                </div>
                <h4 className="font-bold text-slate-800 text-sm group-hover:text-brand-700 transition-colors">
                  {site.displayName}
                </h4>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">Latest NDVI</span>
                  <span className="font-bold text-slate-800">
                    {site.summary.latest_ndvi.toFixed(3)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Mangrove Area</span>
                  <span className="font-bold text-slate-800">
                    {site.summary.latest_area_ha.toLocaleString()} ha
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
