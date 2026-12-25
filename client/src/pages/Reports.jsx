import React, { useState, useEffect, useCallback } from 'react';
import { FileBarChart2, Download, Printer, RefreshCw, Clock } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCo2, formatDate } from '../utils/formatters';

export default function Reports() {
  const { showToast } = useToast();
  const [period, setPeriod] = useState('month');
  const [category, setCategory] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadHistory = useCallback(async () => {
    try {
      const res = await api.getReportHistory();
      if (res?.success) setHistory(res.data || []);
    } catch {}
  }, []);

  const handleGenerate = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.generateReport({
        period,
        category,
        startDate: period === 'custom' ? startDate : undefined,
        endDate: period === 'custom' ? endDate : undefined,
        format: 'preview',
      });
      if (res?.success) {
        setReport(res.data);
        await loadHistory();
      }
    } catch (err) {
      showToast(err.message || 'Could not generate report.', 'error');
    } finally {
      setLoading(false);
    }
  }, [period, category, startDate, endDate, loadHistory, showToast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleCsv = () => {
    const params = { period, category };
    if (period === 'custom' && startDate) params.startDate = startDate;
    if (period === 'custom' && endDate) params.endDate = endDate;
    window.open(api.getReportCsvUrl(params), '_blank', 'noopener');
    showToast('CSV export download initiated.', 'success');
    setTimeout(loadHistory, 1000);
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <FileBarChart2 className="w-6 h-6 text-emerald-600" />
            Reports & Data Export
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Generate print-friendly PDF or CSV reports matching your live dashboard metrics.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={handleCsv} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button type="button" onClick={() => window.print()} disabled={!report} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold">
            <Printer className="w-3.5 h-3.5" /> Print / Save PDF
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="climate-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 no-print items-end">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">Period</label>
          <select value={period} onChange={(e) => setPeriod(e.target.value)} className="input-field text-xs">
            <option value="week">Weekly (Mon–Sun)</option>
            <option value="month">Monthly</option>
            <option value="year">Annual</option>
            <option value="custom">Custom Range</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field text-xs">
            <option value="All">All Categories</option>
            <option value="Transport">Transport</option>
            <option value="Electricity">Electricity</option>
            <option value="Food">Food</option>
            <option value="Lifestyle">Lifestyle</option>
            <option value="Waste">Waste</option>
          </select>
        </div>
        {period === 'custom' && (
          <>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Start Date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">End Date</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field text-xs" />
            </div>
          </>
        )}
        <button type="button" onClick={handleGenerate} disabled={loading} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold h-[38px]">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Generating...' : 'Generate Preview'}
        </button>
      </div>

      {/* Report Preview (Printable) */}
      {report && (
        <div className="climate-card p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-200 dark:border-slate-700 pb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">CarbonMap Sustainability Report</p>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">{report.title}</h2>
            </div>
            <p className="text-xs text-slate-500">Generated {formatDate(report.generatedAt)}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <span className="text-slate-400 block">Total Emissions</span>
              <span className="text-lg font-black font-mono">{formatCo2(report.summary?.totalCo2)} kg</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <span className="text-slate-400 block">Daily Average</span>
              <span className="text-lg font-black font-mono">{formatCo2(report.summary?.dailyAverage)} kg</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <span className="text-slate-400 block">Activities Logged</span>
              <span className="text-lg font-black font-mono">{report.summary?.activitiesCount || 0}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <span className="text-slate-400 block">Goals Completed</span>
              <span className="text-lg font-black font-mono">{report.goalsSummary?.completed || 0} / {report.goalsSummary?.total || 0}</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold mb-2">Category Breakdown</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              {(report.categoryBreakdown || []).map((c) => (
                <div key={c.name} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 block">{c.name}</span>
                  <span className="font-mono font-bold">{formatCo2(c.value)} kg CO₂e</span>
                </div>
              ))}
            </div>
          </div>

          <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 border-t border-slate-200 dark:border-slate-700 pt-4">
            <p><strong>Methodology:</strong> {report.methodology}</p>
            <p><strong>Sources:</strong> {report.dataSources}</p>
          </div>
        </div>
      )}

      {/* Download History */}
      {history.length > 0 && (
        <div className="climate-card p-5 space-y-3 no-print">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-emerald-600" /> Report History
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {history.slice(0, 10).map((h) => (
              <div key={h._id} className="py-2 flex items-center justify-between gap-2">
                <span className="font-semibold">{h.title}</span>
                <span className="text-slate-400 font-mono">{h.format.toUpperCase()} • {formatCo2(h.totalCo2Kg)} kg • {formatDate(h.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

