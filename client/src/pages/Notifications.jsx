import React, { useState, useEffect, useCallback } from 'react';
import { Bell, CheckCheck, RefreshCw, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { EmptyPanel } from '../components/ui/Primitives';
import { formatDateTime } from '../utils/formatters';

export default function Notifications() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getNotifications(unreadOnly);
      if (res?.success) setItems(res.data || []);
    } catch (err) {
      showToast(err.message || 'Failed to load notifications.', 'error');
    } finally {
      setLoading(false);
    }
  }, [unreadOnly, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCheckInsights = async () => {
    try {
      const res = await api.generateNotificationInsights();
      showToast(`Checked budgets & spikes (${res.createdCount || 0} new alert(s)).`, 'success');
      await load();
    } catch (err) {
      showToast(err.message || 'Failed to refresh insights.', 'error');
    }
  };

  const handleMarkRead = async (id) => {
    await api.markNotificationRead(id);
    await load();
  };

  const handleMarkAll = async () => {
    await api.markAllNotificationsRead();
    showToast('All notifications marked read.', 'success');
    await load();
  };

  const handleDelete = async (id) => {
    await api.deleteNotification(id);
    await load();
  };

  const sevStyles = {
    danger: 'border-l-4 border-l-rose-500',
    warning: 'border-l-4 border-l-amber-500',
    success: 'border-l-4 border-l-emerald-500',
    info: 'border-l-4 border-l-teal-500',
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Bell className="w-6 h-6 text-emerald-600" />
            Notifications & Alerts
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            In-app budget warnings, achievement unlocks, and emission spike alerts (external notifications are opt-in only).
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button type="button" onClick={handleCheckInsights} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800">
            <RefreshCw className="w-3.5 h-3.5" /> Check Budget Alerts
          </button>
          <button type="button" onClick={handleMarkAll} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
            <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
          </button>
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
        <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} className="rounded text-emerald-600" />
        Show unread only
      </label>

      {loading ? (
        <p className="text-xs text-slate-400">Loading notifications...</p>
      ) : items.length === 0 ? (
        <EmptyPanel icon={Bell} title="No notifications" description="You're all caught up! Click 'Check Budget Alerts' to scan for new warnings or emission spikes." />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div key={n._id} className={`climate-card p-4 flex items-start justify-between gap-3 ${sevStyles[n.severity] || sevStyles.info} ${n.read ? 'opacity-70' : ''}`}>
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{n.title}</span>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                <div className="flex items-center gap-3 text-[10px] text-slate-400">
                  <span>{formatDateTime(n.createdAt)}</span>
                  {n.actionUrl && <Link to={n.actionUrl} className="text-emerald-600 dark:text-emerald-400 font-bold underline">View</Link>}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {!n.read && (
                  <button type="button" onClick={() => handleMarkRead(n._id)} className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-bold">
                    Read
                  </button>
                )}
                <button type="button" onClick={() => handleDelete(n._id)} className="p-1.5 text-slate-400 hover:text-rose-500" aria-label="Delete notification">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

