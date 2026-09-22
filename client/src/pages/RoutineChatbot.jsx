import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Send,
  Bot,
  User,
  Trash2,
  Copy,
  Check,
  RefreshCw,
  Compass,
  ArrowRight,
  TrendingDown,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Zap,
  Leaf,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../services/api';
import { formatCo2 } from '../utils/formatters';

const STARTER_PROMPTS = [
  'How is my routine going today compared to my 5.5 kg daily limit?',
  'What was my highest emission activity today and how can I reduce it?',
  'If I commute by Metro instead of Car for 15 km, how much CO₂ do I save?',
  'Give me 3 practical routine changes to lower my cooking and electricity footprint.',
  'How did my Monday routine look and what can I improve for next week?',
];

function formatMessageContent(text) {
  if (!text) return '';
  // Split lines to handle markdown headers and bullet points
  const lines = text.split('\n');

  return lines.map((line, idx) => {
    const trimmed = line.trim();

    // H3 / Header
    if (trimmed.startsWith('### ')) {
      return (
        <h4 key={idx} className="text-sm font-bold text-slate-100 mt-3 mb-1.5 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          {renderInlineFormatting(trimmed.replace('### ', ''))}
        </h4>
      );
    }

    // Bullet points (* or • or -)
    if (trimmed.startsWith('* ') || trimmed.startsWith('• ') || trimmed.startsWith('- ')) {
      const content = trimmed.replace(/^(\*|•|-)\s+/, '');
      return (
        <li key={idx} className="ml-4 list-disc text-slate-300 text-xs sm:text-[13px] leading-relaxed my-0.5">
          {renderInlineFormatting(content)}
        </li>
      );
    }

    // Empty line -> spacing
    if (!trimmed) {
      return <div key={idx} className="h-1.5" />;
    }

    // Regular paragraph
    return (
      <p key={idx} className="text-xs sm:text-[13px] text-slate-200 leading-relaxed my-1">
        {renderInlineFormatting(trimmed)}
      </p>
    );
  });
}

function renderInlineFormatting(str) {
  // Simple inline parser for **bold** and *italic*
  const parts = str.split(/(\*\*.*?\*\*|\*.*?\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-emerald-300">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={i} className="italic text-slate-300">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

export default function RoutineChatbot() {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hello! I'm your **CarbonMap AI Daily Routine Coach**, connected to your live activity logs.\n\nI can analyze your **daily commutes**, **cooking gas**, **home electricity**, and **dietary habits** to help you stay well within your **5.50 kg CO₂e daily limit**.\n\nAsk me anything about your daily routine or select one of the suggested prompts below!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      model: 'Google Gemini',
    },
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [routineContext, setRoutineContext] = useState(null);
  const [aiStatus, setAiStatus] = useState({ hasApiKey: true, primaryModel: 'Google Gemini 3.5 Flash' });
  const messagesEndRef = useRef(null);

  // Load live routine status and context on mount
  useEffect(() => {
    async function loadInitialData() {
      try {
        const [statusRes, dashRes] = await Promise.allSettled([
          api.getChatStatus(),
          api.getDashboard(),
        ]);

        if (statusRes.status === 'fulfilled' && statusRes.value?.success) {
          setAiStatus(statusRes.value.data);
        }

        if (dashRes.status === 'fulfilled' && dashRes.value?.success) {
          setRoutineContext(dashRes.value.data);
        }
      } catch (err) {
        console.warn('Could not load routine status:', err);
      }
    }
    loadInitialData();
  }, []);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (messageToSend) => {
    const query = messageToSend || input;
    if (!query.trim() || loading) return;

    const userMsg = {
      id: 'usr_' + Date.now(),
      role: 'user',
      text: query.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput('');
    setLoading(true);

    try {
      // Build API history payload
      const historyPayload = newHistory
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          text: m.text,
        }));

      const res = await api.sendChatMessage({
        message: query.trim(),
        history: historyPayload,
      });

      if (res.success && res.data) {
        const botReply = {
          id: 'bot_' + Date.now(),
          role: 'assistant',
          text: res.data.reply,
          model: res.data.model || 'Google Gemini',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botReply]);

        if (res.data.context) {
          // Update live context if returned
          setRoutineContext((prev) => ({
            ...prev,
            stats: {
              ...prev?.stats,
              todayTotal: res.data.context.today?.totalCo2 ?? prev?.stats?.todayTotal,
              dailyRemaining: res.data.context.today?.remainingCo2 ?? prev?.stats?.dailyRemaining,
              isDailyExceeded: res.data.context.today?.isExceeded ?? prev?.stats?.isDailyExceeded,
            },
          }));
        }
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: 'err_' + Date.now(),
          role: 'assistant',
          text: `⚠️ **Unable to complete response:** ${err.message || 'Network error'}. Please try again.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearChat = () => {
    if (window.confirm('Clear your conversation history with AI Coach?')) {
      setMessages([
        {
          id: 'welcome_' + Date.now(),
          role: 'assistant',
          text: `Chat reset. I am ready to answer any questions about your daily carbon routine, today's activities, or commute choices!`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          model: 'Google Gemini',
        },
      ]);
    }
  };

  const todayCo2 = routineContext?.stats?.todayTotal ?? 0;
  const dailyLimit = routineContext?.stats?.dailyTarget ?? 5.50;
  const isDailyExceeded = todayCo2 > dailyLimit;
  const weekTotal = routineContext?.stats?.weeklyTotal ?? 0;
  const weeklyTarget = routineContext?.stats?.weeklyTarget ?? 38.50;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              AI Daily Routine Chatbot
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Conversational carbon coach with real-time awareness of your MongoDB daily routine logs
          </p>
        </div>

        {/* Live Status Indicators */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 text-slate-200 border border-slate-800 text-xs font-semibold shadow-xs">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>{aiStatus.primaryModel || 'Google Gemini Active'}</span>
          </div>

          <button
            type="button"
            onClick={handleClearChat}
            title="Clear Chat History"
            className="p-2 rounded-xl bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200 transition-colors shadow-2xs"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Grid: Context Drawer + Chat Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Real-time Routine Context Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          {/* Today's Live Routine Gauge */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Calendar className="w-4 h-4 text-emerald-600" />
                <span>Today's Routine</span>
              </div>
              <span className="text-[11px] font-bold text-slate-400">
                {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Logged Emissions
                </span>
                <div className="flex items-baseline gap-1">
                  <span className={`text-2xl font-black font-mono ${isDailyExceeded ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {formatCo2(todayCo2)}
                  </span>
                  <span className="text-xs font-bold text-slate-500">kg CO₂e</span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Daily Limit
                </span>
                <span className="font-mono text-sm font-bold text-slate-700">
                  {formatCo2(dailyLimit)} kg
                </span>
                <span className={`block text-[10px] font-extrabold uppercase mt-0.5 ${isDailyExceeded ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {isDailyExceeded ? '⚠️ Over Limit' : '✅ Within Limit'}
                </span>
              </div>
            </div>

            {/* Weekly Target Progress */}
            <div className="space-y-1.5 pt-1 text-xs">
              <div className="flex justify-between text-slate-600 text-[11px] font-semibold">
                <span>Week Target (38.50 kg)</span>
                <span className="font-mono">{formatCo2(weekTotal)} kg ({Math.round((weekTotal / weeklyTarget) * 100)}%)</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    weekTotal > weeklyTarget ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, (weekTotal / weeklyTarget) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Quick Starter Chips */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-card space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Suggested Routine Inquiries</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Click any question below to immediately ask the AI coach:
            </p>

            <div className="space-y-2">
              {STARTER_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  disabled={loading}
                  className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50/80 text-slate-700 hover:text-emerald-900 border border-slate-200/70 hover:border-emerald-300 text-xs font-medium transition-all group flex items-start gap-2 disabled:opacity-50"
                >
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 shrink-0 mt-0.5" />
                  <span className="leading-snug">{prompt}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Navigation to Route Planner */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-900 to-slate-900 text-white shadow-md space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-emerald-300">
              <Compass className="w-4 h-4 text-emerald-400" />
              <span>Planning a Commute?</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Use the Eco Route Planner to compare transit options and calculate exact carbon shaved vs driving.
            </p>
            <Link
              to="/routes"
              className="inline-flex items-center gap-1 font-bold text-emerald-400 hover:text-emerald-300 pt-1"
            >
              <span>Open Eco Route Planner</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Right Column: Chat Interface */}
        <div className="lg:col-span-8 bg-slate-950 text-white rounded-3xl border border-slate-800 shadow-2xl flex flex-col h-[650px] overflow-hidden">
          
          {/* Chat Window Header */}
          <div className="p-4 border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white tracking-tight flex items-center gap-1.5">
                  <span>CarbonMap AI Assistant</span>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Gemini Live
                  </span>
                </h3>
                <span className="text-[10px] text-slate-400">
                  Real-time database context active
                </span>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Private & Deterministic</span>
            </div>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 items-start ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  {/* Avatar */}
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold ${
                      isUser
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-800 text-emerald-400 border border-slate-700'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                  </div>

                  {/* Message Bubble */}
                  <div
                    className={`max-w-[85%] sm:max-w-[78%] rounded-2xl p-4 shadow-sm relative group ${
                      isUser
                        ? 'bg-emerald-600 text-white rounded-tr-none'
                        : 'bg-slate-900/90 text-slate-100 border border-slate-800 rounded-tl-none'
                    }`}
                  >
                    {/* Message Header info for Bot */}
                    {!isUser && (
                      <div className="flex items-center justify-between gap-3 pb-2 mb-2 border-b border-slate-800 text-[10px] text-slate-400">
                        <span className="font-semibold text-emerald-400 flex items-center gap-1">
                          <Bot className="w-3 h-3" /> {msg.model || 'Gemini 3.5 Flash'}
                        </span>
                        <div className="flex items-center gap-2">
                          <span>{msg.timestamp}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.text, msg.id)}
                            title="Copy response"
                            className="text-slate-400 hover:text-white transition-colors"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Content */}
                    <div className="text-xs sm:text-[13px] leading-relaxed">
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      ) : (
                        formatMessageContent(msg.text)
                      )}
                    </div>

                    {isUser && (
                      <div className="text-right text-[10px] text-emerald-100/70 mt-1">
                        {msg.timestamp}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Loading / Thinking Indicator */}
            {loading && (
              <div className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-xl bg-slate-800 text-emerald-400 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4 animate-spin text-emerald-400" />
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl rounded-tl-none p-3.5 text-xs text-slate-400 flex items-center gap-2">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" />
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.2s]" />
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.4s]" />
                  </div>
                  <span>Analyzing your daily routine logs with Gemini...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input Bar */}
          <div className="p-3 sm:p-4 bg-slate-900 border-t border-slate-800">
            <div className="flex items-center gap-2 relative bg-slate-950 rounded-2xl border border-slate-700/80 focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500/50 p-1.5 transition-all">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                placeholder="Ask about your daily routine, commutes, meals, or limits..."
                className="flex-1 bg-transparent px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none disabled:opacity-50"
              />

              <button
                type="button"
                onClick={() => handleSend()}
                disabled={loading || !input.trim()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all disabled:opacity-40 disabled:hover:bg-emerald-600 shadow-sm"
              >
                <span>Send</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-500 px-2 pt-2">
              <span>Press Enter to send • Powered by Google Gemini in .env</span>
              <span>Daily Limit: 5.50 kg CO₂e</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
