import React, { useState, useEffect } from 'react';
import { ActiveView, AllSitesPayload } from './types/mangrove';
import { loadAllSitesForecasts } from './utils/dataAdapter';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';

// Views
import { HomeView } from './views/HomeView';
import { DashboardView } from './views/DashboardView';
import { MapView } from './views/MapView';
import { TimeSeriesView } from './views/TimeSeriesView';
import { SiteDetailView } from './views/SiteDetailView';
import { CompareView } from './views/CompareView';
import { LoginView } from './views/LoginView';

import { Sprout, Loader2 } from 'lucide-react';

export const App: React.FC = () => {
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [selectedSiteId, setSelectedSiteId] = useState<string>('Sundarbans_WB');
  const [payload, setPayload] = useState<AllSitesPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Sync hash routing if user enters with #map, #dashboard, etc.
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') as ActiveView;
      const validViews: ActiveView[] = [
        'home',
        'dashboard',
        'map',
        'timeseries',
        'compare',
        'sitedetail',
        'login',
      ];
      if (validViews.includes(hash)) {
        setActiveView(hash);
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Update hash when activeView changes
  const handleViewChange = (view: ActiveView) => {
    setActiveView(view);
    window.location.hash = view;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Load dataset
  useEffect(() => {
    let isMounted = true;
    async function fetchData() {
      try {
        setLoading(true);
        const data = await loadAllSitesForecasts();
        if (isMounted) {
          setPayload(data);
          const firstSite = Object.keys(data.sites)[0];
          if (firstSite && !data.sites[selectedSiteId]) {
            setSelectedSiteId(firstSite);
          }
        }
      } catch (err: any) {
        console.error('Failed to load mangrove forecasts:', err);
        if (isMounted) {
          setError(err?.message || 'Error loading dataset');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <AuthProvider>
      <div className="min-h-screen flex flex-col bg-canvas text-slate-800">
        {/* Global Sticky Navigation Bar */}
        <Navbar activeView={activeView} setActiveView={handleViewChange} />

        {/* Main Content Area */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
          {loading ? (
            <div className="min-h-[500px] flex flex-col items-center justify-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600 shadow-sm animate-pulse">
                <Sprout size={32} />
              </div>
              <div className="text-center">
                <h3 className="font-extrabold text-slate-900 text-lg">
                  Loading MangroveWatch Satellite Telemetry...
                </h3>
                <p className="text-xs text-slate-500 mt-1 flex items-center justify-center gap-2">
                  <Loader2 size={14} className="animate-spin text-brand-600" />
                  <span>Synthesizing SARIMAX 24-Month Forecast Horizon</span>
                </p>
              </div>
            </div>
          ) : error || !payload ? (
            <div className="min-h-[400px] flex flex-col items-center justify-center p-6 bg-white rounded-2xl border border-rose-200 shadow-card">
              <h3 className="text-lg font-bold text-rose-700">Unable to load dataset</h3>
              <p className="text-xs text-slate-500 mt-2">{error}</p>
            </div>
          ) : (
            <>
              {activeView === 'home' && (
                <HomeView
                  payload={payload}
                  setActiveView={handleViewChange}
                  setSelectedSiteId={setSelectedSiteId}
                />
              )}

              {activeView === 'dashboard' && (
                <DashboardView
                  payload={payload}
                  setActiveView={handleViewChange}
                  setSelectedSiteId={setSelectedSiteId}
                />
              )}

              {activeView === 'map' && (
                <MapView
                  payload={payload}
                  setActiveView={handleViewChange}
                  selectedSiteId={selectedSiteId}
                  setSelectedSiteId={setSelectedSiteId}
                />
              )}

              {activeView === 'timeseries' && (
                <TimeSeriesView
                  payload={payload}
                  selectedSiteId={selectedSiteId}
                  setSelectedSiteId={setSelectedSiteId}
                  setActiveView={handleViewChange}
                />
              )}

              {activeView === 'sitedetail' && (
                <SiteDetailView
                  payload={payload}
                  selectedSiteId={selectedSiteId}
                  setSelectedSiteId={setSelectedSiteId}
                  setActiveView={handleViewChange}
                />
              )}

              {activeView === 'compare' && (
                <CompareView
                  payload={payload}
                  setActiveView={handleViewChange}
                  setSelectedSiteId={setSelectedSiteId}
                />
              )}

              {activeView === 'login' && (
                <LoginView setActiveView={handleViewChange} />
              )}
            </>
          )}
        </main>

        {/* Global Footer */}
        <Footer setActiveView={handleViewChange} />
      </div>
    </AuthProvider>
  );
};

export default App;
