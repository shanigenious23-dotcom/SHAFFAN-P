import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { CORE_SERVICES, buildWhatsAppLink } from '../data/portfolioData';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const ServicesSection: React.FC = () => {
  return (
    <section id="services" className="scroll-mt-24 space-y-10">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
        className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between"
      >
        <div className="space-y-1.5">
          <div className="font-mono text-xs uppercase tracking-widest text-cyan-300">
            02. Solutions & Pricing
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Services & Launch Offers
          </h2>
        </div>
        <p className="font-mono text-xs text-slate-400">
          Launch discount active on Business AI Automation · Unlimited VERTEXA Pro License available
        </p>
      </motion.div>

      {/* Featured Row: 50,000 PKR Business AI Automation + 90,000 PKR ($320) + 40k/yr ($145/yr) VERTEXA Full License */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Card A: Complete Brand & E-Commerce AI Automation (50,000 PKR) */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
          whileHover={{ y: -4 }}
          className="flex min-w-0 flex-col justify-between rounded-2xl border border-cyan-400/40 bg-[#0d1322] p-5 sm:p-8 lg:col-span-7 space-y-6 transition-shadow hover:shadow-[0_18px_45px_rgba(34,211,238,0.12)]"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <span className="font-mono text-xs uppercase tracking-wider text-cyan-300">
                Flagship Offer · Launch Discount
              </span>
              <span className="font-mono text-xs text-emerald-400">Limited Slots</span>
            </div>

            <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Complete Brand & E-Commerce AI Chat & Operations Automation
            </h3>

            <p className="text-sm leading-relaxed text-slate-300">
              Shift your business brand and e-commerce store onto 24/7 AI automation so every
              customer channel is answered immediately and no lead or order is missed.
            </p>

            <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2 text-xs text-slate-200">
              {[
                'WhatsApp Chat Automation (24/7 AI Replies & Orders)',
                'Instagram DM & Comment Automation',
                'Facebook Messenger Chat Automation',
                'Full E-Commerce & Brand Workflow Integration',
              ].map((feature) => (
                <div
                  key={feature}
                  className="flex items-start gap-2 rounded-xl border border-white/10 bg-[#070a12] p-3 transition-colors hover:border-cyan-400/35"
                >
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-mono text-xs text-slate-500 line-through tabular-nums">
                PKR 85,000
              </div>
              <div className="font-display text-3xl font-bold text-white tabular-nums">
                50,000 <span className="font-mono text-base text-cyan-300">PKR</span>
              </div>
              <div className="text-xs text-slate-400">Complete Brand Setup</div>
            </div>

            <motion.a
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              href={buildWhatsAppLink(
                'Assalam-o-Alaikum Shaffan! I want to avail the 50,000 PKR Complete Business AI Automation Launch Discount package.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-cyan-400 px-6 py-3.5 text-center text-xs font-bold uppercase tracking-wider text-slate-950 transition hover:bg-cyan-300"
            >
              Claim Launch Discount →
            </motion.a>
          </div>
        </motion.div>

        {/* Card B: VERTEXA Full Agentic OS & PC Bridge License (90,000 PKR / $320 + Annual, Year 1 Free) */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ delay: 0.08, duration: 0.55, ease: EASE_OUT_EXPO }}
          whileHover={{ y: -4 }}
          className="flex min-w-0 flex-col justify-between rounded-2xl border border-amber-400/35 bg-[#0b101b] p-5 sm:p-8 lg:col-span-5 space-y-6 transition-shadow hover:shadow-[0_18px_45px_rgba(251,191,36,0.1)]"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <span className="font-mono text-xs uppercase tracking-wider text-amber-300">
                VERTEXA Pro License
              </span>
              <span className="font-mono text-xs text-emerald-300">Year 1 Annual Fee FREE</span>
            </div>

            <h3 className="font-display text-2xl font-bold text-white">
              Full VERTEXA Desktop OS & Local PC Bridge
            </h3>

            <p className="text-sm leading-relaxed text-slate-300">
              Upgrade beyond the 10-run live sandbox to run VERTEXA directly on your Windows or
              Linux machine with unlimited API orchestration, voice control, and real desktop automation.
            </p>

            <ul className="space-y-2 pt-1 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span>Dedicated Python Bridge (`vertexa_bridge.py`) setup</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span>Unlimited local OS, File, WhatsApp & Browser commands</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span>1st Year Annual Fee (40,000 PKR / $145) 100% Free!</span>
              </li>
            </ul>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="font-display text-3xl font-bold text-white tabular-nums">
                90,000 <span className="font-mono text-base text-amber-300">PKR</span>
              </div>
              <div className="text-left font-mono text-xs text-slate-300 tabular-nums sm:text-right">
                <div>One-Time Setup</div>
                <div className="text-emerald-300">+ 40,000 PKR/yr (Yr 1 Free)</div>
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#070a12] px-3 py-2 flex flex-wrap items-center justify-between gap-1.5 font-mono text-[11px]">
              <span className="text-slate-400">International (USD):</span>
              <span className="text-cyan-300 font-semibold tabular-nums">
                $320 One-Time + $145/yr (Yr 1 Free)
              </span>
            </div>
            <motion.a
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              href={buildWhatsAppLink(
                'Assalam-o-Alaikum Shaffan! I am interested in purchasing the Full VERTEXA Pro License (90,000 PKR / $320 USD One-Time + 40,000 PKR / $145 USD/yr with Year 1 Free).'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full rounded-xl border border-amber-400/50 bg-amber-400/15 py-3 text-center text-xs font-bold uppercase tracking-wider text-amber-200 transition hover:bg-amber-400 hover:text-slate-950"
            >
              Contact Shaffan (+92 300 0115663) →
            </motion.a>
          </div>
        </motion.div>
      </div>

      {/* Personal Portfolio Packages */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
          whileHover={{ y: -4 }}
          className="flex min-w-0 flex-col justify-between rounded-2xl border border-white/10 bg-[#0b101b] p-5 sm:p-7 space-y-6 transition-colors hover:border-cyan-400/35"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span className="text-emerald-400 uppercase tracking-wider">
                Free Domain & Hosting · Zero Renewal
              </span>
              <span className="font-bold text-cyan-300 tabular-nums">6,000 PKR One-Time</span>
            </div>
            <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
              Personal Portfolio Website (Free Hosting & Domain)
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              Modern, interactive personal portfolio launched on free hosting and domain. Pay{' '}
              <strong className="text-white">6,000 PKR once</strong> with{' '}
              <strong className="text-emerald-300">no annual or monthly renewal charges</strong>.
            </p>
            <ul className="space-y-1.5 pt-2 text-xs text-slate-300">
              <li>· 6,000 PKR one-time payment only</li>
              <li>· Interactive portrait greeting, bio, projects & certifications</li>
              <li>· Direct WhatsApp, LinkedIn & email contact channels</li>
            </ul>
          </div>
          <a
            href={buildWhatsAppLink(
              'Assalam-o-Alaikum Shaffan! I want to order my Personal Portfolio Website on Free Domain & Hosting (6,000 PKR One-Time).'
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-3 py-3 text-center font-mono text-xs font-semibold uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-400 hover:text-slate-950"
          >
            Get Portfolio — 6,000 PKR →
          </a>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ delay: 0.08, duration: 0.5, ease: EASE_OUT_EXPO }}
          whileHover={{ y: -4 }}
          className="flex min-w-0 flex-col justify-between rounded-2xl border border-white/10 bg-[#0b101b] p-5 sm:p-7 space-y-6 transition-colors hover:border-cyan-400/35"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span className="text-slate-400 uppercase tracking-wider">
                Custom .COM / .PK Domain & Hosting
              </span>
              <span className="font-bold text-white tabular-nums">12,000 PKR + 8,000/yr</span>
            </div>
            <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
              Personal Portfolio Website (Custom .com / .pk Domain)
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              Build your personal brand on your own custom <strong className="text-white">.com</strong>{' '}
              or <strong className="text-white">.pk</strong> domain and dedicated hosting. Initial
              setup & first year is <strong className="text-white">12,000 PKR</strong>, then{' '}
              <strong className="text-cyan-300">8,000 PKR annually</strong> from Year 2 onward.
            </p>
            <ul className="space-y-1.5 pt-2 text-xs text-slate-300">
              <li>· 1st year custom .com/.pk domain & hosting included</li>
              <li>· SSL security, responsive layout & fast load speeds</li>
              <li>· Full showcase of work, services, certificates & links</li>
            </ul>
          </div>
          <a
            href={buildWhatsAppLink(
              'Assalam-o-Alaikum Shaffan! I want to order my Personal Portfolio Website with Custom .com/.pk Domain (12,000 PKR + 8,000 PKR Annually).'
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-white/20 bg-white/5 px-3 py-3 text-center font-mono text-xs font-semibold uppercase tracking-wider text-white transition hover:border-cyan-400/50 hover:text-cyan-200"
          >
            Get Custom Domain Portfolio — 12,000 PKR →
          </a>
        </motion.div>
      </div>

      {/* Core Services Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {CORE_SERVICES.map((svc, idx) => (
          <motion.div
            key={svc.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ delay: idx * 0.06, duration: 0.45, ease: EASE_OUT_EXPO }}
            whileHover={{ y: -4 }}
            className="flex min-w-0 flex-col justify-between rounded-2xl border border-white/10 bg-[#0b101b] p-5 sm:p-6 space-y-5 transition-colors hover:border-cyan-400/35"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="uppercase text-slate-500">{svc.label}</span>
                <span className="font-bold text-cyan-300 tabular-nums">{svc.price}</span>
              </div>
              <h3 className="font-display text-lg font-bold text-white">{svc.title}</h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {svc.points.map((pt) => (
                  <li key={pt}>· {pt}</li>
                ))}
              </ul>
            </div>

            <a
              href={buildWhatsAppLink(svc.whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-white/15 py-2.5 text-center font-mono text-xs uppercase tracking-wider text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-300"
            >
              Get a quote
            </a>
          </motion.div>
        ))}
      </div>
    </section>
  );
};
