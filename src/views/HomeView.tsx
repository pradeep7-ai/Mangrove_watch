import React from 'react';
import { ActiveView, AllSitesPayload } from '../types/mangrove';
import { 
  ArrowRight, 
  TrendingUp, 
  MapPin, 
  ShieldCheck, 
  Sparkles, 
  Satellite, 
  BarChart3, 
  ChevronRight,
  Layers,
  Activity
} from 'lucide-react';
import { RiskBadge } from '../components/RiskBadge';

interface HomeViewProps {
  payload: AllSitesPayload;
  setActiveView: (view: ActiveView) => void;
  setSelectedSiteId: (siteId: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  payload,
  setActiveView,
  setSelectedSiteId,
}) => {
  const sitesList = Object.values(payload.sites);
  const totalSites = sitesList.length;
  const totalAreaHa = sitesList.reduce((acc, s) => acc + s.summary.latest_area_ha, 0);
  const avgNdvi = totalSites > 0
    ? (sitesList.reduce((acc, s) => acc + s.summary.latest_ndvi, 0) / totalSites).toFixed(3)
    : '0.580';

  const highRiskCount = sitesList.filter(
    (s) => s.summary.vulnerability_level === 'High'
  ).length;

  return (
    <div className="space-y-12 pb-12">
      {/* Hero Card: Split Banner with Horizontal Gradient Blend */}
      <section className="relative overflow-hidden rounded-3xl bg-white border border-border-subtle shadow-card">
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[460px]">
          {/* Left Text Column */}
          <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-center z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-xs font-bold mb-6 w-fit">
              <Sparkles size={14} className="text-brand-600" />
              <span>India Mangrove Satellite Telemetry &bull; SARIMAX Models</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.15] mb-5">
              Mangrove Forest <br />
              <span className="text-brand-600">Vulnerability Assessment</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8 max-w-xl">
              AI-powered monitoring and forecasting for healthier and more resilient mangrove ecosystems.
              Leveraging multi-decadal Sentinel-2 and Landsat spectral data to safeguard India&apos;s coastal buffers.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => setActiveView('dashboard')}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-600/25 transition-all transform hover:-translate-y-0.5"
              >
                <span>Explore Dashboard</span>
                <ArrowRight size={18} />
              </button>

              <button
                onClick={() => setActiveView('map')}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm border border-slate-200 transition-all"
              >
                <MapPin size={18} className="text-brand-600" />
                <span>Interactive Map</span>
              </button>
            </div>

            {/* Quick Metrics Bar inside Hero */}
            <div className="grid grid-cols-3 gap-4 pt-8 mt-8 border-t border-slate-100">
              <div>
                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                  Monitored Sites
                </p>
                <p className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                  {totalSites} Estuaries
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                  Total Canopy
                </p>
                <p className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                  {(totalAreaHa / 1000).toFixed(0)}k ha
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                  Forecast Window
                </p>
                <p className="text-xl sm:text-2xl font-black text-brand-600 mt-0.5">
                  24 Months
                </p>
              </div>
            </div>
          </div>

          {/* Right Image Column with Horizontal Gradient Blend */}
          <div className="lg:col-span-5 relative min-h-[300px] lg:min-h-full overflow-hidden">
            <img
              src="/assets/hero_mangrove.jpg"
              alt="Lush Indian coastal mangrove forest delta"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            {/* Smooth horizontal gradient overlay for seamless blending */}
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-white via-white/40 to-transparent" />
            <div className="absolute bottom-4 right-4 bg-slate-900/75 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-lg border border-white/10 flex items-center gap-2">
              <Satellite size={14} className="text-emerald-400" />
              <span>Multi-Spectral Satellite Imagery</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Feature Cards Row */}
      <section className="space-y-4">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Comprehensive Coastal Intelligence
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Integrated satellite biometrics, predictive modeling, and ecological decision support.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div
            onClick={() => setActiveView('timeseries')}
            className="group bg-white rounded-2xl border border-border-subtle p-7 shadow-card hover:shadow-elevated hover:border-brand-500/40 transition-all duration-200 cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <TrendingUp size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 group-hover:text-brand-700 transition-colors mb-2.5">
                Time Series Forecasting
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Predicts future vegetation health and canopy area using SARIMAX satellite models with 95% confidence bounds up to 2028.
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-brand-600 gap-1 group-hover:translate-x-1 transition-transform">
              <span>Explore Forecasts</span>
              <ChevronRight size={16} />
            </div>
          </div>

          {/* Card 2 */}
          <div
            onClick={() => setActiveView('map')}
            className="group bg-white rounded-2xl border border-border-subtle p-7 shadow-card hover:shadow-elevated hover:border-brand-500/40 transition-all duration-200 cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <MapPin size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 group-hover:text-brand-700 transition-colors mb-2.5">
                Vulnerability Mapping
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Identifies at-risk mangrove regions across 14 Indian sites with real-time ESRI satellite imagery and biometric classification.
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-brand-600 gap-1 group-hover:translate-x-1 transition-transform">
              <span>View Interactive Map</span>
              <ChevronRight size={16} />
            </div>
          </div>

          {/* Card 3 */}
          <div
            onClick={() => setActiveView('dashboard')}
            className="group bg-white rounded-2xl border border-border-subtle p-7 shadow-card hover:shadow-elevated hover:border-brand-500/40 transition-all duration-200 cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <BarChart3 size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 group-hover:text-brand-700 transition-colors mb-2.5">
                Data Driven Insights
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Helps in conservation and sustainable coastal planning through actionable metrics, stress simulation, and multi-site comparison.
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-brand-600 gap-1 group-hover:translate-x-1 transition-transform">
              <span>Access Insights</span>
              <ChevronRight size={16} />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Mangrove Hotspots Strip */}
      <section className="bg-white rounded-2xl border border-border-subtle p-6 shadow-card">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              National Monitoring Sentinel Sites
            </h3>
            <p className="text-xs text-slate-500">
              Click any site to inspect historical canopy trends, forecasts, and stress simulations.
            </p>
          </div>
          <button
            onClick={() => setActiveView('map')}
            className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
          >
            <span>View all 14 sites on map</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sitesList.slice(0, 4).map((site) => (
            <div
              key={site.id}
              onClick={() => {
                setSelectedSiteId(site.id);
                setActiveView('sitedetail');
              }}
              className="p-4 rounded-xl border border-slate-100 hover:border-brand-500/40 hover:bg-brand-50/20 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-500">
                  {site.coordinates.state}
                </span>
                <RiskBadge level={site.summary.vulnerability_level} size="sm" />
              </div>
              <h4 className="font-bold text-sm text-slate-800 group-hover:text-brand-700 transition-colors line-clamp-1">
                {site.displayName}
              </h4>
              <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                <span className="text-slate-500">NDVI: <strong className="text-slate-700">{site.summary.latest_ndvi.toFixed(3)}</strong></span>
                <span className="text-slate-500">Area: <strong className="text-slate-700">{(site.summary.latest_area_ha / 1000).toFixed(1)}k ha</strong></span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
