import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, MessageCircle, Mic, Sparkles, Terminal } from 'lucide-react';
import { AVATAR_GREETINGS, HERO_METRICS, buildWhatsAppLink } from '../data/portfolioData';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

const MARQUEE_ITEMS = [
  'VERTEXA Multi-Agent OS',
  'Toyota Faisalabad Motors',
  '24/7 WhatsApp & IG AI Automation',
  'Google & Anthropic Certified',
  'Full-Stack PHP / Node / React',
  'Virtual Linux Sandbox',
];

export const HeroSection: React.FC = () => {
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setBubbleVisible(true), 420);
    return () => clearTimeout(timer);
  }, []);

  const cycleGreeting = () => {
    setGreetingIndex((prev) => (prev + 1) % AVATAR_GREETINGS.length);
    setBubbleVisible(true);
  };

  const activeGreeting = AVATAR_GREETINGS[greetingIndex];

  const handleLaunchVertexaLiveMic = () => {
    const target = document.getElementById('vertexa');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.dispatchEvent(new CustomEvent('vertexa:launch-live-mic'));
  };

  return (
    <section className="pt-5 sm:pt-8 lg:pt-14">
      {/* Split-Screen Editorial Hero */}
      <div className="grid grid-cols-1 items-center gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: Typography & Primary Actions */}
        <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-7">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
            className="font-mono text-xs uppercase tracking-widest text-emerald-400"
          >
            Available · AI Automation Roles & Turnkey Business Systems
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.07, duration: 0.55, ease: EASE_OUT_EXPO }}
            className="font-display text-3xl font-bold tracking-tight text-white break-words sm:text-5xl lg:text-6xl leading-[1.06] text-balance"
          >
            Muhammad Shaffan Masud
            <span className="animate-text-shimmer mt-2 block bg-gradient-to-r from-cyan-300 via-sky-200 to-emerald-300 bg-clip-text font-serif text-2xl font-semibold italic text-transparent sm:text-4xl lg:text-5xl">
              I build agentic workflows.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14, duration: 0.55, ease: EASE_OUT_EXPO }}
            className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg"
          >
            AI automation developer at{' '}
            <span className="font-semibold text-white">Toyota Faisalabad Motors</span> and creator of{' '}
            <span className="font-semibold text-cyan-300">VERTEXA</span>. I connect full-stack web
            infrastructure with agentic AI to ship production software and 24/7 e-commerce chat
            automation.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.21, duration: 0.55, ease: EASE_OUT_EXPO }}
            className="flex flex-wrap items-center gap-2.5 pt-1 sm:gap-3.5"
          >
            <motion.button
              type="button"
              onClick={handleLaunchVertexaLiveMic}
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-[0_8px_28px_rgba(34,211,238,0.3)] transition hover:brightness-110 sm:w-auto"
            >
              <Mic className="h-4 w-4 shrink-0" />
              <span>Try VERTEXA · Live Voice</span>
            </motion.button>

            <motion.a
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
              href={buildWhatsAppLink(
                'Assalam-o-Alaikum Shaffan! I want to discuss AI Automation or a Portfolio project.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0e131f] px-5 py-3 text-sm font-semibold text-white transition hover:border-emerald-400/50 hover:text-emerald-300 sm:w-auto"
            >
              <MessageCircle className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>WhatsApp +92 300 0115663</span>
            </motion.a>

            <motion.a
              whileHover={{ x: 3 }}
              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
              href="#projects"
              className="inline-flex w-full items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:text-white sm:w-auto sm:py-3"
            >
              <span>Selected work</span>
              <ArrowRight className="h-4 w-4" />
            </motion.a>
          </motion.div>

          {/* Featured New Project Spotlight Banner — Visible Immediately On Load */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.27, duration: 0.55, ease: EASE_OUT_EXPO }}
            className="relative overflow-hidden rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-[#0e192b] via-[#0b1220] to-[#0a1821] p-4 sm:p-5 shadow-[0_18px_50px_rgba(34,211,238,0.12)]"
          >
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-cyan-400 via-emerald-400 to-sky-400"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  <span>New Project Spotlight · Must Try</span>
                </div>
                <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                  Try My New AI Project: <span className="text-cyan-300">VERTEXA Live OS</span>
                </h2>
                <p className="text-xs leading-relaxed text-slate-300 sm:text-[13px]">
                  Press <span className="font-semibold text-white">Live Mic</span> below to start a
                  real-time voice call — VERTEXA greets you with{' '}
                  <span className="font-semibold text-emerald-300">&ldquo;Assalam-o-Alaikum!&rdquo;</span>,
                  controls the Virtual Linux PC hands-free, and responds live even if you interrupt.
                </p>
              </div>

              <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:items-end">
                <motion.button
                  type="button"
                  onClick={handleLaunchVertexaLiveMic}
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300/60 bg-emerald-400/15 px-4 py-2.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-400 hover:text-slate-950 sm:w-auto"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>Press Live Mic Now</span>
                </motion.button>
                <a
                  href="#vertexa"
                  className="inline-flex items-center justify-center gap-1 font-mono text-[11px] text-slate-400 transition hover:text-cyan-300"
                >
                  <Terminal className="h-3 w-3" />
                  <span>Open Virtual Linux PC</span>
                </a>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Right Column: Interactive Portrait Card */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.18, duration: 0.65, ease: EASE_OUT_EXPO }}
          className="flex min-w-0 justify-center lg:col-span-5 lg:justify-end"
        >
          <div
            onClick={cycleGreeting}
            onMouseEnter={() => setBubbleVisible(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                cycleGreeting();
              }
            }}
            className="group relative w-full max-w-sm cursor-pointer select-none"
            aria-label="Interactive greeting card for Muhammad Shaffan Masud"
          >
            {/* Subtle Ambient Aura Behind Portrait */}
            <div
              className="pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-tr from-cyan-500/15 via-sky-400/5 to-emerald-400/15 opacity-60 blur-2xl transition duration-500 group-hover:opacity-100"
              aria-hidden="true"
            />

            {/* Greeting Speech Card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={greetingIndex}
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{
                  opacity: bubbleVisible ? 1 : 0,
                  y: bubbleVisible ? 0 : 8,
                  scale: bubbleVisible ? 1 : 0.98,
                }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                className="relative mb-3 rounded-2xl border border-cyan-400/30 bg-[#0d1322]/95 p-4 backdrop-blur-md"
              >
                <div className="flex items-start gap-3">
                  <span className="animate-wave-hand text-xl leading-none" aria-hidden="true">
                    👋
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                      {activeGreeting.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">{activeGreeting.text}</p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Portrait Frame */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#0e131f] shadow-[0_20px_50px_rgba(0,0,0,0.45)] transition-colors group-hover:border-cyan-400/40"
            >
              <div className="aspect-[4/4.3] w-full overflow-hidden">
                {!imageError ? (
                  <img
                    src="/assets/aistudio/shaffan_742a6791.jpeg"
                    alt="Muhammad Shaffan Masud at Toyota Faisalabad Motors"
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[#0b101b] p-6 text-center">
                    <span className="font-display text-2xl font-bold text-white">
                      Muhammad Shaffan Masud
                    </span>
                    <span className="mt-1 font-mono text-xs text-cyan-300">
                      AI Automation Developer · Toyota Faisalabad Motors
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-white/10 bg-[#0a0e18] px-3.5 py-2.5 text-[11px] sm:px-4 sm:py-3 sm:text-xs">
                <span className="font-medium text-slate-300">Faisalabad, Pakistan</span>
                <span className="font-mono text-cyan-300">Tap portrait to cycle note</span>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* Full-Width Metrics Row Below Split */}
      <div className="mt-10 grid grid-cols-2 gap-4 border-t border-white/10 py-6 sm:mt-12 sm:grid-cols-4 sm:gap-6">
        {HERO_METRICS.map((item, idx) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 + idx * 0.07, duration: 0.45, ease: EASE_OUT_EXPO }}
            whileHover={{ y: -2 }}
            className="min-w-0 space-y-1 transition-transform"
          >
            <div
              className={`font-mono text-2xl font-bold tabular-nums sm:text-3xl ${
                item.accent ? 'text-cyan-300' : 'text-white'
              }`}
            >
              {item.value}
            </div>
            <div className="text-xs text-slate-400">{item.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Editorial Animated Marquee Ribbon Divider */}
      <div
        className="relative overflow-hidden border-y border-white/10 bg-[#0a0f1c]/70 py-3"
        aria-label="Specialties highlight ribbon"
      >
        <div className="animate-marquee items-center font-mono text-xs tracking-wide text-slate-400">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={`${item}-${idx}`} className="inline-flex items-center whitespace-nowrap">
              <span className="px-5 transition-colors hover:text-cyan-300">{item}</span>
              <span className="text-cyan-400/50" aria-hidden="true">
                ·
              </span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};
