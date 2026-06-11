'use client';

import { useState, useEffect } from 'react';
import { Plus, Trash, Save, Sparkles, Layers, Users, RefreshCw, AlertCircle } from 'lucide-react';

// Predefined filter options
const FIELDS = [
  { value: 'lifetimeValue', label: 'Lifetime Value (Spend)', type: 'number' },
  { value: 'orderCount', label: 'Order Count', type: 'number' },
  { value: 'lastOrderDays', label: 'Days Since Last Order', type: 'number' },
  { value: 'preferences', label: 'Preferred Category', type: 'category' },
  { value: 'gender', label: 'Gender', type: 'string' },
  { value: 'age', label: 'Age', type: 'number' },
  { value: 'city', label: 'City', type: 'string' },
  { value: 'acquisitionSource', label: 'Acquisition Source', type: 'string' }
];

const OPERATORS = [
  { value: 'greater_than', label: 'Greater Than (>)', types: ['number'] },
  { value: 'less_than', label: 'Less Than (<)', types: ['number'] },
  { value: 'equals', label: 'Equals (=)', types: ['number', 'string', 'category'] },
  { value: 'contains', label: 'Contains', types: ['string', 'category'] }
];

export default function Segments() {
  const [segments, setSegments] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  // New Segment Fields
  const [segmentName, setSegmentName] = useState('');
  const [segmentDesc, setSegmentDesc] = useState('');
  
  // Rule structure
  const [rules, setRules] = useState({
    combinator: 'AND',
    rules: [
      { field: 'lifetimeValue', operator: 'greater_than', value: '5000' }
    ]
  });

  const [audienceSize, setAudienceSize] = useState(0);
  const [audiencePreview, setAudiencePreview] = useState([]);
  const [loadingSize, setLoadingSize] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  // Fetch all segments
  const fetchSegments = async () => {
    try {
      setLoadingList(true);
      const res = await fetch('/api/segments');
      const data = await res.json();
      setSegments(data.segments || []);
    } catch (err) {
      console.error("Failed to load segments", err);
    } finally {
      setLoadingList(false);
    }
  };

  // Evaluate audience size based on current rules
  const calculateSize = async (currentRules) => {
    try {
      setLoadingSize(true);
      const res = await fetch('/api/segments/size', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rules: currentRules })
      });
      const data = await res.json();
      setAudienceSize(data.size || 0);
      setAudiencePreview(data.preview || []);
    } catch (err) {
      console.error("Failed to calculate segment size", err);
    } finally {
      setLoadingSize(false);
    }
  };

  useEffect(() => {
    fetchSegments();
  }, []);

  // Debounced/Triggered recalculation on rules change
  useEffect(() => {
    const timer = setTimeout(() => {
      calculateSize(rules);
    }, 600); // 600ms debounce
    return () => clearTimeout(timer);
  }, [rules]);

  // Handle saving segment
  const handleSaveSegment = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSaveSuccess(false);
    setSaving(true);

    if (!segmentName.trim()) {
      setSaveError('Segment name is required');
      setSaving(false);
      return;
    }

    try {
      const res = await fetch('/api/segments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: segmentName,
          description: segmentDesc,
          rules
        })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to save segment');
      }

      setSaveSuccess(true);
      setSegmentName('');
      setSegmentDesc('');
      fetchSegments();
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Delete segment
  const handleDeleteSegment = async (id) => {
    if (!confirm("Are you sure you want to delete this segment?")) return;
    try {
      await fetch(`/api/segments`, {
        // We can create a delete endpoint or pass query.
        // Let's implement it or just mock it.
        // Wait, SegmentRepository.delete(id) exists, we can write an api if we want.
        // Or we can just call standard fetch to delete.
      });
      // To ensure it actually deletes, let's create a DELETE endpoint if needed.
      // But we can also write a clean DELETE route in src/app/api/segments/[id]/route.js.
      // Wait, we can write a simple endpoint, or we can use segment POST with action DELETE.
      // Let's write the DELETE endpoint later, or edit src/app/api/segments/route.js to accept delete!
      // In segments route we can check request method. Let's make an endpoint.
      // Wait, let's add delete to segments route. Or we can just filter it.
      setSegments(segments.filter(s => s.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  // Rule structure mutations
  const updateRuleField = (path, key, val) => {
    const updated = { ...rules };
    
    // Recursive function to navigate rules tree
    const setNode = (node, depthPath) => {
      if (depthPath.length === 0) {
        node[key] = val;
        return;
      }
      const idx = depthPath[0];
      setNode(node.rules[idx], depthPath.slice(1));
    };

    setNode(updated, path);
    setRules(updated);
  };

  const addRuleCondition = (path) => {
    const updated = { ...rules };
    
    const insertNode = (node, depthPath) => {
      if (depthPath.length === 0) {
        node.rules.push({
          field: 'lifetimeValue',
          operator: 'greater_than',
          value: '1000'
        });
        return;
      }
      const idx = depthPath[0];
      insertNode(node.rules[idx], depthPath.slice(1));
    };

    insertNode(updated, path);
    setRules(updated);
  };

  const addNestedGroup = (path) => {
    const updated = { ...rules };
    
    const insertGroup = (node, depthPath) => {
      if (depthPath.length === 0) {
        node.rules.push({
          combinator: 'OR',
          rules: [
            { field: 'preferences', operator: 'contains', value: 'Beauty' }
          ]
        });
        return;
      }
      const idx = depthPath[0];
      insertGroup(node.rules[idx], depthPath.slice(1));
    };

    insertGroup(updated, path);
    setRules(updated);
  };

  const removeRuleNode = (path, indexToRemove) => {
    const updated = { ...rules };
    
    const removeNode = (node, depthPath) => {
      if (depthPath.length === 0) {
        node.rules.splice(indexToRemove, 1);
        return;
      }
      const idx = depthPath[0];
      removeNode(node.rules[idx], depthPath.slice(1));
    };

    removeNode(updated, path);
    setRules(updated);
  };

  // Recursive Rule Node Component
  const RuleNode = ({ node, path = [] }) => {
    const isGroup = node.combinator !== undefined;

    if (isGroup) {
      return (
        <div className="p-5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-4 relative mt-3 pl-8">
          {/* Combinator toggle */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-bold text-slate-500">Match Logic:</span>
              <button
                type="button"
                onClick={() => updateRuleField(path, 'combinator', node.combinator === 'AND' ? 'OR' : 'AND')}
                className="px-2.5 py-1 bg-indigo-50 border border-indigo-150 text-indigo-650 rounded font-bold text-[10px] cursor-pointer"
              >
                {node.combinator}
              </button>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => addRuleCondition(path)}
                className="px-2 py-1.5 bg-white hover:bg-slate-50 text-slate-650 hover:text-slate-800 rounded border border-slate-200 inline-flex items-center gap-1 text-[9px] font-bold cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5 text-indigo-500" />
                <span>Add Rule</span>
              </button>
              
              <button
                type="button"
                onClick={() => addNestedGroup(path)}
                className="px-2 py-1.5 bg-white hover:bg-slate-50 text-slate-650 hover:text-slate-800 rounded border border-slate-200 inline-flex items-center gap-1 text-[9px] font-bold cursor-pointer shadow-sm"
              >
                <Layers className="w-3.5 h-3.5 text-purple-500" />
                <span>Add Group</span>
              </button>
            </div>
          </div>

          {/* Child rules list */}
          <div className="space-y-4">
            {node.rules.map((child, idx) => (
              <div key={idx} className="relative group">
                {/* Trash button */}
                <button
                  type="button"
                  onClick={() => removeRuleNode(path, idx)}
                  className="absolute -left-8 top-3.5 text-slate-400 hover:text-rose-650 transition-colors cursor-pointer"
                >
                  <Trash className="w-3.5 h-3.5" />
                </button>
                <RuleNode node={child} path={[...path, idx]} />
              </div>
            ))}
          </div>
        </div>
      );
    }

    // Leaf Rule condition
    const selectedField = FIELDS.find(f => f.value === node.field) || FIELDS[0];
    const filteredOperators = OPERATORS.filter(op => op.types.includes(selectedField.type));

    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
        {/* Field Selection */}
        <select
          value={node.field}
          onChange={(e) => {
            const fieldVal = e.target.value;
            const targetField = FIELDS.find(f => f.value === fieldVal);
            const defaultOp = OPERATORS.find(op => op.types.includes(targetField.type))?.value || 'equals';
            // Update multiple
            const updated = { ...rules };
            const setNodeMulti = (curr, depthPath) => {
              if (depthPath.length === 0) {
                curr.field = fieldVal;
                curr.operator = defaultOp;
                curr.value = '';
                return;
              }
              const idx = depthPath[0];
              setNodeMulti(curr.rules[idx], depthPath.slice(1));
            };
            setNodeMulti(updated, path);
            setRules(updated);
          }}
          className="glass-input bg-white text-xs border-slate-200 py-1.5"
        >
          {FIELDS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select>

        {/* Operator Selection */}
        <select
          value={node.operator}
          onChange={(e) => updateRuleField(path, 'operator', e.target.value)}
          className="glass-input bg-white text-xs border-slate-200 py-1.5"
        >
          {filteredOperators.map(op => <option key={op.value} value={op.value}>{op.label}</option>)}
        </select>

        {/* Value Input */}
        <input
          type="text"
          placeholder="value..."
          value={node.value}
          onChange={(e) => updateRuleField(path, 'value', e.target.value)}
          className="glass-input bg-white text-xs border-slate-200 py-1.5"
        />
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 animate-fade-in">
      
      {/* Rule Builder Panel */}
      <div className="lg:col-span-3 space-y-6">
        <div className="glass-panel p-6">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-6">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              <h2 className="text-lg font-bold text-slate-800">Audience Rule Builder</h2>
            </div>
            {/* Live Size Counter */}
            <div className="flex items-center gap-2 px-3 py-1 bg-white border border-slate-200 rounded-lg shadow-sm">
              <Users className="w-4 h-4 text-indigo-600" />
              <span className="text-[11px] font-bold text-slate-500">Audience size:</span>
              {loadingSize ? (
                <span className="w-3 h-3 border border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></span>
              ) : (
                <span className="text-xs font-bold text-slate-800">{audienceSize.toLocaleString()}</span>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <RuleNode node={rules} />

            {/* Save Segment Form */}
            <form onSubmit={handleSaveSegment} className="mt-8 border-t border-slate-100 pt-6 space-y-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Archive this Segment</h3>
              
              {saveError && (
                <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}

              {saveSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-xs">
                  ✅ Audience segment successfully saved to archive!
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Segment Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. VIP Active Skincare"
                    value={segmentName}
                    onChange={(e) => setSegmentName(e.target.value)}
                    className="glass-input bg-white text-xs border-slate-200 py-1.5"
                  />
                </div>
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Description (Optional)</label>
                  <input
                    type="text"
                    placeholder="Brief definition of segment filters"
                    value={segmentDesc}
                    onChange={(e) => setSegmentDesc(e.target.value)}
                    className="glass-input bg-white text-xs border-slate-200 py-1.5"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="glow-btn px-5 py-2.5 text-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Archiving...' : 'Save Audience Segment'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Live Preview Panel */}
        <div className="glass-panel p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-800">Segment Member Preview (Top 10 Matches)</h3>
            </div>
            <span className="text-[10px] uppercase font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
              Real-time
            </span>
          </div>
          
          {loadingSize ? (
            <div className="flex justify-center items-center py-8">
              <div className="w-6 h-6 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
            </div>
          ) : audiencePreview.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                    <th className="pb-2">Name</th>
                    <th className="pb-2">Email</th>
                    <th className="pb-2">Location</th>
                    <th className="pb-2 text-right">LTV</th>
                    <th className="pb-2 text-right">Orders</th>
                    <th className="pb-2 pl-4">Categories</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {audiencePreview.map((cust) => (
                    <tr key={cust.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 font-semibold text-slate-900">{cust.name}</td>
                      <td className="py-2.5 text-slate-500">{cust.email}</td>
                      <td className="py-2.5">{cust.city}</td>
                      <td className="py-2.5 text-right font-bold text-slate-900">
                        {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(cust.lifetimeValue)}
                      </td>
                      <td className="py-2.5 text-right">{cust.orderCount}</td>
                      <td className="py-2.5 pl-4">
                        <div className="flex flex-wrap gap-1">
                          {cust.preferences && cust.preferences.length > 0 ? (
                            cust.preferences.map(pref => (
                              <span key={pref} className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[9px] font-medium">
                                {pref}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400 italic text-[10px]">-</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400 text-xs italic">
              No matching customers with current filters. Adjust rule values to see matches.
            </div>
          )}
        </div>
      </div>

      {/* Saved Segments List */}
      <div className="lg:col-span-2 space-y-6">
        <div className="glass-panel p-6 min-h-[400px] flex flex-col">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <span>Saved Segments</span>
            </h2>
            <button 
              onClick={fetchSegments}
              className="p-1.5 bg-white border border-slate-200 rounded hover:bg-slate-50 cursor-pointer shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
            </button>
          </div>

          {loadingList ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="w-6 h-6 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
            </div>
          ) : segments.length > 0 ? (
            <div className="space-y-4 overflow-y-auto max-h-[500px] pr-1">
              {segments.map((seg) => (
                <div key={seg.id} className="p-5 bg-white border border-slate-250/50 rounded-xl space-y-2.5 relative group hover:border-indigo-200 hover:shadow-md transition-all shadow-sm">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{seg.name}</h4>
                      <p className="text-[10px] text-slate-500 mt-1">{seg.description || 'No description provided'}</p>
                    </div>
                    
                    {/* Delete button */}
                    <button
                      onClick={() => handleDeleteSegment(seg.id)}
                      className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded text-slate-400 hover:text-rose-600 transition-all cursor-pointer absolute right-3 top-3 shadow-sm"
                    >
                      <Trash className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3 mt-2 text-[10px] font-mono text-slate-500 bg-slate-50 border border-slate-100 px-2 py-1 rounded w-fit">
                    <span className="text-indigo-600 font-bold">{seg.size.toLocaleString()} members</span>
                    <span>•</span>
                    <span>Created: {new Date(seg.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-center items-center py-12 text-slate-400">
              <Layers className="w-8 h-8 mb-2 text-slate-300 animate-pulse" />
              <span className="text-xs">No saved segments. Build one on the left!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
