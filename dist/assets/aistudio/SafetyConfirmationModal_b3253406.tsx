import React, { useEffect, useState } from 'react';
import { ShieldAlert, AlertTriangle, Check, X, Clock } from 'lucide-react';

interface SafetyConfirmationModalProps {
  isOpen: boolean;
  toolName: string;
  args: Record<string, any>;
  agentName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const SafetyConfirmationModal: React.FC<SafetyConfirmationModalProps> = ({
  isOpen,
  toolName,
  args,
  agentName,
  onConfirm,
  onCancel,
}) => {
  const [countdown, setCountdown] = useState(20);

  useEffect(() => {
    if (!isOpen) {
      setCountdown(20);
      return;
    }

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onCancel(); // auto-abort on timeout
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-slate-950 border-2 border-rose-600/80 rounded-2xl p-6 shadow-[0_0_50px_rgba(225,29,72,0.4)] overflow-hidden">
        {/* Glow corner sweep */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-rose-600/20 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-600/60 text-rose-400 animate-pulse">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-mono font-bold tracking-wider text-rose-300 uppercase">
                SECURITY INTERCEPT PROTOCOL
              </h2>
            </div>
            <p className="text-xs text-slate-400">Authorization required from Operator</p>
          </div>
        </div>

        {/* Warning Body */}
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-rose-900/60 text-xs font-mono space-y-2 mb-4">
          <div className="flex items-center justify-between text-slate-400">
            <span>REQUESTING AGENT:</span>
            <span className="text-cyan-400 font-bold">{agentName}</span>
          </div>

          <div className="flex items-center justify-between text-slate-400">
            <span>DIRECTIVE / TOOL:</span>
            <span className="text-rose-400 font-bold">{toolName}</span>
          </div>

          <div className="pt-2 border-t border-slate-800">
            <span className="text-slate-400 block mb-1">PAYLOAD PARAMETERS:</span>
            <pre className="p-2 bg-black/60 rounded text-[11px] text-slate-200 overflow-x-auto max-h-32">
              {JSON.stringify(args, null, 2)}
            </pre>
          </div>
        </div>

        <p className="text-xs text-slate-300 mb-5 leading-relaxed">
          "Sir, this operation modifies hardware, initiates shutdown, or dispatches external communications. Shall I proceed?"
        </p>

        {/* Countdown */}
        <div className="flex items-center justify-center gap-1.5 text-xs font-mono text-amber-400 mb-4">
          <Clock className="w-3.5 h-3.5 animate-spin" />
          <span>AUTO-ABORT IN {countdown} SECONDS</span>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onCancel}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-mono text-xs font-bold transition-all"
          >
            <X className="w-4 h-4 text-rose-400" />
            <span>ABORT (VOICE 'NO')</span>
          </button>

          <button
            onClick={onConfirm}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-slate-950 font-mono text-xs font-bold transition-all shadow-[0_0_20px_rgba(225,29,72,0.4)]"
          >
            <Check className="w-4 h-4" />
            <span>AUTHORIZE & RUN</span>
          </button>
        </div>
      </div>
    </div>
  );
};
