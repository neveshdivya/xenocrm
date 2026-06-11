'use client';

import { useState, useEffect } from 'react';
import { Search, SlidersHorizontal, ShoppingBag, Eye, X, Compass, Phone, Mail, MapPin, Calendar, Tag } from 'lucide-react';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [genderFilter, setGenderFilter] = useState('');
  const [ageFilter, setAgeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');

  // Selected customer details
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        search,
        limit: '150' // Return enough customers for lists
      });
      const res = await fetch(`/api/customers?${queryParams}`);
      const data = await res.json();
      
      let filtered = data.customers || [];
      setTotalCount(data.totalCount || 0);

      // Perform local filtering on demographics to avoid backend round-trips
      if (genderFilter) {
        filtered = filtered.filter(c => c.gender === genderFilter);
      }
      if (ageFilter) {
        filtered = filtered.filter(c => {
          if (ageFilter === '18-24') return c.age >= 18 && c.age <= 24;
          if (ageFilter === '25-34') return c.age >= 25 && c.age <= 34;
          if (ageFilter === '35-44') return c.age >= 35 && c.age <= 44;
          if (ageFilter === '45+') return c.age >= 45;
          return true;
        });
      }
      if (categoryFilter) {
        filtered = filtered.filter(c => c.preferences && c.preferences.includes(categoryFilter));
      }
      if (sourceFilter) {
        filtered = filtered.filter(c => c.acquisitionSource === sourceFilter);
      }

      setCustomers(filtered);
    } catch (err) {
      console.error("Failed to load customers", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomerDetail = async (id) => {
    try {
      setLoadingDetail(true);
      setSelectedCustomerId(id);
      const res = await fetch(`/api/customers/${id}`);
      const data = await res.json();
      setSelectedCustomer(data.customer);
    } catch (err) {
      console.error("Failed to load customer details", err);
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [search, genderFilter, ageFilter, categoryFilter, sourceFilter]);

  const clearFilters = () => {
    setGenderFilter('');
    setAgeFilter('');
    setCategoryFilter('');
    setSourceFilter('');
    setSearch('');
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 animate-fade-in relative">
      
      {/* Sidebar Filters */}
      <div className="glass-panel p-6 h-fit lg:col-span-1 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Demographics</span>
          </div>
          <button 
            onClick={clearFilters}
            className="text-[10px] text-slate-400 hover:text-indigo-600 hover:underline transition-all"
          >
            Clear All
          </button>
        </div>

        {/* Search */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Search Shopper</label>
          <div className="relative">
            <input
              type="text"
              placeholder="Name, email, city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 glass-input bg-white text-xs border-slate-200 placeholder-slate-400"
            />
            <Search className="w-3.5 h-3.5 absolute left-3 top-3.0 text-slate-400" />
          </div>
        </div>

        {/* Gender Filter */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Gender</label>
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="w-full glass-input bg-white text-xs border-slate-200 py-2"
          >
            <option value="">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Non-binary">Non-binary</option>
          </select>
        </div>

        {/* Age Filter */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Age Range</label>
          <select
            value={ageFilter}
            onChange={(e) => setAgeFilter(e.target.value)}
            className="w-full glass-input bg-white text-xs border-slate-200 py-2"
          >
            <option value="">All Ages</option>
            <option value="18-24">18 - 24 years</option>
            <option value="25-34">25 - 34 years</option>
            <option value="35-44">35 - 44 years</option>
            <option value="45+">45+ years</option>
          </select>
        </div>

        {/* Product Category Preference Filter */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Preferred Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full glass-input bg-white text-xs border-slate-200 py-2"
          >
            <option value="">All Categories</option>
            <option value="Beauty">Beauty</option>
            <option value="Skincare">Skincare</option>
            <option value="Apparel">Apparel</option>
            <option value="Fitness">Fitness</option>
            <option value="Electronics">Electronics</option>
          </select>
        </div>

        {/* Acquisition Source Filter */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Acquisition Channel</label>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="w-full glass-input bg-white text-xs border-slate-200 py-2"
          >
            <option value="">All Channels</option>
            <option value="Instagram">Instagram</option>
            <option value="Google Search">Google Search</option>
            <option value="Facebook Ads">Facebook Ads</option>
            <option value="Referral">Referral</option>
            <option value="Direct">Direct</option>
            <option value="YouTube">YouTube</option>
            <option value="TikTok">TikTok</option>
          </select>
        </div>
      </div>

      {/* Main Customers List */}
      <div className="glass-panel p-6 lg:col-span-3 flex flex-col min-h-[500px]">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 border-b border-slate-100 pb-4 mb-6">
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Shoppers Directory</h2>
          <span className="text-xs text-indigo-600 font-semibold bg-indigo-50 px-3 py-1.5 rounded-full shadow-sm">
            Showing {customers.length} of {totalCount} contacts
          </span>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
          </div>
        ) : customers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-150 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-3 pr-2">Name</th>
                  <th className="py-3 px-2">Demographics</th>
                  <th className="py-3 px-2">LTV (Spend)</th>
                  <th className="py-3 px-2">Orders</th>
                  <th className="py-3 pl-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-b border-slate-100 hover:bg-indigo-50/30 hover:shadow-[0_2px_10px_-3px_rgba(79,70,229,0.1)] transition-all duration-300 group transform hover:-translate-y-[1px]">
                    <td className="py-4 pr-2">
                      <span className="font-bold text-slate-800 block text-sm group-hover:text-indigo-700 transition-colors">{c.name}</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">{c.email}</span>
                    </td>
                    <td className="py-4 px-2">
                      <span className="text-slate-700 font-medium block">{c.city || 'N/A'}</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">{c.gender}, {c.age} yrs</span>
                    </td>
                    <td className="py-4 px-2">
                      <span className="font-bold text-indigo-600 block">{formatCurrency(c.lifetimeValue)}</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">{c.acquisitionSource}</span>
                    </td>
                    <td className="py-4 px-2">
                      <span className="font-bold text-slate-700 block">{c.orderCount} purchases</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">
                        Last: {c.lastPurchaseDate ? new Date(c.lastPurchaseDate).toLocaleDateString() : 'Never'}
                      </span>
                    </td>
                    <td className="py-4 pl-2 text-right">
                      <button 
                        onClick={() => fetchCustomerDetail(c.id)}
                        className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-white hover:bg-indigo-600 hover:border-indigo-600 transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-95 shadow-sm hover:shadow-md"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-bold">Details</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-center items-center py-12 text-slate-400">
            <Compass className="w-8 h-8 mb-2 text-slate-300 animate-pulse" />
            <span className="text-xs">No shoppers match these criteria. Try adjustments!</span>
          </div>
        )}
      </div>

      {/* Slide-out Customer Detail Drawer */}
      {selectedCustomerId && (
        <div className="fixed inset-0 bg-slate-950/30 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-lg bg-white h-screen rounded-l-2xl border-l border-slate-200 shadow-2xl p-8 flex flex-col animate-slide-in relative overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-start border-b border-slate-100 pb-4 mb-6">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-600">Shopper Profile Detail</span>
                {loadingDetail ? (
                  <div className="h-6 w-36 bg-slate-150 animate-pulse rounded mt-1"></div>
                ) : (
                  <h3 className="text-2xl font-bold text-slate-900 mt-1">{selectedCustomer?.name}</h3>
                )}
              </div>
              <button 
                onClick={() => { setSelectedCustomerId(null); setSelectedCustomer(null); }}
                className="p-1.5 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingDetail ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
              </div>
            ) : selectedCustomer ? (
              <div className="space-y-6 flex-1">
                {/* Contact info card */}
                <div className="p-5 bg-slate-50 border border-slate-100 rounded-xl space-y-3 text-xs text-slate-600">
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-indigo-500" />
                    <span className="font-semibold">{selectedCustomer.email}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-indigo-500" />
                    <span>{selectedCustomer.phone || 'No phone recorded'}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-indigo-500" />
                    <span>{selectedCustomer.city || 'Unknown location'}</span>
                  </div>
                </div>

                {/* Metrics grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4.5 bg-slate-50/70 border border-slate-100/80 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-0.5">Lifetime Value</span>
                    <span className="text-lg font-extrabold text-indigo-600">{formatCurrency(selectedCustomer.lifetimeValue)}</span>
                  </div>
                  <div className="p-4.5 bg-slate-50/70 border border-slate-100/80 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-0.5">Total Orders</span>
                    <span className="text-lg font-extrabold text-slate-800">{selectedCustomer.orderCount} purchases</span>
                  </div>
                  <div className="p-4.5 bg-slate-50/70 border border-slate-100/80 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-0.5">Acquisition Source</span>
                    <span className="text-xs font-semibold text-slate-700 mt-1 block">{selectedCustomer.acquisitionSource || 'Direct'}</span>
                  </div>
                  <div className="p-4.5 bg-slate-50/70 border border-slate-100/80 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-0.5">Last Purchase Date</span>
                    <span className="text-xs font-semibold text-slate-700 mt-1 block">
                      {selectedCustomer.lastPurchaseDate ? new Date(selectedCustomer.lastPurchaseDate).toLocaleDateString() : 'Never'}
                    </span>
                  </div>
                </div>

                {/* Preference tags */}
                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 block">Category Preferences</span>
                  <div className="flex flex-wrap gap-2">
                    {selectedCustomer.preferences && selectedCustomer.preferences.length > 0 ? (
                      selectedCustomer.preferences.map(pref => (
                        <span key={pref} className="px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-indigo-600 text-[10px] font-bold">
                          {pref}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400 text-[11px]">No category preferences recorded.</span>
                    )}
                  </div>
                </div>

                {/* Orders table list */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Transaction History ({selectedCustomer.orders?.length || 0})</span>
                    <ShoppingBag className="w-4.5 h-4.5 text-slate-400" />
                  </div>

                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {selectedCustomer.orders && selectedCustomer.orders.length > 0 ? (
                      selectedCustomer.orders.map(order => (
                        <div key={order.id} className="p-3.5 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between text-xs">
                          <div>
                            <span className="font-bold text-slate-800 block">{order.productName || 'Direct Purchase'}</span>
                            <div className="flex items-center gap-2 mt-1 text-slate-400 text-[10px]">
                              <Calendar className="w-3 h-3" />
                              <span>{new Date(order.orderDate).toLocaleDateString()}</span>
                              <span>•</span>
                              <Tag className="w-3 h-3" />
                              <span className="font-semibold">{order.category}</span>
                            </div>
                          </div>
                          <span className="font-bold text-emerald-600">{formatCurrency(order.revenue)}</span>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-6 text-slate-400 text-xs">No orders recorded.</div>
                    )}
                  </div>
                </div>

              </div>
            ) : null}
          </div>
        </div>
      )}

    </div>
  );
}
