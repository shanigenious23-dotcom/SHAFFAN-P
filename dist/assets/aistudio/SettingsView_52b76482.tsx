import React from 'react';
import { AppSettings } from '../types';
import { ArrowLeft, Save, Sliders, Shield, Volume2, Mic, KeyRound } from 'lucide-react';
import { chimeService } from '../services/chimeService';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onBackToHud: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onBackToHud,
}) => {
  return (
    <div className="flex flex-col h-full bg-slate-950/80 border border-cyan-900/40 rounded-xl overflow-hidden backdrop-blur-md p-6 max-w-4xl mx-auto w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-4 border-b border-cyan-900/40">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToHud}
            className="p-2 rounded-lg bg-slate-900 border border-cyan-800/60 text-cyan-400 hover:text-cyan-200 transition-colors flex items-center gap-1 text-xs font-mono"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>RETURN TO HUD</span>
          </button>
          <div>
            <h1 className="text-base font-mono font-bold text-slate-100 flex items-center gap-2">
              <Sliders className="w-5 h-5 text-cyan-400" />
              <span>VERTEXA CORE // CONFIGURATION & PERMISSIONS</span>
            </h1>
            <p className="text-xs text-slate-400">
              Voice engine, bridge credentials, security parameters, and agent autonomy limits.
            </p>
          </div>
        </div>
      </div>

      {/* Settings Grid */}
      <div className="flex-1 overflow-y-auto py-4 space-y-6 scrollbar-thin scrollbar-thumb-cyan-900 scrollbar-track-slate-950 pr-2">
        {/* 1. Neural Voice Configuration */}
        <div className="p-4 rounded-xl bg-slate-900/50 border border-cyan-900/40 space-y-4">
          <div className="flex items-center gap-2 text-cyan-300 font-mono font-bold text-xs">
            <Volume2 className="w-4 h-4" />
            <span>1. NEURAL VOICE ENGINE</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Active Male Voice Profile:
              </label>
              <select
                value={settings.voice}
                onChange={(e) => onUpdateSettings({ voice: e.target.value as any })}
                className="w-full bg-slate-950 border border-cyan-900/80 rounded-lg px-3 py-2 text-sm text-slate-200 font-mono outline-none focus:border-cyan-500"
              >
                <option value="Charon">Charon (Default – Deep, Authoritative, JARVIS-style)</option>
                <option value="Fenrir">Fenrir (Resonant, Command Post tone)</option>
                <option value="Orus">Orus (Refined, Concise British executive cadence)</option>
                <option value="Puck">Puck (Fast, Tactical field officer)</option>
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                Synthesized at 24kHz via Vertexa Neural Speech Core.
              </p>
            </div>

            <div className="flex flex-col justify-center">
              <label className="flex items-center gap-2 cursor-pointer mb-2">
                <input
                  type="checkbox"
                  checked={settings.useLiveApi}
                  onChange={(e) => onUpdateSettings({ useLiveApi: e.target.checked })}
                  className="rounded border-cyan-900 text-cyan-500 focus:ring-0"
                />
                <span className="text-xs font-mono text-cyan-300 font-bold">
                  Vertexa Live Engine (Real-time bidirectional audio stream)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer mb-2">
                <input
                  type="checkbox"
                  checked={settings.autoSpeak}
                  onChange={(e) => onUpdateSettings({ autoSpeak: e.target.checked })}
                  className="rounded border-cyan-900 text-cyan-500 focus:ring-0"
                />
                <span className="text-xs font-mono text-slate-300">
                  Enable Spoken Voice Replies (Always vocalize Vertexa answers)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.urduAutoDetect}
                  onChange={(e) => onUpdateSettings({ urduAutoDetect: e.target.checked })}
                  className="rounded border-cyan-900 text-cyan-500 focus:ring-0"
                />
                <span className="text-xs font-mono text-slate-300">
                  Pakistani Urdu Bilingual Switching (اردو بولی اور رسم الخط)
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* 2. Wake Word & Microphone */}
        <div className="p-4 rounded-xl bg-slate-900/50 border border-cyan-900/40 space-y-4">
          <div className="flex items-center gap-2 text-cyan-300 font-mono font-bold text-xs">
            <Mic className="w-4 h-4" />
            <span>2. WAKE WORD & CONTINUOUS LISTENING</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-2 cursor-pointer mb-2">
                <input
                  type="checkbox"
                  checked={settings.wakeWordEnabled}
                  onChange={(e) => onUpdateSettings({ wakeWordEnabled: e.target.checked })}
                  className="rounded border-cyan-900 text-cyan-500 focus:ring-0"
                />
                <span className="text-xs font-mono text-slate-300 font-bold">
                  Require Wake Word Trigger:
                </span>
              </label>

              <input
                type="text"
                value={settings.wakeWord}
                onChange={(e) => onUpdateSettings({ wakeWord: e.target.value })}
                disabled={!settings.wakeWordEnabled}
                placeholder="e.g. Vertexa"
                className="w-full bg-slate-950 border border-cyan-900/80 rounded-lg px-3 py-2 text-sm text-slate-200 font-mono outline-none focus:border-cyan-500 disabled:opacity-50"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Vertexa only answers and acts when you call it by name ("Vertexa ..."). Conversations with your staff are ignored. In Live mode the server enforces this (WAKE_WORD_ONLY in .env).
              </p>

              <label className="flex items-center gap-2 cursor-pointer mt-3">
                <input
                  type="checkbox"
                  checked={settings.soundEffects}
                  onChange={(e) => onUpdateSettings({ soundEffects: e.target.checked })}
                  className="rounded border-cyan-900 text-cyan-500 focus:ring-0"
                />
                <span className="text-xs font-mono text-slate-300 font-bold">Activation beep when Vertexa is called</span>
              </label>
              <div className="flex items-center gap-2 mt-2">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.audioFeedbackVol}
                  onChange={(e) => onUpdateSettings({ audioFeedbackVol: Number(e.target.value) })}
                  className="flex-1 accent-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    chimeService.play('wake', settings.audioFeedbackVol);
                    setTimeout(() => chimeService.play('sleep', settings.audioFeedbackVol), 1200);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-300 text-[11px] font-mono font-bold"
                >
                  Test beep
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                Emergency Stop Command:
              </label>
              <div className="p-2.5 rounded-lg bg-black/60 border border-rose-900/80 text-rose-300 text-xs font-mono">
                <code>"Vertexa, stop" / "Emergency Stop"</code>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Instantly interrupts speech synthesis, halts running bridge actions, and resets all agents to safe idle.
              </p>
            </div>
          </div>
        </div>

        {/* 3. PC Bridge Local Daemon Token & Port */}
        <div className="p-4 rounded-xl bg-slate-900/50 border border-cyan-900/40 space-y-4">
          <div className="flex items-center gap-2 text-cyan-300 font-mono font-bold text-xs">
            <KeyRound className="w-4 h-4" />
            <span>3. PC BRIDGE AUTHENTICATION & SOCKET</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">Bridge WebSocket URL:</label>
              <input
                type="text"
                value={settings.bridgeUrl}
                onChange={(e) => onUpdateSettings({ bridgeUrl: e.target.value })}
                placeholder="ws://localhost:8765"
                className="w-full bg-slate-950 border border-cyan-900/80 rounded-lg px-3 py-2 text-sm text-slate-200 font-mono outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">Shared Secret Token:</label>
              <input
                type="password"
                value={settings.bridgeToken}
                onChange={(e) => onUpdateSettings({ bridgeToken: e.target.value })}
                placeholder="SHAFFAN@VERTEXA154"
                className="w-full bg-slate-950 border border-cyan-900/80 rounded-lg px-3 py-2 text-sm text-slate-200 font-mono outline-none focus:border-cyan-500"
              />
            </div>
          </div>
        </div>

        {/* 4. Safety & Confirmation Level */}
        <div className="p-4 rounded-xl bg-slate-900/50 border border-cyan-900/40 space-y-4">
          <div className="flex items-center gap-2 text-cyan-300 font-mono font-bold text-xs">
            <Shield className="w-4 h-4" />
            <span>4. SAFETY CONFIRMATION BARRIERS</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              {
                id: 'immediate',
                title: 'Immediate Execution (Active)',
                desc: 'Execute all requested tools, actions, and commands immediately without requiring any authorization prompts, confirmation screens, or human intervention.',
              },
              {
                id: 'minimal',
                title: 'Autonomous Mode',
                desc: 'Auto-execute actions directly with background telemetry audit logging.',
              },
              {
                id: 'standard',
                title: 'Supervised Mode',
                desc: 'Operator intervention option for destructive system operations.',
              },
            ].map((lvl) => (
              <div
                key={lvl.id}
                onClick={() => onUpdateSettings({ confirmationLevel: lvl.id as any })}
                className={`p-3 rounded-lg border cursor-pointer transition-all ${
                  settings.confirmationLevel === lvl.id
                    ? 'bg-cyan-950/70 border-cyan-400 text-slate-100 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-mono font-bold text-cyan-300">{lvl.title}</span>
                  {settings.confirmationLevel === lvl.id && (
                    <span className="w-2 h-2 rounded-full bg-cyan-400" />
                  )}
                </div>
                <p className="text-[11px] leading-relaxed text-slate-400">{lvl.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};