import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Calculator,
  Target,
  Compass,
  Sparkles,
  Calendar,
  History,
  ArrowRight,
  ShieldCheck,
  Leaf,
  Bot,
} from 'lucide-react';

const FAQ_ITEMS = [
  {
    id: 'calculation',
    category: 'Calculations',
    icon: Calculator,
    iconColor: 'text-emerald-600',
    iconBg: 'bg-emerald-50 border-emerald-200/60',
    question: 'How does CarbonMap calculate my daily carbon footprint?',
    answer:
      'CarbonMap uses deterministic, scientifically benchmarked emission factors rather than estimations or guesswork. Every logged activity is calculated using the formula: Total CO₂ = Quantity × Official Emission Factor.',
    details: [
      '🚗 Car (Solo Drive): 0.20 kg CO₂e/km',
      '🏍️ Motorcycle / Scooter: 0.10 kg CO₂e/km',
      '🚌 City / Regional Bus: 0.08 kg CO₂e/km',
      '🚆 Train / Metro Rail: 0.04 kg CO₂e/km',
      '⚡ Electricity: 0.80 kg CO₂e/kWh',
      '🔥 LPG (Cooking Gas): 3.00 kg CO₂e/kg',
      '🥗 Vegetarian Meal: 1.00 kg CO₂e/meal',
      '🍗 Non-Vegetarian Meal: 2.50 kg CO₂e/meal',
    ],
  },
  {
    id: 'limits',
    category: 'Targets & Goals',
    icon: Target,
    iconColor: 'text-amber-600',
    iconBg: 'bg-amber-50 border-amber-200/60',
    question: 'What are the Daily Limit (5.50 kg) and Weekly Target (38.50 kg)?',
    answer:
      'The baseline of 5.50 kg CO₂e per day (38.50 kg CO₂e per week) reflects a sustainable individual carbon budget designed to keep personal footprints aligned with global climate targets. You can customize your weekly target at any time via the Weekly Target card above.',
  },
  {
    id: 'carbon-shaved',
    category: 'Transit & Routes',
    icon: Compass,
    iconColor: 'text-teal-600',
    iconBg: 'bg-teal-50 border-teal-200/60',
    question: 'What is "Carbon Shaved" and how does the Eco Route Planner help?',
    answer:
      '"Carbon Shaved" is the exact amount of CO₂ emissions you eliminate by choosing a greener alternative instead of driving a private car alone. On our Eco Route Planner, you can enter any source and destination, compare Metro, Bus, Two-Wheeler, and Car side-by-side, view the exact kg and percentage of CO₂ shaved, and log the eco-commute directly into your dashboard with one click.',
    link: {
      text: 'Try Eco Route Planner →',
      url: '/routes',
    },
  },
  {
    id: 'ai-chatbot',
    category: 'AI Routine Coach',
    icon: Sparkles,
    iconColor: 'text-indigo-600',
    iconBg: 'bg-indigo-50 border-indigo-200/60',
    question: 'How does the Gemini AI Daily Routine Chatbot work with my data?',
    answer:
      'The AI Chatbot is powered by Google Gemini and connects directly to your live CarbonMap activity logs. You can ask natural questions about your routine (e.g. "How is my routine today vs my 5.5 kg limit?", "What was my highest emission on Monday?", or "Give me 3 tips to cut cooking gas"). The AI inspects your actual logs to give accurate, personalized answers.',
    link: {
      text: 'Chat with AI Routine Coach →',
      url: '/chat',
    },
  },
  {
    id: 'cycle',
    category: 'Cycle & Tracking',
    icon: Calendar,
    iconColor: 'text-sky-600',
    iconBg: 'bg-sky-50 border-sky-200/60',
    question: 'Why does CarbonMap use a strict Monday–Sunday weekly cycle?',
    answer:
      'CarbonMap follows a standardized Monday through Sunday weekly tracking cycle. This deterministic 7-day calendar window ensures a consistent, structured rhythm for goal pacing, weekday commute monitoring, and weekend reviews.',
  },
  {
    id: 'history',
    category: 'Logging & History',
    icon: History,
    iconColor: 'text-emerald-700',
    iconBg: 'bg-emerald-50 border-emerald-200/60',
    question: 'Can I log activities for previous days or delete mistaken entries?',
    answer:
      'Yes! When logging an activity, you can select any date in the past or present using the date selector. If you ever make a mistake, navigate to the Activity History page where you can search, filter by category or date, and delete any activity entry.',
    link: {
      text: 'View Activity History →',
      url: '/history',
    },
  },
];

const CATEGORIES = ['All', 'Calculations', 'Targets & Goals', 'Transit & Routes', 'AI Routine Coach', 'Logging & History'];

export default function DashboardFAQ() {
  const [openIds, setOpenIds] = useState(new Set(['calculation'])); // Open first item by default
  const [selectedCategory, setSelectedCategory] = useState('All');

  const toggleItem = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const filteredFaqs = FAQ_ITEMS.filter((item) => {
    if (selectedCategory === 'All') return true;
    return item.category === selectedCategory;
  });

  return (
    <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-card space-y-6">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shadow-xs">
              <HelpCircle className="w-4 h-4 text-emerald-700" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60">
              Knowledge Base
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Learn how CarbonMap calculates emissions, sets baselines, and powers your eco-friendly commute.
          </p>
        </div>

        {/* AI Chatbot Teaser Link */}
        <Link
          to="/chat"
          className="self-start md:self-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs group"
        >
          <Sparkles className="w-3.5 h-3.5 text-emerald-400 group-hover:rotate-12 transition-transform" />
          <span>Ask AI Coach</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 flex-wrap pt-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              selectedCategory === cat
                ? 'bg-emerald-600 text-white shadow-xs shadow-emerald-600/20'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* FAQ Accordion List */}
      <div className="divide-y divide-slate-100 space-y-2">
        {filteredFaqs.map((faq) => {
          const isOpen = openIds.has(faq.id);
          const Icon = faq.icon;

          return (
            <div
              key={faq.id}
              className={`rounded-2xl transition-all duration-200 border ${
                isOpen
                  ? 'bg-slate-50/70 border-slate-200/90 shadow-2xs'
                  : 'bg-white border-transparent hover:border-slate-200/60'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleItem(faq.id)}
                className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 focus:outline-none"
                aria-expanded={isOpen}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border shadow-2xs ${faq.iconBg}`}
                  >
                    <Icon className={`w-4 h-4 ${faq.iconColor}`} />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                      {faq.category}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                      {faq.question}
                    </h3>
                  </div>
                </div>

                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200 ${
                    isOpen ? 'bg-emerald-100 text-emerald-800 rotate-180' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <ChevronDown className="w-4 h-4" />
                </div>
              </button>

              {isOpen && (
                <div className="px-4 pb-5 sm:px-5 sm:pb-5 pt-0 text-xs sm:text-sm text-slate-600 leading-relaxed animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="pl-12 space-y-3">
                    <p>{faq.answer}</p>

                    {faq.details && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {faq.details.map((detail, idx) => (
                          <div
                            key={idx}
                            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 font-mono shadow-2xs"
                          >
                            {detail}
                          </div>
                        ))}
                      </div>
                    )}

                    {faq.link && (
                      <div className="pt-1">
                        <Link
                          to={faq.link.url}
                          className="inline-flex items-center gap-1.5 font-bold text-emerald-700 hover:text-emerald-800 text-xs transition-colors underline"
                        >
                          <span>{faq.link.text}</span>
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Helpful Support Footer Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-900 via-slate-900 to-slate-950 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">Have a specific question about your routine?</h4>
            <p className="text-xs text-slate-300">
              Our Gemini-powered AI Assistant can analyze your logged activities and suggest tailored reduction tips.
            </p>
          </div>
        </div>

        <Link
          to="/chat"
          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-all shadow-sm shrink-0 flex items-center gap-1.5 hover:scale-105"
        >
          <span>Ask AI Chatbot</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </section>
  );
}
