import React, { useState, useEffect, useCallback } from 'react';
import { Target, Plus, Archive, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { ProgressRing, EmptyPanel, ConfirmDialog } from '../components/ui/Primitives';
import { formatCo2, formatDate } from '../utils/formatters';

export default function GoalsAndBudgets() {
  const { showToast } = useToast();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('active');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    title: '',
    category: 'All',
    period: 'monthly',
    limitKg: '150',
    description: '',
  });

  const loadGoals = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getGoals(statusFilter);
      if (res?.success) setGoals(res.data || []);
    } catch (err) {
      showToast(err.message || 'Failed to load goals.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showToast]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.createGoal({ ...form, limitKg: Number(form.limitKg) });
      if (res?.success) {
        showToast('Goal created!', 'success');
        setForm({ title: '', category: 'All', period: 'monthly', limitKg: '150', description: '' });
        await loadGoals();
      }
    } catch (err) {
      showToast(err.message || 'Could not create goal.', 'error');
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await api.updateGoal(id, { status });
      showToast(`Goal marked ${status}.`, 'success');
      await loadGoals();
    } catch (err) {
      showToast(err.message || 'Failed to update goal.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteGoal(deleteTarget);
      showToast('Goal deleted.', 'success');
      await loadGoals();
    } catch (err) {
      showToast(err.message || 'Failed to delete goal.', 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Target className="w-6 h-6 text-emerald-600" />
          Goals & Carbon Budgets
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Set daily, weekly, monthly, annual, or category-specific limits with automatic 50/75/90/100% threshold alerts.
        </p>
      </div>

      {/* Create Form */}
      <form onSubmit={handleCreate} className="climate-card p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-emerald-600" /> Create Carbon Budget / Goal
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input required type="text" placeholder="Goal title (e.g. Monthly Transport Cap)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field sm:col-span-2 text-xs" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field text-xs">
            <option value="All">All Categories</option>
            <option value="Transport">Transport</option>
            <option value="Electricity">Electricity</option>
            <option value="Food">Food</option>
            <option value="Lifestyle">Lifestyle</option>
            <option value="Waste">Waste</option>
          </select>
          <select value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className="input-field text-xs">
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="annual">Annual</option>
          </select>
          <input required type="number" min="0.1" step="0.5" placeholder="Limit kg CO₂e" value={form.limitKg} onChange={(e) => setForm({ ...form, limitKg: e.target.value })} className="input-field text-xs" />
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input type="text" placeholder="Optional description or action plan" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field text-xs flex-1" />
          <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0">
            Save Goal
          </button>
        </div>
      </form>

      {/* Filter pills */}
      <div className="flex items-center gap-2">
        {['active', 'completed', 'archived', 'all'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize ${
              statusFilter === st ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-xs text-slate-400">Loading goals...</p>
      ) : goals.length === 0 ? (
        <EmptyPanel icon={Target} title="No goals in this view" description="Create a carbon budget above, or convert a What-If scenario or AI recommendation into a goal." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((g) => {
            const p = g.progress || {};
            return (
              <div key={g._id} className="climate-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="badge-climate uppercase text-[10px]">{g.category}</span>
                      <span className="text-[10px] uppercase font-bold text-slate-400">{g.period}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{g.title}</h3>
                    {g.description && <p className="text-xs text-slate-500 dark:text-slate-400">{g.description}</p>}
                  </div>
                  <ProgressRing percent={p.percentUsed || 0} size={72} stroke={7} label="used" />
                </div>

                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${p.isExceeded ? 'bg-rose-500' : p.percentUsed >= 85 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(100, p.percentUsed || 0)}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-slate-700 dark:text-slate-300">
                    <strong>{formatCo2(p.usedKg)}</strong> / {formatCo2(p.limitKg)} kg CO₂e ({formatCo2(p.remainingKg)} kg left)
                  </span>
                  <span className="text-[11px] text-slate-400">{p.daysLeft ?? 0} day(s) left in window</span>
                </div>

                {p.predictedExhaustionDate && !p.isExceeded && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    At current pace, budget may exhaust around {formatDate(p.predictedExhaustionDate)}.
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {g.status === 'active' && (
                    <>
                      <button type="button" onClick={() => handleUpdateStatus(g._id, 'completed')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                      </button>
                      <button type="button" onClick={() => handleUpdateStatus(g._id, 'archived')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold">
                        <Archive className="w-3.5 h-3.5" /> Archive
                      </button>
                    </>
                  )}
                  <button type="button" onClick={() => setDeleteTarget(g._id)} className="p-1.5 text-slate-400 hover:text-rose-500" aria-label="Delete goal">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this goal?"
        message="This removes the goal and its tracking history permanently."
        confirmLabel="Delete Goal"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

