import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import { SiteData, VulnerabilityLevel } from '../types/mangrove';
import { RiskBadge } from './RiskBadge';
import { ArrowUpRight } from 'lucide-react';

interface LeafletMapProps {
  sites: SiteData[];
  selectedSiteId?: string;
  onSelectSite: (siteId: string) => void;
  className?: string;
  flyToSite?: string;
}

// Helper to smoothly control map position
const MapViewController: React.FC<{
  sites: SiteData[];
  flyToSite?: string;
}> = ({ sites, flyToSite }) => {
  const map = useMap();

  useEffect(() => {
    if (flyToSite) {
      const site = sites.find((s) => s.id === flyToSite);
      if (site) {
        map.flyTo([site.coordinates.lat, site.coordinates.lng], 9, {
          duration: 1.5,
          easeLinearity: 0.25,
        });
      }
    }
  }, [flyToSite, sites, map]);

  return null;
};

export const LeafletMap: React.FC<LeafletMapProps> = ({
  sites,
  selectedSiteId,
  onSelectSite,
  className = 'h-[620px]',
  flyToSite,
}) => {
  // Center of Indian coastline / subcontinent
  const initialCenter: [number, number] = [18.0, 80.5];
  const initialZoom = 5;

  const createMarkerIcon = useMemo(() => {
    return (level: VulnerabilityLevel, isSelected: boolean) => {
      const color =
        level === 'Low' ? '#10B981' : level === 'Moderate' ? '#F59E0B' : '#EF4444';
      const pulseClass =
        level === 'Low'
          ? 'map-marker-pulse-low'
          : level === 'Moderate'
          ? 'map-marker-pulse-mod'
          : 'map-marker-pulse-high';

      const scale = isSelected ? 'scale-125' : 'hover:scale-110';

      return L.divIcon({
        className: 'custom-mangrove-marker-wrapper',
        html: `
          <div class="relative w-8 h-8 flex items-center justify-center cursor-pointer group ${scale} transition-transform duration-200">
            <div class="${pulseClass} absolute w-6 h-6 rounded-full" style="background-color: ${color}; opacity: 0.65;"></div>
            <div class="relative w-4 h-4 rounded-full border-2 border-white shadow-md z-10" style="background-color: ${color};"></div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });
    };
  }, []);

  return (
    <div className={`relative w-full rounded-2xl overflow-hidden border border-border-subtle shadow-card bg-slate-900 ${className}`}>
      <MapContainer
        center={initialCenter}
        zoom={initialZoom}
        minZoom={4}
        maxZoom={14}
        scrollWheelZoom={true}
        className="w-full h-full"
      >
        <MapViewController sites={sites} flyToSite={flyToSite} />

        {/* Esri World Imagery Satellite Tiles */}
        <TileLayer
          attribution='&copy; <a href="https://www.esri.com/">Esri</a>, Earthstar Geographics'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          maxZoom={18}
        />

        {/* Esri World Boundaries and Places Hybrid Labels */}
        <TileLayer
          attribution='Boundaries &copy; Esri'
          url="https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
          opacity={0.8}
        />

        {/* 14 Mangrove Site Markers */}
        {sites.map((site) => {
          const isSelected = site.id === selectedSiteId;
          const icon = createMarkerIcon(site.summary.vulnerability_level, isSelected);

          return (
            <Marker
              key={site.id}
              position={[site.coordinates.lat, site.coordinates.lng]}
              icon={icon}
              eventHandlers={{
                click: () => onSelectSite(site.id),
              }}
            >
              {/* Glassmorphic floating tooltip on hover */}
              <Tooltip
                direction="top"
                offset={[0, -14]}
                opacity={1}
                className="custom-glass-tooltip"
              >
                <div className="p-3 max-w-[240px] text-left">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-bold text-slate-900 text-sm leading-snug">
                      {site.displayName}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mb-2">
                    {site.coordinates.state} &bull; {site.coordinates.region}
                  </p>
                  
                  <div className="grid grid-cols-2 gap-2 text-xs py-1.5 border-y border-slate-100 mb-2">
                    <div>
                      <div className="text-[10px] text-slate-400 font-medium">NDVI (Canopy)</div>
                      <div className="font-bold text-slate-800 text-sm">
                        {site.summary.latest_ndvi.toFixed(3)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-medium">Mangrove Area</div>
                      <div className="font-bold text-slate-800 text-sm">
                        {(site.summary.latest_area_ha / 1000).toFixed(1)}k <span className="text-[10px] font-normal text-slate-500">ha</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <RiskBadge level={site.summary.vulnerability_level} size="sm" />
                    <span className="text-[11px] font-semibold text-brand-600 flex items-center gap-0.5">
                      Explore <ArrowUpRight size={12} />
                    </span>
                  </div>
                </div>
              </Tooltip>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Floating Map Legend Overlay */}
      <div className="absolute bottom-4 left-4 z-[400] bg-white/90 backdrop-blur-md rounded-xl p-3 border border-border-subtle shadow-lg pointer-events-auto">
        <div className="text-xs font-bold text-slate-800 mb-2 uppercase tracking-wider">
          Vulnerability Rating
        </div>
        <div className="flex flex-col gap-1.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#10B981] border border-white shadow-sm shrink-0" />
            <span className="font-medium text-slate-700">Low Risk (NDVI &ge; 0.54)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#F59E0B] border border-white shadow-sm shrink-0" />
            <span className="font-medium text-slate-700">Moderate (0.47 &le; NDVI &lt; 0.54)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#EF4444] border border-white shadow-sm shrink-0" />
            <span className="font-medium text-slate-700">High Risk (NDVI &lt; 0.47)</span>
          </div>
        </div>
      </div>

      {/* Satellite Info Pill */}
      <div className="absolute top-4 right-4 z-[400] bg-slate-900/80 backdrop-blur-md text-white text-[11px] px-3 py-1.5 rounded-lg border border-white/10 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span>Esri World Satellite Imagery &bull; 14 Sentinel/Landsat Sites</span>
      </div>
    </div>
  );
};
