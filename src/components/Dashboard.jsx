'use client';

import { useState, useEffect } from 'react';
import { 
  Users, TrendingUp, RefreshCw, Layers, Send, Eye, ShieldAlert,
  MousePointerClick, CheckSquare, BarChart3, ArrowUpRight
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, Legend
} from 'recharts';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/campaigns/metrics');
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to load dashboard metrics", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setIsMounted(true);
    fetchMetrics();
  }, []);

  if (!isMounted) return null;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
          <span className="text-slate-400 text-sm font-medium animate-pulse">Assembling live metrics...</span>
        </div>
      </div>
    );
  }

  const { summary, channelBreakdown, acquisitionBreakdown, demographics, recentCampaigns, topSegments } = data || {};

  // Formatter for currency
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Convert Channel breakdown into charts data
  const channelChartData = Object.keys(channelBreakdown || {}).map(key => ({
    name: key,
    Sent: channelBreakdown[key].sent,
    Delivered: channelBreakdown[key].delivered,
    Opened: channelBreakdown[key].opened,
    Clicked: channelBreakdown[key].clicked,
    Converted: channelBreakdown[key].converted
  }));

  // Pie colors
  const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#3b82f6', '#10b981', '#f59e0b'];

  return (
    <div className="space-y-8 lg:space-y-12 animate-fade-in">
      {/* Upper header action */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Executive Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Real-time shopper engagement metrics and conversion funnels.</p>
        </div>
        <button 
          onClick={fetchMetrics}
          className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 hover:border-indigo-200 hover:text-indigo-600 rounded-xl text-slate-700 text-sm font-semibold cursor-pointer transition-all active:scale-95 shadow-sm hover:shadow-md"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
        {/* LTV / Revenue */}
        <div className="glass-card p-6 flex items-center justify-between group">
          <div>
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block mb-1">Total Sales Revenue</span>
            <span className="text-3xl font-extrabold text-slate-900 block tracking-tight group-hover:text-indigo-600 transition-colors">{formatCurrency(summary.revenue || 0)}</span>
            <span className="text-emerald-600 text-xs font-semibold flex items-center gap-0.5 mt-2">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+14.2% MoM lift</span>
            </span>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shadow-sm group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
            <TrendingUp className="w-7 h-7" />
          </div>
        </div>

        {/* Total Shoppers */}
        <div className="glass-card p-6 flex items-center justify-between group">
          <div>
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block mb-1">Total Customer Base</span>
            <span className="text-3xl font-extrabold text-slate-900 block tracking-tight group-hover:text-indigo-600 transition-colors">{summary.totalCustomers.toLocaleString()}</span>
            <span className="text-indigo-600 text-xs font-semibold block mt-2">
              Active Users: {summary.activeCustomers.toLocaleString()} ({(summary.totalCustomers > 0 ? Math.round((summary.activeCustomers / summary.totalCustomers) * 100) : 0)}%)
            </span>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300">
            <Users className="w-7 h-7" />
          </div>
        </div>

        {/* Campaigns Count */}
        <div className="glass-card p-6 flex items-center justify-between group">
          <div>
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block mb-1">Dispatched Campaigns</span>
            <span className="text-3xl font-extrabold text-slate-900 block tracking-tight group-hover:text-purple-600 transition-colors">{summary.campaignsCount}</span>
            <span className="text-purple-600 text-xs font-semibold block mt-2">
              Active: {summary.activeCampaigns} | Completed: {summary.campaignsCount - summary.activeCampaigns}
            </span>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shadow-sm group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
            <Layers className="w-7 h-7" />
          </div>
        </div>

        {/* E2E Conversion Rate */}
        <div className="glass-card p-6 flex items-center justify-between group">
          <div>
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block mb-1">Funnel Conversion Rate</span>
            <span className="text-3xl font-extrabold text-slate-900 block tracking-tight group-hover:text-pink-600 transition-colors">{summary.conversionRate}%</span>
            <span className="text-pink-600 text-xs font-semibold block mt-2">
              Out of {summary.clickedCount.toLocaleString()} clicks
            </span>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-pink-50 border border-pink-100 flex items-center justify-center text-pink-600 shadow-sm group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300">
            <BarChart3 className="w-7 h-7" />
          </div>
        </div>
      </div>

      {/* Campaign Funnel Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 md:gap-6">
        <div className="glass-card p-5 bg-slate-50/50 border-slate-200/60 shadow-sm hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-500 text-xs font-medium">Dispatched</span>
            <Send className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 transition-colors" />
          </div>
          <span className="text-2xl font-extrabold text-slate-900 block">{summary.sentCount.toLocaleString()}</span>
        </div>
        
        <div className="glass-card p-5 bg-slate-50/50 border-slate-200/60 shadow-sm hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-500 text-xs font-medium">Delivered</span>
            <CheckSquare className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" />
          </div>
          <span className="text-2xl font-extrabold text-slate-900 block">{summary.deliveredCount.toLocaleString()}</span>
          <span className="text-[11px] text-emerald-600 font-bold mt-1 block">{summary.deliveryRate}% Rate</span>
        </div>

        <div className="glass-card p-5 bg-slate-50/50 border-slate-200/60 shadow-sm hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-500 text-xs font-medium">Opened</span>
            <Eye className="w-4 h-4 text-indigo-500 group-hover:scale-110 transition-transform" />
          </div>
          <span className="text-2xl font-extrabold text-slate-900 block">{summary.openedCount.toLocaleString()}</span>
          <span className="text-[11px] text-indigo-600 font-bold mt-1 block">{summary.openRate}% Rate</span>
        </div>

        <div className="glass-card p-5 bg-slate-50/50 border-slate-200/60 shadow-sm hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-500 text-xs font-medium">Clicked</span>
            <MousePointerClick className="w-4 h-4 text-purple-500 group-hover:scale-110 transition-transform" />
          </div>
          <span className="text-2xl font-extrabold text-slate-900 block">{summary.clickedCount.toLocaleString()}</span>
          <span className="text-[11px] text-purple-600 font-bold mt-1 block">{summary.clickRate}% CTR</span>
        </div>

        <div className="glass-card p-5 bg-slate-50/50 border-slate-200/60 shadow-sm hover:shadow-md transition-shadow col-span-2 lg:col-span-1 group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-500 text-xs font-medium">Converted</span>
            <TrendingUp className="w-4 h-4 text-pink-500 group-hover:scale-110 transition-transform" />
          </div>
          <span className="text-2xl font-extrabold text-slate-900 block">{summary.convertedCount.toLocaleString()}</span>
          <span className="text-[11px] text-pink-600 font-bold mt-1 block">{summary.conversionRate}% Conv.</span>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        {/* Channel comparison bar chart */}
        <div className="glass-panel p-6 lg:col-span-2 flex flex-col h-[380px]">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-4">Channel Outflow & Actions</h3>
          <div className="flex-1 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={channelChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,23,42,0.05)" />
                <XAxis dataKey="name" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid rgba(15,23,42,0.1)', borderRadius: '8px' }}
                  labelStyle={{ color: '#0f172a', fontWeight: 'bold' }}
                />
                <Legend />
                <Bar dataKey="Delivered" fill="#10b981" />
                <Bar dataKey="Opened" fill="#6366f1" />
                <Bar dataKey="Clicked" fill="#a855f7" />
                <Bar dataKey="Converted" fill="#ec4899" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Acquisition Source Pie chart */}
        <div className="glass-panel p-6 flex flex-col h-[380px]">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-4">Acquisition Channels</h3>
          <div className="flex-1 relative text-xs flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={acquisitionBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="count"
                >
                  {acquisitionBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid rgba(15,23,42,0.1)', borderRadius: '8px' }}
                  formatter={(value, name, props) => [`${value} customers (${formatCurrency(props.payload.revenue)})`, name]}
                />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Center label */}
            <div className="absolute text-center">
              <span className="text-[10px] text-slate-400 block uppercase font-medium">Acquired</span>
              <span className="text-lg font-bold text-slate-800 block">{summary.totalCustomers}</span>
            </div>
          </div>
          {/* Legend Grid */}
          <div className="grid grid-cols-2 gap-2 mt-4 text-[11px] text-slate-500 max-h-[100px] overflow-y-auto pr-1">
            {acquisitionBreakdown.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                <span className="truncate">{entry.name} ({entry.count})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom tables row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        {/* Saved Segments & Sizes */}
        <div className="glass-panel p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Top Audience Segments</h3>
            <span className="text-[11px] text-indigo-600 font-semibold cursor-pointer flex items-center gap-0.5 hover:underline">
              <span>View all</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="space-y-3">
            {topSegments && topSegments.length > 0 ? (
              topSegments.map(seg => {
                const percentage = Math.round((seg.size / summary.totalCustomers) * 100);
                return (
                  <div key={seg.id} className="p-3 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">{seg.name}</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">{seg.size.toLocaleString()} matched contacts</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-indigo-600 block">{percentage}%</span>
                      <span className="text-[9px] text-slate-400 block uppercase font-medium">of total base</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6 text-slate-400 text-xs">
                No audience segments defined yet. Head to Segment Builder!
              </div>
            )}
          </div>
        </div>

        {/* Recent Campaign Performance */}
        <div className="glass-panel p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Recent Campaign Status</h3>
            <span className="text-[11px] text-indigo-600 font-semibold cursor-pointer flex items-center gap-0.5 hover:underline">
              <span>View history</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="space-y-3">
            {recentCampaigns && recentCampaigns.length > 0 ? (
              recentCampaigns.map(camp => {
                let statusColor = "bg-slate-100 text-slate-600 border-slate-200";
                if (camp.status === 'PROCESSING') statusColor = "bg-amber-50 text-amber-700 border-amber-200 animate-pulse";
                if (camp.status === 'COMPLETED') statusColor = "bg-emerald-50 text-emerald-700 border-emerald-200";
                if (camp.status === 'FAILED') statusColor = "bg-rose-50 text-rose-750 border-rose-200";

                return (
                  <div key={camp.id} className="p-3 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">{camp.name}</span>
                        <span className="text-[9px] text-indigo-600 px-1.5 py-0.5 bg-indigo-50 border border-indigo-100 rounded font-semibold font-mono">{camp.channel}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 block mt-1.5">Conversions: <span className="font-semibold text-slate-700">{camp.convertedCount}</span> | Clicks: <span className="font-semibold text-slate-700">{camp.clickedCount}</span></span>
                    </div>
                    <div>
                      <span className={`px-2.5 py-0.5 text-[9px] font-bold border rounded-full uppercase tracking-wider block text-center ${statusColor}`}>
                        {camp.status}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6 text-slate-400 text-xs">
                No campaigns generated yet. Talk to the Campaign Copilot!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
