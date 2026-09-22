import React from 'react';
import { HeartHandshake, Sparkles, Compass, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NudgeBanner({ nudge = null }) {
  const isExceeded = nudge?.status === 'exceeded';
  const isNear = nudge?.status === 'near_target';
  const diffKg = nudge?.diffKg || null;

  const title = nudge?.title || (isExceeded ? "You're above your weekly carbon target" : "Weekly Carbon Tracking on Track");
  const supportiveText = nudge?.supportiveText || nudge?.message || "Small conscious choices make a lasting positive difference.";
  const suggestion = nudge?.suggestion || nudge?.tip || "Replacing one short car commute with public transit or choosing plant-rich meals significantly reduces weekly footprint.";

  return (
    <div className="rounded-2xl p-5 sm:p-6 bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 text-white shadow-elevated border border-emerald-500/30 relative overflow-hidden flex flex-col justify-between h-full">
      {/* Background decorative glow */}
      <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
            <HeartHandshake className="w-3.5 h-3.5" />
            <span>Decision Point 1: Supportive Nudge</span>
          </div>

          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2 flex-wrap">
            <span>{title}</span>
            {diffKg && (
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-rose-500/30 text-rose-200 border border-rose-500/40">
                +{diffKg} kg
              </span>
            )}
            {!isExceeded && !diffKg && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/30 text-emerald-200 border border-emerald-500/40">
                {isNear ? 'Near Target' : 'Sustainable Pace'}
              </span>
            )}
          </h3>

          <p className="text-xs sm:text-sm font-medium text-emerald-100/90">
            {supportiveText}
          </p>

          <div className="p-3 sm:p-3.5 rounded-xl bg-white/10 backdrop-blur-xs border border-white/10 text-xs sm:text-sm text-slate-100 flex items-start gap-2.5 mt-2">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="text-emerald-300">Actionable Suggestion: </strong>
              {suggestion}
            </p>
          </div>
        </div>

        <div className="shrink-0 flex flex-col sm:flex-row gap-2.5">
          <Link
            to="/log-activity"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-md shadow-emerald-500/20 hover:scale-[1.02]"
          >
            <span>Log Eco Swap</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
