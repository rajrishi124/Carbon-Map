import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles, CheckCircle2, Bookmark, Target, ShieldCheck, MessageSquare } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Tabs } from '../components/ui/Primitives';
import RoutineChatbot from './RoutineChatbot';
import { formatCo2 } from '../utils/formatters';

const ADV_TABS = [
  { id: 'recommendations', label: 'Action Recommendations', icon: Sparkles },
  { id: 'chat', label: 'Conversational Assistant', icon: MessageSquare },
];

export default function AIAdvisor() {
  const { showToast } = useToast();
  const { preferences, updatePreferences } = useAuth();
  const [activeTab, setActiveTab] = useState('recommendations');
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadRecs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getAdvisorRecommendations();
      if (res?.success) setRecs(res.data || []);
    } catch (err) {
      showToast(err.message || 'Could not load recommendations.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadRecs();
  }, [loadRecs]);

  const handleStatus = async (id, status) => {
    try {
      await api.updateRecommendationStatus(id, status);
      showToast(`Recommendation marked as ${status}.`, 'success');
      await loadRecs();
    } catch (err) {
      showToast(err.message || 'Failed to update recommendation.', 'error');
    }
  };

  const handleToGoal = async (id) => {
    try {
      await api.convertRecommendationToGoal(id);
      showToast('Created a new goal from this recommendation!', 'success');
      await loadRecs();
    } catch (err) {
      showToast(err.message || 'Failed to convert to goal.', 'error');
    }
  };

  const priorityColors = {
    High: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    Medium: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    Low: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-emerald-600" />
          AI Carbon Advisor
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Rule-based offline engine + optional server-side conversational assistant. All numbers come from verified backend math.
        </p>
      </div>

      {/* Explicit Consent Toggle for External AI */}
      <div className="climate-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="font-bold text-slate-900 dark:text-white">Privacy & External AI Consent</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Your activity summaries are only sent to an external AI provider (Google Gemini) if enabled. Rule-based recommendations work 100% locally.
            </p>
          </div>
        </div>
        <label className="inline-flex items-center gap-2 font-bold shrink-0 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(preferences?.consentExternalAi)}
            onChange={(e) => updatePreferences({ consentExternalAi: e.target.checked })}
            className="rounded text-emerald-600 focus:ring-emerald-500"
          />
          Allow External AI
        </label>
      </div>

      <Tabs tabs={ADV_TABS} active={activeTab} onChange={setActiveTab} />

      {activeTab === 'recommendations' ? (
        loading ? (
          <p className="text-xs text-slate-400">Generating personalized recommendations...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recs.map((r) => (
              <div key={r._id} className="climate-card p-5 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${priorityColors[r.priority] || priorityColors.Medium}`}>
                      {r.priority} Priority
                    </span>
                    <span className="text-[10px] font-bold uppercase text-slate-400">{r.category} • {r.difficulty} • {r.status}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{r.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{r.explanation}</p>
                  <div className="flex flex-wrap gap-3 text-[11px] font-mono pt-1">
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">-{formatCo2(r.estimatedCo2ReductionKg)} kg CO₂e</span>
                    <span className="text-teal-700 dark:text-teal-400">~${formatCo2(r.estimatedFinancialSavingsUsd)} saved</span>
                    <span className="text-slate-500">Cost: ${formatCo2(r.implementationCostUsd)}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button type="button" onClick={() => handleStatus(r._id, 'saved')} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold hover:bg-slate-200">
                    <Bookmark className="w-3 h-3" /> Save
                  </button>
                  <button type="button" onClick={() => handleToGoal(r._id)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold">
                    <Target className="w-3 h-3" /> Convert to Goal
                  </button>
                  {r.status !== 'completed' && (
                    <button type="button" onClick={() => handleStatus(r._id, 'completed')} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold">
                      <CheckCircle2 className="w-3 h-3" /> Mark Done
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <RoutineChatbot />
      )}
    </div>
  );
}

