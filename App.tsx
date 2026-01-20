
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Trophy, Target, Flame, Trash2, Search, Zap, 
  BrainCircuit, Calendar as CalendarIcon, X, Plus, RefreshCcw,
  Send, ExternalLink, RotateCcw as Undo,
  Bomb, DatabaseBackup, AlertTriangle, CheckCircle2,
  ChevronLeft, ChevronRight, LayoutDashboard,
  Phone, Eye, Megaphone, Star, Sword, Medal, Rocket,
  Crown, Sparkles, Activity, Share2, History, ArrowUpDown,
  Maximize2, Move, Bolt, FileSpreadsheet, Eraser
} from 'lucide-react';

import { AppTab, Listing, Closing, DailyRecord, DailyActions, ContactRole, ChatMessage } from './types';
import { GOAL_AMOUNT, POINTS_CONFIG, TARGET_DAILY_SCORE, INITIAL_BULK_DATA } from './constants';
import { assistantService } from './services/gemini';

// Atomic storage key for stability
const STORAGE_KEY = 'mq_v5_stable_core';

const App: React.FC = () => {
  const getTodayStr = () => new Date().toLocaleDateString('en-CA'); 
  const [currentDateStr] = useState(getTodayStr());
  
  // --- DATA STATE ---
  const [pipeline, setPipeline] = useState<Listing[]>([]);
  const [closings, setClosings] = useState<Closing[]>([]);
  const [history, setHistory] = useState<Record<string, DailyRecord>>({});
  const [isInitialized, setIsInitialized] = useState(false);
  
  // --- UI STATE ---
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.DASHBOARD);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [isDeleteAllModalOpen, setIsDeleteAllModalOpen] = useState(false);
  const [excelInput, setExcelInput] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<Listing | Closing | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{id: string, name: string} | null>(null);
  const [lastSaved, setLastSaved] = useState<string>('');
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  
  // --- SORTING STATE ---
  const [sortKey, setSortKey] = useState<keyof Listing>('value');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // --- SYNC / HQ STATE ---
  const [syncCode, setSyncCode] = useState('');
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  
  // --- CALENDAR STATE ---
  const [viewDate, setViewDate] = useState(new Date());

  // --- AI STATE ---
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [aiPitch, setAiPitch] = useState<string | null>(null);
  const [isPitchLoading, setIsPitchLoading] = useState(false);
  const [isCoachLoading, setIsCoachLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [newEntry, setNewEntry] = useState<Partial<Listing>>({
    owner: '', property: '', type: 'Sale', askPrice: 0, value: 0, role: 'Owner', buildUp: '', landSize: '', amp: ''
  });

  // --- GAME CALCULATIONS ---
  const totalEarned = useMemo(() => closings.reduce((sum, c) => sum + (Number(c.value) || 0), 0), [closings]);
  
  const gameStats = useMemo(() => {
    const level = Math.floor(totalEarned / 100000) + 1;
    const xpProgress = ((totalEarned % 100000) / 100000) * 100;
    
    let rank = "Initiate Hustler";
    if (totalEarned >= 1000000) rank = "Grandmaster Closer";
    else if (totalEarned >= 750000) rank = "Market Sovereign";
    else if (totalEarned >= 500000) rank = "Deal Titan";
    else if (totalEarned >= 250000) rank = "Elite Hunter";
    else if (totalEarned >= 50000) rank = "Rising Prodigy";
    
    return { level, xpProgress, rank };
  }, [totalEarned]);

  const todayRecord = useMemo(() => {
    return history[currentDateStr] || { 
      date: currentDateStr, 
      score: 0, 
      actions: { calls: 0, viewings: 0, ads: 0, newListings: 0 } 
    };
  }, [history, currentDateStr]);

  const dailyProgress = Math.min(100, (todayRecord.score / TARGET_DAILY_SCORE) * 100);

  // --- INITIALIZATION ---
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setPipeline(parsed.pipeline || []);
        setClosings(parsed.closings || []);
        setHistory(parsed.history || {});
      } catch (e) { console.error("Recovery failed."); }
    }
    setIsInitialized(true);
    setChatHistory([{ role: 'assistant', text: "TACTICAL UPLINK ESTABLISHED. Ready for the RM 1M Quest." }]);
  }, []);

  // --- PERSISTENCE ---
  useEffect(() => {
    if (isInitialized) {
      const state = { pipeline, closings, history };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setLastSaved(new Date().toLocaleTimeString());
    }
  }, [pipeline, closings, history, isInitialized]);

  // --- AUTO DISMISS TOAST ---
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 1000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isChatLoading]);

  // --- CORE FUNCTIONS ---
  const deployHqLeads = () => {
    if (window.confirm("DEPLOY HQ MISSIONS: Inject high-value target leads?")) {
      const masterList: Listing[] = INITIAL_BULK_DATA.map((row) => {
        const deterministicId = `m-${btoa(row[0] + (row[3] as string)).substring(0, 12)}`.toLowerCase();
        return {
          id: deterministicId,
          owner: row[0] as string,
          role: (row[1] === 'L' ? 'Owner' : 'Buyer') as ContactRole,
          type: (row[2] === 'S' ? 'Sale' : 'Rent') as 'Sale' | 'Rent',
          property: row[3] as string,
          askPrice: row[4] as number,
          value: row[5] as number,
          refCode: 'HQ_INTEL',
          address: '',
          createdAt: getTodayStr()
        };
      });
      setPipeline(prev => {
        const existingIds = new Set(prev.map(p => p.id));
        const newItems = masterList.filter(m => !existingIds.has(m.id));
        if (newItems.length > 0) {
          setToast({ message: `Uplink Successful: ${newItems.length} Deployed.`, type: 'success' });
          return [...prev, ...newItems];
        }
        setToast({ message: "No new intel found.", type: 'error' });
        return prev;
      });
    }
  };

  const processExcelPaste = () => {
    if (!excelInput.trim()) return;
    try {
      const rows = excelInput.trim().split('\n');
      const newItems: Listing[] = rows.map((row, index) => {
        const cols = row.split('\t');
        return {
          id: `xl-${Date.now()}-${index}`,
          owner: cols[0] || 'Unknown',
          role: (cols[1] === 'B' ? 'Buyer' : cols[1] === 'T' ? 'Tenant' : 'Owner') as ContactRole,
          type: (cols[2] === 'R' ? 'Rent' : 'Sale') as 'Sale' | 'Rent',
          property: cols[3] || 'No Description',
          askPrice: Number(cols[4]) || 0,
          value: Number(cols[5]) || 0,
          buildUp: cols[6] || '',
          landSize: cols[7] || '',
          amp: cols[8] || '',
          refCode: 'EXCEL_SYNC',
          address: '',
          createdAt: getTodayStr()
        };
      });

      setPipeline(prev => [...newItems, ...prev]);
      setToast({ message: `Intel Injector: ${newItems.length} Quests Linked.`, type: 'success' });
      setExcelInput('');
      setIsExcelModalOpen(false);
    } catch (e) {
      setToast({ message: "Incompatible data signal.", type: 'error' });
    }
  };

  const handlePurgeAll = () => {
    setPipeline([]);
    setClosings([]);
    setIsDeleteAllModalOpen(false);
    setToast({ message: "Full Database Purge Complete.", type: 'success' });
  };

  const handleCloseAsset = (item: Listing) => {
    setPipeline(prev => prev.filter(i => i.id !== item.id));
    setClosings(prev => [{ ...item, closingDate: new Date().toISOString() }, ...prev]);
    setShowCelebration(true);
    setTimeout(() => setShowCelebration(false), 1000);
    setToast({ message: `VICTORY SECURED: +RM ${item.value.toLocaleString()}`, type: 'success' });
  };

  const handleDeleteItem = (item: Listing | Closing) => {
    setConfirmDelete({ id: item.id, name: item.property });
  };

  const handleRestoreAsset = (item: Closing) => {
    setClosings(prev => prev.filter(i => i.id !== item.id));
    const { closingDate, ...restored } = item;
    setPipeline(prev => [restored as Listing, ...prev]);
    setToast({ message: "Mission re-deployed.", type: 'success' });
    setSelectedAsset(null);
  };

  const updateDailyActions = (action: keyof DailyActions, delta: number) => {
    setHistory(prev => {
      const current = prev[currentDateStr] || { date: currentDateStr, score: 0, actions: { calls: 0, viewings: 0, ads: 0, newListings: 0 } };
      const newActions = { ...current.actions, [action]: Math.max(0, current.actions[action] + delta) };
      const newScore = newActions.calls * POINTS_CONFIG.calls + newActions.viewings * POINTS_CONFIG.viewings + newActions.ads * POINTS_CONFIG.ads + newActions.newListings * POINTS_CONFIG.newListings;
      return { ...prev, [currentDateStr]: { ...current, actions: newActions, score: newScore } };
    });
  };

  const toggleSort = (key: keyof Listing) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const sortedPipeline = useMemo(() => {
    return [...pipeline]
      .filter(i => i.property.toLowerCase().includes(searchTerm.toLowerCase()) || i.owner.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => {
        const valA = a[sortKey];
        const valB = b[sortKey];
        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortDir === 'asc' ? valA - valB : valB - valA;
        }
        return sortDir === 'asc' ? String(valA).localeCompare(String(valB)) : String(valB).localeCompare(String(valA));
      });
  }, [pipeline, searchTerm, sortKey, sortDir]);

  const generateSyncPayload = () => {
    const state = { pipeline, closings, history };
    const payload = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
    setSyncCode(payload);
    navigator.clipboard.writeText(payload);
    setToast({ message: "Payload Captured!", type: 'success' });
  };

  const injectSyncPayload = () => {
    if (!syncCode.trim()) return;
    try {
      const decoded = decodeURIComponent(escape(atob(syncCode.trim())));
      const parsed = JSON.parse(decoded);
      if (parsed.pipeline) {
        if (window.confirm("DATA OVERWRITE: Inject mission data?")) {
          setPipeline(parsed.pipeline);
          setClosings(parsed.closings);
          setHistory(parsed.history);
          setToast({ message: "Sync Pulse Confirmed!", type: 'success' });
          setIsSyncModalOpen(false);
          setSyncCode('');
        }
      }
    } catch (e) { setToast({ message: "Invalid Signal.", type: 'error' }); }
  };

  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;
    const userMessage: ChatMessage = { role: 'user', text: chatInput };
    setChatHistory(prev => [...prev, userMessage]);
    setChatInput('');
    setIsChatLoading(true);
    try {
      const response = await assistantService.getChatResponse([...chatHistory, userMessage], pipeline, closings);
      setChatHistory(prev => [...prev, { role: 'assistant', text: response }]);
    } catch (error) { setToast({ message: "Signal interference.", type: 'error' }); }
    finally { setIsChatLoading(false); }
  };

  const handleConsultCoach = async () => {
    setIsCoachLoading(true);
    try {
      const plan = await assistantService.getActionPlan(pipeline, closings, history);
      setChatHistory(prev => [...prev, { role: 'assistant', text: plan }]);
      setToast({ message: "Briefing updated.", type: 'success' });
      setActiveTab(AppTab.ASSISTANT);
    } catch (e) { setToast({ message: "Coach offline.", type: 'error' }); }
    finally { setIsCoachLoading(false); }
  };

  const renderTimeline = () => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthName = viewDate.toLocaleString('default', { month: 'long' });

    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-24 md:h-32 bg-black/20 border border-white/5 opacity-10"></div>);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const record = history[dStr];
      const isToday = dStr === currentDateStr;
      const score = record?.score || 0;
      const progress = Math.min(100, (score / TARGET_DAILY_SCORE) * 100);

      days.push(
        <div key={d} className={`h-24 md:h-32 p-2 md:p-3 border border-white/5 relative group transition-all hover:bg-white/[0.02] ${isToday ? 'bg-red-950/20 border-red-500/30' : 'bg-neutral-900/40'}`}>
          <div className="flex justify-between items-start mb-1">
            <span className={`text-[9px] md:text-[10px] font-black ${isToday ? 'text-red-500' : 'text-neutral-600'}`}>{d}</span>
            {score > 0 && <span className="text-[7px] md:text-[8px] font-black text-orange-500 italic">{score} PTS</span>}
          </div>
          {record && (
            <div className="space-y-1">
              <div className="w-full h-1 bg-black rounded-full overflow-hidden">
                <div className={`h-full transition-all duration-700 ${score >= TARGET_DAILY_SCORE ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-orange-500'}`} style={{ width: `${progress}%` }} />
              </div>
              <div className="hidden md:flex flex-wrap gap-1 mt-1">
                {record.actions.calls > 0 && <div className="w-1.5 h-1.5 rounded-full bg-blue-500" title="Calls Made" />}
                {record.actions.viewings > 0 && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" title="Viewings Confirmed" />}
                {record.actions.ads > 0 && <div className="w-1.5 h-1.5 rounded-full bg-orange-500" title="Market Blitz" />}
                {record.actions.newListings > 0 && <div className="w-1.5 h-1.5 rounded-full bg-red-500" title="New Intel Scouted" />}
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-6 animate-in slide-in-from-bottom-8 duration-500">
        <div className="bg-[#111] border border-white/10 rounded-[2rem] p-6 md:p-10 flex items-center justify-between shadow-3xl">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 md:w-14 md:h-14 bg-red-600/10 rounded-xl flex items-center justify-center text-red-600 border border-red-600/20"><History size={24} /></div>
            <div>
               <h2 className="text-2xl md:text-4xl font-black italic uppercase text-white tracking-tighter mb-0.5">Timeline Recon</h2>
               <p className="text-neutral-500 font-bold uppercase tracking-widest text-[8px] md:text-[9px]">Historical Ops Center</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-black p-1.5 rounded-xl border border-white/5">
            <button onClick={() => setViewDate(new Date(year, month - 1))} className="p-2 text-neutral-400 hover:text-white transition-colors"><ChevronLeft size={18} /></button>
            <span className="text-[10px] font-black uppercase text-white tracking-widest min-w-[100px] text-center">{monthName} {year}</span>
            <button onClick={() => setViewDate(new Date(year, month + 1))} className="p-2 text-neutral-400 hover:text-white transition-colors"><ChevronRight size={18} /></button>
          </div>
        </div>
        <div className="bg-[#111] border border-white/5 rounded-[2.5rem] overflow-hidden shadow-3xl">
          <div className="grid grid-cols-7 border-b border-white/5">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="py-3 md:py-4 text-center text-[8px] md:text-[9px] font-black uppercase text-neutral-700 bg-black/40">{day}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">{days}</div>
        </div>
      </div>
    );
  };

  const QuestBadge: React.FC<{ value: number }> = ({ value }) => {
    let tier = { label: 'COMMON', color: 'text-neutral-500 border-neutral-700', icon: <Sword size={8} /> };
    if (value >= 100000) tier = { label: 'LEGENDARY', color: 'text-yellow-400 border-yellow-500', icon: <Crown size={8} /> };
    else if (value >= 25000) tier = { label: 'EPIC', color: 'text-red-500 border-red-500', icon: <Flame size={8} /> };
    else if (value >= 5000) tier = { label: 'RARE', color: 'text-orange-500 border-orange-500', icon: <Sparkles size={8} /> };
    return (
      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[6px] font-black uppercase border ${tier.color}`}>
        {tier.icon} {tier.label}
      </span>
    );
  };

  const RoleBadge: React.FC<{ role: ContactRole }> = ({ role }) => {
    const styles = { Owner: 'bg-red-500/10 border-red-500/30 text-red-500', Buyer: 'bg-orange-500/10 border-orange-500/30 text-orange-500', Tenant: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500' };
    return (<span className={`px-1.5 py-0.5 rounded-full text-[6px] font-black uppercase tracking-tighter border ${styles[role]}`}>{role}</span>);
  };

  return (
    <div className="min-h-screen bg-[#070707] text-[#f5f5f5] font-sans overflow-x-hidden pb-12">
      {/* CELEBRATION */}
      {showCelebration && (
        <div className="fixed inset-0 z-[2000] pointer-events-none flex items-center justify-center animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-red-600/30 backdrop-blur-md"></div>
          <div className="text-center relative">
             <h1 className="text-6xl md:text-8xl font-black italic uppercase text-white drop-shadow-[0_0_40px_#ef4444] animate-bounce">MISSION CLEAR</h1>
             <p className="text-xl md:text-2xl font-black text-orange-400 uppercase mt-4 tracking-[0.5em]">Trophy Secured</p>
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed top-6 right-6 z-[2100] px-6 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-2xl animate-in slide-in-from-right-8 duration-300 flex items-center gap-3 border ${toast.type === 'success' ? 'bg-orange-600 border-orange-400 text-white' : 'bg-red-600 border-red-400 text-white'}`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />} {toast.message}
        </div>
      )}

      {/* NAV HUD */}
      <nav className="sticky top-0 z-50 bg-[#0a0a0a]/90 backdrop-blur-2xl border-b border-red-900/30 p-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-br from-red-700 via-red-600 to-orange-500 rounded-2xl flex items-center justify-center font-black text-2xl text-white shadow-[0_0_20px_#dc2626] border border-white/10">M</div>
            <div>
              <h1 className="font-black text-base uppercase italic text-white leading-none">Millionaire Quest</h1>
              <div className="flex items-center gap-3 mt-1.5">
                <span className="text-[10px] bg-red-600 px-2 py-0.5 rounded-full text-white font-black italic shadow-inner">LVL {gameStats.level}</span>
                <span className="text-[9px] text-neutral-400 font-black uppercase tracking-widest border-l border-white/10 pl-3">{gameStats.rank}</span>
              </div>
            </div>
          </div>

          <div className="flex bg-[#111] p-1 rounded-2xl border border-white/5 shadow-inner overflow-x-auto no-scrollbar">
            {[
              { t: AppTab.DASHBOARD, i: <LayoutDashboard size={14} />, l: "Command" },
              { t: AppTab.INVENTORY, i: <Sword size={14} />, l: "Quest Log" },
              { t: AppTab.CALENDAR, i: <CalendarIcon size={14} />, l: "Timeline" },
              { t: AppTab.CLOSINGS, i: <Medal size={14} />, l: "Trophies" },
              { t: AppTab.ASSISTANT, i: <BrainCircuit size={14} />, l: "AI HUB" }
            ].map(tab => (
              <button key={tab.t} onClick={() => setActiveTab(tab.t)} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[9px] font-black transition-all uppercase tracking-wider whitespace-nowrap ${activeTab === tab.t ? 'bg-gradient-to-r from-red-600 to-orange-600 text-white shadow-xl scale-105' : 'text-neutral-500 hover:text-neutral-300'}`}>
                {tab.i} <span className="hidden sm:inline">{tab.l}</span>
              </button>
            ))}
          </div>

          <div className="hidden lg:flex flex-col items-end gap-2">
             <div className="flex justify-between w-40 text-[8px] font-black text-neutral-500 uppercase tracking-widest">
                <span>Rank XP</span> <span>{Math.round(gameStats.xpProgress)}%</span>
             </div>
             <div className="w-40 h-2 bg-black rounded-full border border-white/10 p-0.5">
                <div className="h-full bg-gradient-to-r from-red-600 to-orange-500 rounded-full transition-all duration-1000" style={{width: `${gameStats.xpProgress}%`}}></div>
             </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === AppTab.DASHBOARD && (
          <div className="space-y-10 animate-in fade-in duration-500">
            {/* HERO STATS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 bg-[#111] border border-red-900/20 rounded-[3rem] p-10 relative overflow-hidden group shadow-3xl">
                <div className="absolute -top-20 -right-20 p-8 opacity-[0.02] text-red-500 group-hover:scale-110 transition-transform duration-1000"><Target size={500} /></div>
                <div className="flex justify-between items-start mb-10">
                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-red-600 mb-2">Campaign Objective</h4>
                    <h2 className="text-5xl md:text-7xl font-black italic uppercase text-white tracking-tighter leading-none">RM 1,000,000</h2>
                  </div>
                  <div className="flex flex-col gap-3 relative z-10">
                    <button onClick={() => setIsExcelModalOpen(true)} className="p-3 md:p-4 bg-emerald-600/10 border border-emerald-500/20 text-emerald-500 rounded-2xl hover:bg-emerald-600 hover:text-white transition-all font-black text-[9px] uppercase flex items-center gap-2 shadow-xl group">
                      <FileSpreadsheet size={16} /> Bulk Excel Sync
                    </button>
                    <button onClick={deployHqLeads} className="p-3 md:p-4 bg-red-600/10 border border-red-500/20 text-red-500 rounded-2xl hover:bg-red-600 hover:text-white transition-all font-black text-[9px] uppercase flex items-center gap-2 shadow-xl group">
                      <DatabaseBackup size={16} /> Deploy HQ Leads
                    </button>
                  </div>
                </div>
                <div className="h-10 w-full bg-black rounded-full overflow-hidden mb-6 border border-white/5 p-2 shadow-inner relative">
                  <div className="h-full bg-gradient-to-r from-red-700 via-red-600 to-orange-500 rounded-full transition-all duration-1000 shadow-[0_0_25px_#dc2626]" style={{ width: `${Math.min(100, (totalEarned / GOAL_AMOUNT) * 100)}%` }} />
                </div>
                <div className="flex justify-between font-mono text-[11px] font-black uppercase text-neutral-500">
                  <span className="text-orange-500 flex items-center gap-2"><Trophy size={12} /> Earned: RM {totalEarned.toLocaleString()}</span>
                  <span className="text-white animate-pulse">Gap: RM {(GOAL_AMOUNT - totalEarned).toLocaleString()}</span>
                </div>
              </div>

              <div className="bg-[#111] border border-white/10 rounded-[3rem] p-8 flex flex-col justify-between shadow-2xl relative overflow-hidden">
                 <div className="absolute -bottom-16 -left-16 opacity-[0.05] text-red-500 rotate-45"><Rocket size={200} /></div>
                 <div>
                   <h3 className="text-sm font-black uppercase text-white mb-8 border-l-4 border-red-600 pl-4 tracking-widest">Quest Intel</h3>
                   <div className="space-y-6 relative z-10">
                     <div className="flex justify-between items-center py-3 border-b border-white/5">
                        <span className="text-[10px] font-bold text-neutral-500 uppercase flex items-center gap-2"><Sword size={12} /> Active</span>
                        <span className="text-3xl font-black font-mono text-white">{pipeline.length}</span>
                     </div>
                     <div className="flex justify-between items-center py-3">
                        <span className="text-[10px] font-bold text-neutral-500 uppercase flex items-center gap-2"><Target size={12} /> Rewards</span>
                        <span className="text-sm font-black text-red-500 italic">RM {pipeline.reduce((s, i) => s + i.value, 0).toLocaleString()}</span>
                     </div>
                   </div>
                 </div>
                 <button onClick={() => setActiveTab(AppTab.INVENTORY)} className="w-full py-5 bg-white text-black text-[10px] font-black uppercase rounded-[2rem] hover:bg-neutral-200 transition-all shadow-2xl relative z-10">Open Quest Log</button>
              </div>
            </div>

            {/* DAILY GRIND */}
            <div className="bg-[#0e0e0e] border border-white/5 rounded-[4rem] p-10 md:p-12 shadow-3xl relative overflow-hidden">
               <div className="absolute top-0 right-0 p-16 opacity-[0.02] text-red-600"><Activity size={400} /></div>
               <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-12 mb-16 relative z-10">
                  <div className="flex items-center gap-8">
                     <div className="w-16 h-16 md:w-20 md:h-20 bg-red-600 rounded-[2.5rem] flex items-center justify-center shadow-[0_0_30px_#dc2626] border-4 border-white/10">
                        <Flame size={32} className="text-white animate-pulse" />
                     </div>
                     <div>
                        <h3 className="text-4xl md:text-5xl font-black italic uppercase text-white tracking-tighter">Daily Grind</h3>
                        <p className="text-[10px] md:text-[11px] font-black text-neutral-500 uppercase tracking-widest mt-1">Goal: {TARGET_DAILY_SCORE} PTS / Day</p>
                     </div>
                  </div>

                  <div className="flex-1 w-full lg:max-w-md space-y-4">
                     <div className="flex justify-between items-end">
                        <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest">Progress</p>
                        <p className="text-2xl md:text-3xl font-black font-mono text-white italic">{todayRecord.score} / {TARGET_DAILY_SCORE} PTS</p>
                     </div>
                     <div className="h-6 w-full bg-black rounded-full border border-white/5 p-1.5 shadow-inner">
                        <div className={`h-full rounded-full transition-all duration-1000 ${dailyProgress >= 100 ? 'bg-emerald-500 shadow-[0_0_20px_#10b981]' : 'bg-orange-500 shadow-[0_0_20px_#f97316]'}`} style={{width: `${dailyProgress}%`}} />
                     </div>
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-10 relative z-10">
                 {[
                   { k: 'calls', i: <Phone size={28} />, l: 'Tactical Calls', pts: POINTS_CONFIG.calls, color: 'text-blue-500', bg: 'bg-blue-600/5', border: 'border-blue-500/20' },
                   { k: 'viewings', i: <Eye size={28} />, l: 'Elite Viewings', pts: POINTS_CONFIG.viewings, color: 'text-emerald-500', bg: 'bg-emerald-600/5', border: 'border-emerald-500/20' },
                   { k: 'ads', i: <Megaphone size={28} />, l: 'Market Blitz', pts: POINTS_CONFIG.ads, color: 'text-orange-500', bg: 'bg-orange-600/5', border: 'border-orange-500/20' },
                   { k: 'newListings', i: <Plus size={28} />, l: 'Scout Targets', pts: POINTS_CONFIG.newListings, color: 'text-red-500', bg: 'bg-red-600/5', border: 'border-red-500/20' }
                 ].map(action => (
                   <div key={action.k} className={`flex flex-col justify-between ${action.bg} border ${action.border} p-8 md:p-10 rounded-[3rem] md:rounded-[3.5rem] text-center hover:scale-[1.05] transition-all group shadow-2xl h-[300px] md:h-[340px] backdrop-blur-sm`}>
                     <div className="flex flex-col items-center gap-4 md:gap-6">
                        <div className={`w-20 h-20 md:w-24 md:h-24 ${action.bg} rounded-[2rem] md:rounded-[2.5rem] flex items-center justify-center ${action.color} border-2 ${action.border} group-hover:rotate-12 transition-transform shadow-inner`}>{action.i}</div>
                        <div>
                           <p className="text-[12px] md:text-[14px] font-black uppercase text-neutral-300 tracking-widest mb-1 group-hover:text-white transition-colors">{action.l}</p>
                           <p className="text-[9px] md:text-[10px] font-black text-neutral-600 uppercase tracking-widest">+{action.pts} PTS</p>
                        </div>
                     </div>
                     <div className="flex items-center justify-center gap-6 md:gap-8 mt-4 md:mt-6">
                       <button onClick={() => updateDailyActions(action.k as any, -1)} className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-black border border-white/5 font-black text-xl text-neutral-600 hover:text-red-500 transition-all active:scale-90">-</button>
                       <span className="text-5xl md:text-6xl font-black font-mono text-white italic">{(todayRecord.actions as any)[action.k]}</span>
                       <button onClick={() => updateDailyActions(action.k as any, 1)} className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-black border border-white/5 font-black text-xl text-white hover:text-red-500 transition-all active:scale-90">+</button>
                     </div>
                   </div>
                 ))}
               </div>
            </div>
          </div>
        )}

        {/* INVENTORY / QUEST LOG - DENSER TABLE */}
        {activeTab === AppTab.INVENTORY && (
          <div className="space-y-6 animate-in slide-in-from-bottom-8 duration-500">
             <div className="bg-[#111] border border-white/10 rounded-[2rem] p-8 flex flex-col xl:flex-row items-center justify-between gap-6 shadow-3xl">
               <div>
                  <h2 className="text-4xl font-black italic uppercase text-white tracking-tighter mb-1">Quest Log</h2>
                  <p className="text-neutral-500 font-bold uppercase tracking-widest text-[8px] flex items-center gap-2">
                    <DatabaseBackup size={12} /> MISSION INDEX: {pipeline.length} ACTIVE
                  </p>
               </div>
               <div className="flex flex-wrap items-center gap-4 w-full xl:w-auto">
                 <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-600" size={16} />
                    <input type="text" placeholder="Locate Target..." className="bg-black border border-white/10 rounded-xl py-3 pl-12 pr-4 text-xs font-bold focus:border-red-600 outline-none text-white w-full shadow-inner" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                 </div>
                 <div className="flex gap-2">
                    <button onClick={() => setIsAddModalOpen(true)} className="px-6 py-3 bg-gradient-to-r from-red-600 to-orange-600 text-white font-black uppercase text-[10px] rounded-xl hover:scale-105 transition-all active:scale-95 shadow-2xl flex items-center gap-2 whitespace-nowrap">
                        <Plus size={16} /> New Mission
                    </button>
                    <button onClick={() => setIsDeleteAllModalOpen(true)} className="p-3 bg-red-600/10 border border-red-500/30 text-red-500 hover:bg-red-600 hover:text-white rounded-xl transition-all shadow-xl" title="Purge All Records">
                        <Eraser size={18} />
                    </button>
                 </div>
               </div>
             </div>
             
             <div className="bg-[#111] border border-white/5 rounded-[2rem] overflow-hidden shadow-3xl">
               <div className="overflow-x-auto no-scrollbar">
                 <table className="w-full text-left border-collapse table-auto min-w-[1100px]">
                   <thead className="sticky top-0 z-10 bg-black">
                     <tr className="text-[8px] md:text-[9px] uppercase font-black tracking-widest text-neutral-600 border-b border-white/5">
                        <th className="px-6 py-6 w-[25%] cursor-pointer hover:text-red-500 transition-colors" onClick={() => toggleSort('property')}>
                           <div className="flex items-center gap-2">Objective <ArrowUpDown size={10} /></div>
                        </th>
                        <th className="px-6 py-6 w-[15%] cursor-pointer hover:text-red-500 transition-colors" onClick={() => toggleSort('owner')}>
                           <div className="flex items-center gap-2">Target <ArrowUpDown size={10} /></div>
                        </th>
                        <th className="px-6 py-6 w-[10%] cursor-pointer hover:text-red-500 transition-colors" onClick={() => toggleSort('type')}>
                           <div className="flex items-center gap-2">Type <ArrowUpDown size={10} /></div>
                        </th>
                        <th className="px-6 py-6 text-right w-[15%] cursor-pointer hover:text-red-500 transition-colors" onClick={() => toggleSort('value')}>
                           <div className="flex items-center justify-end gap-2">Reward RM <ArrowUpDown size={10} /></div>
                        </th>
                        <th className="px-6 py-6 text-center w-[35%]">Operations</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-white/5">
                      {sortedPipeline.map(item => (
                        <tr key={item.id} className="hover:bg-red-500/[0.04] transition-all group">
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-0.5 max-w-[280px]">
                              <QuestBadge value={item.value} />
                              <button onClick={() => setSelectedAsset(item)} className="font-black text-[10px] md:text-[11px] text-white block uppercase tracking-tight text-left hover:text-red-500 transition-colors flex items-center gap-1.5 italic leading-tight truncate">
                                {item.property}
                              </button>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                {item.buildUp && <span className="flex items-center gap-1 text-[7px] font-black uppercase text-neutral-500 bg-white/5 px-1.5 py-0.5 rounded border border-white/5"><Maximize2 size={8} /> {item.buildUp} sf</span>}
                                {item.landSize && <span className="flex items-center gap-1 text-[7px] font-black uppercase text-neutral-500 bg-white/5 px-1.5 py-0.5 rounded border border-white/5"><Move size={8} /> {item.landSize}</span>}
                                {item.amp && <span className="flex items-center gap-1 text-[7px] font-black uppercase text-orange-600/80 bg-orange-600/5 px-1.5 py-0.5 rounded border border-orange-600/20"><Bolt size={8} /> {item.amp}A</span>}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="font-black text-white uppercase text-[9px] md:text-[10px] block mb-0.5 tracking-tight truncate">{item.owner}</span>
                            <RoleBadge role={item.role} />
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest border ${item.type === 'Sale' ? 'border-red-600 text-red-600 bg-red-600/5' : 'border-orange-600 text-orange-600 bg-orange-600/5'}`}>
                               {item.type}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right font-mono text-orange-500 font-black text-[12px] md:text-[14px] italic drop-shadow-[0_0_8px_rgba(249,115,22,0.2)]">
                            RM {item.value.toLocaleString()}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                               <button onClick={() => handleCloseAsset(item)} className="px-3 py-1.5 md:px-4 md:py-2 bg-red-600 hover:bg-red-500 text-white text-[8px] md:text-[9px] font-black uppercase rounded-lg transition-all shadow-xl flex items-center gap-1 active:scale-95 whitespace-nowrap">
                                  <Zap size={10} /> Mission Clear
                               </button>
                               <button onClick={() => handleDeleteItem(item)} className="p-2 text-neutral-600 hover:text-red-600 hover:bg-red-600/10 rounded-lg transition-all active:scale-90" title="Abort Mission">
                                  <Trash2 size={14} />
                               </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                   </tbody>
                 </table>
               </div>
             </div>
          </div>
        )}

        {activeTab === AppTab.CALENDAR && renderTimeline()}

        {activeTab === AppTab.CLOSINGS && (
          <div className="space-y-6 animate-in fade-in duration-500">
             <div className="bg-[#111] border border-white/10 rounded-[2rem] p-8 md:p-10 flex items-center justify-between shadow-3xl overflow-hidden relative">
                <div className="absolute top-0 right-0 p-8 opacity-10 text-orange-500"><Trophy size={150} /></div>
                <div className="relative z-10"><h2 className="text-4xl font-black italic uppercase text-white tracking-tighter mb-1">Trophy Room</h2><p className="text-neutral-500 font-bold uppercase tracking-widest text-[9px]">Confirmed Closings: {closings.length}</p></div>
                <div className="text-right relative z-10"><p className="text-[10px] font-black uppercase text-orange-500 tracking-widest mb-1">Total Career Loot</p><p className="text-3xl md:text-4xl font-black italic text-white font-mono leading-none">RM {totalEarned.toLocaleString()}</p></div>
             </div>
             <div className="bg-[#111] border border-white/5 rounded-[2rem] overflow-hidden shadow-3xl">
               <div className="overflow-x-auto no-scrollbar">
                 <table className="w-full text-left border-collapse table-auto min-w-[800px]">
                   <thead className="sticky top-0 z-10 bg-black">
                     <tr className="text-[9px] uppercase font-black tracking-widest text-neutral-600 border-b border-white/5">
                        <th className="px-8 py-6">Mission</th><th className="px-8 py-6">Target</th><th className="px-8 py-6 text-right">Loot RM</th><th className="px-8 py-6 text-center">Action</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-white/5">
                    {closings.map(win => (
                        <tr key={win.id} className="hover:bg-orange-500/[0.02] transition-all">
                          <td className="px-8 py-5">
                            <span className="font-black text-white uppercase text-[10px] block mb-0.5 italic leading-tight truncate max-w-[250px]">{win.property}</span>
                            <span className="text-[8px] text-orange-500 uppercase font-mono">Secured: {new Date(win.closingDate).toLocaleDateString()}</span>
                          </td>
                          <td className="px-8 py-5"><span className="font-bold text-white uppercase text-[10px] block mb-0.5 truncate">{win.owner}</span><RoleBadge role={win.role} /></td>
                          <td className="px-8 py-5 text-right font-mono text-orange-500 font-black text-base italic">RM {win.value.toLocaleString()}</td>
                          <td className="px-8 py-5 text-center"><div className="flex justify-center gap-2"><button onClick={() => handleRestoreAsset(win)} className="p-2 text-neutral-600 hover:text-white transition-colors bg-white/5 rounded-lg" title="Re-deploy Mission"><Undo size={14} /></button><button onClick={() => handleDeleteItem(win)} className="p-2 text-neutral-600 hover:text-red-500 transition-colors bg-white/5 rounded-lg" title="Purge Record"><Trash2 size={14} /></button></div></td>
                        </tr>
                      ))}
                  </tbody>
                 </table>
               </div>
             </div>
          </div>
        )}

        {activeTab === AppTab.ASSISTANT && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 animate-in zoom-in-95 duration-500">
             <div className="lg:col-span-1 space-y-8">
                <div className="bg-[#111] border border-red-600/30 rounded-[3rem] p-10 shadow-3xl relative overflow-hidden group">
                   <div className="absolute top-0 right-0 p-10 opacity-10 text-red-500 group-hover:rotate-12 transition-transform duration-700"><Sword size={140} /></div>
                   <h3 className="text-sm font-black uppercase text-red-500 mb-8 flex items-center gap-3"><Medal size={16} /> Elite War Coach</h3>
                   <div className="space-y-8 relative z-10">
                      <div className="flex justify-between items-center"><span className="text-[11px] font-bold text-neutral-500 uppercase">Rank Standing</span><span className="text-xl font-black font-mono text-orange-500">{gameStats.rank}</span></div>
                      <button onClick={handleConsultCoach} className="w-full py-6 bg-gradient-to-r from-red-600 to-orange-600 text-white rounded-[1.5rem] font-black uppercase text-xs hover:scale-105 transition-all flex items-center justify-center gap-3 shadow-2xl disabled:opacity-50" disabled={isCoachLoading}>
                        {isCoachLoading ? <RefreshCcw size={20} className="animate-spin" /> : <Star size={20} />} Request Briefing
                      </button>
                   </div>
                </div>

                <div className="bg-[#111] border border-white/5 rounded-[3rem] p-10 shadow-3xl">
                   <h3 className="text-sm font-black uppercase text-orange-500 mb-6 flex items-center gap-3"><Share2 size={16} /> Tactical Sync Master</h3>
                   <p className="text-[10px] text-neutral-600 uppercase font-black mb-6 leading-relaxed">Cross-device synchronization for local-first data integrity.</p>
                   <div className="flex flex-col gap-4">
                      <button onClick={generateSyncPayload} className="py-5 bg-neutral-900 border border-white/10 text-white rounded-2xl font-black uppercase text-[10px] hover:bg-orange-600 transition-all flex items-center justify-center gap-3">Capture State Code</button>
                      <button onClick={() => setIsSyncModalOpen(true)} className="py-5 bg-white text-black rounded-2xl font-black uppercase text-[10px] hover:bg-neutral-200 transition-all flex items-center justify-center gap-3">Inject State Code</button>
                   </div>
                </div>
             </div>

             <div className="lg:col-span-2 bg-[#111] border border-white/5 rounded-[4rem] overflow-hidden flex flex-col h-[750px] shadow-3xl">
                <div className="bg-black border-b border-red-500/10 p-10 flex items-center gap-6 shrink-0">
                  <div className="w-16 h-16 bg-red-600/10 rounded-[2rem] flex items-center justify-center text-red-500 border border-red-600/20 shadow-inner"><BrainCircuit size={32} /></div>
                  <div><h3 className="text-3xl font-black italic uppercase text-white tracking-tighter leading-none">Strategic War Room</h3><p className="text-[10px] font-black uppercase tracking-[0.4em] text-red-600 mt-2 italic animate-pulse">Gemini Link Active</p></div>
                </div>
                <div className="flex-1 overflow-y-auto p-12 space-y-10 no-scrollbar bg-[radial-gradient(circle_at_center,_#111_0%,_#070707_100%)]">
                  {chatHistory.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'assistant' ? 'justify-start' : 'justify-end'}`}>
                      <div className={`max-w-[85%] p-8 rounded-[3rem] text-sm font-bold leading-relaxed shadow-3xl ${msg.role === 'assistant' ? 'bg-[#181818] border border-red-500/10 text-neutral-300' : 'bg-gradient-to-br from-red-600 to-orange-600 text-white'}`}>{msg.text}</div>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
                <form onSubmit={handleSendChatMessage} className="p-10 bg-black/50 backdrop-blur-xl border-t border-white/5">
                  <div className="relative flex items-center">
                    <input type="text" placeholder="Send tactical directive..." className="w-full bg-[#050505] border border-white/10 rounded-[2rem] py-8 pl-10 pr-28 text-base font-bold focus:border-red-500 outline-none text-white shadow-inner" value={chatInput} onChange={e => setChatInput(e.target.value)} />
                    <button type="submit" className="absolute right-6 p-5 bg-red-600 text-white rounded-2xl hover:bg-red-500 transition-all shadow-2xl active:scale-95 disabled:opacity-50" disabled={isChatLoading || !chatInput.trim()}><Send size={24} /></button>
                  </div>
                </form>
             </div>
          </div>
        )}
      </main>

      {/* EXCEL INJECTOR MODAL */}
      {isExcelModalOpen && (
        <div className="fixed inset-0 z-[1500] flex items-center justify-center p-8 bg-black/95 backdrop-blur-2xl animate-in fade-in duration-300">
           <div className="bg-[#0a0a0a] border border-emerald-600/20 w-full max-w-2xl rounded-[3rem] p-12 relative shadow-3xl">
             <button onClick={() => setIsExcelModalOpen(false)} className="absolute top-8 right-8 text-neutral-600 hover:text-white"><X size={32} /></button>
             <h2 className="text-3xl font-black italic uppercase text-white mb-2 flex items-center gap-4"><FileSpreadsheet className="text-emerald-500" /> Excel Intel Injector</h2>
             <p className="text-neutral-500 text-[10px] font-bold mb-8 uppercase tracking-widest leading-relaxed">
               Copy rows from Excel and paste below. <br/>
               <span className="text-emerald-500">Columns: Owner | Role | Mission | Objective | Ask | Comm | BuildUp | Land | Amp</span>
             </p>
             <textarea 
               placeholder="Paste Excel Rows Here..." 
               className="w-full h-64 bg-[#050505] border border-white/10 rounded-2xl p-6 text-[9px] font-mono text-white outline-none focus:border-emerald-500 mb-6 shadow-inner resize-none overflow-x-auto whitespace-pre"
               value={excelInput}
               onChange={(e) => setExcelInput(e.target.value)}
             />
             <button onClick={processExcelPaste} className="w-full py-6 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black uppercase text-xs rounded-2xl shadow-2xl hover:scale-105 transition-all">Engage Intel Link</button>
           </div>
        </div>
      )}

      {/* DELETE ALL CONFIRM MODAL */}
      {isDeleteAllModalOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-8 bg-black/98 backdrop-blur-2xl animate-in fade-in duration-300">
          <div className="bg-[#0a0a0a] border border-red-600/50 w-full max-w-md rounded-[3rem] p-12 relative shadow-[0_0_50px_rgba(220,38,38,0.3)] text-center">
            <div className="w-20 h-20 bg-red-600/10 rounded-full flex items-center justify-center text-red-600 border border-red-600/20 mx-auto mb-8">
                <Bomb size={40} className="animate-pulse" />
            </div>
            <h2 className="text-3xl font-black italic uppercase text-white mb-4">Wipe Database?</h2>
            <p className="text-neutral-500 text-[10px] font-bold mb-10 uppercase tracking-widest leading-relaxed">
                This will <span className="text-red-600">permanently delete</span> all active quests and trophy closings. This action cannot be undone.
            </p>
            <div className="flex flex-col gap-4">
               <button onClick={handlePurgeAll} className="w-full py-6 bg-red-600 text-white font-black uppercase text-xs rounded-2xl shadow-2xl hover:bg-red-700 transition-all active:scale-95">Purge All Records</button>
               <button onClick={() => setIsDeleteAllModalOpen(false)} className="w-full py-6 bg-neutral-900 text-neutral-400 font-black uppercase text-xs rounded-2xl hover:text-white transition-all">Abort Action</button>
            </div>
          </div>
        </div>
      )}

      {/* SYNC MODAL */}
      {isSyncModalOpen && (
        <div className="fixed inset-0 z-[1500] flex items-center justify-center p-8 bg-black/95 backdrop-blur-2xl animate-in fade-in duration-300">
           <div className="bg-[#0a0a0a] border border-orange-600/20 w-full max-w-xl rounded-[3rem] p-12 relative shadow-3xl">
             <button onClick={() => setIsSyncModalOpen(false)} className="absolute top-8 right-8 text-neutral-600 hover:text-white"><X size={32} /></button>
             <h2 className="text-3xl font-black italic uppercase text-white mb-4">Uplink Gateway</h2>
             <p className="text-neutral-500 text-[10px] font-bold mb-8 uppercase tracking-widest leading-relaxed">Paste Mission State code.</p>
             <textarea 
               placeholder="Paste State Code..." 
               className="w-full h-40 bg-[#050505] border border-white/10 rounded-2xl p-6 text-[9px] font-mono text-white outline-none focus:border-orange-500 mb-6 shadow-inner resize-none"
               value={syncCode}
               onChange={(e) => setSyncCode(e.target.value)}
             />
             <button onClick={injectSyncPayload} className="w-full py-6 bg-gradient-to-r from-orange-600 to-red-600 text-white font-black uppercase text-xs rounded-2xl shadow-2xl hover:scale-105 transition-all">Engage Synchronization</button>
           </div>
        </div>
      )}

      {/* ADD QUEST MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[1500] flex items-center justify-center p-8 bg-black/95 backdrop-blur-2xl animate-in fade-in duration-300">
          <div className="bg-[#0a0a0a] border border-red-600/20 w-full max-w-xl rounded-[3rem] p-12 relative shadow-3xl">
            <button onClick={() => setIsAddModalOpen(false)} className="absolute top-8 right-8 text-neutral-600 hover:text-white"><X size={32} /></button>
            <h2 className="text-4xl font-black italic uppercase text-white mb-8">New Quest</h2>
            <form onSubmit={(e) => { 
              e.preventDefault(); 
              const entry: Listing = { 
                id: `asset-${Date.now()}`, 
                refCode: 'LOCAL', 
                address: '', 
                createdAt: currentDateStr, 
                owner: newEntry.owner || 'Unknown', 
                role: (newEntry.role as ContactRole) || 'Owner', 
                property: newEntry.property || 'Untitled', 
                type: (newEntry.type as 'Sale' | 'Rent') || 'Sale', 
                askPrice: Number(newEntry.askPrice) || 0, 
                value: Number(newEntry.value) || 0,
                buildUp: newEntry.buildUp,
                landSize: newEntry.landSize,
                amp: newEntry.amp
              }; 
              setPipeline(prev => [entry, ...prev]); 
              setIsAddModalOpen(false); 
              setToast({ message: "Quest accepted.", type: 'success' });
            }} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="Lead Target" className="w-full bg-[#050505] border border-white/10 rounded-xl py-4 px-6 text-xs text-white font-bold outline-none focus:border-red-500 shadow-inner" onChange={e => setNewEntry({...newEntry, owner: e.target.value})} />
                <select required className="w-full bg-[#050505] border border-white/10 rounded-xl py-4 px-6 text-xs text-white font-bold outline-none focus:border-red-500 shadow-inner" onChange={e => setNewEntry({...newEntry, role: e.target.value as any})} value={newEntry.role}>
                  <option value="Owner">Owner</option>
                  <option value="Buyer">Buyer</option>
                  <option value="Tenant">Tenant</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="Objective Description" className="w-full bg-[#050505] border border-white/10 rounded-xl py-4 px-6 text-xs text-white font-bold outline-none focus:border-red-500 shadow-inner" onChange={e => setNewEntry({...newEntry, property: e.target.value})} />
                <select required className="w-full bg-[#050505] border border-white/10 rounded-xl py-4 px-6 text-xs text-white font-bold outline-none focus:border-red-500 shadow-inner" onChange={e => setNewEntry({...newEntry, type: e.target.value as any})} value={newEntry.type}>
                  <option value="Sale">Sale</option>
                  <option value="Rent">Rent</option>
                </select>
              </div>
              
              <div className="p-4 bg-white/5 rounded-2xl space-y-4">
                <p className="text-[8px] font-black uppercase text-neutral-500 tracking-[0.3em]">Technical Intel</p>
                <div className="grid grid-cols-3 gap-3">
                  <input placeholder="Build Up" className="w-full bg-black border border-white/5 rounded-lg py-3 px-4 text-[10px] text-white font-bold outline-none focus:border-emerald-500" onChange={e => setNewEntry({...newEntry, buildUp: e.target.value})} />
                  <input placeholder="Land Size" className="w-full bg-black border border-white/5 rounded-lg py-3 px-4 text-[10px] text-white font-bold outline-none focus:border-emerald-500" onChange={e => setNewEntry({...newEntry, landSize: e.target.value})} />
                  <input placeholder="Amp" className="w-full bg-black border border-white/5 rounded-lg py-3 px-4 text-[10px] text-white font-bold outline-none focus:border-orange-500" onChange={e => setNewEntry({...newEntry, amp: e.target.value})} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <input type="number" placeholder="Asset Value RM" className="w-full bg-[#050505] border border-white/10 rounded-xl py-4 px-6 text-xs text-white font-mono outline-none shadow-inner" onChange={e => setNewEntry({...newEntry, askPrice: Number(e.target.value)})} />
                <input type="number" placeholder="Yield Comm RM" className="w-full bg-[#050505] border border-white/10 rounded-xl py-4 px-6 text-xs text-red-500 font-black font-mono shadow-inner" onChange={e => setNewEntry({...newEntry, value: Number(e.target.value)})} />
              </div>
              <button type="submit" className="w-full bg-gradient-to-r from-red-600 to-orange-600 py-6 rounded-2xl font-black uppercase tracking-widest text-xs text-white shadow-2xl active:scale-95">Accept Objective</button>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-6 bg-black/90 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="bg-[#111] border border-red-500/20 p-8 rounded-[2rem] w-full max-w-sm text-center shadow-3xl">
            <h3 className="text-xl font-black uppercase text-white mb-2 italic">Purge Objective?</h3>
            <p className="text-neutral-500 text-[10px] mb-8 font-bold leading-relaxed px-4 text-center">Permanently remove <span className="text-white">"{confirmDelete.name}"</span>?</p>
            <div className="flex gap-4 px-4">
              <button onClick={() => setConfirmDelete(null)} className="flex-1 py-4 bg-neutral-800 rounded-xl text-[10px] font-black uppercase text-neutral-400">Cancel</button>
              <button onClick={() => {
                setPipeline(prev => prev.filter(i => i.id !== confirmDelete.id));
                setClosings(prev => prev.filter(i => i.id !== confirmDelete.id));
                setConfirmDelete(null);
                setToast({ message: "Purged.", type: 'success' });
              }} className="flex-1 py-4 bg-red-600 rounded-xl text-[10px] font-black uppercase text-white shadow-xl active:scale-95">Purge</button>
            </div>
          </div>
        </div>
      )}

      {/* ASSET DETAIL */}
      {selectedAsset && (
        <div className="fixed inset-0 z-[1400] flex items-center justify-center p-8 bg-black/95 backdrop-blur-3xl animate-in zoom-in-95 duration-300">
           <div className="bg-[#0a0a0a] border border-red-600/30 w-full max-w-2xl rounded-[3rem] p-12 relative shadow-3xl overflow-y-auto max-h-[90vh] no-scrollbar">
             <button onClick={() => { setSelectedAsset(null); setAiPitch(null); }} className="absolute top-8 right-8 text-neutral-600 hover:text-white"><X size={32} /></button>
             <h2 className="text-3xl font-black italic uppercase text-white mb-2 leading-tight">{selectedAsset.property}</h2>
             <div className="flex items-center gap-4 mb-8">
               <RoleBadge role={selectedAsset.role} /> 
               <span className={`px-2 py-0.5 rounded text-[7px] font-black uppercase border ${selectedAsset.type === 'Sale' ? 'border-red-600 text-red-600' : 'border-orange-600 text-orange-600'}`}>{selectedAsset.type}</span>
               <span className="text-[8px] font-mono text-neutral-700 uppercase tracking-widest">{selectedAsset.id}</span>
             </div>

             <div className="grid grid-cols-3 gap-4 mb-8">
               <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                  <p className="text-[8px] font-black uppercase text-neutral-600 mb-1">Build Up</p>
                  <p className="text-sm font-black text-white">{selectedAsset.buildUp || 'N/A'}</p>
               </div>
               <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                  <p className="text-[8px] font-black uppercase text-neutral-600 mb-1">Land Size</p>
                  <p className="text-sm font-black text-white">{selectedAsset.landSize || 'N/A'}</p>
               </div>
               <div className="bg-orange-600/5 p-4 rounded-2xl border border-orange-600/20">
                  <p className="text-[8px] font-black uppercase text-orange-600/60 mb-1">Power (Amp)</p>
                  <p className="text-sm font-black text-orange-500">{selectedAsset.amp ? `${selectedAsset.amp}A` : 'N/A'}</p>
               </div>
             </div>
             
             {aiPitch ? (
               <div className="mb-8 p-6 bg-red-600/10 border border-red-500/20 rounded-2xl animate-in fade-in duration-500">
                 <p className="text-[9px] font-black uppercase text-red-500 mb-4 tracking-widest flex items-center gap-3"><BrainCircuit size={14} /> Tactical Briefing</p>
                 <p className="text-base font-bold text-white leading-relaxed italic">"{aiPitch}"</p>
               </div>
             ) : (
               <div className="grid grid-cols-2 gap-8 mb-10 border-y border-white/5 py-10">
                 <div><p className="text-[10px] font-black uppercase text-neutral-600 tracking-widest mb-1">Target</p><p className="text-xl font-black text-white uppercase">{selectedAsset.owner}</p></div>
                 <div><p className="text-[10px] font-black uppercase text-neutral-600 tracking-widest mb-1">Loot RM</p><p className="text-3xl font-mono font-black text-red-500 italic">RM {selectedAsset.value.toLocaleString()}</p></div>
               </div>
             )}
             
             <div className="flex flex-col gap-4">
               {!(selectedAsset as any).closingDate && !aiPitch && (
                 <button onClick={async () => { setIsPitchLoading(true); setAiPitch(await assistantService.generateSalesPitch(selectedAsset as Listing)); setIsPitchLoading(false); }} className="w-full bg-gradient-to-r from-red-600 to-orange-600 py-6 rounded-2xl font-black uppercase tracking-widest text-[10px] text-white shadow-2xl flex items-center justify-center gap-3" disabled={isPitchLoading}>
                   {isPitchLoading ? <RefreshCcw size={18} className="animate-spin" /> : <BrainCircuit size={18} />} Generate Pitch
                 </button>
               )}
               <div className="flex gap-4">
                  {!(selectedAsset as any).closingDate ? (
                    <button onClick={() => handleCloseAsset(selectedAsset as Listing)} className="flex-1 bg-red-600 py-6 rounded-2xl font-black uppercase text-[10px] text-white shadow-2xl hover:bg-red-500 active:scale-95 transition-all">Secure Victory</button>
                  ) : (
                    <button onClick={() => handleRestoreAsset(selectedAsset as Closing)} className="flex-1 bg-orange-600 py-6 rounded-2xl font-black uppercase text-[10px] text-white shadow-2xl hover:bg-orange-500 active:scale-95 transition-all">Re-deploy</button>
                  )}
                  <button onClick={() => { handleDeleteItem(selectedAsset); setSelectedAsset(null); }} className="px-8 bg-neutral-900 border border-white/10 rounded-2xl text-red-500 hover:bg-red-950 transition-all" title="Purge Record"><Trash2 size={24} /></button>
               </div>
             </div>
           </div>
        </div>
      )}

      {/* FOOTER */}
      <div className="fixed bottom-6 right-6 z-[1000] flex items-center gap-3 px-6 py-2.5 bg-black/90 backdrop-blur-xl border border-white/10 rounded-full text-[8px] font-mono text-neutral-500 uppercase tracking-[0.2em] shadow-3xl pointer-events-none">
        <div className="w-2 h-2 rounded-full bg-red-600 animate-pulse shadow-[0_0_10px_#dc2626]"></div>
        SYSTEM STABLE: {lastSaved}
      </div>
    </div>
  );
};

export default App;
