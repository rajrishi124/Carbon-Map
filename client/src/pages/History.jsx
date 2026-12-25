import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { History as HistoryIcon, Filter, PlusCircle, Search, ChevronLeft, ChevronRight, X, Save } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import ActivityTable from '../components/ActivityTable';
import { PageSkeleton, ErrorPanel, EmptyPanel } from '../components/ui/Primitives';
import { ACTIVITY_CONFIG, formatCo2, toLocalDateStr } from '../utils/formatters';

const PERIOD_OPTIONS = [
  { value: '', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: 'week', label: 'This Week (Mon–Sun)' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' },
];

export default function History() {
  const { showToast } = useToast();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('date_desc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [isDeletingId, setIsDeletingId] = useState(null);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchActivities = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      if (selectedPeriod === 'custom' && startDate && endDate && startDate > endDate) {
        setActivities([]);
        setError('Start date cannot be after end date.');
        return;
      }
      const params = {
        page,
        limit: 20,
        sort,
      };
      if (selectedCategory !== 'All') params.category = selectedCategory;
      if (selectedType !== 'all') params.type = selectedType;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (selectedPeriod === 'custom') {
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
      } else if (selectedPeriod) {
        params.period = selectedPeriod;
      }

      const res = await api.getActivities(params);
      if (res?.success && Array.isArray(res.data)) {
        setActivities(res.data);
        setTotalPages(res.totalPages || 1);
        setTotalCount(res.totalCount ?? res.data.length);
      } else {
        setError(res?.message || 'Failed to load activity history.');
      }
    } catch (err) {
      setError(err.message || 'Failed to load activity history.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedType, selectedPeriod, startDate, endDate, debouncedSearch, sort, page]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const handleDeleteActivity = async (id) => {
    try {
      setIsDeletingId(id);
      const res = await api.deleteActivity(id);
      if (res?.success) {
        showToast('Activity deleted successfully.', 'success');
        await fetchActivities();
      } else {
        showToast(res?.message || 'Failed to delete activity.', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Failed to delete activity.', 'error');
    } finally {
      setIsDeletingId(null);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    try {
      const res = await api.updateActivity(editing._id, {
        type: editing.type,
        quantity: Number(editing.quantity),
        date: editing.dateInput,
        note: editing.note,
      });
      if (res?.success) {
        showToast(res.message || 'Activity updated!', 'success');
        setEditing(null);
        await fetchActivities();
      }
    } catch (err) {
      showToast(err.message || 'Failed to update activity.', 'error');
    }
  };

  const totalFilteredCo2 = activities.reduce((acc, curr) => acc + (curr.co2 || 0), 0);

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <HistoryIcon className="w-6 h-6 text-emerald-600" />
            Activity History
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Browse, search, edit, filter, and audit all logged activities with preserved factor versions.
          </p>
        </div>
        <Link to="/calculator" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm self-start sm:self-auto">
          <PlusCircle className="w-4 h-4" /> Log Activity
        </Link>
      </div>

      {/* Filters */}
      <div className="climate-card p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          <Filter className="w-4 h-4 text-emerald-600" /> Filter & Sort
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input type="text" placeholder="Search notes..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="input-field pl-9 text-xs" />
          </div>
          <select value={selectedCategory} onChange={(e) => { setSelectedCategory(e.target.value); setPage(1); }} className="input-field text-xs">
            <option value="All">All Categories</option>
            <option value="Transport">Transport</option>
            <option value="Electricity">Electricity</option>
            <option value="Food">Food</option>
            <option value="Lifestyle">Lifestyle</option>
            <option value="Waste">Waste</option>
          </select>
          <select value={selectedType} onChange={(e) => { setSelectedType(e.target.value); setPage(1); }} className="input-field text-xs">
            <option value="all">All Activity Types</option>
            {Object.values(ACTIVITY_CONFIG).map((cfg) => (
              <option key={cfg.key} value={cfg.key}>{cfg.label}</option>
            ))}
          </select>
          <select value={selectedPeriod} onChange={(e) => { setSelectedPeriod(e.target.value); setPage(1); }} className="input-field text-xs">
            {PERIOD_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field text-xs">
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="co2_desc">Highest CO₂e</option>
            <option value="co2_asc">Lowest CO₂e</option>
          </select>
        </div>

        {selectedPeriod === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
            <input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setPage(1); }} className="input-field text-xs" />
            <input type="date" value={endDate} onChange={(e) => { setEndDate(e.target.value); setPage(1); }} className="input-field text-xs" />
          </div>
        )}

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Showing {activities.length} of <strong>{totalCount}</strong> records</span>
            {(selectedCategory !== 'All' || selectedType !== 'all' || selectedPeriod || search) && (
              <button
                type="button"
                onClick={() => { setSelectedCategory('All'); setSelectedType('all'); setSelectedPeriod(''); setStartDate(''); setEndDate(''); setSearch(''); setPage(1); }}
                className="text-emerald-700 dark:text-emerald-400 font-semibold underline text-[11px]"
              >
                Reset Filters
              </button>
            )}
          </div>
          <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-md">
            Page Total: {formatCo2(totalFilteredCo2)} kg CO₂e
          </span>
        </div>
      </div>

      {loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorPanel message={error} onRetry={fetchActivities} />
      ) : activities.length === 0 ? (
        <EmptyPanel
          icon={HistoryIcon}
          title="No activities found"
          description="Try adjusting your filters or log a new activity in Carbon Calculator."
          action={
            <Link to="/calculator" className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold">
              <PlusCircle className="w-4 h-4" /> Log Activity
            </Link>
          }
        />
      ) : (
        <>
          <ActivityTable
            activities={activities}
            onDeleteActivity={handleDeleteActivity}
            onEditActivity={(act) => setEditing({ ...act, dateInput: toLocalDateStr(act.date) })}
            isDeletingId={isDeletingId}
          />
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2 text-xs">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40">
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <span className="font-semibold text-slate-600 dark:text-slate-300">Page {page} of {totalPages}</span>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40">
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Edit Activity Modal */}
      {editing && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm" role="dialog" aria-modal="true">
          <form onSubmit={handleSaveEdit} className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Activity</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Activity Type</label>
                <select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value })} className="input-field text-xs">
                  {Object.values(ACTIVITY_CONFIG).map((cfg) => (
                    <option key={cfg.key} value={cfg.key}>{cfg.label} ({cfg.unit})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">Quantity</label>
                  <input required type="number" step="any" min="0.01" value={editing.quantity} onChange={(e) => setEditing({ ...editing, quantity: e.target.value })} className="input-field text-xs" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Date</label>
                  <input required type="date" value={editing.dateInput} onChange={(e) => setEditing({ ...editing, dateInput: e.target.value })} className="input-field text-xs" />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Note</label>
                <input type="text" maxLength={250} value={editing.note || ''} onChange={(e) => setEditing({ ...editing, note: e.target.value })} className="input-field text-xs" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300">Cancel</button>
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                <Save className="w-3.5 h-3.5" /> Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
