import React, { useEffect, useRef } from 'react';
import { AgentStatus } from '../types';

interface OrbVisualizerProps {
  status: 'idle' | 'listening' | 'thinking' | 'speaking' | 'executing' | 'paused';
  volumeLevel: number; // 0.0 to 1.0
  isMuted: boolean;
  onOrbClick: () => void;
  assignedAgentName?: string;
}

export const OrbVisualizer: React.FC<OrbVisualizerProps> = ({
  status,
  volumeLevel,
  isMuted,
  onOrbClick,
  assignedAgentName,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const particleCount = 48;
    const particles: Array<{ angle: number; speed: number; radius: number; size: number }> = [];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        angle: Math.random() * Math.PI * 2,
        speed: (Math.random() - 0.5) * 0.02 + 0.005,
        radius: 65 + Math.random() * 45,
        size: 1 + Math.random() * 2.2,
      });
    }

    const render = () => {
      time += 0.025;
      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      // Audio volume boost factor
      const audioBoost = Math.min(1.5, volumeLevel * 1.8);

      // Determine palette
      let primaryColor = 'rgba(6, 182, 212, '; // Cyan
      let secondaryColor = 'rgba(59, 130, 246, '; // Blue
      let coreColor = 'rgba(14, 165, 233, ';

      if (status === 'paused') {
        primaryColor = 'rgba(239, 68, 68, '; // Red
        secondaryColor = 'rgba(244, 63, 94, '; // Rose
        coreColor = 'rgba(254, 202, 202, ';
      } else if (status === 'thinking') {
        primaryColor = 'rgba(245, 158, 11, '; // Amber
        secondaryColor = 'rgba(168, 85, 247, '; // Purple
        coreColor = 'rgba(251, 191, 36, ';
      } else if (status === 'speaking') {
        primaryColor = 'rgba(56, 189, 248, '; // Bright Sky Blue
        secondaryColor = 'rgba(99, 102, 241, '; // Indigo
        coreColor = 'rgba(125, 211, 252, ';
      } else if (status === 'executing') {
        primaryColor = 'rgba(16, 185, 129, '; // Emerald
        secondaryColor = 'rgba(6, 182, 212, ';
        coreColor = 'rgba(52, 211, 153, ';
      } else if (isMuted) {
        primaryColor = 'rgba(100, 116, 139, '; // Muted slate
        secondaryColor = 'rgba(71, 85, 105, ';
        coreColor = 'rgba(148, 163, 184, ';
      }

      // 1. Holographic Outer Radar Ring
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(time * 0.2);

      ctx.beginPath();
      ctx.arc(0, 0, 110 + audioBoost * 18, 0, Math.PI * 2);
      ctx.strokeStyle = `${primaryColor} 0.15)`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 8]);
      ctx.stroke();

      // Gyroscopic ticks
      for (let i = 0; i < 12; i++) {
        const rad = (i / 12) * Math.PI * 2;
        const x1 = Math.cos(rad) * 105;
        const y1 = Math.sin(rad) * 105;
        const x2 = Math.cos(rad) * 115;
        const y2 = Math.sin(rad) * 115;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = `${primaryColor} 0.35)`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();

      // 2. Middle Gyroscopic Ring
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(-time * 0.35);

      ctx.beginPath();
      ctx.arc(0, 0, 88 + audioBoost * 14, 0, Math.PI * 1.6);
      ctx.strokeStyle = `${secondaryColor} 0.35)`;
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 16]);
      ctx.stroke();
      ctx.restore();

      // 3. Floating Orbital Particles
      particles.forEach((p) => {
        p.angle += p.speed * (status === 'thinking' ? 2.5 : 1);
        const dynamicRadius = p.radius + Math.sin(time * 2 + p.angle) * 8 + audioBoost * 22;
        const px = centerX + Math.cos(p.angle) * dynamicRadius;
        const py = centerY + Math.sin(p.angle) * dynamicRadius;

        ctx.beginPath();
        ctx.arc(px, py, p.size + audioBoost * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = `${primaryColor} ${0.35 + audioBoost * 0.4})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = `${primaryColor} 0.8)`;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // 4. Multi-Layer Pulsing Core
      const baseRadius = 45 + Math.sin(time * 3) * 3 + audioBoost * 26;

      // Outer glow radial gradient
      const glowGrad = ctx.createRadialGradient(centerX, centerY, 5, centerX, centerY, baseRadius * 1.7);
      glowGrad.addColorStop(0, `${coreColor} 0.85)`);
      glowGrad.addColorStop(0.4, `${primaryColor} 0.45)`);
      glowGrad.addColorStop(0.7, `${secondaryColor} 0.15)`);
      glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius * 1.7, 0, Math.PI * 2);
      ctx.fillStyle = glowGrad;
      ctx.fill();

      // Core Sphere
      const sphereGrad = ctx.createRadialGradient(
        centerX - baseRadius * 0.25,
        centerY - baseRadius * 0.25,
        2,
        centerX,
        centerY,
        baseRadius
      );
      sphereGrad.addColorStop(0, '#ffffff');
      sphereGrad.addColorStop(0.25, `${coreColor} 0.95)`);
      sphereGrad.addColorStop(0.7, `${primaryColor} 0.8)`);
      sphereGrad.addColorStop(1, `${secondaryColor} 0.3)`);

      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
      ctx.fillStyle = sphereGrad;
      ctx.shadowBlur = 24 + audioBoost * 30;
      ctx.shadowColor = `${primaryColor} 0.9)`;
      ctx.fill();
      ctx.shadowBlur = 0;

      // 5. Reactive Waveform Arc Ribbons around the Orb
      ctx.save();
      ctx.translate(centerX, centerY);
      const points = 32;
      ctx.beginPath();
      for (let i = 0; i <= points; i++) {
        const theta = (i / points) * Math.PI * 2;
        const wave = Math.sin(theta * 6 + time * 5) * (6 + audioBoost * 16);
        const r = baseRadius + 14 + wave;
        const x = Math.cos(theta) * r;
        const y = Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = `${primaryColor} ${0.4 + audioBoost * 0.5})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      animRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
      }
    };
  }, [status, volumeLevel, isMuted]);

  // Status text display
  const getStatusLabel = () => {
    if (status === 'paused') {
      return {
        text: 'EMERGENCY PAUSE // ALL TASKS HALTED',
        color: 'text-rose-400 font-bold animate-pulse',
        border: 'border-rose-500/80 bg-rose-950/80 shadow-[0_0_15px_rgba(239,68,68,0.4)]',
      };
    }
    if (isMuted) return { text: 'MIC MUTED', color: 'text-slate-400', border: 'border-slate-700' };
    switch (status) {
      case 'listening':
        return { text: 'LISTENING', color: 'text-cyan-400 animate-pulse', border: 'border-cyan-500/50' };
      case 'thinking':
        return { text: 'PROCESSING INTENT', color: 'text-amber-400 animate-pulse', border: 'border-amber-500/50' };
      case 'speaking':
        return { text: 'VERTEXA SPEAKING', color: 'text-sky-300 animate-pulse', border: 'border-sky-400/50' };
      case 'executing':
        return {
          text: assignedAgentName ? `AGENT ${assignedAgentName.toUpperCase()} ACTIVE` : 'EXECUTING TASK',
          color: 'text-emerald-400 animate-pulse',
          border: 'border-emerald-500/50',
        };
      default:
        return { text: 'VERTEXA STANDBY', color: 'text-cyan-500', border: 'border-cyan-900/50' };
    }
  };

  const statusInfo = getStatusLabel();

  return (
    <div className="relative flex flex-col items-center justify-center p-4">
      {/* HUD Circular Boundary Background */}
      <div className="relative cursor-pointer group" onClick={onOrbClick} title="Click to interact / interrupt Vertexa">
        <canvas
          ref={canvasRef}
          width={300}
          height={300}
          className="relative z-10 transition-transform duration-300 group-hover:scale-105"
        />

        {/* Ambient Glow backing */}
        <div className="absolute inset-0 rounded-full bg-cyan-500/10 blur-2xl pointer-events-none group-hover:bg-cyan-500/20 transition-all duration-500" />
      </div>

      {/* Futuristic Status Badge */}
      <div
        className={`mt-2 px-3 py-1 rounded-full text-xs font-mono tracking-widest uppercase border bg-slate-950/80 backdrop-blur-md flex items-center gap-2 ${statusInfo.border}`}
      >
        <span
          className={`w-2 h-2 rounded-full ${
            status === 'speaking'
              ? 'bg-sky-400 animate-ping'
              : status === 'listening'
              ? 'bg-cyan-400 animate-pulse'
              : status === 'executing'
              ? 'bg-emerald-400 animate-bounce'
              : isMuted
              ? 'bg-slate-500'
              : 'bg-cyan-500'
          }`}
        />
        <span className={statusInfo.color}>{statusInfo.text}</span>
      </div>

      {/* Voice Amplitude Bar Spectrum Indicator */}
      <div className="flex items-center gap-1 mt-3 h-5">
        {[4, 8, 14, 18, 22, 16, 26, 12, 20, 10, 6, 14, 8, 4].map((baseHeight, i) => {
          const dynamicHeight = Math.max(3, baseHeight * (0.2 + volumeLevel * 1.6));
          return (
            <div
              key={i}
              className={`w-1 rounded-full transition-all duration-75 ${
                status === 'speaking'
                  ? 'bg-sky-400'
                  : status === 'listening'
                  ? 'bg-cyan-400'
                  : 'bg-cyan-950/60'
              }`}
              style={{ height: `${dynamicHeight}px` }}
            />
          );
        })}
      </div>
    </div>
  );
};
