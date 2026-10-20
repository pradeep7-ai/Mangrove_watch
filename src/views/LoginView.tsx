import React, { useState } from 'react';
import { ActiveView } from '../types/mangrove';
import { useAuth } from '../context/AuthContext';
import { Sprout, LogIn, Lock, Mail, ShieldCheck, ArrowRight, UserCheck } from 'lucide-react';

interface LoginViewProps {
  setActiveView: (view: ActiveView) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ setActiveView }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('researcher@mangrovewatch.gov.in');
  const [password, setPassword] = useState('••••••••••••');
  const [rememberMe, setRememberMe] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(email);
    setActiveView('dashboard');
  };

  const handleDemoLogin = () => {
    login('ananya.sharma@coastal-ecology.res.in', 'Dr. Ananya Sharma');
    setActiveView('dashboard');
  };

  return (
    <div className="max-w-5xl mx-auto my-6 rounded-3xl overflow-hidden bg-white border border-border-subtle shadow-elevated">
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        {/* Left Half: Full-height mangrove photograph with overlay */}
        <div className="lg:col-span-6 relative p-8 sm:p-12 flex flex-col justify-between text-white overflow-hidden min-h-[260px] lg:min-h-full">
          <img
            src="/assets/login_mangrove.jpg"
            alt="Mangrove forest river sanctuary"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          {/* Deep dark green gradient tint */}
          <div className="absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-900/80 to-brand-800/60" />

          {/* Top Branding in Overlay */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <Sprout size={22} className="text-emerald-300" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight">MangroveWatch</span>
              <p className="text-[11px] text-emerald-200">National Research Telemetry</p>
            </div>
          </div>

          {/* Inspirational Quote in Overlay */}
          <div className="relative z-10 space-y-4 my-auto py-8">
            <blockquote className="text-lg sm:text-xl font-medium leading-relaxed italic text-emerald-50">
              &ldquo;Mangroves are the living seawalls of our coasts&mdash;anchoring soil, sheltering biodiversity, and shielding millions from cyclonic surges.&rdquo;
            </blockquote>
            <div className="flex items-center gap-3 text-xs text-emerald-300 font-semibold">
              <ShieldCheck size={16} />
              <span>MoEFCC &bull; National Mangrove Conservation Initiative</span>
            </div>
          </div>

          {/* Footer note in Overlay */}
          <div className="relative z-10 text-[11px] text-emerald-200/80">
            SARIMAX Biometric Time-Series &bull; Sentinel-2 &amp; Landsat Calibration
          </div>
        </div>

        {/* Right Half: Clean Modern Login Form */}
        <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center bg-white">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Researcher Portal
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Sign in to access high-resolution SARIMAX predictive models, stress simulation, and geospatial data feeds.
              </p>
            </div>

            {/* Quick One-Click Demo Login */}
            <button
              onClick={handleDemoLogin}
              type="button"
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-brand-50 border border-brand-200 text-brand-900 hover:bg-brand-100 transition-colors group cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
                  <UserCheck size={18} />
                </div>
                <div>
                  <div className="text-xs font-bold text-brand-950 flex items-center gap-1.5">
                    <span>One-Click Demo Researcher Login</span>
                    <span className="px-1.5 py-0.2 bg-emerald-200 text-emerald-900 text-[10px] rounded-full font-bold">
                      Instant
                    </span>
                  </div>
                  <p className="text-[11px] text-brand-700">
                    Sign in as Dr. Ananya Sharma (Lead Coastal Ecologist)
                  </p>
                </div>
              </div>
              <ArrowRight size={16} className="text-brand-600 group-hover:translate-x-1 transition-transform" />
            </button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-xs text-slate-400 uppercase font-semibold">
                or sign in manually
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@institution.gov.in"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-600 select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500"
                  />
                  <span>Remember credentials</span>
                </label>
                <a
                  href="#forgot"
                  onClick={(e) => {
                    e.preventDefault();
                    alert('Password reset link sent to registered institutional email.');
                  }}
                  className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                >
                  Forgot password?
                </a>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn size={16} />
                <span>Sign in to Dashboard</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
