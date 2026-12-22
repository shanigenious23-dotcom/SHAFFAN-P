import React, { useState, useRef, useEffect } from 'react';
import { TranscriptItem, WhatsAppVoiceStatus } from '../types';
import { Volume2, Send, Mic, MicOff, Sparkles, User, Terminal, Radio, RefreshCw } from 'lucide-react';

interface LiveTranscriptProps {
  items: TranscriptItem[];
  onSendMessage: (text: string) => void;
  onRepeatAudio: (text: string) => void;
  isListening: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  activeInterimText?: string;
  voiceStatus?: WhatsAppVoiceStatus;
}

export const LiveTranscript: React.FC<LiveTranscriptProps> = ({
  items,
  onSendMessage,
  onRepeatAudio,
  isListening,
  isMuted,
  onToggleMute,
  activeInterimText,
  voiceStatus = 'idle',
}) => {
  const [inputText, setInputText] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to bottom on new transcripts
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [items, activeInterimText]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim()) {
      onSendMessage(inputText.trim());
      setInputText('');
    }
  };

  const samplePrompts = [
    'Ahmed ko message kardo ke main late aa raha hoon',
    'Is message ka reply kardo ke theek hai',
    'Sara ko bolo ke kal milte hain',
    'Pichla message dobara parho',
    'Kaun kaun se naye messages hain?',
    'Open Chrome and search latest AI breakthroughs',
  ];

  return (
    <div className="flex flex-col h-full bg-slate-950/70 border border-cyan-900/40 rounded-xl overflow-hidden backdrop-blur-md shadow-[0_0_25px_rgba(6,182,212,0.06)]">
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-cyan-900/40 bg-slate-900/50">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <h2 className="text-xs font-mono font-bold tracking-widest uppercase text-cyan-300">
            NEURAL TRANSCRIPT // BIDIRECTIONAL STREAM
          </h2>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
          <span className="px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-700/60 text-emerald-300 font-bold">
            SPEECH ENGINE: ur-PK (اردو / ROMAN)
          </span>
          <span className="text-slate-500">|</span>
          <span>{items.length} LOGGED</span>
        </div>
      </div>

      {/* Message List */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-cyan-900 scrollbar-track-slate-950"
      >
        {items.length === 0 && !activeInterimText && (
          <div className="flex flex-col items-center justify-center h-full text-center text-slate-500 p-6">
            <Sparkles className="w-8 h-8 text-cyan-500/40 mb-2 animate-pulse" />
            <p className="text-sm font-mono text-cyan-400/80">Vertexa is armed and listening in Urdu/Roman Urdu.</p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              Press the large microphone below or speak: "Ahmed ko message kardo...", "Is message ka reply kardo...", "Pichla message dobara parho".
            </p>
          </div>
        )}

        {items.map((item) => {
          const isVertexa = item.sender === 'vertexa';
          const isUrdu = item.language === 'ur';

          return (
            <div
              key={item.id}
              className={`flex flex-col ${isVertexa ? 'items-start' : 'items-end'}`}
            >
              {/* Sender & Timestamp Header */}
              <div className="flex items-center gap-2 mb-1 text-[11px] font-mono text-slate-400">
                {isVertexa ? (
                  <>
                    <span className="flex items-center gap-1 text-cyan-400 font-bold">
                      <Terminal className="w-3 h-3" />
                      VERTEXA CORE
                    </span>
                    {item.agentAssigned && (
                      <span className="px-1.5 py-0.2 rounded text-[10px] bg-cyan-950/80 border border-cyan-700/50 text-cyan-300 font-semibold">
                        AGENT: {item.agentAssigned}
                      </span>
                    )}
                    {isUrdu && (
                      <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-950/80 border border-emerald-700/50 text-emerald-400 font-bold">
                        URDU (اردو)
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="flex items-center gap-1 text-slate-300 font-bold">
                      <User className="w-3 h-3 text-slate-400" />
                      OPERATOR
                    </span>
                  </>
                )}
                <span className="text-[10px] text-slate-500">{item.timestamp}</span>
              </div>

              {/* Message Bubble */}
              <div
                className={`max-w-[88%] rounded-xl px-4 py-2.5 text-sm transition-all shadow-sm ${
                  isVertexa
                    ? 'bg-slate-900/90 border border-cyan-800/40 text-slate-100 shadow-[0_0_15px_rgba(6,182,212,0.05)]'
                    : 'bg-cyan-950/40 border border-cyan-600/30 text-cyan-100 text-right'
                }`}
              >
                {/* Urdu Nastaliq Typography with RTL direction if Urdu */}
                <div
                  className={
                    isUrdu
                      ? 'font-urdu text-right text-base leading-relaxed text-emerald-300'
                      : 'leading-relaxed'
                  }
                  dir={isUrdu ? 'rtl' : 'ltr'}
                >
                  {item.text}
                </div>

                {/* Tool calls attached */}
                {item.toolsCalled && item.toolsCalled.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-cyan-900/40 flex flex-wrap gap-1.5">
                    {item.toolsCalled.map((tool, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/90 text-cyan-300 border border-cyan-800/60"
                      >
                        <span className="w-1 h-1 rounded-full bg-cyan-400" />
                        tool: {tool}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons (Repeat Audio) */}
              {isVertexa && (
                <div className="flex items-center gap-2 mt-1 ml-1">
                  <button
                    onClick={() => onRepeatAudio(item.text)}
                    className="flex items-center gap-1 text-[10px] font-mono text-cyan-400/80 hover:text-cyan-300 transition-colors py-0.5 px-1.5 rounded hover:bg-cyan-950/40"
                    title="Repeat voice reply"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>Repeat Voice</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {/* Interim Live Speech recognition */}
        {activeInterimText && (
          <div className="flex flex-col items-end animate-pulse">
            <div className="text-[11px] font-mono text-emerald-400 mb-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              <span>LIVE SPEECH CAPTURE (ur-PK)...</span>
            </div>
            <div className="max-w-[85%] rounded-xl px-4 py-2 text-sm bg-emerald-950/30 border border-emerald-500/50 text-emerald-200 italic shadow-[0_0_15px_rgba(16,185,129,0.2)]">
              "{activeInterimText}"
            </div>
          </div>
        )}
      </div>

      {/* LARGE PROMINENT MIC BUTTON & STATUS CONTROLLER (TECHNICAL REQUIREMENT) */}
      <div className="p-3 bg-slate-900/80 border-t border-cyan-900/40 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Large Mic Button */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={onToggleMute}
            className={`relative flex items-center justify-center w-14 h-14 rounded-2xl border-2 transition-all cursor-pointer shadow-lg flex-shrink-0 ${
              isMuted
                ? 'bg-rose-950/60 border-rose-600 text-rose-300 hover:bg-rose-900/60 shadow-[0_0_20px_rgba(225,29,72,0.3)]'
                : voiceStatus === 'listening' || isListening
                ? 'bg-gradient-to-tr from-emerald-600 to-teal-500 border-emerald-400 text-slate-950 shadow-[0_0_25px_rgba(16,185,129,0.6)] animate-pulse'
                : 'bg-cyan-950/90 border-cyan-400 text-cyan-300 hover:bg-cyan-900/80 shadow-[0_0_20px_rgba(6,182,212,0.4)]'
            }`}
            title={isMuted ? 'Click to Activate Microphone' : 'Click to Mute Microphone'}
          >
            {isMuted ? (
              <MicOff className="w-6 h-6 text-rose-300" />
            ) : (
              <Mic className="w-7 h-7 animate-pulse" />
            )}

            {!isMuted && isListening && (
              <span className="absolute -inset-1 rounded-2xl border-2 border-emerald-400/50 animate-ping pointer-events-none" />
            )}
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-xs uppercase tracking-wider text-slate-200">
                {isMuted
                  ? 'MICROPHONE MUTED'
                  : voiceStatus === 'listening' || isListening
                  ? 'LISTENING // ur-PK ACTIVE'
                  : voiceStatus === 'speaking'
                  ? 'SPEAKING ALOUD (TTS)'
                  : voiceStatus === 'sending'
                  ? 'TRANSMITTING VIA CLOUD API'
                  : 'STANDBY LISTENING'}
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  isMuted ? 'bg-rose-500' : isListening ? 'bg-emerald-400 animate-ping' : 'bg-cyan-400'
                }`}
              />
            </div>
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">
              {isMuted
                ? 'Click mic to speak voice commands in Urdu or Roman Urdu.'
                : 'Speak commands in Urdu/Roman Urdu (speech recognition: ur-PK).'}
            </p>
          </div>
        </div>

        {/* Live Status Badge */}
        <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400">
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-cyan-900 text-cyan-300 font-semibold">
            STATUS: {isMuted ? 'MUTED' : isListening ? 'LISTENING' : 'READY'}
          </span>
        </div>
      </div>

      {/* Suggested Quick Prompts */}
      <div className="px-3 py-1.5 bg-slate-900/40 border-t border-cyan-950/60 overflow-x-auto whitespace-nowrap scrollbar-none flex items-center gap-2">
        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex-shrink-0">
          QUICK DIRECTIVES:
        </span>
        {samplePrompts.map((prompt, i) => (
          <button
            key={i}
            onClick={() => onSendMessage(prompt)}
            className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cyan-950/40 hover:bg-cyan-900/60 text-cyan-300/80 hover:text-cyan-200 border border-cyan-900/50 hover:border-cyan-600 transition-all flex-shrink-0"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Bottom Text Input Console */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 p-3 bg-slate-950/90 border-t border-cyan-900/40"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type or speak directive (e.g. 'Ahmed ko message kardo ke main late aa raha hoon')..."
          className="flex-1 bg-slate-900/80 border border-cyan-900/60 focus:border-cyan-500 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 font-mono outline-none transition-colors"
        />

        <button
          type="submit"
          disabled={!inputText.trim()}
          className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-slate-950 font-bold font-mono text-xs uppercase tracking-wider disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] flex items-center gap-1.5 cursor-pointer"
        >
          <span>Transmit</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
