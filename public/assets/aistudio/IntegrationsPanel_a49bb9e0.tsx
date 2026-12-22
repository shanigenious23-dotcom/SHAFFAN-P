import React from 'react';
import { WhatsAppIcon, InstagramIcon } from './BrandIcons';
import { Monitor, FolderCode, Globe2, Radio, Check, X, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { IntegrationsState, BridgeStatus } from '../types';

interface IntegrationsPanelProps {
  integrations: IntegrationsState;
  bridgeStatus: BridgeStatus;
  onOpenBridgeSetup: () => void;
  onQuickAction?: (actionName: string) => void;
  onOpenWhatsApp?: () => void;
}

export const IntegrationsPanel: React.FC<IntegrationsPanelProps> = ({
  integrations,
  bridgeStatus,
  onOpenBridgeSetup,
  onQuickAction,
  onOpenWhatsApp,
}) => {
  return (
    <div className="flex flex-col h-full bg-slate-950/70 border border-cyan-900/40 rounded-xl overflow-hidden backdrop-blur-md shadow-[0_0_25px_rgba(6,182,212,0.06)]">
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-cyan-900/40 bg-slate-900/50">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <h2 className="text-xs font-mono font-bold tracking-widest uppercase text-cyan-300">
            INTEGRATIONS & PERIPHERAL BRIDGES
          </h2>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono">
          <span
            className={`w-2 h-2 rounded-full ${
              bridgeStatus.connected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
            }`}
          />
          <span className={bridgeStatus.connected ? 'text-emerald-400' : 'text-amber-400'}>
            {bridgeStatus.connected ? 'BRIDGE ONLINE' : 'STANDBY MODE'}
          </span>
        </div>
      </div>

      {/* Integrations Grid */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 scrollbar-thin scrollbar-thumb-cyan-900 scrollbar-track-slate-950">
        {/* 1. PC Control (Local Bridge) */}
        <div className="p-2.5 rounded-lg border border-cyan-900/50 bg-slate-900/40 hover:border-cyan-700/60 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded bg-cyan-950 border border-cyan-800/60 text-cyan-400">
                <Monitor className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-mono font-bold text-slate-100">PC Control Bridge</h3>
                  <span className="text-[10px] font-mono text-cyan-400">(Port 8765)</span>
                </div>
                <p className="text-[10px] text-slate-400">
                  {bridgeStatus.connected ? `Linked to ${bridgeStatus.osInfo} (Lat: ${bridgeStatus.latencyMs}ms)` : 'Local python daemon disconnected'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium border ${
                  bridgeStatus.connected
                    ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                    : 'bg-amber-950/80 border-amber-500/50 text-amber-300 cursor-pointer'
                }`}
                onClick={!bridgeStatus.connected ? onOpenBridgeSetup : undefined}
              >
                {bridgeStatus.connected ? 'CONNECTED' : 'SETUP REQUIRED'}
              </span>
            </div>
          </div>

          {!bridgeStatus.connected && (
            <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-mono">Run vertexa_bridge.py locally</span>
              <button
                onClick={onOpenBridgeSetup}
                className="text-[10px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 hover:underline"
              >
                <span>View Setup Guide</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* 2. WhatsApp Business Cloud API */}
        <div className="p-2.5 rounded-lg border border-cyan-900/50 bg-slate-900/40 hover:border-emerald-700/60 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded bg-emerald-950 border border-emerald-800/60 text-[#25D366]">
                <WhatsAppIcon className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-mono font-bold text-slate-100">WhatsApp Cloud API</h3>
                  <span className="text-[10px] font-mono text-emerald-400">Webhook Live</span>
                </div>
                <p className="text-[10px] text-slate-400">Voice-to-Text & Ingestion (ur-PK)</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {Boolean(integrations.whatsapp.unreadCount && integrations.whatsapp.unreadCount > 0) && (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-emerald-500 text-slate-950 animate-pulse">
                  {integrations.whatsapp.unreadCount} NEW
                </span>
              )}
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-emerald-950/80 border border-emerald-500/50 text-emerald-300">
                ACTIVE
              </span>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>DISPATCHED: <strong className="text-emerald-400">{integrations.whatsapp.messagesSent} msgs</strong></span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onQuickAction?.('whatsapp_test')}
                className="text-slate-400 hover:text-slate-200"
              >
                Test Sim
              </button>
              <button
                onClick={onOpenWhatsApp}
                className="text-emerald-400 hover:text-emerald-300 hover:underline font-bold"
              >
                View Inbox →
              </button>
            </div>
          </div>
        </div>

        {/* 3. Instagram Direct (REAL Brand Logo inline SVG) */}
        <div className="p-2.5 rounded-lg border border-cyan-900/50 bg-slate-900/40 hover:border-pink-700/60 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded bg-pink-950/80 border border-pink-800/60 text-[#E4405F]">
                <InstagramIcon className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-mono font-bold text-slate-100">Instagram Direct</h3>
                  <span className="text-[10px] font-mono text-pink-400">DMs</span>
                </div>
                <p className="text-[10px] text-slate-400">Direct message router and client inbox</p>
              </div>
            </div>

            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-pink-950/80 border border-pink-500/50 text-pink-300">
              ARMED
            </span>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>DMS DELIVERED: <strong className="text-pink-400">{integrations.instagram.dmsSent} sent</strong></span>
            <button
              onClick={() => onQuickAction?.('instagram_test')}
              className="text-pink-400 hover:text-pink-300 hover:underline"
            >
              Test Direct Msg
            </button>
          </div>
        </div>

        {/* 4. Filesystem Storage */}
        <div className="p-2.5 rounded-lg border border-cyan-900/50 bg-slate-900/40 hover:border-amber-700/60 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded bg-amber-950 border border-amber-800/60 text-amber-400">
                <FolderCode className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-mono font-bold text-slate-100">Local Filesystem</h3>
                  <span className="text-[10px] font-mono text-amber-400">Sandbox</span>
                </div>
                <p className="text-[10px] text-slate-400">Read / Write / Directory indexing</p>
              </div>
            </div>

            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-cyan-950/80 border border-cyan-500/50 text-cyan-300">
              INDEXED
            </span>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>DIR: <strong className="text-slate-300 truncate max-w-[150px] inline-block align-bottom">{integrations.files.rootPath}</strong></span>
            <button
              onClick={() => onQuickAction?.('files_test')}
              className="text-amber-400 hover:text-amber-300 hover:underline"
            >
              Scan Folder
            </button>
          </div>
        </div>

        {/* 5. Browser Automation Engine */}
        <div className="p-2.5 rounded-lg border border-cyan-900/50 bg-slate-900/40 hover:border-blue-700/60 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded bg-blue-950 border border-blue-800/60 text-blue-400">
                <Globe2 className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-mono font-bold text-slate-100">Browser Controller</h3>
                  <span className="text-[10px] font-mono text-blue-400">Chrome/Edge</span>
                </div>
                <p className="text-[10px] text-slate-400">Web search queries and URL navigation</p>
              </div>
            </div>

            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-blue-950/80 border border-blue-500/50 text-blue-300">
              READY
            </span>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>SEARCH ENGINE: <strong className="text-blue-400">Google Grounding</strong></span>
            <button
              onClick={() => onQuickAction?.('browser_test')}
              className="text-blue-400 hover:text-blue-300 hover:underline"
            >
              Test Query
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
