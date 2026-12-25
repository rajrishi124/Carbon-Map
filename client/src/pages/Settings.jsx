import React, { useState } from 'react';
import { Settings as SettingsIcon, User, LogOut, Download, Trash2, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { ConfirmDialog } from '../components/ui/Primitives';

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { user, isAuthenticated, preferences, login, register, logout, updatePreferences } = useAuth();
  const { showToast } = useToast();

  // Auth form
  const [authMode, setAuthMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  // Onboarding wizard (7 skippable steps)
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [onbTarget, setOnbTarget] = useState('38.5');

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    try {
      if (authMode === 'register') {
        await register(name, email, password);
        showToast('Account created & signed in!', 'success');
      } else {
        await login(email, password);
        showToast('Signed in successfully!', 'success');
      }
      setPassword('');
    } catch (err) {
      showToast(err.message || 'Authentication failed.', 'error');
    }
  };

  const handleExportJson = async () => {
    try {
      const payload = isAuthenticated
        ? (await api.exportAccountData()).data
        : { exportedAt: new Date().toISOString(), activities: (await api.getActivities()).data, goals: (await api.getGoals('all')).data };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'carbonmap-data-export.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Data exported as JSON.', 'success');
    } catch (err) {
      showToast(err.message || 'Export failed.', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await api.deleteAccount();
      logout();
      showToast('Account and data deleted.', 'success');
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    } finally {
      setDeleteConfirm(false);
    }
  };

  const finishOnboarding = async () => {
    try {
      const weekly = Number(onbTarget) || 38.5;
      await api.updateTarget({ weeklyTarget: weekly, dailyTarget: Number((weekly / 7).toFixed(2)) });
      await updatePreferences({ onboardingCompleted: true });
      showToast('Onboarding completed!', 'success');
      setOnboardingOpen(false);
      setStep(1);
    } catch (err) {
      showToast(err.message || 'Could not save onboarding.', 'error');
    }
  };

  const steps = [
    { title: 'Welcome to CarbonMap', body: 'Track everyday emissions, simulate reductions, and achieve sustainable goals.' },
    { title: 'Location & Units', body: 'Choose your region and preferred measurement units below.' },
    { title: 'Transportation Habits', body: 'You can track petrol/diesel/EV cars, transit, flights, cycling & walking in Carbon Calculator.' },
    { title: 'Energy Consumption', body: 'Set your electricity grid region to refine kWh calculations.' },
    { title: 'Lifestyle Preferences', body: 'Opt in to external AI advice or keep everything 100% local.' },
    { title: 'Set Weekly Carbon Target', body: 'Pick a starting weekly carbon budget (kg CO₂e).' },
    { title: 'Ready to Go!', body: 'Save your target and explore your live CarbonMap dashboard.' },
  ];

  return (
    <div className="space-y-6 pb-12 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <SettingsIcon className="w-6 h-6 text-emerald-600" />
            Settings & Profile
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Manage optional account, units, theme, privacy, notifications, and data exports.
          </p>
        </div>
        <button type="button" onClick={() => setOnboardingOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5" /> Start Onboarding
        </button>
      </div>

      {/* Account / Optional Auth */}
      <div className="climate-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <User className="w-4 h-4 text-emerald-600" /> Account (Optional — Guest Mode Always Works)
          </h2>
          {isAuthenticated && (
            <button type="button" onClick={logout} className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline">
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          )}
        </div>

        {isAuthenticated ? (
          <div className="text-xs space-y-1">
            <p><strong>Name:</strong> {user?.name}</p>
            <p><strong>Email:</strong> {user?.email}</p>
            <p className="text-slate-400">Your activities, goals, and scenarios are scoped privately to your account.</p>
          </div>
        ) : (
          <form onSubmit={handleAuthSubmit} className="space-y-3">
            <div className="flex gap-2">
              <button type="button" onClick={() => setAuthMode('login')} className={`px-3 py-1 rounded-lg text-xs font-bold ${authMode === 'login' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>Sign In</button>
              <button type="button" onClick={() => setAuthMode('register')} className={`px-3 py-1 rounded-lg text-xs font-bold ${authMode === 'register' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>Create Account</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {authMode === 'register' && (
                <input required type="text" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className="input-field text-xs" />
              )}
              <input required type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field text-xs" />
              <input required type="password" minLength={8} placeholder="Password (min 8 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field text-xs" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
              {authMode === 'register' ? 'Register Account' : 'Sign In'}
            </button>
          </form>
        )}
      </div>

      {/* Appearance & Units */}
      <div className="climate-card p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Theme Preference</label>
          <select value={theme} onChange={(e) => setTheme(e.target.value)} className="input-field text-xs">
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System Default</option>
          </select>
        </div>
        <div>
          <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Electricity Grid Region</label>
          <select value={preferences?.region || 'GLOBAL'} onChange={(e) => updatePreferences({ region: e.target.value })} className="input-field text-xs">
            <option value="GLOBAL">Global Default (0.80 kg/kWh)</option>
            <option value="IN">India (0.71 kg/kWh)</option>
            <option value="US">United States (0.39 kg/kWh)</option>
            <option value="UK">United Kingdom (0.21 kg/kWh)</option>
            <option value="EU">European Union (0.25 kg/kWh)</option>
            <option value="RENEWABLE">Renewable / Solar (0.04 kg/kWh)</option>
          </select>
        </div>
        <div>
          <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Preferred Currency</label>
          <select value={preferences?.currency || 'INR'} onChange={(e) => updatePreferences({ currency: e.target.value })} className="input-field text-xs">
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
        </div>
        <div>
          <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Distance Unit</label>
          <select value={preferences?.distanceUnit || 'km'} onChange={(e) => updatePreferences({ distanceUnit: e.target.value })} className="input-field text-xs">
            <option value="km">Kilometers (km)</option>
            <option value="mi">Miles (mi)</option>
          </select>
        </div>
      </div>

      {/* Privacy & Notifications */}
      <div className="climate-card p-6 space-y-3 text-xs">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Privacy & Notification Preferences</h2>
        <label className="flex items-center justify-between gap-3">
          <span>Allow sending summary context to external AI (Google Gemini)</span>
          <input type="checkbox" checked={Boolean(preferences?.consentExternalAi)} onChange={(e) => updatePreferences({ consentExternalAi: e.target.checked })} className="rounded text-emerald-600" />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span>Opt in to browser notifications (local only during dev)</span>
          <input type="checkbox" checked={Boolean(preferences?.browserNotifications)} onChange={(e) => updatePreferences({ browserNotifications: e.target.checked })} className="rounded text-emerald-600" />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span>Opt in to community leaderboard</span>
          <input type="checkbox" checked={Boolean(preferences?.optInLeaderboard)} onChange={(e) => updatePreferences({ optInLeaderboard: e.target.checked })} className="rounded text-emerald-600" />
        </label>
      </div>

      {/* Data Export & Danger Zone */}
      <div className="climate-card p-6 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={handleExportJson} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800">
          <Download className="w-4 h-4" /> Export All Data (JSON)
        </button>
        {isAuthenticated && (
          <button type="button" onClick={() => setDeleteConfirm(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">
            <Trash2 className="w-4 h-4" /> Delete Account
          </button>
        )}
      </div>

      {/* Onboarding Modal */}
      {onboardingOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4">
            <p className="text-[11px] font-bold uppercase text-emerald-600">Step {step} of {steps.length}</p>
            <h3 className="text-lg font-black text-slate-900 dark:text-white">{steps[step - 1].title}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">{steps[step - 1].body}</p>
            {step === 2 && (
              <select value={preferences?.region || 'GLOBAL'} onChange={(e) => updatePreferences({ region: e.target.value })} className="input-field text-xs">
                <option value="GLOBAL">Global Default</option>
                <option value="IN">India</option>
                <option value="US">United States</option>
                <option value="UK">United Kingdom</option>
                <option value="EU">European Union</option>
              </select>
            )}
            {step === 6 && (
              <input type="number" min="1" step="0.5" value={onbTarget} onChange={(e) => setOnbTarget(e.target.value)} className="input-field text-xs" />
            )}
            <div className="flex items-center justify-between pt-2">
              <button type="button" onClick={() => setOnboardingOpen(false)} className="text-xs text-slate-400 hover:text-slate-600 font-semibold">Skip</button>
              <div className="flex gap-2">
                {step > 1 && <button type="button" onClick={() => setStep(step - 1)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold">Back</button>}
                {step < steps.length ? (
                  <button type="button" onClick={() => setStep(step + 1)} className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Next</button>
                ) : (
                  <button type="button" onClick={finishOnboarding} className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Finish</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteConfirm}
        title="Delete your account?"
        message="This permanently removes your account, activities, goals, simulations, and saved locations."
        confirmLabel="Permanently Delete"
        danger
        onConfirm={handleDeleteAccount}
        onCancel={() => setDeleteConfirm(false)}
      />
    </div>
  );
}

