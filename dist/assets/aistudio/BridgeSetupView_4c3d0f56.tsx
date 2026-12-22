import React, { useState } from 'react';
import { VERTEXA_BRIDGE_PY, REQUIREMENTS_TXT } from '../data/bridgeSource';
import { BridgeStatus } from '../types';
import { Copy, Check, Terminal, Play, Shield, RefreshCw, Download, ArrowLeft } from 'lucide-react';

interface BridgeSetupViewProps {
  bridgeStatus: BridgeStatus;
  onTestConnection: () => void;
  onBackToHud: () => void;
}

export const BridgeSetupView: React.FC<BridgeSetupViewProps> = ({
  bridgeStatus,
  onTestConnection,
  onBackToHud,
}) => {
  const [copiedPython, setCopiedPython] = useState(false);
  const [copiedReqs, setCopiedReqs] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [activeTab, setActiveTab] = useState<'script' | 'requirements' | 'guide'>('guide');

  const copyToClipboard = (text: string, type: 'python' | 'reqs' | 'cmd') => {
    navigator.clipboard.writeText(text);
    if (type === 'python') {
      setCopiedPython(true);
      setTimeout(() => setCopiedPython(false), 2000);
    } else if (type === 'reqs') {
      setCopiedReqs(true);
      setTimeout(() => setCopiedReqs(false), 2000);
    } else if (type === 'cmd') {
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    }
  };

  const downloadFile = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/80 border border-cyan-900/40 rounded-xl overflow-hidden backdrop-blur-md p-6 max-w-5xl mx-auto w-full">
      {/* Top Navigation */}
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
              <Terminal className="w-5 h-5 text-cyan-400" />
              <span>VERTEXA LOCAL PC BRIDGE // DEPLOYMENT</span>
            </h1>
            <p className="text-xs text-slate-400">
              Host daemon providing native keyboard, mouse, screen perception, and filesystem control.
            </p>
          </div>
        </div>

        {/* Live Bridge Ping Status */}
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono text-xs ${
              bridgeStatus.connected
                ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                : 'bg-amber-950/80 border-amber-500/60 text-amber-300'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                bridgeStatus.connected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span>{bridgeStatus.connected ? `LINKED (${bridgeStatus.latencyMs}ms)` : 'DISCONNECTED'}</span>
          </div>

          <button
            onClick={onTestConnection}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-300 text-xs font-mono font-bold transition-all shadow-[0_0_10px_rgba(6,182,212,0.2)]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Test Connection</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 my-4 border-b border-cyan-950">
        <button
          onClick={() => setActiveTab('guide')}
          className={`px-4 py-2 text-xs font-mono font-bold tracking-wider uppercase border-b-2 transition-all ${
            activeTab === 'guide'
              ? 'border-cyan-400 text-cyan-300 bg-cyan-950/30'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          1. Quickstart Guide (Windows / Mac)
        </button>
        <button
          onClick={() => setActiveTab('script')}
          className={`px-4 py-2 text-xs font-mono font-bold tracking-wider uppercase border-b-2 transition-all ${
            activeTab === 'script'
              ? 'border-cyan-400 text-cyan-300 bg-cyan-950/30'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          2. Python Script (vertexa_bridge.py)
        </button>
        <button
          onClick={() => setActiveTab('requirements')}
          className={`px-4 py-2 text-xs font-mono font-bold tracking-wider uppercase border-b-2 transition-all ${
            activeTab === 'requirements'
              ? 'border-cyan-400 text-cyan-300 bg-cyan-950/30'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          3. requirements.txt
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto space-y-4 text-xs font-mono text-slate-300 scrollbar-thin scrollbar-thumb-cyan-900 scrollbar-track-slate-950 pr-2">
        {activeTab === 'guide' && (
          <div className="space-y-6">
            {/* Step 1 */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-cyan-900/50 space-y-2">
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
                <span className="w-5 h-5 rounded-full bg-cyan-950 border border-cyan-700 flex items-center justify-center text-xs">
                  1
                </span>
                <span>Install Dependencies in Terminal / PowerShell</span>
              </div>
              <p className="text-slate-400">
                Ensure Python 3.9+ is installed on your Windows PC. Open PowerShell or Command Prompt and run:
              </p>
              <div className="relative p-3 rounded-lg bg-black/80 border border-cyan-900/80 text-emerald-400 flex items-center justify-between">
                <code>pip install websockets pyautogui psutil Pillow pywin32 requests</code>
                <button
                  onClick={() =>
                    copyToClipboard('pip install websockets pyautogui psutil Pillow pywin32 requests', 'cmd')
                  }
                  className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-cyan-300 flex items-center gap-1 text-[11px]"
                >
                  {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCmd ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Step 2 */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-cyan-900/50 space-y-2">
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
                <span className="w-5 h-5 rounded-full bg-cyan-950 border border-cyan-700 flex items-center justify-center text-xs">
                  2
                </span>
                <span>Download or Save vertexa_bridge.py</span>
              </div>
              <p className="text-slate-400">
                Save the python script anywhere on your PC (e.g. C:\vertexa\vertexa_bridge.py) or download it directly:
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => downloadFile(VERTEXA_BRIDGE_PY, 'vertexa_bridge.py')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold"
                >
                  <Download className="w-4 h-4" />
                  <span>Download vertexa_bridge.py</span>
                </button>
                <button
                  onClick={() => downloadFile(REQUIREMENTS_TXT, 'requirements.txt')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-cyan-800 text-cyan-300 font-bold"
                >
                  <Download className="w-4 h-4" />
                  <span>Download requirements.txt</span>
                </button>
              </div>
            </div>

            {/* Step 3 */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-cyan-900/50 space-y-2">
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
                <span className="w-5 h-5 rounded-full bg-cyan-950 border border-cyan-700 flex items-center justify-center text-xs">
                  3
                </span>
                <span>Start the Local Bridge Daemon</span>
              </div>
              <p className="text-slate-400">Run the bridge using your configured secret token:</p>
              <div className="p-3 rounded-lg bg-black/80 border border-cyan-900/80 text-emerald-400">
                <code>python vertexa_bridge.py --token SHAFFAN@VERTEXA154 --port 8765</code>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Once started, the status badge in this HUD will immediately turn green (LINKED). All voice and PC
                actions will execute instantly on your machine.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'script' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-mono">Full source code for vertexa_bridge.py:</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyToClipboard(VERTEXA_BRIDGE_PY, 'python')}
                  className="px-3 py-1 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-300 flex items-center gap-1.5"
                >
                  {copiedPython ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPython ? 'Copied to Clipboard' : 'Copy Full Python File'}</span>
                </button>
                <button
                  onClick={() => downloadFile(VERTEXA_BRIDGE_PY, 'vertexa_bridge.py')}
                  className="px-3 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .py</span>
                </button>
              </div>
            </div>
            <pre className="p-4 rounded-xl bg-black/90 border border-cyan-900/60 text-emerald-400 text-[11px] overflow-x-auto max-h-[500px] leading-relaxed scrollbar-thin scrollbar-thumb-cyan-900">
              {VERTEXA_BRIDGE_PY}
            </pre>
          </div>
        )}

        {activeTab === 'requirements' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-mono">Python pip package dependencies:</span>
              <button
                onClick={() => copyToClipboard(REQUIREMENTS_TXT, 'reqs')}
                className="px-3 py-1 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-300 flex items-center gap-1.5"
              >
                {copiedReqs ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedReqs ? 'Copied' : 'Copy requirements.txt'}</span>
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-black/90 border border-cyan-900/60 text-emerald-400 text-xs overflow-x-auto">
              {REQUIREMENTS_TXT}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};