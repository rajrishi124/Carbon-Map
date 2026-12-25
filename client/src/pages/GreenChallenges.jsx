import React, { useState, useEffect, useCallback } from 'react';
import { Trophy, Award, TreePine, Users, Flame, CheckCircle2, Info } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Tabs, EmptyPanel } from '../components/ui/Primitives';

const CH_TABS = [
  { id: 'challenges', label: 'Challenges', icon: Trophy },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'forest', label: 'Virtual Forest', icon: TreePine },
  { id: 'leaderboard', label: 'Leaderboard', icon: Users },
];

function VirtualTreeSvg({ color = '#16A34A', label }) {
  return (
    <div className="flex flex-col items-center p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800">
      <svg viewBox="0 0 64 72" className="w-16 h-18" aria-label={`Symbolic virtual tree: ${label}`}>
        <rect x="29" y="46" width="6" height="20" rx="2" fill="#78350F" />
        <circle cx="32" cy="34" r="16" fill={color} />
        <circle cx="23" cy="38" r="10" fill={color} opacity="0.85" />
        <circle cx="41" cy="38" r="10" fill={color} opacity="0.85" />
        <circle cx="32" cy="20" r="9" fill={color} opacity="0.9" />
      </svg>
      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 text-center mt-1">{label}</span>
    </div>
  );
}

export default function GreenChallenges() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('challenges');
  const [data, setData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [gRes, lRes] = await Promise.all([api.getGamification(), api.getLeaderboard()]);
      if (gRes?.success) setData(gRes.data);
      if (lRes?.success) setLeaderboard(lRes.data || []);
    } catch (err) {
      showToast(err.message || 'Could not load challenges.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleClaimChallenge = async (id) => {
    try {
      const res = await api.claimChallenge(id);
      if (res?.success) {
        setData(res.data);
        showToast('Challenge XP claimed!', 'success');
      }
    } catch (err) {
      showToast(err.message, 'warning');
    }
  };

  const handleClaimBadge = async (id) => {
    try {
      const res = await api.claimBadge(id);
      if (res?.success) {
        setData(res.data);
        showToast('Badge claimed!', 'success');
      }
    } catch (err) {
      showToast(err.message, 'warning');
    }
  };

  const handlePlantTree = async (speciesId) => {
    try {
      const res = await api.plantVirtualTree(speciesId);
      if (res?.success) {
        setData(res.data);
        showToast('Symbolic virtual tree added to your forest!', 'success');
      }
    } catch (err) {
      showToast(err.message, 'warning');
    }
  };

  const handleToggleLeaderboard = async (checked) => {
    try {
      await api.updateGamificationPrefs({ optInLeaderboard: checked });
      showToast(checked ? 'Opted in to community leaderboard.' : 'Removed from leaderboard.', 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && !data) return <p className="text-xs text-slate-400">Loading challenges & forest...</p>;

  return (
    <div className="space-y-6 pb-12">
      {/* Header Summary */}
      <div className="climate-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Trophy className="w-6 h-6 text-emerald-600" />
            Green Challenges & Virtual Forest
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Level {data?.level || 1} • <strong>{data?.xp || 0} XP</strong> / {data?.nextLevelXp || 200} XP to next level
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Flame className="w-4 h-4" /> {data?.streakDays || 0}-Day Streak
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <TreePine className="w-4 h-4" /> {data?.virtualTrees?.length || 0} Virtual Trees
          </span>
        </div>
      </div>

      <Tabs tabs={CH_TABS} active={activeTab} onChange={setActiveTab} />

      {activeTab === 'challenges' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(data?.challenges || []).map((c) => (
            <div key={c.id} className="climate-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{c.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{c.description}</p>
                </div>
                <span className="badge-climate font-mono">+{c.xp} XP</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${Math.min(100, (c.progress / c.target) * 100)}%` }} />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-500">{c.progress} / {c.target}</span>
                {c.claimed ? (
                  <span className="text-emerald-600 font-bold inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Claimed</span>
                ) : c.completed ? (
                  <button type="button" onClick={() => handleClaimChallenge(c.id)} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                    Claim Reward
                  </button>
                ) : (
                  <span className="text-slate-400">In progress</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'achievements' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(data?.badges || []).map((b) => (
            <div key={b.id} className={`climate-card p-5 space-y-2 ${!b.unlocked ? 'opacity-65' : ''}`}>
              <div className="flex items-center justify-between">
                <Award className={`w-6 h-6 ${b.unlocked ? 'text-amber-500' : 'text-slate-400'}`} />
                <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400">+{b.xp} XP</span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{b.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{b.description}</p>
              {b.claimed ? (
                <span className="text-xs font-bold text-emerald-600">✓ Claimed</span>
              ) : b.unlocked ? (
                <button type="button" onClick={() => handleClaimBadge(b.id)} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                  Claim Badge
                </button>
              ) : (
                <span className="text-[11px] text-slate-400">Locked</span>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'forest' && (
        <div className="space-y-5">
          <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200 flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span><strong>Symbolic Rewards Only:</strong> {data?.symbolicNotice}</span>
          </div>

          <div className="climate-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Your Virtual Forest ({data?.virtualTrees?.length || 0} trees)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {(data?.virtualTrees || []).map((t) => (
                <VirtualTreeSvg key={t.treeId} label={t.species} color="#16A34A" />
              ))}
            </div>
          </div>

          <div className="climate-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Unlock & Grow Virtual Species</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {(data?.treeSpecies || []).map((sp) => (
                <div key={sp.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2 text-center">
                  <VirtualTreeSvg label={sp.species} color={sp.unlocked ? sp.color : '#94A3B8'} />
                  <p className="text-[10px] text-slate-500">Min {sp.minXp} XP</p>
                  <button
                    type="button"
                    disabled={!sp.unlocked}
                    onClick={() => handlePlantTree(sp.id)}
                    className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-[11px] font-bold"
                  >
                    {sp.unlocked ? 'Grow Virtual Tree' : 'Locked'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'leaderboard' && (
        <div className="space-y-4">
          <div className="climate-card p-4 flex items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-bold text-slate-900 dark:text-white">Opt-In Privacy Leaderboard</p>
              <p className="text-slate-500 dark:text-slate-400">Only users who explicitly opt in appear on the leaderboard.</p>
            </div>
            <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(data?.optInLeaderboard)}
                onChange={(e) => handleToggleLeaderboard(e.target.checked)}
                className="rounded text-emerald-600"
              />
              Opt In
            </label>
          </div>
          {leaderboard.length === 0 ? (
            <EmptyPanel icon={Users} title="No opted-in participants yet" description="Opt in above to appear on the community leaderboard." />
          ) : (
            <div className="climate-card p-5 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase text-slate-500">
                    <th className="py-2 pr-4">Rank</th>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Level</th>
                    <th className="py-2 pr-4">XP</th>
                    <th className="py-2">Virtual Trees</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {leaderboard.map((row) => (
                    <tr key={`${row.rank}-${row.displayName}`}>
                      <td className="py-2.5 pr-4 font-bold">#{row.rank}</td>
                      <td className="py-2.5 pr-4 font-semibold">{row.displayName}</td>
                      <td className="py-2.5 pr-4">Lv. {row.level}</td>
                      <td className="py-2.5 pr-4 font-mono">{row.xp} XP</td>
                      <td className="py-2.5">{row.treesCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

