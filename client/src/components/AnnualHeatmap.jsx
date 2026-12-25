import React, { useMemo } from 'react';
import { toLocalDateStr, formatCo2 } from '../utils/formatters';

export default function AnnualHeatmap({ data = [], dailyLimit = 5.5 }) {
  const cells = useMemo(() => {
    const map = {};
    data.forEach((d) => { map[d.date] = d.co2 || 0; });

    const out = [];
    const today = new Date();
    // Show last 26 weeks (182 days) cleanly without horizontal bloat on mobile
    for (let i = 181; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = toLocalDateStr(d);
      const val = map[key] || 0;
      let level = 0;
      if (val > 0 && val <= dailyLimit * 0.5) level = 1;
      else if (val > dailyLimit * 0.5 && val <= dailyLimit) level = 2;
      else if (val > dailyLimit && val <= dailyLimit * 1.5) level = 3;
      else if (val > dailyLimit * 1.5) level = 4;
      out.push({ date: key, co2: val, level });
    }
    return out;
  }, [data, dailyLimit]);

  const colors = [
    'bg-slate-100 dark:bg-slate-800',
    'bg-emerald-200 dark:bg-emerald-900',
    'bg-emerald-500 dark:bg-emerald-600',
    'bg-amber-400 dark:bg-amber-500',
    'bg-rose-500 dark:bg-rose-600',
  ];

  return (
    <div className="climate-card p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Activity Heatmap (Last 6 Months)</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Daily emissions intensity relative to your {formatCo2(dailyLimit)} kg/day limit</p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
          <span>None</span>
          {colors.map((c, i) => (
            <span key={i} className={`w-3 h-3 rounded-sm ${c}`} />
          ))}
          <span>High</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="grid grid-flow-col grid-rows-7 gap-1 w-max">
          {cells.map((cell) => (
            <div
              key={cell.date}
              title={`${cell.date}: ${formatCo2(cell.co2)} kg CO₂e`}
              aria-label={`${cell.date}: ${formatCo2(cell.co2)} kg CO₂e`}
              className={`w-3.5 h-3.5 rounded-sm ${colors[cell.level]} transition-transform hover:scale-125`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

