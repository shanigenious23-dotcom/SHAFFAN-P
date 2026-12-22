import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { buildWhatsAppLink } from '../data/portfolioData';

const NAV_LINKS = [
  { label: 'VERTEXA Demo', href: '#vertexa' },
  { label: 'Services', href: '#services' },
  { label: 'Work', href: '#projects' },
  { label: 'Reviews', href: '#reviews' },
  { label: 'Credentials', href: '#certificates' },
];

export const Header: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07090f]/92 shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
        {/* Zone 1: Custom SM Neural Studio Logo + 1-line Wordmark */}
        <a href="#" className="group flex min-w-0 items-center gap-2 sm:shrink-0 sm:gap-3">
          <motion.span
            whileHover={{ scale: 1.08, rotate: -3 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-cyan-400/45 shadow-[0_0_20px_rgba(34,211,238,0.2)] transition-shadow group-hover:ring-cyan-300 group-hover:shadow-[0_0_26px_rgba(34,211,238,0.38)] sm:h-10 sm:w-10"
          >
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-12-15_at_10.54.07_PM_b3118f5a.jpeg"
              alt="SHAFFAN MASUD AI & Web Studio Logo"
              referrerPolicy="no-referrer"
              className="h-full w-full origin-[50%_27%] scale-[1.85] object-cover select-none"
            />
          </motion.span>
          <span className="font-display truncate text-xs font-extrabold tracking-wide text-white whitespace-nowrap transition-colors group-hover:text-cyan-300 sm:text-base sm:tracking-wider">
            SHAFFAN MASUD
          </span>
        </a>

        {/* Zone 2: Concise Center Navigation with animated underline */}
        <nav className="hidden lg:flex items-center gap-7 text-xs font-medium tracking-wide text-slate-400">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-cyan-300 after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:origin-left after:scale-x-0 after:bg-cyan-400 after:transition-transform after:duration-200 hover:after:scale-x-100"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary Hire Me CTA */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <motion.a
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            href={buildWhatsAppLink(
              'Assalam-o-Alaikum Shaffan! I visited your portfolio and want to discuss a project.'
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap shrink-0 rounded-lg bg-cyan-400 px-2.5 py-2 text-[11px] font-semibold text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.25)] transition hover:bg-cyan-300 sm:px-4 sm:text-xs"
          >
            Hire Me
          </motion.a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 lg:hidden hover:text-white sm:h-10 sm:w-10"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-white/10 bg-[#0b0f1a] px-4 py-4 lg:hidden"
          >
            <div className="flex flex-col gap-3">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-slate-300 hover:text-cyan-300"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
