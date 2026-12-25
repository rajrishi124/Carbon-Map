import React, { useState, useRef } from 'react';
import {
  TreePine,
  Leaf,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  CreditCard,
  Smartphone,
  X,
  Heart,
  Award,
} from 'lucide-react';

/**
 * Triggers an energetic party popper blast confined STRICTLY inside the 1/4th card container
 */
function triggerPopperBlast(container) {
  if (!container) return;

  const rect = container.getBoundingClientRect();
  const width = Math.round(rect.width || 300);
  const height = Math.round(rect.height || 220);

  const canvas = document.createElement('canvas');
  canvas.style.position = 'absolute';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '40';
  canvas.style.borderRadius = '1rem';
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);

  const colors = [
    '#10B981', // emerald
    '#34D399', // mint
    '#F59E0B', // amber
    '#FCD34D', // gold
    '#EC4899', // rose
    '#38BDF8', // sky
    '#A855F7', // purple
    '#FFFFFF', // shimmer
  ];

  const particles = [];
  const particleCount = 95;
  const originX = width / 2;
  const originY = height * 0.82; // launch from lower center of 1/4th card

  for (let i = 0; i < particleCount; i++) {
    // Fan out upwards within the 1/4th card
    const angle = Math.PI * (1.18 + Math.random() * 0.64);
    const speed = 6 + Math.random() * 12;
    particles.push({
      x: originX + (Math.random() - 0.5) * 36,
      y: originY,
      vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 3.5,
      vy: Math.sin(angle) * speed - Math.random() * 4,
      size: 4 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 16,
      alpha: 1,
      shape: Math.random() > 0.35 ? 'rect' : 'circle',
    });
  }

  let animationFrameId;
  const startTime = Date.now();
  const duration = 2500; // ms

  function animate() {
    const elapsed = Date.now() - startTime;
    if (elapsed > duration) {
      cancelAnimationFrame(animationFrameId);
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
      return;
    }

    ctx.clearRect(0, 0, width, height);

    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.32; // gentle card gravity
      p.vx *= 0.97; // drag
      p.rotation += p.rotSpeed;
      p.alpha = Math.max(0, 1 - elapsed / duration);

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;

      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });

    animationFrameId = requestAnimationFrame(animate);
  }

  animationFrameId = requestAnimationFrame(animate);
}

export default function PlantTreeCard() {
  const [swiped, setSwiped] = useState(false); // false: tree info, true: payment page
  const [selectedMethod, setSelectedMethod] = useState('upi');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const cardRef = useRef(null);

  const [treesPlanted, setTreesPlanted] = useState(() => {
    try {
      return parseInt(localStorage.getItem('carbonmap_trees_planted') || '3', 10);
    } catch {
      return 3;
    }
  });

  const handleOpenPayment = () => {
    setSwiped(true);
  };

  const handleBackToTree = () => {
    setSwiped(false);
  };

  const handlePay = () => {
    setIsProcessing(true);

    // Simulate instant payment gateway verification
    setTimeout(() => {
      setIsProcessing(false);
      const newTotal = treesPlanted + 1;
      setTreesPlanted(newTotal);
      try {
        localStorage.setItem('carbonmap_trees_planted', String(newTotal));
      } catch (e) {
        console.warn(e);
      }

      // Launch party popper blast STRICTLY inside the 1/4th card container!
      if (cardRef.current) {
        triggerPopperBlast(cardRef.current);
      }

      // Show celebration modal after popper detonates
      setTimeout(() => {
        setShowCelebration(true);
      }, 350);
    }, 500);
  };

  const handleCloseModal = () => {
    setShowCelebration(false);
    setSwiped(false);
  };

  return (
    <>
      {/* 1/4th Section Card with horizontal swipe slider */}
      <div
        ref={cardRef}
        className="rounded-2xl bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-900 text-white shadow-elevated border border-emerald-500/30 overflow-hidden relative flex flex-col h-full min-h-[200px]"
      >
        {/* Decorative background aura */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none" />

        {/* Sliding 2-page wrapper: width 200%, shifts -50% when swiped */}
        <div
          className={`flex w-[200%] h-full transition-transform duration-500 ease-in-out ${
            swiped ? '-translate-x-1/2' : 'translate-x-0'
          }`}
        >
          {/* ================= PAGE 1: TREE OVERVIEW ================= */}
          <div className="w-1/2 p-5 flex flex-col justify-between shrink-0 relative z-10">
            <div>
              {/* Badge & Title */}
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/30">
                  <TreePine className="w-3 h-3 text-emerald-400" />
                  <span>Plant Tree</span>
                </span>

                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-900/60 px-2 py-0.5 rounded-lg border border-emerald-700/50">
                  ₹20 / Plant
                </span>
              </div>

              <h4 className="text-sm font-black text-white leading-tight mb-1">
                Plant a Tree to Reduce Carbon Emission
              </h4>

              <p className="text-[11px] text-slate-300 leading-snug">
                1 sapling absorbs <strong className="text-emerald-400 font-bold">~21.8 kg CO₂e</strong> each year from our atmosphere.
              </p>
            </div>

            {/* Tree Impact & Action Button */}
            <div className="pt-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-300 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">
                <span>Community impact:</span>
                <span className="font-bold text-emerald-300">{treesPlanted} planted</span>
              </div>

              <button
                type="button"
                onClick={handleOpenPayment}
                className="w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1.5 hover:scale-[1.02]"
              >
                <span>Plant Tree (₹20)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* ================= PAGE 2: PAYMENT SWIPE VIEW ================= */}
          <div className="w-1/2 p-5 flex flex-col justify-between shrink-0 relative z-10 bg-slate-950/80 backdrop-blur-sm">
            <div>
              {/* Back button & Title */}
              <div className="flex items-center justify-between gap-2 mb-2">
                <button
                  type="button"
                  onClick={handleBackToTree}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-emerald-300 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>

                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-950/70 px-2 py-0.5 rounded-lg border border-emerald-800/60">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  <span>Secure 256-Bit</span>
                </span>
              </div>

              <div className="flex items-baseline justify-between mb-2">
                <div>
                  <h4 className="text-xs font-bold text-white">Payment for 1 Tree</h4>
                  <span className="text-[10px] text-slate-400">Green Reforestation Fund</span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-black font-mono text-emerald-400">₹20</span>
                </div>
              </div>

              {/* Payment Methods Pill */}
              <div className="grid grid-cols-2 gap-1.5 mb-2">
                <button
                  type="button"
                  onClick={() => setSelectedMethod('upi')}
                  className={`p-1.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 border transition-all ${
                    selectedMethod === 'upi'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Smartphone className="w-3 h-3" />
                  <span>UPI / GPay</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMethod('card')}
                  className={`p-1.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 border transition-all ${
                    selectedMethod === 'card'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <CreditCard className="w-3 h-3" />
                  <span>Card / Net</span>
                </button>
              </div>
            </div>

            {/* Pay Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handlePay}
                disabled={isProcessing}
                className="w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1.5 disabled:opacity-50 hover:scale-[1.02]"
              >
                {isProcessing ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    <span>Processing ₹20...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-slate-950" />
                    <span>Click to Pay ₹20</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ================= CELEBRATION POP-UP MODAL ================= */}
      {showCelebration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-emerald-500/50 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl text-center relative overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Background celebratory glow */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

            {/* Close X Button */}
            <button
              type="button"
              onClick={handleCloseModal}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Celebration Icon */}
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 mx-auto flex items-center justify-center shadow-lg mb-4">
              <TreePine className="w-9 h-9 text-emerald-400 animate-bounce" />
            </div>

            <span className="inline-block px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 mb-2">
              🎉 Official Carbon Offset Certificate
            </span>

            {/* Headline Requested by User */}
            <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight mb-2">
              You planted 1 tree to reduce carbon emission!
            </h3>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-5">
              Thank you for your contribution of <strong className="text-emerald-400 font-mono">₹20</strong>. Your newly planted tree is actively helping reforest our planet and neutralize carbon.
            </p>

            {/* Environmental Impact Breakdown */}
            <div className="bg-white/5 rounded-2xl p-4 border border-white/10 text-left space-y-2.5 mb-6 text-xs text-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <TreePine className="w-4 h-4 text-emerald-400" /> Trees Planted:
                </span>
                <span className="font-bold text-white font-mono">+1 Tree</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Leaf className="w-4 h-4 text-emerald-400" /> Annual CO₂ Absorption:
                </span>
                <span className="font-bold text-emerald-400 font-mono">~21.8 kg CO₂e / year</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" /> Contribution:
                </span>
                <span className="font-bold text-white font-mono">₹20.00 (Paid)</span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleCloseModal}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-all shadow-md shadow-emerald-500/20"
              >
                Awesome! View Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
