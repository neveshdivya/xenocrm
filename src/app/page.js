'use client';

import { useState, useEffect } from 'react';
import { 
  Sparkles, BarChart3, Users, Layers, PlayCircle, LogOut, ShieldCheck, Menu, X
} from 'lucide-react';

import Auth from '../components/Auth';
import Dashboard from '../components/Dashboard';
import Customers from '../components/Customers';
import Segments from '../components/Segments';
import Campaigns from '../components/Campaigns';

export default function Home() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard, customers, segments, campaigns
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Check current session
  const checkSession = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (data.authenticated) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch (err) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/me', { method: 'POST' });
      setUser(null);
      setActiveTab('dashboard');
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  const selectTab = (tab) => {
    setActiveTab(tab);
    setSidebarOpen(false); // Close sidebar on mobile after selection
  }

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-[#020617]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
          <span className="text-slate-400 text-sm font-medium animate-pulse">Initializing ShopperFlow workspace...</span>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return <Auth onLoginSuccess={(u) => setUser(u)} />;
  }

  // Main Workspace Shell
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row relative overflow-hidden">
      {/* Absolute decorative gradient glow blobs */}
      <div className="absolute w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-[120px] -top-80 -left-60 -z-10 animate-pulse-glow"></div>
      <div className="absolute w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[100px] -bottom-60 -right-40 -z-10 animate-pulse-glow" style={{ animationDelay: '2s' }}></div>

      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white/90 backdrop-blur-md border-b border-slate-200 z-20 shadow-sm relative">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-extrabold text-slate-900 tracking-tight">ShopperFlow</span>
        </div>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors">
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* 1. Sidebar Navigation */}
      <aside className={`fixed inset-y-0 left-0 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-transform duration-300 ease-in-out w-72 border-r border-slate-200 bg-white/95 backdrop-blur-xl flex flex-col justify-between flex-shrink-0 z-30 shadow-2xl md:shadow-sm`}>
        <div>
          {/* Logo Branding */}
          <div className="hidden md:flex p-6 border-b border-slate-100 items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/25 flex-shrink-0 transition-transform hover:scale-105 hover:rotate-3 duration-300">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-extrabold text-slate-900 block tracking-tight">ShopperFlow</span>
              <span className="text-[10px] uppercase font-bold text-indigo-600 block tracking-widest mt-0.5">AI Engine</span>
            </div>
          </div>

          {/* Navigation links */}
          <nav className="p-5 space-y-2 mt-4 md:mt-0">
            <button
              onClick={() => selectTab('dashboard')}
              className={`w-full flex items-center gap-3.5 px-4.5 py-3.5 rounded-xl text-sm font-bold tracking-wide transition-all duration-300 cursor-pointer group ${
                activeTab === 'dashboard'
                  ? 'bg-indigo-50 border border-indigo-100 text-indigo-700 shadow-sm translate-x-1'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent hover:translate-x-1'
              }`}
            >
              <BarChart3 className={`w-4.5 h-4.5 flex-shrink-0 transition-transform group-hover:scale-110 ${activeTab === 'dashboard' ? 'text-indigo-600' : ''}`} />
              <span>Executive Analytics</span>
            </button>

            <button
              onClick={() => selectTab('customers')}
              className={`w-full flex items-center gap-3.5 px-4.5 py-3.5 rounded-xl text-sm font-bold tracking-wide transition-all duration-300 cursor-pointer group ${
                activeTab === 'customers'
                  ? 'bg-indigo-50 border border-indigo-100 text-indigo-700 shadow-sm translate-x-1'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent hover:translate-x-1'
              }`}
            >
              <Users className={`w-4.5 h-4.5 flex-shrink-0 transition-transform group-hover:scale-110 ${activeTab === 'customers' ? 'text-indigo-600' : ''}`} />
              <span>Shopper Directory</span>
            </button>

            <button
              onClick={() => selectTab('segments')}
              className={`w-full flex items-center gap-3.5 px-4.5 py-3.5 rounded-xl text-sm font-bold tracking-wide transition-all duration-300 cursor-pointer group ${
                activeTab === 'segments'
                  ? 'bg-indigo-50 border border-indigo-100 text-indigo-700 shadow-sm translate-x-1'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent hover:translate-x-1'
              }`}
            >
              <Layers className={`w-4.5 h-4.5 flex-shrink-0 transition-transform group-hover:scale-110 ${activeTab === 'segments' ? 'text-indigo-600' : ''}`} />
              <span>Audience Segments</span>
            </button>

            <button
              onClick={() => selectTab('campaigns')}
              className={`w-full flex items-center gap-3.5 px-4.5 py-3.5 rounded-xl text-sm font-bold tracking-wide transition-all duration-300 cursor-pointer group ${
                activeTab === 'campaigns'
                  ? 'bg-indigo-50 border border-indigo-100 text-indigo-700 shadow-sm translate-x-1'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent hover:translate-x-1'
              }`}
            >
              <PlayCircle className={`w-4.5 h-4.5 flex-shrink-0 transition-transform group-hover:scale-110 ${activeTab === 'campaigns' ? 'text-indigo-600 animate-pulse' : ''}`} />
              <span>Campaigns & Copilot</span>
            </button>
          </nav>
        </div>

        {/* 2. User profile card & logout */}
        <div className="p-5 border-t border-slate-100 space-y-4 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center font-bold text-indigo-700 text-sm border border-indigo-200 flex-shrink-0 shadow-sm">
              {user.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div className="truncate flex-1">
              <span className="text-sm font-bold text-slate-900 block truncate">{user.name}</span>
              <span className="text-xs text-slate-500 block truncate">{user.email}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-emerald-700 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Marketer</span>
            </div>

            <button
              onClick={handleLogout}
              className="p-2 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg text-slate-500 hover:text-rose-600 transition-all cursor-pointer shadow-sm hover:shadow active:scale-95"
              title="Logout session"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-20 md:hidden animate-fade-in"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* 3. Main Workspace Pane */}
      <main className="flex-1 p-5 md:p-8 lg:p-12 overflow-y-auto h-[calc(100vh-64px)] md:h-screen w-full">
        <div className="max-w-7xl mx-auto pb-10">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'customers' && <Customers />}
          {activeTab === 'segments' && <Segments />}
          {activeTab === 'campaigns' && <Campaigns />}
        </div>
      </main>
    </div>
  );
}
