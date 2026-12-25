import React, { useState, useEffect, useMemo } from 'react';
import {
  Car,
  Zap,
  Utensils,
  ShoppingBag,
  Recycle,
  Receipt,
  Calculator,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Plus,
  Trash2,
  Info,
  WifiOff,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { enqueueOfflineActivity } from '../utils/offlineQueue';
import { Tabs } from '../components/ui/Primitives';
import { formatCo2, toLocalDateStr } from '../utils/formatters';

const CALC_TABS = [
  { id: 'Transport', label: 'Transportation', icon: Car },
  { id: 'Electricity', label: 'Electricity', icon: Zap },
  { id: 'Food', label: 'Food', icon: Utensils },
  { id: 'Lifestyle', label: 'Lifestyle', icon: ShoppingBag },
  { id: 'Waste', label: 'Waste', icon: Recycle },
  { id: 'Receipt', label: 'Receipt Scanner', icon: Receipt },
];

const SPEND_MAP = [
  { match: /grocery|milk|bread|vegetable|fruit|food|mart|supermarket/i, type: 'veg_meal', label: 'Food / Grocery Item', factorHint: 'Spend-based screening (~0.42 kg/USD)', fallbackType: 'shopping' },
  { match: /shirt|pant|dress|shoe|apparel|jacket|clothing/i, type: 'clothing', label: 'Clothing & Apparel' },
  { match: /laptop|phone|charger|cable|electronic|tv|headphone/i, type: 'electronics', label: 'Electronics' },
  { match: /fuel|petrol|diesel|gas|uber|taxi/i, type: 'car', label: 'Transport / Fuel' },
];

export default function CarbonCalculator() {
  const { showToast } = useToast();
  const { user, preferences } = useAuth();
  const [activeTab, setActiveTab] = useState('Transport');
  const [factors, setFactors] = useState([]);
  const [regions, setRegions] = useState({});
  const [loadingFactors, setLoadingFactors] = useState(true);

  // Calculator form state
  const [selectedType, setSelectedType] = useState('car');
  const [quantity, setQuantity] = useState('10');
  const [unit, setUnit] = useState('km');
  const [region, setRegion] = useState(preferences?.region || 'GLOBAL');
  const [date, setDate] = useState(toLocalDateStr(new Date()));
  const [note, setNote] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrence, setRecurrence] = useState('weekly');
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Receipt Scanner state
  const [receiptFile, setReceiptFile] = useState(null);
  const [ocrStatus, setOcrStatus] = useState('');
  const [receiptItems, setReceiptItems] = useState([
    { id: 1, name: '', category: 'shopping', amountUsd: '', confidence: 'manual', flagged: false },
  ]);

  useEffect(() => {
    api.getEmissionFactors()
      .then((res) => {
        if (res?.success) {
          setFactors(res.data || []);
          setRegions(res.regionalElectricityFactors || {});
        }
      })
      .catch(() => {})
      .finally(() => setLoadingFactors(false));
  }, []);

  const categoryFactors = useMemo(
    () => factors.filter((f) => f.category === activeTab),
    [factors, activeTab]
  );

  useEffect(() => {
    if (activeTab === 'Receipt') return;
    if (categoryFactors.length > 0 && !categoryFactors.some((f) => f.key === selectedType)) {
      const first = categoryFactors[0];
      setSelectedType(first.key);
      setUnit(first.unit);
    }
  }, [activeTab, categoryFactors, selectedType]);

  const activeFactor = useMemo(
    () => factors.find((f) => f.key === selectedType) || null,
    [factors, selectedType]
  );

  // Live deterministic calculation preview via backend engine (with local fallback)
  useEffect(() => {
    if (activeTab === 'Receipt' || !activeFactor) return;
    const q = parseFloat(quantity);
    if (!Number.isFinite(q) || q <= 0) {
      setPreview(null);
      return;
    }
    const timer = setTimeout(() => {
      api.previewCarbon({ type: selectedType, quantity: q, unit, region })
        .then((res) => {
          if (res?.success) {
            setPreview(res.data);
            setErrorMsg('');
          }
        })
        .catch((err) => {
          setPreview(null);
          setErrorMsg(err.message);
        });
    }, 200);
    return () => clearTimeout(timer);
  }, [selectedType, quantity, unit, region, activeTab, activeFactor]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const num = parseFloat(quantity);
    if (!Number.isFinite(num) || num <= 0) {
      setErrorMsg('Quantity must be a positive number.');
      return;
    }

    const payload = {
      type: selectedType,
      quantity: num,
      unit,
      region,
      date,
      note,
      isRecurring,
      recurrence: isRecurring ? recurrence : 'none',
      source: 'manual',
    };

    if (!navigator.onLine) {
      enqueueOfflineActivity(payload, user?.id);
      showToast('Saved offline — will sync automatically when reconnected.', 'warning');
      setNote('');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.createActivity(payload);
      if (res?.success) {
        showToast(res.message || 'Activity logged!', 'success');
        setNote('');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not save activity.');
      showToast(err.message || 'Could not save activity.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReceiptUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast('Only PNG, JPEG, or WebP receipt images are allowed.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Receipt image must be smaller than 5 MB.', 'error');
      return;
    }
    setReceiptFile(file.name);
    setOcrStatus('Checking local browser OCR...');

    // Prefer local browser TextDetector API when available — images are NEVER uploaded or stored!
    if ('TextDetector' in window) {
      try {
        const bitmap = await createImageBitmap(file);
        const detector = new window.TextDetector();
        const blocks = await detector.detect(bitmap);
        const extracted = [];
        blocks.forEach((b, idx) => {
          const line = b.rawValue || '';
          const priceMatch = line.match(/(\d+(?:\.\d{1,2})?)/);
          if (priceMatch && line.length > 2) {
            const matched = SPEND_MAP.find((m) => m.match.test(line));
            extracted.push({
              id: Date.now() + idx,
              name: line.slice(0, 60),
              category: matched ? (matched.fallbackType || matched.type) : 'shopping',
              amountUsd: priceMatch[1],
              confidence: matched ? 'medium (local OCR)' : 'low (unknown product)',
              flagged: !matched,
            });
          }
        });
        if (extracted.length > 0) {
          setReceiptItems(extracted);
          setOcrStatus(`Extracted ${extracted.length} line item(s) locally. Review before saving.`);
        } else {
          setOcrStatus('No readable line items detected locally. Please enter items manually below.');
        }
        return;
      } catch {
        // fall through to manual guidance
      }
    }
    setOcrStatus(
      'Local OCR engine (TextDetector) is not available in this browser. Your image was NOT uploaded or stored — please enter the receipt line items manually below.'
    );
  };

  const handleSaveReceiptItems = async () => {
    const valid = receiptItems.filter((i) => i.name.trim() && parseFloat(i.amountUsd) > 0);
    if (!valid.length) {
      showToast('Add at least one item with name and amount (USD).', 'warning');
      return;
    }
    let saved = 0;
    for (const item of valid) {
      try {
        await api.createActivity({
          type: item.category,
          quantity: parseFloat(item.amountUsd),
          unit: 'USD',
          date,
          note: `[Receipt Estimate] ${item.name}`,
          source: 'receipt_scanner',
        });
        saved++;
      } catch (err) {
        showToast(`Failed on "${item.name}": ${err.message}`, 'error');
      }
    }
    if (saved > 0) {
      showToast(`Saved ${saved} spend-based estimate(s) from receipt.`, 'success');
      setReceiptItems([{ id: Date.now(), name: '', category: 'shopping', amountUsd: '', confidence: 'manual', flagged: false }]);
      setReceiptFile(null);
      setOcrStatus('');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Calculator className="w-6 h-6 text-emerald-600" />
          Carbon Calculator
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Versioned emission factor engine across Transport, Electricity, Food, Lifestyle, Waste & Receipt Scanner.
        </p>
      </div>

      <Tabs tabs={CALC_TABS} active={activeTab} onChange={setActiveTab} />

      {activeTab !== 'Receipt' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleSubmit} className="climate-card p-6 lg:col-span-2 space-y-5">
            {loadingFactors ? (
              <p className="text-xs text-slate-400">Loading emission factors...</p>
            ) : (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Select {activeTab} Activity
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {categoryFactors.map((f) => {
                    const sel = selectedType === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => { setSelectedType(f.key); setUnit(f.unit); }}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          sel
                            ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                            : 'border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{f.label}</span>
                          <span className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {f.factor.toFixed(2)} kg/{f.unit}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">{f.description}</p>
                        <span className="inline-block mt-1 text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                          {f.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Quantity</label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Unit</label>
                <select value={unit} onChange={(e) => setUnit(e.target.value)} className="input-field">
                  {(activeFactor?.allowedUnits || [activeFactor?.unit || 'units']).map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field" required />
              </div>
            </div>

            {selectedType === 'electricity' && Object.keys(regions).length > 0 && (
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Regional Grid Factor</label>
                <select value={region} onChange={(e) => setRegion(e.target.value)} className="input-field">
                  {Object.entries(regions).map(([code, meta]) => (
                    <option key={code} value={code}>
                      {meta.region} — {meta.factor.toFixed(2)} kg CO₂e/kWh ({meta.status})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Note (optional)</label>
              <input type="text" maxLength={250} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Office commute, monthly meter read" className="input-field" />
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
                <input type="checkbox" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                Recurring entry
              </label>
              {isRecurring && (
                <select value={recurrence} onChange={(e) => setRecurrence(e.target.value)} className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs">
                  <option value="daily">Daily</option>
                  <option value="weekdays">Weekdays</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              )}
              {!navigator.onLine && (
                <span className="inline-flex items-center gap-1 text-amber-600 font-semibold"><WifiOff className="w-3.5 h-3.5" /> Offline queue active</span>
              )}
            </div>

            {preview && (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-emerald-900 dark:text-emerald-200">Calculation Breakdown</span>
                  <span className="font-mono text-base font-black text-emerald-700 dark:text-emerald-400">
                    {formatCo2(preview.co2)} kg CO₂e
                  </span>
                </div>
                <p className="font-mono text-slate-700 dark:text-slate-300">{preview.formula}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Source: {preview.sourceOrg} ({preview.publicationYear}) • Version {preview.factorVersion} • {preview.factorStatus}
                </p>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Log Activity'}
            </button>
          </form>

          {/* Factor Metadata Sidebar */}
          <div className="space-y-4">
            {activeFactor && (
              <div className="climate-card p-5 space-y-2.5 text-xs">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold">
                  <Info className="w-4 h-4" />
                  <span>Emission Factor Metadata</span>
                </div>
                <dl className="space-y-1.5 text-slate-600 dark:text-slate-300">
                  <div><dt className="text-[10px] uppercase text-slate-400">ID / Version</dt><dd className="font-mono">{activeFactor.id} (v{activeFactor.version})</dd></div>
                  <div><dt className="text-[10px] uppercase text-slate-400">Source</dt><dd>{activeFactor.sourceOrg} ({activeFactor.publicationYear})</dd></div>
                  <div><dt className="text-[10px] uppercase text-slate-400">Boundary</dt><dd>{activeFactor.boundary}</dd></div>
                  <div><dt className="text-[10px] uppercase text-slate-400">Uncertainty</dt><dd>{activeFactor.uncertainty}</dd></div>
                  <div><dt className="text-[10px] uppercase text-slate-400">Classification</dt><dd className="uppercase font-bold text-teal-600 dark:text-teal-400">{activeFactor.status}</dd></div>
                </dl>
              </div>
            )}
            <div className="rounded-2xl p-4 border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
              <strong>Transparency Notice:</strong> Legacy baseline factors preserve CarbonMap's original test specification. Extended factors are labeled <code className="font-mono">reference-estimate</code> for screening and planning — verify against your regional utility or government registry for formal reporting.
            </div>
          </div>
        </div>
      ) : (
        /* ==================== RECEIPT SCANNER TAB ==================== */
        <div className="climate-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Smart Receipt Scanner (Privacy-First Local Mode)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Uses local browser OCR when supported. Images are never uploaded or retained on the server.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shrink-0">
              <Upload className="w-4 h-4" />
              <span>Upload / Capture Receipt</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" capture="environment" className="hidden" onChange={handleReceiptUpload} />
            </label>
          </div>

          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-[11px] text-amber-900 dark:text-amber-200">
            <strong>Spend-Based Estimate Warning:</strong> Receipt items use spend-based screening factors (kg CO₂e per USD), which are less precise than product-specific weights. Avoid double-counting items already logged under Food or Transport.
          </div>

          {(receiptFile || ocrStatus) && (
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200">
              {receiptFile && <p className="font-bold">File checked locally: {receiptFile}</p>}
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{ocrStatus}</p>
            </div>
          )}

          <div className="space-y-2.5">
            {receiptItems.map((item, idx) => (
              <div key={item.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
                <input
                  type="text"
                  placeholder="Product or line item"
                  value={item.name}
                  onChange={(e) => setReceiptItems((prev) => prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)))}
                  className="input-field sm:col-span-4 text-xs"
                />
                <select
                  value={item.category}
                  onChange={(e) => setReceiptItems((prev) => prev.map((r, i) => (i === idx ? { ...r, category: e.target.value } : r)))}
                  className="input-field sm:col-span-3 text-xs"
                >
                  <option value="shopping">General Shopping ($)</option>
                  <option value="clothing">Clothing & Apparel ($)</option>
                  <option value="electronics">Electronics ($)</option>
                  <option value="household">Household Goods ($)</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Amount (USD)"
                  value={item.amountUsd}
                  onChange={(e) => setReceiptItems((prev) => prev.map((r, i) => (i === idx ? { ...r, amountUsd: e.target.value } : r)))}
                  className="input-field sm:col-span-2 text-xs"
                />
                <div className="sm:col-span-2 text-[10px] text-slate-500">
                  <span className={item.flagged ? 'text-amber-600 font-bold' : ''}>{item.confidence}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="sm:col-span-1 p-2 text-slate-400 hover:text-rose-500 justify-self-end"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setReceiptItems((prev) => [...prev, { id: Date.now(), name: '', category: 'shopping', amountUsd: '', confidence: 'manual', flagged: false }])}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Plus className="w-4 h-4" /> Add Line Item
            </button>
            <button
              type="button"
              onClick={handleSaveReceiptItems}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <CheckCircle2 className="w-4 h-4" /> Save Confirmed Estimates
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

