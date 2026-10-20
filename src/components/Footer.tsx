import React from 'react';
import { Sprout, ShieldCheck, Database, Cpu } from 'lucide-react';
import { ActiveView } from '../types/mangrove';

interface FooterProps {
  setActiveView: (view: ActiveView) => void;
}

export const Footer: React.FC<FooterProps> = ({ setActiveView }) => {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-20 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Col */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white">
                <Sprout size={20} />
              </div>
              <span className="font-extrabold text-xl text-white tracking-tight">
                MangroveWatch
              </span>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Empowering coastal ecologists, forest authorities, and climate planners with high-precision SARIMAX satellite time-series projections and vulnerability diagnostics across 14 vital Indian mangrove ecosystems.
            </p>
            <div className="flex flex-wrap gap-3 text-xs text-slate-400 pt-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700">
                <Database size={13} className="text-emerald-400" /> Sentinel-2 &amp; Landsat
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700">
                <Cpu size={13} className="text-blue-400" /> SARIMAX 24M Forecasting
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700">
                <ShieldCheck size={13} className="text-amber-400" /> Ramsar &amp; Coastal Zones
              </span>
            </div>
          </div>

          {/* Quick Views */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
              System Modules
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  onClick={() => setActiveView('home')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Platform Home
                </button>
              </li>
              <li>
                <button
                  onClick={() => setActiveView('dashboard')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  National Dashboard
                </button>
              </li>
              <li>
                <button
                  onClick={() => setActiveView('map')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Interactive India Satellite Map
                </button>
              </li>
              <li>
                <button
                  onClick={() => setActiveView('timeseries')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  SARIMAX Time Series
                </button>
              </li>
              <li>
                <button
                  onClick={() => setActiveView('compare')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Multi-Site Comparator
                </button>
              </li>
            </ul>
          </div>

          {/* Site Network info */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
              Monitoring Reach
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed mb-3">
              14 Sentinel Sites across East Coast, West Coast, and Andaman &amp; Nicobar archipelagos covering &gt;1.1M hectares of coastal mangrove cover.
            </p>
            <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 text-xs">
              <span className="font-semibold text-emerald-400">Vercel Ready Deployment</span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Dynamic payload adapter with continuous telemetry fallback.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            &copy; {new Date().getFullYear()} MangroveWatch Research Initiative. All rights reserved.
          </div>
          <div className="flex items-center gap-6">
            <span>Coastal Ecosystem Analytics</span>
            <span>Remote Sensing &amp; Biometrics</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
