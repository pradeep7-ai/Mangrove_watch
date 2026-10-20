import React, { useState, useMemo } from 'react';
import { ActiveView, AllSitesPayload, VulnerabilityLevel } from '../types/mangrove';
import { LeafletMap } from '../components/LeafletMap';
import { RiskBadge } from '../components/RiskBadge';
import { 
  Search, 
  MapPin, 
  Layers, 
  ArrowUpRight, 
  Compass, 
  Info,
  Filter
} from 'lucide-react';

interface MapViewProps {
  payload: AllSitesPayload;
  setActiveView: (view: ActiveView) => void;
  selectedSiteId: string;
  setSelectedSiteId: (siteId: string) => void;
}

export const MapView: React.FC<MapViewProps> = ({
  payload,
  setActiveView,
  selectedSiteId,
  setSelectedSiteId,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<VulnerabilityLevel | 'All'>('All');
  const [flyTarget, setFlyTarget] = useState<string | undefined>(selectedSiteId);

  const sites = useMemo(() => Object.values(payload.sites), [payload]);

  const filteredSites = useMemo(() => {
    return sites.filter((site) => {
      const matchesSearch =
        site.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        site.coordinates.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
        site.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRisk =
        riskFilter === 'All' || site.summary.vulnerability_level === riskFilter;
      return matchesSearch && matchesRisk;
    });
  }, [sites, searchQuery, riskFilter]);

  const handleSelectAndOpen = (siteId: string) => {
    setSelectedSiteId(siteId);
    setFlyTarget(siteId);
    // Smoothly switch to Site Detail
    setActiveView('sitedetail');
  };

  const handleFlyOnly = (siteId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedSiteId(siteId);
    setFlyTarget(siteId);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Site Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Explore mangrove health and vulnerability across all locations with interactive ESRI satellite telemetry.
          </p>
        </div>

        {/* Quick summary counters */}
        <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-2xl border border-border-subtle shadow-sm text-xs font-semibold">
          <span className="flex items-center gap-1.5 text-emerald-700">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            {sites.filter((s) => s.summary.vulnerability_level === 'Low').length} Low
          </span>
          <span className="text-slate-300">|</span>
          <span className="flex items-center gap-1.5 text-amber-700">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            {sites.filter((s) => s.summary.vulnerability_level === 'Moderate').length} Mod
          </span>
          <span className="text-slate-300">|</span>
          <span className="flex items-center gap-1.5 text-rose-700">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            {sites.filter((s) => s.summary.vulnerability_level === 'High').length} High
          </span>
        </div>
      </div>

      {/* Split Container: 75% Map / 25% Sites Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left (75% width on large screens = 9 cols) */}
        <div className="lg:col-span-8 xl:col-span-9 h-[620px] relative">
          <LeafletMap
            sites={sites}
            selectedSiteId={selectedSiteId}
            onSelectSite={handleSelectAndOpen}
            flyToSite={flyTarget}
            className="h-full"
          />
        </div>

        {/* Right (25% width on large screens = 3 or 4 cols) */}
        <div className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl border border-border-subtle shadow-card p-5 h-[620px] flex flex-col">
          <div className="mb-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MapPin size={18} className="text-brand-600" />
                <span>Sites Directory</span>
              </h2>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {filteredSites.length} of {sites.length}
              </span>
            </div>

            {/* Search Input */}
            <div className="relative mb-3">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search site or state..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
              />
            </div>

            {/* Filter Pills */}
            <div className="flex gap-1 overflow-x-auto pb-1 text-[11px]">
              {(['All', 'Low', 'Moderate', 'High'] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setRiskFilter(lvl)}
                  className={`px-2.5 py-1 rounded-lg font-semibold shrink-0 transition-all ${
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

          {/* Scrollable Sites Directory Panel */}
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {filteredSites.map((site) => {
              const isSelected = site.id === selectedSiteId;
              const level = site.summary.vulnerability_level;
              const dotColor =
                level === 'Low'
                  ? 'bg-emerald-500'
                  : level === 'Moderate'
                  ? 'bg-amber-500'
                  : 'bg-rose-500';

              return (
                <div
                  key={site.id}
                  onClick={() => handleSelectAndOpen(site.id)}
                  className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                    isSelected
                      ? 'border-brand-600 bg-brand-50/50 ring-1 ring-brand-600/20'
                      : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${dotColor} shrink-0`} />
                      <span className="font-bold text-slate-900 line-clamp-1">
                        {site.displayName}
                      </span>
                    </div>
                    <RiskBadge level={site.summary.vulnerability_level} size="sm" showIcon={false} />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pl-4.5">
                    <span>{site.coordinates.state}</span>
                    <span className="font-semibold text-slate-700">
                      NDVI: {site.summary.latest_ndvi.toFixed(3)}
                    </span>
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100/80 flex items-center justify-between text-[11px] pl-4.5">
                    <span className="text-slate-400">
                      {(site.summary.latest_area_ha / 1000).toFixed(1)}k ha
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => handleFlyOnly(site.id, e)}
                        className="text-slate-600 hover:text-brand-700 font-medium hover:underline"
                        title="Center map on this site"
                      >
                        Fly to
                      </button>
                      <span className="text-brand-600 font-bold flex items-center">
                        Details &rarr;
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredSites.length === 0 && (
              <div className="text-center py-8 text-slate-400 text-xs">
                No mangrove sites match the query.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
