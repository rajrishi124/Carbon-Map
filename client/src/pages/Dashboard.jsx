import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Target,
  PlusCircle,
  Database,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Clock,
  Sun,
  LayoutGrid,
  BarChart3,
  Lightbulb,
  Map,
  Sliders,
  FileBarChart2,
  Award,
  Activity,
  Calculator,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import CarbonTrendChart from '../components/CarbonTrendChart';
import CategoryChart from '../components/CategoryChart';
import EverydayCategoryDistribution from '../components/EverydayCategoryDistribution';
import WeeklyTarget from '../components/WeeklyTarget';
import NudgeBanner from '../components/NudgeBanner';
import PlantTreeCard from '../components/PlantTreeCard';
import EcoCoach from '../components/EcoCoach';
import EmptyState from '../components/EmptyState';
import DashboardFAQ from '../components/DashboardFAQ';
import AnnualHeatmap from '../components/AnnualHeatmap';
import { Tabs, PageSkeleton, ErrorPanel, ProgressRing } from '../components/ui/Primitives';
import { formatCo2, formatDate, getActivityMeta, toLocalDateStr, CATEGORY_COLORS } from '../utils/formatters';

function LiveClockBadge() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm text-xs">
      <span className="font-bold text-slate-800 dark:text-slate-100">
        {now.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
      </span>
      <span className="text-slate-300 dark:text-slate-600">|</span>
      <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700 dark:text-emerald-400">
        <Clock className="w-3.5 h-3.5" />
        {now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
      </span>
    </div>
  );
}

const DASHBOARD_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'analytics', label: 'Carbon Analytics', icon: BarChart3 },
  { id: 'insights', label: 'Smart Insights', icon: Lightbulb },
];

export default function Dashboard() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboardData, setDashboardData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadingDemo, setLoadingDemo] = useState(false);

  // Analytics Filters
  const [period, setPeriod] = useState('30d');
  const [category, setCategory] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [dashRes, anRes] = await Promise.all([
        api.getDashboard(),
        api.getAnalytics({ period, category, startDate: period === 'custom' ? startDate : undefined, endDate: period === 'custom' ? endDate : undefined }),
      ]);
      if (dashRes?.success && dashRes?.data) {
        setDashboardData(dashRes.data);
      } else {
        setError(dashRes?.message || 'Unable to load dashboard data.');
      }
      if (anRes?.success && anRes?.data) {
        setAnalytics(anRes.data);
      }
    } catch (err) {
      console.error('Dashboard load error:', err);
      setError(err.message || 'Failed to load dashboard. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [period, category, startDate, endDate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLoadDemoData = async () => {
    try {
      setLoadingDemo(true);
      const res = await api.seedDemoData(true);
      if (res?.success) {
        showToast('Demo data loaded successfully!', 'success');
        await loadDashboard();
      }
    } catch (err) {
      showToast(err.message || 'Failed to load demo data.', 'error');
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleTargetUpdated = async (targetPayload) => {
    const res = await api.updateTarget(targetPayload);
    const weekly = res.data?.weeklyTarget ?? targetPayload.weeklyTarget;
    const daily = res.data?.dailyTarget ?? targetPayload.dailyTarget;
    showToast(`Limits updated: Daily ${formatCo2(daily)} kg, Weekly ${formatCo2(weekly)} kg.`, 'success');
    await loadDashboard();
  };

  if (loading && !dashboardData) return <PageSkeleton />;
  if (error && !dashboardData) return <ErrorPanel message={error} onRetry={loadDashboard} />;
  if (!dashboardData) return <ErrorPanel message="No dashboard data available." onRetry={loadDashboard} />;

  const { stats, weekInfo, trendData, categoryBreakdown, nudge, recentActivities } = dashboardData;
  const hasActivities = (stats?.totalActivitiesCount || 0) > 0;

  const dailyLimit = Number(stats?.dailyTarget) > 0 ? Number(stats.dailyTarget) : 5.5;
  const weeklyLimit = Number(stats?.weeklyTarget) > 0 ? Number(stats.weeklyTarget) : 38.5;
  const todayDateStr = toLocalDateStr(new Date());
  const todayTrend = trendData?.find((d) => d.date === todayDateStr);
  const todayTotal = stats?.todayTotal !== undefined ? stats.todayTotal : (todayTrend?.co2 || 0);
  const isDailyExceeded = todayTotal > dailyLimit;
  const isWeeklyExceeded = (stats?.weeklyTotal || 0) > weeklyLimit;
  const anSum = analytics?.summary || {};
  const monthlyPct = anSum.monthlyTarget > 0 ? Math.round(((anSum.monthlyEmissionsKg || 0) / anSum.monthlyTarget) * 100) : 0;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Your Carbon Footprint
            </h1>
            <span className="badge-climate gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Mon–Sun: <strong>{weekInfo?.formattedRange}</strong>
            </span>
            <LiveClockBadge />
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleLoadDemoData}
            disabled={loadingDemo}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs border border-slate-200 dark:border-slate-700 shadow-sm inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5 text-emerald-600" />
            {loadingDemo ? 'Loading...' : 'Load Demo Data'}
          </button>
          <Link
            to="/calculator"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm inline-flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            Add Activity
          </Link>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          { label: 'Add Activity', to: '/calculator', icon: PlusCircle },
          { label: 'Calculate Footprint', to: '/calculator', icon: Calculator },
          { label: 'Explore Map', to: '/map', icon: Map },
          { label: 'Create Goal', to: '/goals', icon: Target },
          { label: 'Run Simulation', to: '/simulator', icon: Sliders },
          { label: 'Download Report', to: '/reports', icon: FileBarChart2 },
        ].map((q) => {
          const Icon = q.icon;
          return (
            <Link
              key={q.label}
              to={q.to}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-subtle transition-colors"
            >
              <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">{q.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Tabs */}
      <Tabs tabs={DASHBOARD_TABS} active={activeTab} onChange={setActiveTab} />

      {/* ==================== TAB 1: OVERVIEW ==================== */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-9 flex flex-col"><NudgeBanner nudge={nudge} /></div>
            <div className="lg:col-span-3 flex flex-col"><PlantTreeCard /></div>
          </div>

          {/* 8 Real KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              icon={Sun}
              label="Total Carbon Footprint"
              value={formatCo2(stats.totalCo2)}
              supportingText={`${stats.totalActivitiesCount || 0} logged activities`}
              badgeText={`Today: ${formatCo2(todayTotal)} kg`}
              variant={isDailyExceeded ? 'danger' : 'accent'}
            />
            <StatCard
              icon={Activity}
              label="Daily Average"
              value={formatCo2(anSum.dailyAverage)}
              supportingText={`Limit: ${formatCo2(dailyLimit)} kg / day`}
              badgeText={period === '30d' ? 'Last 30d' : period}
            />
            <StatCard
              icon={Calendar}
              label="Monthly Emissions"
              value={formatCo2(anSum.monthlyEmissionsKg)}
              supportingText={`Monthly target: ${formatCo2(anSum.monthlyTarget || 165)} kg`}
              badgeText={anSum.changePct !== null && anSum.changePct !== undefined ? `${anSum.changePct > 0 ? '+' : ''}${anSum.changePct}% vs prev` : 'No prior data'}
              variant={monthlyPct > 100 ? 'danger' : 'default'}
            />
            <StatCard
              icon={TrendingDown}
              label="Budget Remaining"
              value={formatCo2(anSum.budgetRemaining)}
              supportingText="Remaining monthly allowance"
              badgeText={`${monthlyPct}% used`}
              variant={monthlyPct >= 90 ? 'warning' : 'default'}
            />
            <StatCard
              icon={Award}
              label="Sustainability Score"
              value={anSum.sustainabilityScore !== null && anSum.sustainabilityScore !== undefined ? `${anSum.sustainabilityScore}` : '—'}
              unit="/100"
              supportingText={anSum.sustainabilityScore !== null && anSum.sustainabilityScore !== undefined ? 'Derived from daily pace vs limit' : 'Log data to calculate'}
              variant="accent"
            />
            <StatCard
              icon={TrendingUp}
              label="Est. Monthly Savings"
              value={formatCo2(anSum.estimatedSavingsKg)}
              supportingText="Projected below monthly budget"
              badgeText="Projection"
            />
            <StatCard
              icon={Target}
              label="Active Goals"
              value={String(anSum.activeGoals ?? 0)}
              unit="goals"
              supportingText="Tracked in Goals & Budgets"
              badgeText={isWeeklyExceeded ? 'Over Weekly' : 'On Track'}
            />
            <StatCard
              icon={Calendar}
              label="This Week (Mon–Sun)"
              value={formatCo2(stats.weeklyTotal)}
              supportingText={`Weekly limit: ${formatCo2(weeklyLimit)} kg`}
              badgeText={isWeeklyExceeded ? 'Exceeded' : 'On Track'}
              variant={isWeeklyExceeded ? 'danger' : 'default'}
            />
          </div>

          {!hasActivities ? (
            <EmptyState onLoadDemoData={handleLoadDemoData} isLoadingDemo={loadingDemo} />
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <CarbonTrendChart data={trendData} dailyLimit={dailyLimit} />
                </div>
                <div className="lg:col-span-1">
                  <CategoryChart categories={categoryBreakdown} />
                </div>
              </div>

              <EverydayCategoryDistribution trendData={trendData} dailyLimit={dailyLimit} />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1">
                  <WeeklyTarget
                    weeklyTotal={stats.weeklyTotal}
                    weeklyTarget={weeklyLimit}
                    dailyTotal={todayTotal}
                    dailyTarget={dailyLimit}
                    weekInfo={weekInfo}
                    onTargetUpdated={handleTargetUpdated}
                  />
                </div>
                <div className="lg:col-span-2">
                  <EcoCoach refreshTrigger={`${stats.weeklyTotal}-${weeklyLimit}-${dailyLimit}`} />
                </div>
              </div>

              <div className="climate-card p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Activities</h3>
                  </div>
                  <Link to="/history" className="text-xs font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 hover:underline">
                    View All History <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentActivities?.map((item) => {
                    const meta = getActivityMeta(item.type);
                    return (
                      <div key={item._id} className="py-3 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">{meta.label}</p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {formatDate(item.date)} {item.note ? `• ${item.note}` : ''}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{item.quantity} {item.unit}</span>
                          <span className="ml-2 font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200/60 dark:border-emerald-800">
                            {formatCo2(item.co2)} kg
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <DashboardFAQ />
        </div>
      )}

      {/* ==================== TAB 2: CARBON ANALYTICS ==================== */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Filters */}
          <div className="climate-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Period</label>
              <select value={period} onChange={(e) => setPeriod(e.target.value)} className="input-field text-xs">
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="month">Current Month</option>
                <option value="year">Current Year</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Category</label>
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
                  <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Start Date</label>
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">End Date</label>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field text-xs" />
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Daily Line Chart */}
            <div className="climate-card p-5 lg:col-span-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Daily Emissions Line Chart</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Total: {formatCo2(anSum.totalCo2)} kg CO₂e ({anSum.activitiesCount || 0} entries)</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics?.dailySeries || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="co2" stroke="#16A34A" strokeWidth={2.5} dot={{ r: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Budget Progress Ring */}
            <div className="climate-card p-5 flex flex-col items-center justify-center text-center space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Monthly Budget Progress</h3>
              <ProgressRing percent={monthlyPct} size={130} stroke={12} label="used" />
              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <p><strong>{formatCo2(anSum.monthlyEmissionsKg)}</strong> / {formatCo2(anSum.monthlyTarget || 165)} kg CO₂e</p>
                <p className="text-[11px] text-slate-400">Projected month-end: {formatCo2(anSum.projectedMonthEnd)} kg</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monthly Comparison Bar Chart */}
            <div className="climate-card p-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Monthly Comparison (Current Year)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.monthlySeries || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="co2" fill="#14B8A6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 5-Category Donut */}
            <div className="climate-card p-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Category Distribution (5 Sectors)</h3>
              <div className="h-64">
                {(analytics?.categoryBreakdown || []).some((c) => c.value > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip />
                      <Pie data={(analytics?.categoryBreakdown || []).filter((c) => c.value > 0)} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                        {(analytics?.categoryBreakdown || []).filter((c) => c.value > 0).map((entry) => (
                          <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">No activities for selected filter.</div>
                )}
              </div>
            </div>
          </div>

          <AnnualHeatmap data={analytics?.heatmapData || []} dailyLimit={dailyLimit} />
        </div>
      )}

      {/* ==================== TAB 3: SMART INSIGHTS ==================== */}
      {activeTab === 'insights' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="climate-card p-5 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-400">Highest Emission Category</span>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                {analytics?.insights?.highestCategory?.name || 'No data yet'}
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-mono">
                {analytics?.insights?.highestCategory ? `${formatCo2(analytics.insights.highestCategory.value)} kg CO₂e` : '—'}
              </p>
            </div>
            <div className="climate-card p-5 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-400">Largest Increase</span>
              <p className="text-lg font-extrabold text-rose-600 dark:text-rose-400">
                {analytics?.insights?.largestIncrease?.name || 'None'}
              </p>
              <p className="text-xs text-slate-500 font-mono">
                {analytics?.insights?.largestIncrease ? `+${formatCo2(analytics.insights.largestIncrease.diffKg)} kg vs prev` : 'Stable or no prior period'}
              </p>
            </div>
            <div className="climate-card p-5 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-400">Best Improvement</span>
              <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                {analytics?.insights?.bestImprovement?.name || 'None yet'}
              </p>
              <p className="text-xs text-slate-500 font-mono">
                {analytics?.insights?.bestImprovement ? `${formatCo2(analytics.insights.bestImprovement.diffKg)} kg vs prev` : 'No decrease detected yet'}
              </p>
            </div>
            <div className="climate-card p-5 space-y-1">
              <span className="text-[11px] font-bold uppercase text-slate-400">Predicted Month-End</span>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white font-mono">
                {formatCo2(analytics?.insights?.projectedMonthEnd)} kg
              </p>
              <p className="text-xs text-slate-500">
                Budget: {formatCo2(anSum.monthlyTarget || 165)} kg CO₂e
              </p>
            </div>
          </div>

          <div className="climate-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                Recommended Next Action
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {analytics?.insights?.recommendedAction}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link to="/simulator" className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">
                What-If Simulator
              </Link>
              <Link to="/advisor" className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                AI Carbon Advisor
              </Link>
            </div>
          </div>

          <EcoCoach refreshTrigger={`${stats.weeklyTotal}-${weeklyLimit}`} />
        </div>
      )}
    </div>
  );
}
