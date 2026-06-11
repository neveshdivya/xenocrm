'use client';

import { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, Send, RefreshCw, Eye, MessageSquareCode, Layers, Info, CheckSquare, 
  MousePointerClick, TrendingUp, AlertCircle, PlayCircle, Loader2, MessageSquare, Mail, MessageCircle
} from 'lucide-react';

// Prefilled AI prompt recommendations
const RECOMMENDATIONS = [
  {
    title: "Bring back inactive shoppers",
    prompt: "Bring back customers who haven't ordered in 90 days."
  },
  {
    title: "VIP Loyalty Offer",
    prompt: "Find my highest value customers and send them a VIP discount."
  },
  {
    title: "Re-engage beauty lovers",
    prompt: "Target beauty enthusiasts and send them a cosmestics offer."
  },
  {
    title: "Lock in retention",
    prompt: "Create a campaign for customers likely to churn."
  }
];

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [simulatorLogs, setSimulatorLogs] = useState([]);

  // Copilot State
  const [prompt, setPrompt] = useState('');
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotResponse, setCopilotResponse] = useState(null);
  
  // Launch campaign details (editable after Copilot response)
  const [campaignName, setCampaignName] = useState('');
  const [campaignDesc, setCampaignDesc] = useState('');
  const [selectedChannel, setSelectedChannel] = useState('WhatsApp');
  const [selectedCopy, setSelectedCopy] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [launching, setLaunching] = useState(false);
  const [launchSuccess, setLaunchSuccess] = useState(false);
  const [launchError, setLaunchError] = useState('');

  // active copy message tab (for previewing copies)
  const [messageTab, setMessageTab] = useState('whatsapp');
  const campaignsRef = useRef(campaigns);
  const [simulatorOffline, setSimulatorOffline] = useState(false);

  // Keep ref up to date
  useEffect(() => {
    campaignsRef.current = campaigns;
  }, [campaigns]);

  // Fetch campaigns
  const fetchCampaigns = async () => {
    try {
      setLoadingList(true);
      const res = await fetch('/api/campaigns');
      const data = await res.json();
      setCampaigns(data.campaigns || []);
    } catch (err) {
      console.error("Failed to load campaigns", err);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    let offlineCount = 0;

    fetchCampaigns();
    
    // Initial fetch logs
    fetch('http://localhost:3001/api/logs')
      .then(res => res.json())
      .then(logs => {
        if (isMounted) {
          setSimulatorLogs(logs.slice(0, 50));
          setSimulatorOffline(false);
        }
      })
      .catch(() => {
        if (isMounted) setSimulatorOffline(true);
      });

    // Poll logs and campaigns
    const interval = setInterval(async () => {
      if (!isMounted) return;

      // Only poll simulator aggressively if it wasn't offline, otherwise check less frequently
      if (offlineCount === 0 || offlineCount % 4 === 0) {
        try {
          const res = await fetch('http://localhost:3001/api/logs');
          if (res.ok) {
            const logs = await res.json();
            if (isMounted) {
              setSimulatorLogs(logs.slice(0, 50));
              setSimulatorOffline(false);
              offlineCount = 0;
            }
          }
        } catch (err) {
          offlineCount++;
          if (isMounted) setSimulatorOffline(true);
        }
      } else {
        offlineCount++;
      }

      // Check campaigns safely using ref instead of putting side-effects in state updater
      const currentCampaigns = campaignsRef.current || [];
      const hasProcessing = currentCampaigns.some(c => c.status === 'PROCESSING');
      
      if (hasProcessing || Math.random() > 0.7) {
        fetch('/api/campaigns')
          .then(res => res.json())
          .then(data => {
            if (isMounted) setCampaigns(data.campaigns || []);
          })
          .catch(() => {});
      }
    }, 2500);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const logsContainerRef = useRef(null);

  // Scroll simulator logs to bottom securely without jumping the page
  useEffect(() => {
    if (logsContainerRef.current) {
      logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
    }
  }, [simulatorLogs]);

  // Submit query to Copilot
  const handleCopilotSubmit = async (e, customPrompt = '') => {
    if (e) e.preventDefault();
    const activePrompt = customPrompt || prompt;
    if (!activePrompt.trim()) return;

    setCopilotLoading(true);
    setCopilotResponse(null);
    setLaunchError('');
    setLaunchSuccess(false);

    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: activePrompt })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze prompt');
      }

      setCopilotResponse(data);
      // Pre-fill editable launching state
      setCampaignName(`${data.name} [AI Run]`);
      setCampaignDesc(data.description);
      setSelectedChannel(data.recommendedChannel || 'WhatsApp');
      
      // Select prefilled copywriting
      const chan = (data.recommendedChannel || 'WhatsApp').toLowerCase();
      setMessageTab(chan);
      
      if (chan === 'email') {
        setSelectedCopy(data.messages?.email?.body || '');
        setEmailSubject(data.messages?.email?.subject || 'Exclusive Offer');
      } else if (chan === 'whatsapp') {
        setSelectedCopy(data.messages?.whatsapp?.body || '');
      } else if (chan === 'sms') {
        setSelectedCopy(data.messages?.sms?.body || '');
      } else if (chan === 'rcs') {
        setSelectedCopy(data.messages?.rcs?.body || '');
      }
    } catch (err) {
      setLaunchError(err.message);
    } finally {
      setCopilotLoading(false);
    }
  };

  // Launch campaign: Saves segment, creates campaign, dispatches queue
  const handleLaunchCampaign = async () => {
    setLaunching(true);
    setLaunchError('');
    setLaunchSuccess(false);

    try {
      // 1. Create/Save the audience segment
      const segmentRes = await fetch('/api/segments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Segment for ${campaignName}`,
          description: campaignDesc,
          rules: copilotResponse.rules,
          queryText: prompt
        })
      });
      const segmentData = await segmentRes.json();
      if (!segmentRes.ok) throw new Error(segmentData.error || 'Failed to save audience segment');

      // 2. Create the campaign draft
      const campaignRes = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: campaignName,
          description: campaignDesc,
          channel: selectedChannel,
          messageTemplate: selectedCopy,
          segmentId: segmentData.segment.id
        })
      });
      const campaignData = await campaignRes.json();
      if (!campaignRes.ok) throw new Error(campaignData.error || 'Failed to create campaign draft');

      // 3. Launch the campaign (background dispatch)
      const launchRes = await fetch('/api/campaigns/launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId: campaignData.campaign.id })
      });
      const launchData = await launchRes.json();
      if (!launchRes.ok) throw new Error(launchData.error || 'Failed to dispatch campaign queue');

      setLaunchSuccess(true);
      setCopilotResponse(null);
      setPrompt('');
      fetchCampaigns();
    } catch (err) {
      setLaunchError(err.message);
    } finally {
      setLaunching(false);
    }
  };

  const handleCopyTabChange = (tab) => {
    setMessageTab(tab);
    if (!copilotResponse) return;
    
    if (tab === 'email') {
      setSelectedCopy(copilotResponse.messages?.email?.body || '');
      setEmailSubject(copilotResponse.messages?.email?.subject || '');
    } else {
      setSelectedCopy(copilotResponse.messages?.[tab]?.body || '');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 animate-fade-in">
      
      {/* Campaign List Panel (Left/Center) */}
      <div className="lg:col-span-3 space-y-6 flex flex-col">
        {/* Campaign Run History */}
        <div className="glass-panel p-6 flex-1 flex flex-col min-h-[400px]">
          <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-5">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              <span>Dispatched Campaigns</span>
            </h2>
            <button 
              onClick={fetchCampaigns}
              className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-indigo-600 cursor-pointer shadow-sm transition-all"
            >
              <RefreshCw className="w-4 h-4 text-slate-500 hover:text-indigo-600 transition-colors" />
            </button>
          </div>

          {loadingList ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="w-8 h-8 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
            </div>
          ) : campaigns.length > 0 ? (
            <div className="space-y-4 overflow-y-auto max-h-[460px] pr-2 scrollbar-thin">
              {campaigns.map((camp) => {
                let statusBadge = "bg-slate-100 text-slate-550 border-slate-200";
                if (camp.status === 'PROCESSING') statusBadge = "bg-amber-50 text-amber-700 border-amber-250 animate-pulse";
                if (camp.status === 'COMPLETED') statusBadge = "bg-emerald-50 text-emerald-700 border-emerald-250";
                if (camp.status === 'FAILED') statusBadge = "bg-rose-50 text-rose-750 border-rose-250";

                const sent = camp.sentCount || 0;
                const opened = camp.openedCount || 0;
                const clicks = camp.clickedCount || 0;
                const converted = camp.convertedCount || 0;

                const openRate = sent > 0 ? Math.round((opened / sent) * 100) : 0;
                const clickRate = opened > 0 ? Math.round((clicks / opened) * 100) : 0;
                const convertRate = clicks > 0 ? Math.round((converted / clicks) * 100) : 0;

                return (
                  <div key={camp.id} className="p-5 glass-card space-y-4 group">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-800 text-sm group-hover:text-indigo-600 transition-colors">{camp.name}</h4>
                          <span className="text-[10px] text-indigo-600 px-2.5 py-0.5 bg-indigo-50/80 border border-indigo-150 rounded-full uppercase tracking-wider font-semibold font-mono">
                            {camp.channel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1.5">{camp.description || 'Campaign run'}</p>
                      </div>
                      <span className={`px-2.5 py-1 text-[9px] font-bold border rounded-full uppercase tracking-wider ${statusBadge}`}>
                        {camp.status}
                      </span>
                    </div>

                    {/* Stats overview */}
                    <div className="grid grid-cols-4 gap-4 pt-4 border-t border-slate-100 text-center">
                      <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl transition-all group-hover:bg-white group-hover:shadow-sm">
                        <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wide">Dispatched</span>
                        <span className="text-sm font-black text-slate-800 block mt-1">{sent.toLocaleString()}</span>
                      </div>
                      <div className="p-3 bg-indigo-50/40 border border-indigo-100/50 rounded-xl transition-all group-hover:bg-indigo-50 group-hover:shadow-sm">
                        <span className="text-[10px] text-indigo-400 font-bold uppercase block tracking-wide">Open Rate</span>
                        <span className="text-sm font-black text-indigo-650 block mt-1">{openRate}%</span>
                      </div>
                      <div className="p-3 bg-purple-50/40 border border-purple-100/50 rounded-xl transition-all group-hover:bg-purple-50 group-hover:shadow-sm">
                        <span className="text-[10px] text-purple-400 font-bold uppercase block tracking-wide">Click-thru</span>
                        <span className="text-sm font-black text-purple-650 block mt-1">{clickRate}%</span>
                      </div>
                      <div className="p-3 bg-pink-50/40 border border-pink-100/50 rounded-xl transition-all group-hover:bg-pink-50 group-hover:shadow-sm">
                        <span className="text-[10px] text-pink-400 font-bold uppercase block tracking-wide">Converts</span>
                        <span className="text-sm font-black text-pink-650 block mt-1">{convertRate}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-center items-center py-12 text-slate-400">
              <PlayCircle className="w-8 h-8 mb-2 text-slate-300 animate-pulse" />
              <span className="text-xs">No active campaign runs. Use the Copilot to launch!</span>
            </div>
          )}
        </div>

        {/* Live Simulator Logs Terminal Console */}
        <div className="glass-panel p-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest">Channel Webhook Event Logs <span className="text-slate-400 font-normal">(Real-time)</span></h3>
          </div>
          <div 
            ref={logsContainerRef}
            className="bg-[#0f111a] border border-slate-800 rounded-xl p-5 font-mono text-[11px] text-slate-400 h-[180px] overflow-y-auto space-y-2 scrollbar-thin shadow-[inset_0_2px_20px_rgba(0,0,0,0.5)]"
          >
            {simulatorLogs.length > 0 ? (
              [...simulatorLogs].reverse().map((log) => {
                let statusColor = "text-indigo-400";
                if (log.status === 'DELIVERED' || log.status === 'READ') statusColor = "text-emerald-400";
                if (log.status === 'FAILED') statusColor = "text-rose-450 font-bold";
                if (log.status === 'CLICKED') statusColor = "text-purple-400 font-semibold";
                if (log.status === 'CONVERTED') statusColor = "text-pink-400 font-bold text-glow";

                return (
                  <div key={log.id} className="flex justify-between hover:bg-slate-900/40 p-0.5 rounded">
                    <span>
                      <span className="text-slate-600">[{new Date(log.timestamp).toLocaleTimeString()}]</span>{' '}
                      Campaign <span className="text-slate-300 font-bold">{log.campaignId.substring(0, 6)}</span> |{' '}
                      Customer <span className="text-slate-500">{log.customerId.substring(0, 6)}</span> -{'>'}{' '}
                      <span className={statusColor}>{log.status}</span>
                    </span>
                    <span className="text-slate-600 italic">{log.details || ''}</span>
                  </div>
                );
              })
            ) : (
              <div className="h-full flex items-center justify-center text-slate-600 italic">
                📡 Simulator idle. Waiting for campaign dispatches...
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Campaign Copilot (Right) */}
      <div className="lg:col-span-2 space-y-6">
        <div className="glass-panel p-6 border-indigo-100">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-5">
            <Sparkles className="w-5 h-5 text-indigo-600 animate-pulse-glow" />
            <h2 className="text-lg font-bold text-slate-800 bg-gradient-to-r from-indigo-600 to-purple-650 bg-clip-text text-transparent">
              Campaign Copilot
            </h2>
          </div>

          {launchSuccess && (
            <div className="p-3 mb-4 bg-emerald-50 border border-emerald-250 rounded-lg text-emerald-700 text-xs">
              🚀 **Campaign Launched Successfully!** Background queues are firing and updating live logs.
            </div>
          )}

          {launchError && (
            <div className="p-3 mb-4 bg-rose-50 border border-rose-250 rounded-lg text-rose-700 text-xs flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{launchError}</span>
            </div>
          )}

          {/* Form Prompter */}
          {!copilotResponse && (
            <div className="space-y-4">
              <form onSubmit={(e) => handleCopilotSubmit(e)} className="space-y-2">
                <textarea
                  rows={3}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Ask the AI Copilot, e.g. 'Bring back beauty customers who haven't ordered in 90 days.'"
                  className="w-full glass-input bg-white text-xs border-slate-200 focus:border-indigo-500/50 resize-none"
                />
                <button
                  type="submit"
                  disabled={copilotLoading || !prompt.trim()}
                  className="w-full py-2.5 glow-btn text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {copilotLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>AI is interpreting request...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Interpret & Plan Campaign</span>
                    </>
                  )}
                </button>
              </form>

              {/* Recommendations */}
              <div className="space-y-3 pt-6 border-t border-slate-100">
                <span className="text-xs text-slate-400 font-bold uppercase tracking-widest block">Recommended Scenarios</span>
                <div className="grid grid-cols-1 gap-3">
                  {RECOMMENDATIONS.map((rec, idx) => (
                    <button
                      key={idx}
                      onClick={(e) => {
                        setPrompt(rec.prompt);
                        handleCopilotSubmit(e, rec.prompt);
                      }}
                      className="p-4 glass-card hover:bg-slate-50/50 text-left transition-all cursor-pointer group shadow-sm flex flex-col gap-1"
                    >
                      <span className="text-sm font-bold text-slate-800 group-hover:bg-gradient-to-r group-hover:from-indigo-600 group-hover:to-purple-600 group-hover:bg-clip-text group-hover:text-transparent transition-all">{rec.title}</span>
                      <span className="text-xs text-slate-500">"{rec.prompt}"</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Copilot Response Workspace */}
          {copilotResponse && (
            <div className="space-y-5 animate-fade-in text-xs">
              {/* Reasoning Card */}
              <div className="p-4.5 bg-indigo-50/75 border border-indigo-100 rounded-xl space-y-1.5">
                <span className="text-[9px] uppercase font-bold text-indigo-650 block tracking-wider flex items-center gap-1">
                  <Info className="w-3 h-3 text-indigo-600" />
                  <span>Strategic AI Reasoning</span>
                </span>
                <p className="text-slate-700 text-[11px] leading-relaxed font-medium">{copilotResponse.reasoning}</p>
              </div>

              {/* Campaign Inputs */}
              <div className="space-y-3">
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Campaign Title</label>
                  <input
                    type="text"
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    className="glass-input bg-white border-slate-200 text-xs py-2.5 text-slate-800 font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Channel recommendation */}
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Recommended Channel</label>
                    <select
                      value={selectedChannel}
                      onChange={(e) => setSelectedChannel(e.target.value)}
                      className="glass-input bg-white border-slate-200 text-xs py-2 text-slate-800 font-semibold"
                    >
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Email">Email</option>
                      <option value="SMS">SMS</option>
                      <option value="RCS">RCS (Rich SMS)</option>
                    </select>
                  </div>
                  {/* Timing */}
                  <div className="flex flex-col">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Timing Suggestion</label>
                    <span className="px-3 py-2 bg-slate-50 border border-slate-150 rounded-lg text-slate-700 font-medium">
                      {copilotResponse.timing}
                    </span>
                  </div>
                </div>
              </div>

              {/* Copywriting Tabs */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">AI Copywriting Preview</label>
                <div className="flex border-b border-slate-200 text-[10px]">
                  {['whatsapp', 'email', 'sms', 'rcs'].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => handleCopyTabChange(tab)}
                      className={`px-3 py-1.5 font-bold capitalize border-b-2 transition-colors cursor-pointer ${
                        messageTab === tab 
                          ? 'border-indigo-650 text-indigo-600' 
                          : 'border-transparent text-slate-555 hover:text-slate-850'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {messageTab === 'email' && (
                  <div className="flex flex-col gap-1.5 pt-1.5">
                    <input
                      type="text"
                      placeholder="Email Subject"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      className="glass-input bg-white border-slate-200 text-xs py-2 font-bold text-indigo-600"
                    />
                  </div>
                )}

                <textarea
                  rows={4}
                  value={selectedCopy}
                  onChange={(e) => setSelectedCopy(e.target.value)}
                  className="w-full glass-input bg-slate-50/75 border-slate-250 text-xs p-3.5 font-mono text-slate-750 leading-relaxed"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2.5 pt-2">
                <button
                  onClick={handleLaunchCampaign}
                  disabled={launching}
                  className="flex-1 py-3 glow-btn text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {launching ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Deploying Queues...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Launch Campaign ({selectedChannel})</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => setCopilotResponse(null)}
                  className="px-4 py-3 bg-white border border-slate-200 rounded-lg text-slate-650 hover:bg-slate-50 hover:text-slate-800 transition-colors cursor-pointer text-xs font-semibold shadow-sm"
                >
                  Discard
                </button>
              </div>

            </div>
          )}

        </div>
      </div>

    </div>
  );
}
