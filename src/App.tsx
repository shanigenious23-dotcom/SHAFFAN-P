import { MotionConfig, motion, useScroll, useSpring } from 'motion/react';
import { MessageCircle } from 'lucide-react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { VertexaLinuxDemo } from './components/VertexaLinuxDemo';
import { ServicesSection } from './components/ServicesSection';
import { WorkAndCredentialsSection } from './components/WorkAndCredentialsSection';
import { buildWhatsAppLink } from './data/portfolioData';

export default function App() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <MotionConfig reducedMotion="user">
        <div className="relative min-h-screen overflow-x-clip bg-[#07090f] text-slate-100 selection:bg-cyan-400/30 selection:text-cyan-100">
          {/* Scroll Progress Hairline */}
          <motion.div
            style={{ scaleX }}
            className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400"
            aria-hidden="true"
          />

          {/* Subtle Ambient Atmospheric Glows (GPU compositor-only) */}
          <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
            <div className="animate-ambient-float absolute -top-40 -left-32 h-[420px] w-[420px] rounded-full bg-cyan-500/[0.08] blur-[110px]" />
            <div className="animate-ambient-float-delayed absolute top-[35%] -right-36 h-[460px] w-[460px] rounded-full bg-indigo-500/[0.08] blur-[120px]" />
          </div>

          <Header />

          <main className="relative z-10 mx-auto max-w-7xl space-y-16 px-3 pb-24 sm:space-y-24 sm:px-6 sm:pb-28 lg:px-8">
            <HeroSection />
            <VertexaLinuxDemo />
            <ServicesSection />
            <WorkAndCredentialsSection />
          </main>

          {/* Quick WhatsApp Action */}
          <motion.a
            href={buildWhatsAppLink(
              'Assalam-o-Alaikum Shaffan! I visited your portfolio and want to discuss a project.'
            )}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.96 }}
            className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-[#0b131f]/95 p-3 text-xs font-semibold text-emerald-300 shadow-[0_8px_28px_rgba(16,185,129,0.2)] backdrop-blur-md transition-colors hover:bg-emerald-400 hover:text-slate-950 sm:bottom-5 sm:right-5 sm:px-4 sm:py-3"
            aria-label="Chat on WhatsApp with Muhammad Shaffan Masud"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="hidden sm:inline">WhatsApp Chat</span>
          </motion.a>
        </div>
    </MotionConfig>
  );
}
