import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Award,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileDown,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Quote,
  Star,
  X,
} from 'lucide-react';
import {
  CERTIFICATIONS,
  CLIENT_REVIEWS,
  CLIENT_WEBSITES,
  CertificateItem,
  EDUCATION_ITEMS,
  ENTERPRISE_SYSTEMS,
  EXPERIENCE_ITEMS,
  FAQ_ITEMS,
  ProjectItem,
  RECENT_HIGHLIGHTS,
  SKILL_GROUPS,
  buildWhatsAppLink,
} from '../data/portfolioData';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const WorkAndCredentialsSection: React.FC = () => {
  const [projectFilter, setProjectFilter] = useState<'all' | 'recent' | 'websites' | 'software'>(
    'all'
  );
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [activeCertIndex, setActiveCertIndex] = useState<number | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const activeCert: CertificateItem | null =
    activeCertIndex !== null ? CERTIFICATIONS[activeCertIndex] ?? null : null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveCertIndex(null);
        setSelectedProject(null);
      }
      if (activeCertIndex !== null) {
        if (e.key === 'ArrowRight') {
          setActiveCertIndex((prev) =>
            prev !== null ? (prev + 1) % CERTIFICATIONS.length : null
          );
        } else if (e.key === 'ArrowLeft') {
          setActiveCertIndex((prev) =>
            prev !== null ? (prev - 1 + CERTIFICATIONS.length) % CERTIFICATIONS.length : null
          );
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCertIndex]);

  const openCertificateById = (certId: string) => {
    const idx = CERTIFICATIONS.findIndex((c) => c.id === certId);
    if (idx !== -1) setActiveCertIndex(idx);
  };

  return (
    <>
      {/* ABOUT & EXPERIENCE */}
      <section id="about" className="scroll-mt-24 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
          className="min-w-0 space-y-5 lg:col-span-5"
        >
          <div className="font-mono text-xs uppercase tracking-widest text-cyan-300">03. About</div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white">
            Where AI meets full-stack
          </h2>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            My foundation is full-stack engineering in PHP, MySQL, Node.js, and JavaScript. On top
            of it I build agentic workflows with Claude and Google AI Studio so systems process data,
            answer customer enquiries, and eliminate manual bottlenecks.
          </p>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            At Toyota Faisalabad Motors (Al-Bashir Group) I build internal dashboards, survey
            platforms, and automation for dealership operations. I also deploy hosting, databases,
            and turnkey client platforms independently.
          </p>

          <div className="border-t border-white/10 pt-4 font-mono text-xs text-slate-400">
            Google Certified · Anthropic Certified · Agentic Workflows · Full-Stack Systems
          </div>
        </motion.div>

        <div id="experience" className="min-w-0 scroll-mt-24 space-y-5 lg:col-span-7">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
            className="space-y-1.5"
          >
            <div className="font-mono text-xs uppercase tracking-widest text-cyan-300">
              04. Experience
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              Where I&apos;ve worked
            </h2>
          </motion.div>

          <div className="space-y-4">
            {EXPERIENCE_ITEMS.map((exp, idx) => (
              <motion.div
                key={exp.role}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ delay: idx * 0.08, duration: 0.5, ease: EASE_OUT_EXPO }}
                whileHover={{ y: -3 }}
                className="min-w-0 rounded-2xl border border-white/10 bg-[#0b101b] p-5 sm:p-6 space-y-3 transition-colors hover:border-cyan-400/30"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-white">{exp.role}</h3>
                  <span className="font-mono text-xs text-cyan-300">{exp.period}</span>
                </div>
                <div className="text-sm font-medium text-slate-400">{exp.org}</div>
                <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {exp.bullets.map((b) => (
                    <li key={b}>· {b}</li>
                  ))}
                </ul>
                <div className="border-t border-white/10 pt-3 font-mono text-[11px] text-slate-400">
                  {exp.stack.join(' · ')}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* RECENT WORK & PRODUCTION SYSTEMS */}
      <section id="projects" className="scroll-mt-24 space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="font-mono text-xs uppercase tracking-widest text-cyan-300">
              05. Recent Work & Portfolio Archive
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Recent Launches & Production Systems
            </h2>
          </div>

          <div className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-white/10 bg-[#0b101b] p-1 self-start sm:gap-0">
            {(
              [
                { id: 'all', label: 'All Work (13)' },
                { id: 'recent', label: 'Recent 2026 (3)' },
                { id: 'websites', label: 'Websites (4)' },
                { id: 'software', label: 'Enterprise (6)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setProjectFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  projectFilter === tab.id
                    ? 'bg-cyan-400 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Recent 2026 Highlights */}
        {(projectFilter === 'all' || projectFilter === 'recent') && (
          <div className="space-y-3">
            <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-400">
              Recent 2026 Highlights · Click any project for architecture & impact
            </h3>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {RECENT_HIGHLIGHTS.map((item, idx) => (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedProject(item)}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ delay: idx * 0.06, duration: 0.45, ease: EASE_OUT_EXPO }}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.99 }}
                  className="group w-full min-w-0 rounded-2xl border border-cyan-400/25 bg-[#0d1322] p-5 text-left space-y-3 transition-colors hover:border-cyan-400/60 hover:shadow-[0_14px_36px_rgba(34,211,238,0.1)]"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="min-w-0 truncate text-cyan-300">{item.meta}</span>
                    <span className="shrink-0 text-slate-400">{item.year}</span>
                  </div>
                  <h4 className="font-display text-lg font-bold text-white group-hover:text-cyan-200">
                    {item.name}
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-300 line-clamp-3">{item.desc}</p>
                  <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3 font-mono text-[11px] text-slate-400">
                    <span className="truncate">{item.stack.slice(0, 3).join(' · ')}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-cyan-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {(projectFilter === 'all' || projectFilter === 'websites') && (
          <div className="space-y-3">
            <h3 className="font-mono text-xs uppercase tracking-wider text-slate-400">
              Live Client Websites
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {CLIENT_WEBSITES.map((site, idx) => (
                <motion.button
                  key={site.id}
                  type="button"
                  onClick={() => setSelectedProject(site)}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ delay: idx * 0.05, duration: 0.42, ease: EASE_OUT_EXPO }}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.99 }}
                  className="group w-full min-w-0 rounded-2xl border border-white/10 bg-[#0b101b] p-5 text-left space-y-2 transition-colors hover:border-emerald-400/40"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-emerald-400">
                    <span className="min-w-0 truncate">{site.meta}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-300" />
                  </div>
                  <h4 className="font-display text-base font-bold text-white">{site.name}</h4>
                  <p className="text-xs text-slate-400 line-clamp-2">{site.desc}</p>
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {(projectFilter === 'all' || projectFilter === 'software') && (
          <div className="space-y-3">
            <h3 className="font-mono text-xs uppercase tracking-wider text-slate-400">
              Enterprise & Institutional Software
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ENTERPRISE_SYSTEMS.map((sys, idx) => (
                <motion.button
                  key={sys.id}
                  type="button"
                  onClick={() => setSelectedProject(sys)}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ delay: idx * 0.05, duration: 0.42, ease: EASE_OUT_EXPO }}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.99 }}
                  className="group w-full min-w-0 rounded-2xl border border-white/10 bg-[#0b101b] p-5 text-left space-y-2 transition-colors hover:border-cyan-400/40"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-cyan-300">
                    <span className="min-w-0 truncate">{sys.meta}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-cyan-300" />
                  </div>
                  <h4 className="font-display text-base font-bold text-white">{sys.name}</h4>
                  <p className="text-xs leading-relaxed text-slate-400 line-clamp-2">{sys.desc}</p>
                </motion.button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* CLIENT REVIEWS & VERIFIED INDUSTRY ENDORSEMENTS */}
      <section id="reviews" className="scroll-mt-24 space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-cyan-300">
              06. Reviews & Endorsements
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              What Clients & Industry Leaders Say
            </h2>
          </div>
          <div className="font-mono text-xs text-amber-300 tabular-nums">
            5.0 / 5.0 Average Rating · 100% Delivery Track Record
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {CLIENT_REVIEWS.map((rev, idx) => (
            <motion.div
              key={rev.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ delay: idx * 0.05, duration: 0.45, ease: EASE_OUT_EXPO }}
              whileHover={{ y: -4 }}
              className={`flex min-w-0 flex-col justify-between rounded-2xl border bg-[#0b101b] p-5 sm:p-6 space-y-4 transition-colors hover:border-cyan-400/35 ${
                rev.verifiedType === 'Official Letter'
                  ? 'border-emerald-400/35'
                  : 'border-white/10'
              }`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-amber-400" aria-label="5 out of 5 stars">
                    {Array.from({ length: rev.rating }).map((_, starIdx) => (
                      <Star key={starIdx} className="h-3.5 w-3.5 fill-amber-400" />
                    ))}
                  </div>
                  <span
                    className={`font-mono text-[11px] ${
                      rev.verifiedType === 'Official Letter' ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    {rev.verifiedType}
                  </span>
                </div>

                <div className="relative">
                  <Quote className="mb-1.5 h-4 w-4 text-cyan-400/50" />
                  <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">{rev.quote}</p>
                </div>
              </div>

              <div className="border-t border-white/10 pt-3 flex flex-wrap items-end justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">{rev.author}</div>
                  <div className="text-[11px] text-slate-400">
                    {rev.role} · {rev.organization}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-cyan-300">{rev.project}</div>
                </div>

                {rev.linkedCertId && (
                  <button
                    type="button"
                    onClick={() => openCertificateById(rev.linkedCertId!)}
                    className="shrink-0 font-mono text-[11px] font-semibold text-emerald-300 underline decoration-emerald-400/40 underline-offset-4 hover:text-emerald-200"
                  >
                    View Letter
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* SKILLS TOOLBOX */}
      <section id="skills" className="scroll-mt-24 space-y-6">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-cyan-300">
            07. Capabilities
          </div>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
            Technical Toolbox
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {SKILL_GROUPS.map((group, idx) => (
            <motion.div
              key={group.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ delay: idx * 0.06, duration: 0.45, ease: EASE_OUT_EXPO }}
              whileHover={{ y: -3 }}
              className="min-w-0 rounded-2xl border border-white/10 bg-[#0b101b] p-5 sm:p-6 space-y-4 transition-colors hover:border-cyan-400/35"
            >
              <h3 className="font-display text-lg font-bold text-white">{group.title}</h3>
              <ul className="space-y-2 border-t border-white/10 pt-3 font-mono text-xs text-slate-300">
                {group.items.map((item) => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </section>

      {/* INTERACTIVE CERTIFICATIONS GALLERY & EDUCATION */}
      <section id="certificates" className="scroll-mt-24 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-300">
                08. Verified Credentials · Click Any Card to Inspect
              </div>
              <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
                Certifications & Appreciation ({CERTIFICATIONS.length})
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CERTIFICATIONS.map((cert, index) => (
              <motion.button
                key={cert.id}
                type="button"
                onClick={() => setActiveCertIndex(index)}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ delay: Math.min(index * 0.04, 0.3), duration: 0.4, ease: EASE_OUT_EXPO }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.99 }}
                className={`group flex w-full min-w-0 items-start gap-3.5 rounded-xl border bg-[#0b101b] p-3.5 text-left transition-colors hover:border-cyan-400/60 hover:bg-[#0f1625] ${
                  cert.highlight ? 'border-emerald-400/35' : 'border-white/10'
                }`}
              >
                <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#070a12]">
                  <img
                    src={cert.imageUrl}
                    alt={cert.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-xs font-semibold text-white leading-snug group-hover:text-cyan-200">
                    {cert.title}
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug">{cert.meta}</div>
                  <div className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-cyan-300">
                    <Award className="h-3 w-3" />
                    <span>Click to view certificate</span>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-5">
          <div className="font-mono text-xs uppercase tracking-widest text-cyan-300">
            09. Education
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white">
            Academic Background
          </h2>

          <div className="space-y-3">
            {EDUCATION_ITEMS.map((edu) => (
              <div
                key={edu.degree}
                className="rounded-2xl border border-white/10 bg-[#0b101b] p-5 space-y-1.5"
              >
                <div className="font-mono text-xs text-cyan-300">{edu.period}</div>
                <h3 className="font-display text-base font-bold text-white">{edu.degree}</h3>
                <p className="text-xs leading-relaxed text-slate-400">{edu.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RECOMMENDED ENHANCEMENT: PROCESS & FAQ */}
      <section id="faq" className="scroll-mt-24 space-y-6">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-cyan-300">
            10. Delivery & FAQ
          </div>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={item.q}
                className="min-w-0 rounded-2xl border border-white/10 bg-[#0b101b] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left"
                >
                  <span className="text-sm font-semibold text-white">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-cyan-300 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                      className="border-t border-white/10 px-5 pb-5 pt-3 text-xs leading-relaxed text-slate-300"
                    >
                      {item.a}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* CONTACT SECTION WITH STUDIO BRAND CREST */}
      <section id="contact" className="scroll-mt-24">
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
          className="rounded-2xl border border-white/15 bg-[#0b101b] p-5 text-center sm:p-12 space-y-6"
        >
          <motion.div
            whileHover={{ scale: 1.05, rotate: -2 }}
            transition={{ type: 'spring', stiffness: 360, damping: 20 }}
            className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl bg-white p-1 ring-1 ring-cyan-400/45 shadow-[0_0_32px_rgba(34,211,238,0.22)]"
          >
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-12-15_at_10.54.07_PM_b3118f5a.jpeg"
              alt="Shaffan Masud AI & Web Studio Full Logo"
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain rounded-xl"
            />
          </motion.div>

          <div className="font-mono text-xs uppercase tracking-widest text-cyan-300">
            11. Contact · Shaffan Masud AI & Web Studio
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Let&apos;s build something real
          </h2>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Hiring for an AI automation role, ready for the 50,000 PKR e-commerce automation offer,
            or ordering Full VERTEXA Pro (90,000 PKR / $320 USD One-Time + 40,000 PKR / $145/yr, 1st Year Free)? Reach
            out directly.
          </p>

          <div className="flex flex-wrap justify-center gap-3.5 pt-2">
            <motion.a
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              href="mailto:mshaffanm@gmail.com"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#070a12] px-5 py-3 font-mono text-xs text-white transition hover:border-cyan-400/50 sm:w-auto"
            >
              <Mail className="h-4 w-4 shrink-0 text-cyan-300" />
              <span className="break-all">mshaffanm@gmail.com</span>
            </motion.a>
            <motion.a
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              href={buildWhatsAppLink(
                'Assalam-o-Alaikum Shaffan! I visited your portfolio and would like to connect.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 font-mono text-xs font-bold text-slate-950 shadow-[0_8px_24px_rgba(16,185,129,0.22)] transition hover:bg-emerald-400 sm:w-auto"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>WhatsApp +92 300 0115663</span>
            </motion.a>
            <motion.a
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              href="https://www.linkedin.com/in/muhammadshaffanmasud"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#070a12] px-5 py-3 font-mono text-xs text-slate-200 transition hover:border-cyan-400/50 sm:w-auto"
            >
              <Linkedin className="h-4 w-4 shrink-0 text-cyan-300" />
              <span>LinkedIn</span>
            </motion.a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-4 font-mono text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>
              Faisal Gardens, Canal Road, Faisalabad, Punjab, Pakistan · © 2026 Muhammad Shaffan
              Masud
            </span>
          </div>
        </motion.div>
      </section>

      {/* CERTIFICATE LIGHTBOX MODAL */}
      <AnimatePresence>
        {activeCert && activeCertIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2.5 backdrop-blur-sm sm:p-4"
            onClick={() => setActiveCertIndex(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0b101b] sm:max-h-[92vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Top Bar */}
              <div className="flex items-center justify-between gap-2.5 border-b border-white/10 px-3.5 py-3 sm:gap-4 sm:px-5 sm:py-4">
                <div className="min-w-0">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                    {activeCert.issuer} · {activeCert.date}
                  </div>
                  <h3 className="line-clamp-2 font-display text-sm font-bold text-white sm:truncate sm:text-lg">
                    {activeCert.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums sm:text-xs">
                    {activeCertIndex + 1} / {CERTIFICATIONS.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveCertIndex(null)}
                    className="rounded-lg border border-white/10 p-2 text-slate-300 hover:bg-white/10 hover:text-white"
                    aria-label="Close certificate viewer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Certificate Image Preview */}
              <div className="relative flex-1 overflow-auto bg-[#060910] p-2.5 sm:p-4 flex items-center justify-center">
                <img
                  src={activeCert.imageUrl}
                  alt={activeCert.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[66dvh] max-w-full w-auto rounded-lg border border-white/10 object-contain sm:max-h-[66vh]"
                />
              </div>

              {/* Modal Footer Navigation & Verification Links */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-3.5 py-3 sm:px-5 sm:py-3.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveCertIndex(
                        (activeCertIndex - 1 + CERTIFICATIONS.length) % CERTIFICATIONS.length
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/50 hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCertIndex((activeCertIndex + 1) % CERTIFICATIONS.length)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/50 hover:text-white"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {activeCert.verifyUrl && (
                    <a
                      href={activeCert.verifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-300"
                    >
                      <span>Verify on Coursera</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {activeCert.pdfUrl && (
                    <a
                      href={activeCert.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500 hover:text-slate-950"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      <span>Open Original PDF</span>
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PROJECT CASE STUDY MODAL */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2.5 backdrop-blur-sm sm:p-4"
            onClick={() => setSelectedProject(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="relative max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-cyan-400/35 bg-[#0b101b] p-5 sm:p-7 space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close project detail"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="space-y-1.5 pr-8">
                <div className="font-mono text-xs uppercase tracking-wider text-cyan-300">
                  {selectedProject.meta} · {selectedProject.year}
                </div>
                <h3 className="font-display text-xl font-bold text-white sm:text-2xl">{selectedProject.name}</h3>
              </div>

              <p className="text-sm leading-relaxed text-slate-300">{selectedProject.desc}</p>

              <div className="rounded-xl border border-white/10 bg-[#070a12] p-4 space-y-1">
                <div className="font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                  Operational Impact
                </div>
                <p className="text-xs leading-relaxed text-slate-200">{selectedProject.impact}</p>
              </div>

              <div className="space-y-1.5">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                  Technology Stack
                </div>
                <div className="font-mono text-xs text-cyan-200">
                  {selectedProject.stack.join(' · ')}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:flex-wrap sm:gap-3">
                <a
                  href={buildWhatsAppLink(
                    `Assalam-o-Alaikum Shaffan! I saw "${selectedProject.name}" in your portfolio and want to build a similar system.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl bg-cyan-400 px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-950 transition hover:bg-cyan-300 sm:flex-1"
                >
                  Build a Similar System →
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="rounded-xl border border-white/15 px-4 py-3 text-xs font-medium text-slate-300 hover:text-white"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
