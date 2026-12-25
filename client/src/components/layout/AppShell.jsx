import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Leaf,
  LayoutDashboard,
  Map,
  Calculator,
  Sliders,
  Sparkles,
  Target,
  Trophy,
  History,
  FileBarChart2,
  Bell,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  WifiOff,
  PlusCircle,
  User,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { flushOfflineQueue, getOfflineQueue } from '../../utils/offlineQueue';
import Footer from '../Footer';

const NAV_ITEMS = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Explore Map', path: '/map', icon: Map },
  { label: 'Carbon Calculator', path: '/calculator', icon: Calculator },
  { label: 'What-If Simulator', path: '/simulator', icon: Sliders },
  { label: 'AI Carbon Advisor', path: '/advisor', icon: Sparkles },
  { label: 'Goals & Budgets', path: '/goals', icon: Target },
  { label: 'Green Challenges', path: '/challenges', icon: Trophy },
  { label: 'Activity History', path: '/history', icon: History },
  { label: 'Reports', path: '/reports', icon: FileBarChart2 },
  { label: 'Notifications', path: '/notifications', icon: Bell, showBadge: true },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export default function AppShell({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [pendingSync, setPendingSync] = useState(0);

  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  // Check unread notifications badge periodically & on route change
  useEffect(() => {
    let active = true;
    api.getNotifications(true)
      .then((res) => {
        if (active && res?.success) setUnreadCount(res.unreadCount || 0);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [location.pathname, user?.id]);

  // Monitor network connectivity & auto-sync offline queue
  useEffect(() => {
    setPendingSync(getOfflineQueue(user?.id).length);

    const handleOnline = async () => {
      setIsOnline(true);
      const res = await flushOfflineQueue(api.createActivity, user?.id);
      setPendingSync(res.remaining);
      if (res.synced > 0) {
        showToast(`Synced ${res.synced} offline activit${res.synced === 1 ? 'y' : 'ies'}.`, 'success');
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast('You are offline. New activities will be queued locally.', 'warning');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [user?.id, showToast]);

  const isRouteActive = (path) => {
    if (path === '/') return location.pathname === '/';
    if (path === '/calculator' && location.pathname === '/log-activity') return true;
    if (path === '/map' && location.pathname === '/routes') return true;
    if (path === '/advisor' && location.pathname === '/chat') return true;
    return location.pathname.startsWith(path);
  };

  const renderNavLinks = (isMobile = false) => (
    <nav className="space-y-1 px-2" aria-label="Primary navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isRouteActive(item.path);
        return (
          <Link
            key={item.path}
            to={item.path}
            onClick={() => isMobile && setMobileOpen(false)}
            title={collapsed && !isMobile ? item.label : undefined}
            className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors relative ${
              active
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400'}`} />
            {(!collapsed || isMobile) && <span className="truncate flex-1">{item.label}</span>}
            {item.showBadge && unreadCount > 0 && (
              <span
                className={`${
                  collapsed && !isMobile ? 'absolute top-1 right-1 w-2 h-2 p-0' : 'px-1.5 py-0.5 text-[10px]'
                } rounded-full bg-rose-500 text-white font-bold flex items-center justify-center`}
              >
                {collapsed && !isMobile ? '' : unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-emerald-600 focus:text-white focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800">
          <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Leaf className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white block leading-none">
                  Carbon<span className="text-emerald-600 dark:text-emerald-400">Map</span>
                </span>
                <span className="text-[10px] text-slate-400 font-medium">Sustainability OS</span>
              </div>
            )}
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto py-3">
          {renderNavLinks(false)}
        </div>

        <div className="p-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <><ChevronLeft className="w-4 h-4" /><span>Collapse</span></>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col z-10">
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <Leaf className="w-4 h-4" />
                </div>
                <span className="font-extrabold text-slate-900 dark:text-white">CarbonMap</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-3">
              {renderNavLinks(true)}
            </div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/" className="lg:hidden flex items-center gap-2">
              <Leaf className="w-5 h-5 text-emerald-600" />
              <span className="font-extrabold text-sm text-slate-900 dark:text-white">CarbonMap</span>
            </Link>
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                <WifiOff className="w-3.5 h-3.5" /> Offline {pendingSync > 0 ? `(${pendingSync} queued)` : ''}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/calculator"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Log Activity</span>
            </Link>

            <Link
              to="/notifications"
              className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500" />
              )}
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              to="/settings"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-400"
            >
              <User className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden md:inline max-w-[110px] truncate">
                {isAuthenticated ? user?.name : 'Guest'}
              </span>
            </Link>
          </div>
        </header>

        <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>

        <Footer />
      </div>
    </div>
  );
}

