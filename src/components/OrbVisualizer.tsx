import React, { useEffect, useRef } from 'react';

interface OrbVisualizerProps {
  status: 'idle' | 'listening' | 'thinking' | 'speaking' | 'executing';
  volumeLevel: number;
  assignedAgentName?: string;
  onOrbClick: () => void;
}

export const OrbVisualizer: React.FC<OrbVisualizerProps> = ({
  status,
  volumeLevel,
  assignedAgentName,
  onOrbClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const particles = Array.from({ length: 32 }, () => ({
      angle: Math.random() * Math.PI * 2,
      speed: (Math.random() - 0.5) * 0.018 + 0.005,
      radius: 42 + Math.random() * 24,
      size: 1 + Math.random() * 1.6,
    }));

    const render = () => {
      time += 0.024;
      const width = canvas.width;
      const height = canvas.height;
      const cx = width / 2;
      const cy = height / 2;

      ctx.clearRect(0, 0, width, height);

      const boost = Math.min(1.4, volumeLevel * 1.6);

      let primary = 'rgba(34, 211, 238, '; // Cyan
      let secondary = 'rgba(59, 130, 246, '; // Blue

      if (status === 'thinking') {
        primary = 'rgba(245, 158, 11, ';
        secondary = 'rgba(168, 85, 247, ';
      } else if (status === 'executing') {
        primary = 'rgba(16, 185, 129, ';
        secondary = 'rgba(34, 211, 238, ';
      } else if (status === 'speaking') {
        primary = 'rgba(56, 189, 248, ';
        secondary = 'rgba(99, 102, 241, ';
      }

      // Outer dashed ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.25);
      ctx.beginPath();
      ctx.arc(0, 0, 62 + boost * 10, 0, Math.PI * 2);
      ctx.strokeStyle = `${primary} 0.25)`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.restore();

      // Inner counter-rotating arc
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-time * 0.4);
      ctx.beginPath();
      ctx.arc(0, 0, 48 + boost * 8, 0, Math.PI * 1.45);
      ctx.strokeStyle = `${secondary} 0.45)`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Orbiting particles
      particles.forEach((p) => {
        p.angle += p.speed * (status === 'thinking' || status === 'executing' ? 2.2 : 1);
        const r = p.radius + Math.sin(time * 2 + p.angle) * 4 + boost * 12;
        const px = cx + Math.cos(p.angle) * r;
        const py = cy + Math.sin(p.angle) * r;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `${primary} ${0.4 + boost * 0.4})`;
        ctx.fill();
      });

      // Core sphere
      const coreRadius = 24 + Math.sin(time * 3) * 2 + boost * 14;
      const grad = ctx.createRadialGradient(
        cx - coreRadius * 0.25,
        cy - coreRadius * 0.25,
        2,
        cx,
        cy,
        coreRadius
      );
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, `${primary} 0.9)`);
      grad.addColorStop(1, `${secondary} 0.25)`);

      ctx.beginPath();
      ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Reactive perimeter wave
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      const pts = 28;
      for (let i = 0; i <= pts; i++) {
        const theta = (i / pts) * Math.PI * 2;
        const wave = Math.sin(theta * 5 + time * 5) * (3 + boost * 8);
        const rr = coreRadius + 8 + wave;
        const x = Math.cos(theta) * rr;
        const y = Math.sin(theta) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = `${primary} ${0.45 + boost * 0.4})`;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();

      animRef.current = requestAnimationFrame(render);
    };

    render();
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [status, volumeLevel]);

  const statusMeta = (() => {
    switch (status) {
      case 'listening':
        return { label: 'Listening (Voice)', cls: 'text-cyan-300' };
      case 'thinking':
        return { label: 'Orchestrating Agents', cls: 'text-amber-300' };
      case 'speaking':
        return { label: 'VERTEXA Responding', cls: 'text-sky-300' };
      case 'executing':
        return {
          label: assignedAgentName ? `${assignedAgentName} Executing` : 'Executing Action',
          cls: 'text-emerald-300',
        };
      default:
        return { label: 'VERTEXA Core Ready', cls: 'text-slate-300' };
    }
  })();

  return (
    <div className="flex min-w-0 items-center gap-3 sm:gap-4">
      <button
        type="button"
        onClick={onOrbClick}
        title="Click to toggle voice input"
        className="relative shrink-0 rounded-full border border-white/10 bg-[#070b14] p-1 transition hover:border-cyan-400/40"
      >
        <canvas ref={canvasRef} width={144} height={144} className="h-[80px] w-[80px] sm:h-[112px] sm:w-[112px]" />
      </button>
      <div className="min-w-0 space-y-1">
        <div className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
          Neural Core
        </div>
        <div className={`font-display text-sm font-semibold ${statusMeta.cls}`}>
          {statusMeta.label}
        </div>
        <p className="text-xs leading-relaxed text-slate-400">
          Tap the orb for voice or send a command below in English / Roman Urdu.
        </p>
      </div>
    </div>
  );
};
