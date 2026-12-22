import React from 'react';
import { BridgeStatus } from '../types';
import { SpeakerOwner } from '../services/speechArbiter';
import { Octagon, Mic, MicOff, Settings, Terminal, Activity, ShieldAlert, Radio, Wrench } from 'lucide-react';

interface HeaderProps {
  currentView: 'hud' | 'whatsapp' | 'setup' | 'settings' | 'logs';
  onNavigate: (view: 'hud' | 'whatsapp' | 'setup' | 'settings' | 'logs') => void;
  bridgeStatus: BridgeStatus;
  isMuted: boolean;
  onToggleMute: () => void;
  onEmergencyStop: () => void;
  isListening: boolean;
  isSpeaking: boolean;
  voiceName: string;
  useLiveApi?: boolean;
  onToggleLiveApi?: () => void;
  isSystemPaused?: boolean;
  onResumeOperations?: () => void;
  speakerOwner?: SpeakerOwner;
  isLiveActive?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onNavigate,
  bridgeStatus,
  isMuted,
  onToggleMute,
  onEmergencyStop,
  isListening,
  isSpeaking,
  voiceName,
  useLiveApi = true,
  onToggleLiveApi,
  isSystemPaused = false,
  onResumeOperations,
  speakerOwner = null,
  isLiveActive = false,
}) => {
  return (
    <header className="border-b border-cyan-900/50 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40 px-4 py-2.5">
      <div className="max-w-[1700px] mx-auto flex items-center justify-between gap-4">
        {/* Brand / Title */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-9 h-9 rounded-lg bg-cyan-950 border border-cyan-500/60 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <Radio className="w-5 h-5 text-cyan-400 animate-pulse" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-mono font-black tracking-wider text-slate-100 flex items-center gap-1.5">
                <span className="text-cyan-400">VERTEXA</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-700/60 text-cyan-300 font-normal">
                  v2.5 LIVE
                </span>
              </h1>
            </div>
            <p className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
              Digital Workforce • Created by Shaffan Masud
            </p>
          </div>
        </div>

        {/* Telemetry Status Bar */}
        <div className="hidden lg:flex items-center gap-5 text-[11px] font-mono">
          {/* Bridge Status */}
          <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1 rounded border border-cyan-950">
            <span className="text-slate-400">BRIDGE:</span>
            <span
              className={`flex items-center gap-1 font-bold ${
                bridgeStatus.connected ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  bridgeStatus.connected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                }`}
              />
              {bridgeStatus.connected ? `LINKED (${bridgeStatus.latencyMs}ms)` : 'STANDBY'}
            </span>
          </div>

          {/* Voice Mode Status Badge + Speaker Owner Debug Line */}
          <div className="flex flex-col justify-center bg-slate-900/80 px-2.5 py-1 rounded border border-cyan-950 font-mono text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Voice:</span>
              <span className={`font-bold ${isLiveActive ? 'text-emerald-400' : 'text-amber-400'}`}>
                {isLiveActive ? 'Live' : 'Fallback'}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 tracking-wider">
              SPEAKER: <span className="text-cyan-300 uppercase">{speakerOwner || 'idle'}</span>
            </div>
          </div>

          {/* System Load */}
          <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1 rounded border border-cyan-950">
            <span className="text-slate-400">HOST CPU:</span>
            <span className="text-slate-200">{bridgeStatus.cpuUsage}%</span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-400">RAM:</span>
            <span className="text-slate-200">{bridgeStatus.ramUsage}%</span>
          </div>

          {/* Audio Engine / Live Mode */}
          <div
            onClick={onToggleLiveApi}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded border cursor-pointer transition-all ${
              useLiveApi
                ? 'bg-cyan-950/90 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                : 'bg-slate-900/80 border-cyan-950 text-slate-400 hover:border-cyan-800'
            }`}
            title="Click to toggle real-time voice conversation (Live API)"
          >
            <Radio className={`w-3.5 h-3.5 ${useLiveApi ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`} />
            <span className="font-bold">LIVE API:</span>
            <span className={useLiveApi ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
              {useLiveApi ? 'ACTIVE' : 'STANDARD TTS'}
            </span>
          </div>

          {/* Bilingual Indicator */}
          <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1 rounded border border-cyan-950">
            <span className="text-slate-400">LANG:</span>
            <span className="text-emerald-400 font-semibold">URDU (اردو) / EN</span>
          </div>
        </div>

        {/* Controls & Emergency Stop */}
        <div className="flex items-center gap-2.5">
          {/* Mic Toggle Button */}
          <button
            onClick={onToggleMute}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-xs font-bold transition-all ${
              isMuted
                ? 'bg-rose-950/60 border-rose-800/80 text-rose-300 hover:bg-rose-900/70'
                : 'bg-cyan-950/80 border-cyan-600/70 text-cyan-300 hover:bg-cyan-900 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
            }`}
            title={isMuted ? 'Microphone is Muted (Click to Unmute)' : 'Microphone is Live (Click to Mute)'}
          >
            {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 animate-pulse" />}
            <span className="hidden sm:inline">{isMuted ? 'MIC MUTED' : 'MIC ACTIVE'}</span>
          </button>

          {/* BIG RED EMERGENCY STOP / RESUME BUTTON */}
          {isSystemPaused ? (
            <button
              onClick={onResumeOperations || onEmergencyStop}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-mono text-xs font-black uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(16,185,129,0.5)] border border-emerald-400 cursor-pointer animate-pulse"
              title="System is paused. Click to resume all operations."
            >
              <Octagon className="w-3.5 h-3.5 fill-white text-emerald-700" />
              <span>RESUME OPERATIONS</span>
            </button>
          ) : (
            <button
              onClick={onEmergencyStop}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-mono text-xs font-black uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(239,68,68,0.5)] border border-red-500 animate-pulse cursor-pointer"
              title="EMERGENCY STOP (or say 'Vertexa, stop') - Pauses all running tasks, halts voice, and freezes operations."
            >
              <Octagon className="w-3.5 h-3.5 fill-white text-rose-700" />
              <span>EMERGENCY STOP</span>
            </button>
          )}

          {/* Navigation Links */}
          <div className="flex items-center gap-1 ml-2 border-l border-cyan-950 pl-2">
            <button
              onClick={() => onNavigate('hud')}
              className={`p-2 rounded-lg border text-xs font-mono transition-all ${
                currentView === 'hud'
                  ? 'bg-cyan-950 border-cyan-500 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                  : 'bg-slate-900 border-transparent text-slate-400 hover:text-slate-200'
              }`}
              title="Command Deck HUD"
            >
              <Activity className="w-4 h-4" />
            </button>

            <button
              onClick={() => onNavigate('setup')}
              className={`p-2 rounded-lg border text-xs font-mono transition-all ${
                currentView === 'setup'
                  ? 'bg-cyan-950 border-cyan-500 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                  : 'bg-slate-900 border-transparent text-slate-400 hover:text-slate-200'
              }`}
              title="Bridge Setup & Python Script"
            >
              <Terminal className="w-4 h-4" />
            </button>

            <button
              onClick={() => onNavigate('settings')}
              className={`p-2 rounded-lg border text-xs font-mono transition-all ${
                currentView === 'settings'
                  ? 'bg-cyan-950 border-cyan-500 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                  : 'bg-slate-900 border-transparent text-slate-400 hover:text-slate-200'
              }`}
              title="Settings & Voice Config"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};