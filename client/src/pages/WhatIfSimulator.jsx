import React, { useState, useEffect, useCallback } from 'react';
import { Sliders, RotateCcw, Save, GitCompare, Bookmark, Target, Trash2, Sparkles } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Tabs, EmptyPanel } from '../components/ui/Primitives';
import { formatCo2 } from '../utils/formatters';

const SIM_TABS = [
  { id: 'create', label: 'Create Scenario', icon: Sliders },
  { id: 'compare', label: 'Compare Scenarios', icon: GitCompare },
  { id: 'saved', label: 'Saved Scenarios', icon: Bookmark },
];

const INITIAL_ADJ = {
  remoteWorkDays: 0,
  switchToEvPct: 0,
  publicTransitPct: 0,
  cycleWalkPct: 0,
  electricityReductionPct: 0,
  solarOffsetPct: 0,
  meatReductionPct: 0,
  foodWasteReductionPct: 0,
  recyclingIncreasePct: 0,
  shoppingReductionPct: 0,
};

export default function WhatIfSimulator() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('create');
  const [presets, setPresets] = useState([]);
  const [saved, setSaved] = useState([]);
  const [baseline, setBaseline] = useState({ transportKg: 60, electricityKg: 50, foodKg: 40, lifestyleKg: 25, wasteKg: 10, source: 'manual' });
  const [adjustments, setAdjustments] = useState(INITIAL_ADJ);
  const [result, setResult] = useState(null);
  const [scenarioName, setScenarioName] = useState('');

  const loadMeta = useCallback(async () => {
    try {
      const [pRes, bRes, sRes] = await Promise.all([
        api.getSimulationPresets(),
        api.getSimulationBaseline(),
        api.getSimulations(),
      ]);
      if (pRes?.success) setPresets(pRes.data || []);
      if (bRes?.success && bRes.data?.monthlyTotalKg > 0) setBaseline(bRes.data);
      if (sRes?.success) setSaved(sRes.data || []);
    } catch {}
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const t = setTimeout(() => {
      api.calculateSimulation({ baseline, adjustments })
        .then((res) => { if (res?.success) setResult(res.data); })
        .catch(() => {});
    }, 150);
    return () => clearTimeout(t);
  }, [baseline, adjustments]);

  const handleSave = async () => {
    if (!scenarioName.trim()) {
      showToast('Please enter a scenario name.', 'warning');
      return;
    }
    try {
      await api.saveSimulation({ name: scenarioName.trim(), baseline, adjustments });
      showToast('Scenario saved!', 'success');
      setScenarioName('');
      await loadMeta();
    } catch (err) {
      showToast(err.message || 'Could not save scenario.', 'error');
    }
  };

  const handleToGoal = async (id) => {
    try {
      await api.convertSimulationToGoal(id);
      showToast('Scenario converted into a monthly goal!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not create goal.', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteSimulation(id);
      showToast('Scenario removed.', 'success');
      await loadMeta();
    } catch (err) {
      showToast(err.message || 'Could not delete scenario.', 'error');
    }
  };

  const chartData = result
    ? [
        { name: 'Transport', Current: result.baseline.transportKg, Projected: result.projected.transportKg },
        { name: 'Electricity', Current: result.baseline.electricityKg, Projected: result.projected.electricityKg },
        { name: 'Food', Current: result.baseline.foodKg, Projected: result.projected.foodKg },
        { name: 'Lifestyle', Current: result.baseline.lifestyleKg, Projected: result.projected.lifestyleKg },
        { name: 'Waste', Current: result.baseline.wasteKg, Projected: result.projected.wasteKg },
      ]
    : [];

  const sliders = [
    { key: 'remoteWorkDays', label: 'Remote work days / week', max: 5, step: 1, unit: 'days' },
    { key: 'cycleWalkPct', label: 'Cycle / walk remaining trips', max: 100, step: 5, unit: '%' },
    { key: 'publicTransitPct', label: 'Shift remaining trips to transit', max: 100, step: 5, unit: '%' },
    { key: 'switchToEvPct', label: 'Switch remaining driving to EV', max: 100, step: 5, unit: '%' },
    { key: 'electricityReductionPct', label: 'Electricity efficiency cut', max: 80, step: 5, unit: '%' },
    { key: 'solarOffsetPct', label: 'Rooftop solar offset', max: 100, step: 5, unit: '%' },
    { key: 'meatReductionPct', label: 'Swap meat meals to plant-rich', max: 100, step: 5, unit: '%' },
    { key: 'foodWasteReductionPct', label: 'Reduce food waste', max: 100, step: 5, unit: '%' },
    { key: 'shoppingReductionPct', label: 'Cut discretionary shopping', max: 80, step: 5, unit: '%' },
    { key: 'recyclingIncreasePct', label: 'Increase recycling & composting', max: 100, step: 5, unit: '%' },
  ];

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Sliders className="w-6 h-6 text-teal-600" />
            What-If Carbon Simulator
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Test lifestyle changes sequentially without double-counting overlapping emission cuts.
          </p>
        </div>
        <button type="button" onClick={() => setAdjustments(INITIAL_ADJ)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800">
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      <Tabs tabs={SIM_TABS} active={activeTab} onChange={setActiveTab} />

      {activeTab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            {/* Presets */}
            <div className="flex flex-wrap gap-2">
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setAdjustments({ ...INITIAL_ADJ, ...p.adjustments })}
                  className="px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/60"
                >
                  <Sparkles className="w-3 h-3 inline mr-1" />{p.name}
                </button>
              ))}
            </div>

            {/* Baseline Editor */}
            <div className="climate-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Monthly Baseline (kg CO₂e)</h3>
                <span className="badge-climate">{baseline.source === 'actual' ? 'Using Actual Logs' : 'Manual Baseline'}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  ['transportKg', 'Transport'],
                  ['electricityKg', 'Electricity'],
                  ['foodKg', 'Food'],
                  ['lifestyleKg', 'Lifestyle'],
                  ['wasteKg', 'Waste'],
                ].map(([k, lbl]) => (
                  <div key={k}>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">{lbl}</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={baseline[k]}
                      onChange={(e) => setBaseline({ ...baseline, source: 'manual', [k]: Number(e.target.value) || 0 })}
                      className="input-field text-xs py-1.5"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Sliders */}
            <div className="climate-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {sliders.map((s) => (
                <div key={s.key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{s.label}</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{adjustments[s.key]}{s.unit}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={s.max}
                    step={s.step}
                    value={adjustments[s.key]}
                    onChange={(e) => setAdjustments({ ...adjustments, [s.key]: Number(e.target.value) })}
                    className="w-full accent-emerald-600"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Results Column */}
          <div className="lg:col-span-5 space-y-4">
            {result && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="climate-card p-4">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Projected / Mo</span>
                    <p className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">{formatCo2(result.projectedMonthlyKg)} kg</p>
                    <span className="text-[11px] text-slate-500">From {formatCo2(result.baseline.monthlyTotalKg)} kg</span>
                  </div>
                  <div className="climate-card p-4">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Annual Reduction</span>
                    <p className="text-2xl font-black font-mono text-teal-600 dark:text-teal-400">-{formatCo2(result.annualReductionKg)} kg</p>
                    <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold">{result.percentImprovement}% lower</span>
                  </div>
                  <div className="climate-card p-4">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Est. Savings / Yr</span>
                    <p className="text-xl font-black font-mono text-slate-900 dark:text-white">${formatCo2(result.estimatedAnnualSavingsUsd)}</p>
                  </div>
                  <div className="climate-card p-4">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Payback (Est.)</span>
                    <p className="text-xl font-black font-mono text-slate-900 dark:text-white">
                      {result.paybackMonths > 0 ? `${result.paybackMonths} mo` : 'Immediate'}
                    </p>
                    <span className="text-[10px] text-slate-400">Cost est: ${result.implementationCostUsd}</span>
                  </div>
                </div>

                <div className="climate-card p-4">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-3">Before vs After (kg CO₂e/month)</h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="Current" fill="#64748B" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Projected" fill="#16A34A" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="climate-card p-4 space-y-2">
                  <div className="flex gap-2">
                    <input type="text" value={scenarioName} onChange={(e) => setScenarioName(e.target.value)} placeholder="Scenario name (e.g. Hybrid Work Plan)" className="input-field text-xs" />
                    <button type="button" onClick={handleSave} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0">
                      <Save className="w-3.5 h-3.5" /> Save
                    </button>
                  </div>
                  <ul className="text-[10px] text-slate-500 dark:text-slate-400 list-disc pl-4 space-y-0.5">
                    {result.assumptions?.map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'compare' && (
        saved.length === 0 ? (
          <EmptyPanel icon={GitCompare} title="No saved scenarios yet" description="Create and save scenarios first to compare them side-by-side." />
        ) : (
          <div className="climate-card p-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase text-slate-500">
                  <th className="py-2 pr-4">Scenario</th>
                  <th className="py-2 pr-4">Baseline/mo</th>
                  <th className="py-2 pr-4">Projected/mo</th>
                  <th className="py-2 pr-4">Annual Cut</th>
                  <th className="py-2 pr-4">% Drop</th>
                  <th className="py-2">Est. Savings/yr</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {saved.map((s) => (
                  <tr key={s._id}>
                    <td className="py-3 pr-4 font-bold">{s.name}</td>
                    <td className="py-3 pr-4 font-mono">{formatCo2(s.baseline?.monthlyTotalKg)} kg</td>
                    <td className="py-3 pr-4 font-mono text-emerald-600">{formatCo2(s.results?.projectedMonthlyKg)} kg</td>
                    <td className="py-3 pr-4 font-mono">-{formatCo2(s.results?.annualReductionKg)} kg</td>
                    <td className="py-3 pr-4 font-bold">{s.results?.percentImprovement}%</td>
                    <td className="py-3 font-mono">${formatCo2(s.results?.estimatedAnnualSavingsUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {activeTab === 'saved' && (
        saved.length === 0 ? (
          <EmptyPanel icon={Bookmark} title="No saved scenarios" description="Save a simulation from Create Scenario to reuse or convert it into a goal." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {saved.map((s) => (
              <div key={s._id} className="climate-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">{s.name}</h3>
                  <button type="button" onClick={() => handleDelete(s._id)} className="text-slate-400 hover:text-rose-500" aria-label="Delete scenario">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-500">
                  {formatCo2(s.baseline?.monthlyTotalKg)} → <strong className="text-emerald-600">{formatCo2(s.results?.projectedMonthlyKg)} kg/mo</strong> (-{s.results?.percentImprovement}%)
                </p>
                <button type="button" onClick={() => handleToGoal(s._id)} className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5">
                  <Target className="w-3.5 h-3.5" /> Convert to Monthly Goal
                </button>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}

