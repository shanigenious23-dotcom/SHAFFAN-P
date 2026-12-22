import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlignCenter,
  AlignLeft,
  ArrowLeft,
  ArrowRight,
  Bold,
  CheckCircle2,
  Code,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Folder,
  FolderArchive,
  Globe,
  HardDrive,
  Home,
  Italic,
  Lock,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  Minus,
  Monitor,
  Play,
  Plus,
  RotateCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Sun,
  Terminal as TerminalIcon,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import {
  ActivityEntry,
  AgentId,
  AgentInfo,
  BrowserPageMode,
  BrowserSearchSource,
  BrowserVideoResult,
  DemoQuota,
  DemoToolCall,
  LinuxAppId,
  TranscriptEntry,
  VertexaCommandResponse,
  VirtualFile,
  WhatsAppMessageItem,
} from '../types';
import { buildWhatsAppLink } from '../data/portfolioData';
import { OrbVisualizer } from './OrbVisualizer';

const INITIAL_AGENTS: AgentInfo[] = [
  {
    id: 'Aegis',
    codeName: 'Aegis-01',
    role: 'PC & OS Operations',
    specialization: 'Runs Linux shell commands, opens apps, writes notes, tunes system controls.',
    status: 'idle',
    currentTask: null,
    tasksCompleted: 0,
    accentHex: '#22d3ee',
  },
  {
    id: 'Hermes',
    codeName: 'Hermes-02',
    role: 'Communications',
    specialization: 'Dispatches simulated WhatsApp & Instagram messages hands-free.',
    status: 'idle',
    currentTask: null,
    tasksCompleted: 0,
    accentHex: '#10b981',
  },
  {
    id: 'Argus',
    codeName: 'Argus-03',
    role: 'Screen Inspector',
    specialization: 'Analyzes open Linux windows, files, and active UI workspace state.',
    status: 'idle',
    currentTask: null,
    tasksCompleted: 0,
    accentHex: '#a78bfa',
  },
  {
    id: 'Chronos',
    codeName: 'Chronos-04',
    role: 'Filesystem Guardian',
    specialization: 'Creates, reads, organizes, and protects files in /home/visitor.',
    status: 'idle',
    currentTask: null,
    tasksCompleted: 0,
    accentHex: '#f59e0b',
  },
  {
    id: 'Nexus',
    codeName: 'Nexus-05',
    role: 'Web & Intelligence',
    specialization: 'Opens URLs and web lookups inside the virtual Chromium browser.',
    status: 'idle',
    currentTask: null,
    tasksCompleted: 0,
    accentHex: '#60a5fa',
  },
];

const INITIAL_FILES: VirtualFile[] = [
  {
    path: '/home/visitor/Desktop',
    name: 'Desktop',
    type: 'dir',
    size: 4096,
    updatedAt: 'Today 10:00',
  },
  {
    path: '/home/visitor/Documents',
    name: 'Documents',
    type: 'dir',
    size: 4096,
    updatedAt: 'Today 10:00',
  },
  {
    path: '/home/visitor/Projects',
    name: 'Projects',
    type: 'dir',
    size: 4096,
    updatedAt: 'Today 10:00',
  },
  {
    path: '/home/visitor/Desktop/README.txt',
    name: 'README.txt',
    type: 'file',
    content:
      'VERTEXA Virtual Linux Sandbox (Ubuntu 24.04 LTS)\nCreated by Muhammad Shaffan Masud.\n\nTry telling VERTEXA:\n- "Terminal kholo aur neofetch chalao"\n- "Notes mein Toyota dealership summary likho"\n- "Ahmed ko WhatsApp bhejo meeting 5 PM hai"\n',
    size: 248,
    updatedAt: 'Today 10:00',
  },
  {
    path: '/home/visitor/Documents/toyota_automation.md',
    name: 'toyota_automation.md',
    type: 'file',
    content:
      '# Toyota Faisalabad Motors Automation\n- Internal dealership tracking dashboard\n- Automated customer enquiry routing\n- Al-Bashir Group sales reporting pipeline\n',
    size: 164,
    updatedAt: 'Today 10:02',
  },
  {
    path: '/home/visitor/Projects/vertexa_specs.json',
    name: 'vertexa_specs.json',
    type: 'file',
    content: JSON.stringify(
      {
        name: 'VERTEXA Multi-Agent OS',
        creator: 'Muhammad Shaffan Masud',
        agents: ['Aegis', 'Hermes', 'Argus', 'Chronos', 'Nexus'],
        oneTimePKR: 90000,
        annualPKR: 40000,
        oneTimeUSD: 320,
        annualUSD: 145,
        firstYearDiscount: 'First Year Annual Fee FREE (40,000 PKR / $145 USD waived)',
        contactNumber: '+92 300 0115663',
        bridgeProtocol: 'ws://localhost:8765',
      },
      null,
      2
    ),
    size: 235,
    updatedAt: 'Today 10:05',
  },
];

const INITIAL_MESSAGES: WhatsAppMessageItem[] = [
  {
    id: 'm1',
    contact: 'Ahmed (Toyota Ops)',
    direction: 'in',
    text: 'Assalam-o-Alaikum Shaffan, dealership survey report ready ho gai?',
    time: '10:12',
  },
  {
    id: 'm2',
    contact: 'Ali Kamran',
    direction: 'in',
    text: 'Storefront speed is super fast after the update!',
    time: '09:48',
  },
  {
    id: 'm3',
    contact: 'Client Support',
    direction: 'in',
    text: 'Customer asking about 24/7 Instagram + WhatsApp automation pricing.',
    time: '09:15',
  },
];

const QUICK_DEMO_PROMPTS = [
  'Coffee shop ki website ka HTML code likho',
  'Is website code ko Chrome browser mein run kar ke dikhao',
  'YouTube par Toyota Fortuner review search karo',
  'MS Word mein Toyota Motors AI report likho',
  'Ahmed ko WhatsApp bhejo ke report 5 PM par ready hogi',
];

function looksLikeHtmlCode(value: string): boolean {
  const s = value.trim();
  return /<!doctype\s+html|<html[\s>]|<body[\s>]|<div[\s>]|<section[\s>]|<style[\s>]/i.test(s);
}

const OsAppIcon: React.FC<{ id: LinuxAppId; size?: 'sm' | 'md' | 'lg' }> = ({
  id,
  size = 'md',
}) => {
  const dim =
    size === 'lg' ? 'h-9 w-9' : size === 'sm' ? 'h-4 w-4' : 'h-6 w-6';
  switch (id) {
    case 'word':
      return (
        <span
          className={`${dim} relative inline-flex shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#2B7CD3] to-[#185ABD] text-white shadow-sm ring-1 ring-white/20`}
        >
          <span className="font-display text-[11px] font-extrabold leading-none tracking-tight">
            W
          </span>
        </span>
      );
    case 'notes':
      return (
        <span
          className={`${dim} relative inline-flex shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-sky-300 to-cyan-500 text-slate-950 shadow-sm ring-1 ring-white/25`}
        >
          <FileText className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} />
        </span>
      );
    case 'whatsapp':
      return (
        <span
          className={`${dim} relative inline-flex shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#25D366] to-[#128C7E] text-white shadow-sm ring-1 ring-white/20`}
        >
          <MessageSquare className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} />
        </span>
      );
    case 'files':
      return (
        <span
          className={`${dim} relative inline-flex shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-sm ring-1 ring-white/25`}
        >
          <Folder className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} />
        </span>
      );
    case 'terminal':
      return (
        <span
          className={`${dim} relative inline-flex shrink-0 items-center justify-center rounded-md bg-[#111827] text-cyan-300 shadow-sm ring-1 ring-cyan-400/35`}
        >
          <TerminalIcon className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} />
        </span>
      );
    case 'browser':
      return (
        <span
          className={`${dim} relative inline-flex shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-sky-400 via-blue-500 to-emerald-400 text-white shadow-sm ring-1 ring-white/25`}
        >
          <Globe className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} />
        </span>
      );
    case 'monitor':
    default:
      return (
        <span
          className={`${dim} relative inline-flex shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-slate-600 to-slate-800 text-cyan-300 shadow-sm ring-1 ring-white/20`}
        >
          <Activity className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} />
        </span>
      );
  }
};

function getOrCreateDemoSession(): string {
  try {
    const existing = localStorage.getItem('vertexa_demo_session');
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const generated = `vx_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    localStorage.setItem('vertexa_demo_session', generated);
    return generated;
  } catch {
    return 'vx_fallback_session';
  }
}

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function playFeedbackChime(ok = true, existingCtx?: AudioContext | null) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = existingCtx || (AudioCtx ? new AudioCtx() : null);
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(ok ? 587.33 : 240, ctx.currentTime);
    if (ok) osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.11);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  } catch {
    // Ignore audio context restriction
  }
}

function normalizeLinuxPath(rawPath: string): string {
  const cleaned = rawPath.trim().replace(/^~/, '/home/visitor');
  if (!cleaned) return '/home/visitor';
  if (cleaned.startsWith('/home/visitor')) return cleaned.replace(/\/+$/, '') || '/home/visitor';
  if (cleaned.startsWith('/')) return `/home/visitor${cleaned}`.replace(/\/+$/, '');
  return `/home/visitor/${cleaned}`.replace(/\/+$/, '');
}

function downsampleTo16kInt16Base64(
  input: Float32Array,
  sourceRate: number
): { base64: string; rms: number } {
  let sumSq = 0;
  for (let i = 0; i < input.length; i++) {
    sumSq += input[i] * input[i];
  }
  const rms = Math.sqrt(sumSq / Math.max(1, input.length));

  const targetRate = 16000;
  let resampled: Float32Array;
  if (sourceRate === targetRate) {
    resampled = input;
  } else {
    const ratio = sourceRate / targetRate;
    const outLen = Math.max(1, Math.floor(input.length / ratio));
    resampled = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const srcIdx = i * ratio;
      const idx0 = Math.floor(srcIdx);
      const idx1 = Math.min(input.length - 1, idx0 + 1);
      const frac = srcIdx - idx0;
      resampled[i] = input[idx0] * (1 - frac) + input[idx1] * frac;
    }
  }

  const pcm16 = new Int16Array(resampled.length);
  for (let i = 0; i < resampled.length; i++) {
    const s = Math.max(-1, Math.min(1, resampled[i]));
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }

  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return { base64: btoa(binary), rms };
}

export const VertexaLinuxDemo: React.FC = () => {
  const [modeTab, setModeTab] = useState<'linux-vm' | 'local-bridge'>('linux-vm');

  // Virtual PC OS state
  const [openApps, setOpenApps] = useState<LinuxAppId[]>(['word', 'whatsapp', 'notes']);
  const [activeApp, setActiveApp] = useState<LinuxAppId | null>('word');
  const [isWindowMaximized, setIsWindowMaximized] = useState(false);
  const [isMobileFullscreen, setIsMobileFullscreen] = useState(false);
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [taskbarSearch, setTaskbarSearch] = useState('');
  const [trayClock, setTrayClock] = useState(() => new Date());
  const [files, setFiles] = useState<VirtualFile[]>(INITIAL_FILES);
  const [selectedFile, setSelectedFile] = useState<VirtualFile | null>(INITIAL_FILES[3]);
  const [terminalLines, setTerminalLines] = useState<string[]>([
    'VERTEXA Desktop Shell · shaffan-os@vertexa-vm',
    'Type `help` or ask VERTEXA to run commands, write website code, MS Word, Notepad, or WhatsApp.',
    '',
  ]);
  const [terminalInput, setTerminalInput] = useState('');
  const [noteTitle, setNoteTitle] = useState('vertexa_session_notes.txt');
  const [noteContent, setNoteContent] = useState(
    'VERTEXA Notepad\n---------------\nReady for quick notes, website HTML code, checklists, or AI voice dictation.'
  );
  const [wordTitle, setWordTitle] = useState('I am VERTEXA.docx');
  const [wordContent, setWordContent] = useState(
    'VERTEXA Executive Workspace\n\nWelcome to the Virtual Desktop Sandbox built by Muhammad Shaffan Masud.\nAsk VERTEXA via Live Mic to draft business reports, Toyota dealership summaries, or client letters right inside Microsoft Word, write & run website code in Chrome, jot quick memos in Notepad, or dispatch WhatsApp updates.'
  );
  const [wordBold, setWordBold] = useState(false);
  const [wordItalic, setWordItalic] = useState(false);
  const [wordAlign, setWordAlign] = useState<'left' | 'center'>('left');
  const [whatsappMessages, setWhatsappMessages] = useState<WhatsAppMessageItem[]>(INITIAL_MESSAGES);
  const [activeContact, setActiveContact] = useState('Ahmed (Toyota Ops)');
  const [waDraft, setWaDraft] = useState('');
  const [browserUrl, setBrowserUrl] = useState('https://www.youtube.com');
  const [browserSummary, setBrowserSummary] = useState(
    'Virtual Google Chrome ready — search YouTube videos, browse Google, inspect webpages, or run generated website HTML live.'
  );
  const [browserMode, setBrowserMode] = useState<BrowserPageMode>('newtab');
  const [browserQuery, setBrowserQuery] = useState('');
  const [browserOmnibox, setBrowserOmnibox] = useState('chrome://newtab');
  const [browserLoading, setBrowserLoading] = useState(false);
  const [browserError, setBrowserError] = useState<string | null>(null);
  const [ytVideos, setYtVideos] = useState<BrowserVideoResult[]>([]);
  const [activeYtVideo, setActiveYtVideo] = useState<BrowserVideoResult | null>(null);
  const [ytSearchInput, setYtSearchInput] = useState('');
  const [googleSources, setGoogleSources] = useState<BrowserSearchSource[]>([]);
  const [latestCodeTitle, setLatestCodeTitle] = useState('website.html');
  const [latestCodeHtml, setLatestCodeHtml] = useState('');
  const [previewTab, setPreviewTab] = useState<'render' | 'code'>('render');
  const [browserHistory, setBrowserHistory] = useState<
    Array<{ mode: BrowserPageMode; query: string; url: string }>
  >([{ mode: 'newtab', query: '', url: 'chrome://newtab' }]);
  const [browserHistoryIdx, setBrowserHistoryIdx] = useState(0);
  const [quickTrayOpen, setQuickTrayOpen] = useState(false);
  const [volume, setVolume] = useState(75);
  const [brightness, setBrightness] = useState(96);

  // VERTEXA Orchestrator state
  const [agents, setAgents] = useState<AgentInfo[]>(INITIAL_AGENTS);
  const [orbStatus, setOrbStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking' | 'executing'>('idle');
  const [activeAgentName, setActiveAgentName] = useState<string | undefined>(undefined);
  const [commandInput, setCommandInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [orbVolume, setOrbVolume] = useState(0.08);
  const [voiceLang, setVoiceLang] = useState<'ur-PK' | 'en-US'>('ur-PK');
  const [consoleTab, setConsoleTab] = useState<'transcript' | 'activity'>('transcript');
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([
    {
      id: 't0',
      sender: 'vertexa',
      agent: 'Aegis',
      text: 'Assalam-o-Alaikum! Main VERTEXA hoon — aap ka AI assistant. Koi bhi command bolein, type karein, ya website code likhwakar Chrome mein run karwayein — bina sign-in ke 10 free AI demo runs available hain.',
      timestamp: nowTime(),
    },
  ]);
  const [activityLog, setActivityLog] = useState<ActivityEntry[]>([
    {
      id: 'a0',
      agent: 'Aegis',
      action: 'VM_BOOT',
      detail: 'Virtual Linux Desktop initialized (shaffan-os@vertexa-vm)',
      status: 'ok',
      timestamp: nowTime(),
    },
  ]);

  const [quota, setQuota] = useState<DemoQuota>({
    used: 0,
    remaining: 10,
    max: 10,
    limitReached: false,
    resetWindowMinutes: 0,
  });
  const [latestReply, setLatestReply] = useState<{
    agent: AgentId;
    text: string;
    audioBase64?: string | null;
  } | null>({
    agent: 'Aegis',
    text: 'Assalam-o-Alaikum! Main VERTEXA hoon. Koi bhi command bolein, type karein, ya 1-click prompt dabayein — main turant execute karta hoon.',
    audioBase64: null,
  });
  const [apiError, setApiError] = useState<string | null>(null);
  const [voiceTapPrompt, setVoiceTapPrompt] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [isLiveConnecting, setIsLiveConnecting] = useState(false);
  const [liveSessionActive, setLiveSessionActive] = useState(false);
  const [liveInputPreview, setLiveInputPreview] = useState('');
  const [liveOutputPreview, setLiveOutputPreview] = useState('');

  // Optional Local Bridge tester state
  const [bridgeUrl, setBridgeUrl] = useState('ws://localhost:8765');
  const [bridgeToken, setBridgeToken] = useState('SHAFFAN@VERTEXA154');
  const [bridgeStatus, setBridgeStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [bridgeFeedback, setBridgeFeedback] = useState<string>(
    'Browser cannot control your OS directly without the Full License Python Bridge running locally.'
  );

  const sessionId = useMemo(() => getOrCreateDemoSession(), []);
  const terminalScrollRef = useRef<HTMLDivElement | null>(null);
  const transcriptScrollRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<unknown>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const micRafRef = useRef<number | null>(null);
  const sharedAudioCtxRef = useRef<AudioContext | null>(null);
  const currentSourceRef = useRef<AudioBufferSourceNode | HTMLAudioElement | null>(null);
  const currentBlobUrlRef = useRef<string | null>(null);
  const volumeRafRef = useRef<number | null>(null);

  // Live Duplex Voice refs
  const liveWsRef = useRef<WebSocket | null>(null);
  const liveInputCtxRef = useRef<AudioContext | null>(null);
  const liveOutputCtxRef = useRef<AudioContext | null>(null);
  const liveProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const liveMicStreamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeLiveAudioNodesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const hasGreetedInSessionRef = useRef<boolean>(false);
  const voiceEnabledRef = useRef<boolean>(true);
  const liveInputBufRef = useRef<string>('');
  const liveOutputBufRef = useRef<string>('');
  const applyToolCallRef = useRef<(tc: DemoToolCall) => void>(() => {});
  const toggleVoiceCaptureRef = useRef<() => void>(() => {});
  const browserNavSeqRef = useRef<number>(0);

  useEffect(() => {
    if (!isMobileFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileFullscreen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 640) setIsMobileFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [isMobileFullscreen]);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  useEffect(() => {
    const el = terminalScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [terminalLines]);

  useEffect(() => {
    const el = transcriptScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [transcript]);

  useEffect(() => {
    const onLaunchLiveMic = () => {
      if (!liveSessionActive && !isLiveConnecting) {
        toggleVoiceCaptureRef.current();
      }
    };
    window.addEventListener('vertexa:launch-live-mic', onLaunchLiveMic);
    return () => window.removeEventListener('vertexa:launch-live-mic', onLaunchLiveMic);
  }, [liveSessionActive, isLiveConnecting]);

  useEffect(() => {
    const id = setInterval(() => setTrayClock(new Date()), 20000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (liveWsRef.current && liveWsRef.current.readyState === WebSocket.OPEN) {
      liveWsRef.current.send(
        JSON.stringify({
          type: 'desktop_state',
          state: {
            openApps,
            activeApp,
            volume,
            brightness,
            noteTitle,
            noteContent,
            wordTitle,
            wordContent,
            latestCodeTitle,
            latestCodeHtml,
            files: files.map((f) => f.path),
            browserUrl,
          },
        })
      );
    }
  }, [
    openApps,
    activeApp,
    volume,
    brightness,
    noteTitle,
    noteContent,
    wordTitle,
    wordContent,
    latestCodeTitle,
    latestCodeHtml,
    files,
    browserUrl,
  ]);

  useEffect(() => {
    fetch('/api/vertexa-demo/quota', {
      headers: { 'x-demo-session': sessionId },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.quota) setQuota(data.quota);
      })
      .catch(() => {
        // Keep initial default quota until first command
      });
  }, [sessionId]);

  useEffect(() => {
    return () => {
      if (volumeRafRef.current) cancelAnimationFrame(volumeRafRef.current);
      if (micRafRef.current) cancelAnimationFrame(micRafRef.current);
      if (currentBlobUrlRef.current) {
        URL.revokeObjectURL(currentBlobUrlRef.current);
        currentBlobUrlRef.current = null;
      }
      activeLiveAudioNodesRef.current.forEach((node) => {
        try {
          node.stop();
        } catch {
          // ignore
        }
      });
      activeLiveAudioNodesRef.current.clear();
      if (liveProcessorRef.current) {
        try {
          liveProcessorRef.current.disconnect();
        } catch {
          // ignore
        }
      }
      if (liveMicStreamRef.current) {
        liveMicStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (liveWsRef.current) {
        try {
          liveWsRef.current.close();
        } catch {
          // ignore
        }
      }
      if (liveInputCtxRef.current) {
        void liveInputCtxRef.current.close().catch(() => {});
      }
      if (liveOutputCtxRef.current) {
        void liveOutputCtxRef.current.close().catch(() => {});
      }
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // ignore
      }
    };
  }, [sessionId]);

  const unlockAudioContext = (): AudioContext | null => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!sharedAudioCtxRef.current) {
        sharedAudioCtxRef.current = new AudioCtx();
      }
      const ctx = sharedAudioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      // Play a 1-sample silent buffer synchronously to permanently unlock audio in iframes/Safari
      try {
        const silentBuf = ctx.createBuffer(1, 1, 22050);
        const silentSrc = ctx.createBufferSource();
        silentSrc.buffer = silentBuf;
        silentSrc.connect(ctx.destination);
        silentSrc.start(0);
      } catch {
        // ignore
      }
      return ctx;
    } catch {
      return null;
    }
  };

  const stopAllSpeech = () => {
    if (volumeRafRef.current) {
      cancelAnimationFrame(volumeRafRef.current);
      volumeRafRef.current = null;
    }
    setOrbVolume(0.08);
    setVoiceTapPrompt(false);

    if (currentSourceRef.current) {
      try {
        if ('stop' in currentSourceRef.current) {
          currentSourceRef.current.stop();
        } else if ('pause' in currentSourceRef.current) {
          currentSourceRef.current.pause();
        }
      } catch {
        // ignore
      }
      currentSourceRef.current = null;
    }

    if (currentBlobUrlRef.current) {
      URL.revokeObjectURL(currentBlobUrlRef.current);
      currentBlobUrlRef.current = null;
    }

    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  };

  const speakBrowserFallback = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setOrbStatus('idle');
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      setOrbVolume(0.08);
      setOrbStatus('idle');
    };
    const safetyTimer = setTimeout(finish, 7000);
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const maleNameRegex =
        /\b(male|david|mark|daniel|george|ravi|prabhat|madhur|asad|uzair|salman|arjun|alex|ryan|guy|christopher|eric|andrew|brian|steffan)\b/i;
      const femaleNameRegex =
        /\b(female|zira|heera|kalpana|swara|uzma|samantha|victoria|karen|hazel|susan|aria|jenny|sonia|libby|natasha|neerja)\b/i;
      const nonFemaleVoices = voices.filter((v) => !femaleNameRegex.test(v.name));
      const preferredVoice =
        nonFemaleVoices.find(
          (v) =>
            (v.lang.toLowerCase().startsWith('ur') || v.lang.toLowerCase().startsWith('hi')) &&
            maleNameRegex.test(v.name)
        ) ||
        nonFemaleVoices.find((v) => maleNameRegex.test(v.name) && v.lang.toLowerCase().startsWith('en')) ||
        nonFemaleVoices.find((v) => v.lang.toLowerCase().startsWith('ur')) ||
        nonFemaleVoices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
        nonFemaleVoices[0] ||
        voices[0];
      if (preferredVoice) {
        utter.voice = preferredVoice;
        utter.lang = preferredVoice.lang;
      }
      utter.rate = 1.12;
      utter.pitch = 0.88;
      setOrbStatus('speaking');
      setOrbVolume(0.5);
      utter.onend = () => {
        clearTimeout(safetyTimer);
        finish();
      };
      utter.onerror = () => {
        clearTimeout(safetyTimer);
        finish();
      };
      window.speechSynthesis.speak(utter);
    } catch {
      clearTimeout(safetyTimer);
      finish();
    }
  };

  const playServerWavAudio = async (base64Wav: string, fallbackText: string): Promise<void> => {
    stopAllSpeech();
    setOrbStatus('speaking');

    let wavBytes: Uint8Array<ArrayBuffer>;
    try {
      const binaryStr = atob(base64Wav);
      wavBytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        wavBytes[i] = binaryStr.charCodeAt(i);
      }
    } catch {
      speakBrowserFallback(fallbackText);
      return;
    }

    // Primary: Web AudioContext buffer playback
    const ctx = unlockAudioContext();
    if (ctx) {
      try {
        if (ctx.state === 'suspended') await ctx.resume();
        const audioBuffer = await ctx.decodeAudioData(wavBytes.buffer.slice(0));
        if (ctx.state === 'running') {
          const source = ctx.createBufferSource();
          source.buffer = audioBuffer;

          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          source.connect(analyser);
          analyser.connect(ctx.destination);
          currentSourceRef.current = source;
          setVoiceTapPrompt(false);

          const dataArr = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            if (currentSourceRef.current !== source) return;
            analyser.getByteFrequencyData(dataArr);
            let sum = 0;
            for (let i = 0; i < dataArr.length; i++) sum += dataArr[i];
            setOrbVolume(Math.min(1, Math.max(0.18, (sum / dataArr.length) / 85)));
            volumeRafRef.current = requestAnimationFrame(tick);
          };
          tick();

          await new Promise<void>((resolve) => {
            source.onended = () => {
              if (volumeRafRef.current) cancelAnimationFrame(volumeRafRef.current);
              currentSourceRef.current = null;
              setOrbVolume(0.08);
              setOrbStatus('idle');
              resolve();
            };
            source.start(0);
          });
          return;
        }
      } catch {
        // Fall through to Blob HTMLAudioElement
      }
    }

    // Secondary: Blob URL HTML5 Audio element (more reliable than long data URIs)
    try {
      const blob = new Blob([wavBytes.slice().buffer], { type: 'audio/wav' });
      const blobUrl = URL.createObjectURL(blob);
      currentBlobUrlRef.current = blobUrl;
      const audio = new Audio(blobUrl);
      currentSourceRef.current = audio;
      setOrbVolume(0.55);
      setVoiceTapPrompt(false);
      await new Promise<void>((resolve, reject) => {
        audio.onended = () => {
          currentSourceRef.current = null;
          if (currentBlobUrlRef.current === blobUrl) {
            URL.revokeObjectURL(blobUrl);
            currentBlobUrlRef.current = null;
          }
          setOrbVolume(0.08);
          setOrbStatus('idle');
          resolve();
        };
        audio.onerror = () => reject(new Error('Audio element error'));
        audio.play().catch(reject);
      });
      return;
    } catch {
      if (currentBlobUrlRef.current) {
        URL.revokeObjectURL(currentBlobUrlRef.current);
        currentBlobUrlRef.current = null;
      }
      setVoiceTapPrompt(true);
      speakBrowserFallback(fallbackText);
    }
  };

  const speakReply = async (text: string, audioBase64?: string | null) => {
    if (!voiceEnabled) {
      setOrbStatus('idle');
      return;
    }
    if (audioBase64) {
      await playServerWavAudio(audioBase64, text);
      return;
    }
    try {
      setOrbStatus('speaking');
      const res = await fetch('/api/vertexa-demo/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (res.ok && data?.audioBase64) {
        setLatestReply((prev) =>
          prev && prev.text === text ? { ...prev, audioBase64: data.audioBase64 } : prev
        );
        await playServerWavAudio(data.audioBase64, text);
        return;
      }
    } catch {
      // Fall through to browser speechSynthesis fallback
    }
    setVoiceTapPrompt(true);
    speakBrowserFallback(text);
  };

  const handleReplayReplyVoice = async () => {
    if (!latestReply?.text) return;
    if (isListening) {
      stopAudioRecorder();
      setIsListening(false);
    }
    setVoiceEnabled(true);
    setVoiceTapPrompt(false);
    unlockAudioContext();
    if (latestReply.audioBase64) {
      await playServerWavAudio(latestReply.audioBase64, latestReply.text);
      return;
    }
    try {
      setOrbStatus('speaking');
      const res = await fetch('/api/vertexa-demo/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: latestReply.text }),
      });
      const data = await res.json();
      if (res.ok && data?.audioBase64) {
        setLatestReply((prev) => (prev ? { ...prev, audioBase64: data.audioBase64 } : prev));
        await playServerWavAudio(data.audioBase64, latestReply.text);
      } else {
        speakBrowserFallback(latestReply.text);
      }
    } catch {
      speakBrowserFallback(latestReply.text);
    }
  };

  const openAppWindow = (app: LinuxAppId) => {
    setOpenApps((prev) => (prev.includes(app) ? prev : [...prev, app]));
    setActiveApp(app);
    setStartMenuOpen(false);
    setQuickTrayOpen(false);
  };

  const handleTaskbarAppClick = (app: LinuxAppId) => {
    setStartMenuOpen(false);
    setQuickTrayOpen(false);
    if (!openApps.includes(app)) {
      openAppWindow(app);
      return;
    }
    if (activeApp === app) {
      setActiveApp(null); // Minimize active window cleanly like Windows taskbar
    } else {
      setActiveApp(app);
    }
  };

  const minimizeActiveWindow = () => {
    setActiveApp(null);
    setQuickTrayOpen(false);
  };

  const runWebsitePreview = (title: string, html: string, pushHistory = true) => {
    const cleanTitle = (title.trim() || 'website.html').replace(/\s+/g, '_');
    const previewUrl = `http://localhost:3000/preview/${cleanTitle}`;
    setLatestCodeTitle(cleanTitle);
    setLatestCodeHtml(html);
    setBrowserLoading(false);
    setBrowserError(null);
    setActiveYtVideo(null);
    openAppWindow('browser');
    setBrowserMode('preview');
    setPreviewTab('render');
    setBrowserQuery(cleanTitle);
    setBrowserUrl(previewUrl);
    setBrowserOmnibox(previewUrl);
    if (pushHistory) {
      setBrowserHistory((prev) => [
        ...prev.slice(0, browserHistoryIdx + 1),
        { mode: 'preview', query: cleanTitle, url: previewUrl },
      ]);
      setBrowserHistoryIdx((idx) => idx + 1);
    }
  };

  const downloadWebsiteHtml = (title: string, html: string) => {
    const safeName = (title.trim() || 'vertexa_website.html').replace(/\.(html?|txt)$/i, '');
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const navigateChrome = async (
    mode: BrowserPageMode,
    rawInput: string,
    opts?: { autoplay?: boolean; pushHistory?: boolean }
  ) => {
    const seq = ++browserNavSeqRef.current;
    openAppWindow('browser');
    const cleanInput = rawInput.trim();
    const shouldPush = opts?.pushHistory !== false;

    if (mode === 'preview') {
      const code = latestCodeHtml || (looksLikeHtmlCode(noteContent) ? noteContent : '');
      runWebsitePreview(cleanInput || latestCodeTitle || 'website.html', code, shouldPush);
      return;
    }

    if (mode === 'newtab') {
      setBrowserLoading(false);
      setBrowserError(null);
      setBrowserMode('newtab');
      setBrowserQuery('');
      setBrowserUrl('chrome://newtab');
      setBrowserOmnibox('chrome://newtab');
      setActiveYtVideo(null);
      if (shouldPush) {
        setBrowserHistory((prev) => [
          ...prev.slice(0, browserHistoryIdx + 1),
          { mode: 'newtab', query: '', url: 'chrome://newtab' },
        ]);
        setBrowserHistoryIdx((idx) => idx + 1);
      }
      return;
    }

    const effectiveQuery =
      cleanInput || (mode === 'youtube' ? 'Toyota Fortuner latest review' : 'Shaffan Masud AI studio');
    const pendingUrl =
      mode === 'youtube'
        ? `https://www.youtube.com/results?search_query=${encodeURIComponent(effectiveQuery)}`
        : mode === 'webpage'
        ? /^https?:\/\//i.test(effectiveQuery)
          ? effectiveQuery
          : `https://${effectiveQuery}`
        : `https://www.google.com/search?q=${encodeURIComponent(effectiveQuery)}`;

    setBrowserMode(mode);
    setBrowserQuery(effectiveQuery);
    setBrowserUrl(pendingUrl);
    setBrowserOmnibox(pendingUrl);
    setBrowserError(null);
    setBrowserLoading(true);
    setActiveYtVideo(null);
    if (mode === 'youtube') {
      setYtSearchInput(effectiveQuery);
    }

    if (shouldPush) {
      setBrowserHistory((prev) => [
        ...prev.slice(0, browserHistoryIdx + 1),
        { mode, query: effectiveQuery, url: pendingUrl },
      ]);
      setBrowserHistoryIdx((idx) => idx + 1);
    }

    try {
      const res = await fetch('/api/vertexa-demo/browser-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: mode === 'webpage' ? 'url' : mode,
          query: effectiveQuery,
        }),
      });
      const data = await res.json();
      if (seq !== browserNavSeqRef.current) return;

      if (!res.ok) {
        setBrowserError(data?.error || 'Could not load page in Virtual Chrome.');
        setBrowserLoading(false);
        return;
      }

      if (mode === 'youtube') {
        const vids: BrowserVideoResult[] = Array.isArray(data?.videos) ? data.videos : [];
        setYtVideos(vids);
        setActiveYtVideo(opts?.autoplay && vids.length > 0 ? vids[0] : null);
        setBrowserUrl(data?.url || pendingUrl);
        setBrowserOmnibox(data?.url || pendingUrl);
        setBrowserSummary(
          vids.length > 0
            ? `Found ${vids.length} real YouTube videos for "${effectiveQuery}".`
            : `No playable YouTube videos found for "${effectiveQuery}".`
        );
      } else {
        setBrowserMode(data?.mode === 'webpage' ? 'webpage' : 'google');
        setBrowserUrl(data?.url || pendingUrl);
        setBrowserOmnibox(data?.url || pendingUrl);
        setBrowserSummary(data?.summary || 'Loaded live web results.');
        setGoogleSources(Array.isArray(data?.sources) ? data.sources : []);
      }
    } catch (err) {
      if (seq !== browserNavSeqRef.current) return;
      setBrowserError(err instanceof Error ? err.message : 'Network error loading browser page.');
    } finally {
      if (seq === browserNavSeqRef.current) {
        setBrowserLoading(false);
      }
    }
  };

  const handleChromeOmniboxSubmit = (rawInput: string) => {
    const val = rawInput.trim();
    if (!val || val === 'chrome://newtab') {
      void navigateChrome('newtab', '');
      return;
    }
    const lower = val.toLowerCase();
    if (lower.startsWith('yt:') || lower.startsWith('youtube:')) {
      const q = val.replace(/^(yt|youtube):\s*/i, '').trim() || 'Toyota Fortuner review';
      void navigateChrome('youtube', q);
      return;
    }
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
      try {
        const parsed = new URL(/^https?:\/\//i.test(val) ? val : `https://${val}`);
        const sq = parsed.searchParams.get('search_query') || parsed.searchParams.get('q');
        void navigateChrome('youtube', sq || 'latest AI technology 2025');
      } catch {
        void navigateChrome('youtube', 'latest AI technology 2025');
      }
      return;
    }
    if (lower.includes('google.com/search')) {
      try {
        const parsed = new URL(/^https?:\/\//i.test(val) ? val : `https://${val}`);
        const q = parsed.searchParams.get('q') || val;
        void navigateChrome('google', q);
      } catch {
        void navigateChrome('google', val);
      }
      return;
    }
    const looksLikeDomainOrUrl =
      /^https?:\/\//i.test(val) || (!/\s/.test(val) && /\.[a-z]{2,}(\/|$)/i.test(val));
    if (looksLikeDomainOrUrl) {
      void navigateChrome('webpage', val);
    } else {
      void navigateChrome('google', val);
    }
  };

  const goChromeBack = () => {
    if (browserHistoryIdx <= 0) return;
    const targetIdx = browserHistoryIdx - 1;
    const item = browserHistory[targetIdx];
    setBrowserHistoryIdx(targetIdx);
    if (item) {
      void navigateChrome(item.mode, item.query, { pushHistory: false });
    }
  };

  const goChromeForward = () => {
    if (browserHistoryIdx >= browserHistory.length - 1) return;
    const targetIdx = browserHistoryIdx + 1;
    const item = browserHistory[targetIdx];
    setBrowserHistoryIdx(targetIdx);
    if (item) {
      void navigateChrome(item.mode, item.query, { pushHistory: false });
    }
  };

  const downloadVirtualDoc = () => {
    const safeName = (wordTitle.trim() || 'VERTEXA_Document').replace(/\.(doc|docx)$/i, '');
    const htmlBody = `<html><head><meta charset="utf-8"><title>${safeName}</title></head><body style="font-family:Calibri,Arial,sans-serif;line-height:1.6;padding:24px;">${wordContent
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>')}</body></html>`;
    const blob = new Blob([htmlBody], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.doc`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const downloadVirtualText = () => {
    const safeName = (noteTitle.trim() || 'vertexa_note.txt').replace(/\.txt$/i, '');
    const blob = new Blob([noteContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const closeAppWindow = (app: LinuxAppId) => {
    setOpenApps((prev) => {
      const next = prev.filter((item) => item !== app);
      if (activeApp === app) {
        setActiveApp(next[next.length - 1] ?? null);
      }
      return next;
    });
  };

  // Safe local Linux bash parser (works both for manual terminal typing AND Aegis tool calls)
  const executeLinuxShell = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;

    const parts = cmd.split(/\s+/);
    const bin = parts[0].toLowerCase();
    const argStr = cmd.slice(parts[0].length).trim();

    let outputLines: string[] = [];

    if (bin === 'clear') {
      setTerminalLines([]);
      return;
    } else if (bin === 'help') {
      outputLines = [
        'Available sandbox commands:',
        '  neofetch         Display Virtual Linux OS & VERTEXA system spec',
        '  ls [-la]         List files in /home/visitor',
        '  cat <path>       Read file contents',
        '  touch <path>     Create an empty file',
        '  mkdir <path>     Create a directory',
        '  rm <path>        Remove a file',
        '  uname -a         Kernel & architecture info',
        '  whoami           Current sandbox user',
        '  df -h            Disk usage summary',
        '  ps aux           Running VERTEXA agent daemons',
        '  clear            Clear terminal output',
      ];
    } else if (bin === 'whoami') {
      outputLines = ['visitor (VERTEXA Sandbox VM User)'];
    } else if (bin === 'pwd') {
      outputLines = ['/home/visitor'];
    } else if (bin === 'date') {
      outputLines = [new Date().toUTCString()];
    } else if (bin === 'uname') {
      outputLines = ['Linux vertexa-vm 6.8.0-45-generic #45-Ubuntu SMP PREEMPT_DYNAMIC x86_64 GNU/Linux'];
    } else if (bin === 'neofetch') {
      outputLines = [
        '       .-/+oossssoo+/-.               visitor@vertexa-vm',
        '    `:+ssssssssssssssssss+:`          -------------------',
        '  -+ssssssssssssssssssyyssss+-        OS: Shaffan-OS (Ubuntu 24.04 LTS)',
        ' .ossssssssssssssssssdMMMNysssso.     Host: VERTEXA Agentic Sandbox v2.4',
        ' /ssssssssssshdmmNNmmyNMMMMhssssss/   Kernel: 6.8.0-vertexa-x86_64',
        ' +ssssssssshmydMMMMMMMNddddyssssssss+ Shell: bash 5.2.21',
        ' /sssssssshNMMMyhhyyyyhmNMMMNhssssss/ Agents: Aegis, Hermes, Argus, Chronos, Nexus',
        '  -+ssssssssssssssssssyyssss+-        License: 10 Free Demo AI Runs (Open Access) | Pro: 90,000 PKR ($320) + 40k/yr ($145/yr, Yr 1 Free)',
      ];
    } else if (bin === 'df') {
      outputLines = [
        'Filesystem      Size  Used Avail Use% Mounted on',
        '/dev/vda1        32G  4.2G   28G  14% /home/visitor',
        'tmpfs           2.0G   24M  2.0G   2% /run/vertexa-agents',
      ];
    } else if (bin === 'ps') {
      outputLines = [
        'USER       PID %CPU %MEM COMMAND',
        'vertexa    101  1.2  2.4 /usr/bin/aegis-os-daemon',
        'vertexa    102  0.4  1.1 /usr/bin/hermes-comm-router',
        'vertexa    103  0.8  1.8 /usr/bin/argus-screen-inspector',
        'vertexa    104  0.3  0.9 /usr/bin/chronos-fs-guardian',
        'vertexa    105  0.5  1.4 /usr/bin/nexus-web-scout',
      ];
    } else if (bin === 'ls') {
      const detailed = argStr.includes('-l');
      if (detailed) {
        outputLines = files.map(
          (f) =>
            `${f.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--'}  visitor  ${String(f.size).padStart(6, ' ')}  ${f.updatedAt}  ${f.path.replace('/home/visitor/', '')}`
        );
      } else {
        outputLines = [files.map((f) => f.path.replace('/home/visitor/', '')).join('   ')];
      }
    } else if (bin === 'cat') {
      const target = normalizeLinuxPath(argStr);
      const found = files.find(
        (f) => f.path === target || f.name === argStr.trim()
      );
      if (!found) {
        outputLines = [`cat: ${argStr || '(missing)'}: No such file in /home/visitor`];
      } else if (found.type === 'dir') {
        outputLines = [`cat: ${found.name}: Is a directory`];
      } else {
        outputLines = (found.content || '').split('\n');
      }
    } else if (bin === 'touch') {
      if (!argStr) {
        outputLines = ['touch: missing file operand'];
      } else {
        const target = normalizeLinuxPath(argStr);
        const name = target.split('/').pop() || 'untitled.txt';
        setFiles((prev) => {
          if (prev.some((f) => f.path === target)) return prev;
          return [
            ...prev,
            { path: target, name, type: 'file', content: '', size: 0, updatedAt: nowTime() },
          ];
        });
        outputLines = [`Created file ${target}`];
      }
    } else if (bin === 'mkdir') {
      if (!argStr) {
        outputLines = ['mkdir: missing operand'];
      } else {
        const target = normalizeLinuxPath(argStr);
        const name = target.split('/').pop() || 'new_folder';
        setFiles((prev) => {
          if (prev.some((f) => f.path === target)) return prev;
          return [...prev, { path: target, name, type: 'dir', size: 4096, updatedAt: nowTime() }];
        });
        outputLines = [`Created directory ${target}`];
      }
    } else if (bin === 'rm') {
      const target = normalizeLinuxPath(argStr.replace('-rf', '').trim());
      setFiles((prev) => prev.filter((f) => f.path !== target && f.name !== argStr.trim()));
      outputLines = [`Removed ${target} (if present)`];
    } else if (bin === 'echo') {
      if (argStr.includes('>')) {
        const [txtPart, filePart] = argStr.split('>');
        const cleanTxt = txtPart.trim().replace(/^["']|["']$/g, '');
        const target = normalizeLinuxPath(filePart.trim());
        const name = target.split('/').pop() || 'note.txt';
        setFiles((prev) => {
          const filtered = prev.filter((f) => f.path !== target);
          return [
            ...filtered,
            {
              path: target,
              name,
              type: 'file',
              content: cleanTxt,
              size: cleanTxt.length,
              updatedAt: nowTime(),
            },
          ];
        });
        outputLines = [`Wrote ${cleanTxt.length} bytes to ${target}`];
      } else {
        outputLines = [argStr.replace(/^["']|["']$/g, '')];
      }
    } else {
      outputLines = [
        `Executed in sandbox: ${cmd}`,
        `[sandbox-ok] Exit code 0`,
      ];
    }

    setTerminalLines((prev) => [
      ...prev.slice(-90),
      `visitor@vertexa-vm:~$ ${cmd}`,
      ...outputLines,
    ]);
  };

  const applyToolCallToLinuxVM = (tc: DemoToolCall) => {
    const args = tc.args || {};

    switch (tc.name) {
      case 'open_app': {
        const raw = String(args.app || 'terminal').toLowerCase();
        const mapped: LinuxAppId =
          raw.includes('word') || raw.includes('doc')
            ? 'word'
            : raw.includes('note')
            ? 'notes'
            : raw.includes('whats')
            ? 'whatsapp'
            : raw.includes('file') || raw.includes('pc') || raw.includes('explorer')
            ? 'files'
            : raw.includes('brow') || raw.includes('chrome') || raw.includes('edge')
            ? 'browser'
            : raw.includes('mon') || raw.includes('sys') || raw.includes('set')
            ? 'monitor'
            : 'terminal';
        openAppWindow(mapped);
        break;
      }
      case 'close_app': {
        const app = String(args.app || '').toLowerCase() as LinuxAppId;
        if (app) closeAppWindow(app);
        break;
      }
      case 'run_linux_command': {
        openAppWindow('terminal');
        executeLinuxShell(String(args.command || 'neofetch'));
        break;
      }
      case 'write_note': {
        const targetRaw = String(args.app || '').toLowerCase();
        const rawTitle = String(args.title || '');
        const isWordTarget =
          targetRaw === 'word' ||
          /\.(doc|docx)$/i.test(rawTitle) ||
          /\b(report|letter|proposal|word|summary)\b/i.test(rawTitle);
        const content = String(args.content || '');
        const append = Boolean(args.append);

        if (isWordTarget) {
          const finalTitle = rawTitle || 'VERTEXA_Document.docx';
          openAppWindow('word');
          setWordTitle(finalTitle);
          setWordContent((prev) => (append ? `${prev}\n\n${content}` : content));
          const docPath = normalizeLinuxPath(`/home/visitor/Documents/${finalTitle.replace(/\s+/g, '_')}`);
          setFiles((prev) => [
            ...prev.filter((f) => f.path !== docPath),
            {
              path: docPath,
              name: docPath.split('/').pop() || finalTitle,
              type: 'file',
              content,
              size: content.length,
              updatedAt: nowTime(),
            },
          ]);
        } else {
          const finalTitle = rawTitle || 'vertexa_note.txt';
          openAppWindow('notes');
          setNoteTitle(finalTitle);
          setNoteContent((prev) => (append ? `${prev}\n\n${content}` : content));
          if (/\.(html?|htm)$/i.test(finalTitle) || looksLikeHtmlCode(content)) {
            setLatestCodeTitle(finalTitle);
            setLatestCodeHtml(content);
          }
          const docPath = normalizeLinuxPath(`/home/visitor/Documents/${finalTitle.replace(/\s+/g, '_')}`);
          setFiles((prev) => [
            ...prev.filter((f) => f.path !== docPath),
            {
              path: docPath,
              name: docPath.split('/').pop() || finalTitle,
              type: 'file',
              content,
              size: content.length,
              updatedAt: nowTime(),
            },
          ]);
        }
        break;
      }
      case 'run_website_code': {
        const rawTitle = String(args.title || latestCodeTitle || 'website.html').trim();
        const cleanTitle = /\.(html?|htm)$/i.test(rawTitle) ? rawTitle : `${rawTitle}.html`;
        const incomingHtml = String(args.html || '').trim();
        const effectiveHtml =
          incomingHtml ||
          latestCodeHtml ||
          (looksLikeHtmlCode(noteContent) ? noteContent : '');
        const shouldRun = args.openInBrowser !== false;

        if (effectiveHtml) {
          setLatestCodeTitle(cleanTitle);
          setLatestCodeHtml(effectiveHtml);
          setNoteTitle(cleanTitle);
          setNoteContent(effectiveHtml);
          const codePath = normalizeLinuxPath(
            `/home/visitor/Projects/${cleanTitle.replace(/\s+/g, '_')}`
          );
          const createdFile: VirtualFile = {
            path: codePath,
            name: cleanTitle,
            type: 'file',
            content: effectiveHtml,
            size: effectiveHtml.length,
            updatedAt: nowTime(),
          };
          setFiles((prev) => [...prev.filter((f) => f.path !== codePath), createdFile]);
          setSelectedFile(createdFile);
          if (shouldRun) {
            runWebsitePreview(cleanTitle, effectiveHtml);
          } else {
            openAppWindow('notes');
          }
        }
        break;
      }
      case 'manage_file': {
        openAppWindow('files');
        const action = String(args.action || 'list').toLowerCase();
        const target = normalizeLinuxPath(String(args.path || '/home/visitor'));
        const name = target.split('/').pop() || 'file.txt';
        if (action === 'write') {
          const content = String(args.content || 'Created by VERTEXA Chronos agent.');
          const created: VirtualFile = {
            path: target,
            name,
            type: 'file',
            content,
            size: content.length,
            updatedAt: nowTime(),
          };
          setFiles((prev) => [...prev.filter((f) => f.path !== target), created]);
          setSelectedFile(created);
        } else if (action === 'mkdir') {
          const dir: VirtualFile = {
            path: target,
            name,
            type: 'dir',
            size: 4096,
            updatedAt: nowTime(),
          };
          setFiles((prev) => [...prev.filter((f) => f.path !== target), dir]);
          setSelectedFile(dir);
        } else if (action === 'delete') {
          setFiles((prev) => prev.filter((f) => f.path !== target));
          setSelectedFile(null);
        } else if (action === 'read') {
          const hit = files.find((f) => f.path === target || f.name === name);
          if (hit) setSelectedFile(hit);
        }
        break;
      }
      case 'send_whatsapp_demo': {
        openAppWindow('whatsapp');
        const contact = String(args.contact || 'Ahmed (Toyota Ops)');
        const message = String(args.message || '');
        setActiveContact(contact);
        setWhatsappMessages((prev) => [
          ...prev,
          {
            id: `wa_${Date.now()}`,
            contact,
            direction: 'out',
            text: message,
            time: nowTime(),
          },
        ]);
        break;
      }
      case 'send_instagram_dm_demo': {
        openAppWindow('whatsapp');
        const user = String(args.username || 'client');
        const message = String(args.message || '');
        const label = `Instagram @${user}`;
        setActiveContact(label);
        setWhatsappMessages((prev) => [
          ...prev,
          {
            id: `ig_${Date.now()}`,
            contact: label,
            direction: 'out',
            text: `[IG DM] ${message}`,
            time: nowTime(),
          },
        ]);
        break;
      }
      case 'inspect_screen': {
        openAppWindow('monitor');
        break;
      }
      case 'search_youtube': {
        const ytQ = String(args.query || args.search || 'Toyota Fortuner review').trim();
        const autoplay = Boolean(args.autoplay);
        void navigateChrome('youtube', ytQ, { autoplay });
        break;
      }
      case 'browse_web': {
        const rawUrl = String(args.url || 'https://shaffan.dev').trim();
        const modeArg = String(args.mode || '').toLowerCase();
        const lower = rawUrl.toLowerCase();
        if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
          let ytQ = 'latest AI technology 2025';
          try {
            const parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
            ytQ = parsed.searchParams.get('search_query') || parsed.searchParams.get('q') || ytQ;
          } catch {
            // keep default
          }
          void navigateChrome('youtube', ytQ);
        } else if (
          modeArg === 'google' ||
          (!/^https?:\/\//i.test(rawUrl) && !/\.[a-z]{2,}(\/|$)/i.test(rawUrl))
        ) {
          void navigateChrome('google', rawUrl);
        } else {
          void navigateChrome('webpage', rawUrl);
        }
        break;
      }
      case 'system_control': {
        openAppWindow('monitor');
        const setting = String(args.setting || 'volume').toLowerCase();
        const val = Math.max(10, Math.min(100, Number(args.value) || 75));
        if (setting === 'brightness') setBrightness(val);
        else setVolume(val);
        break;
      }
      default:
        break;
    }
  };

  applyToolCallRef.current = applyToolCallToLinuxVM;

  const stopLivePlaybackQueue = () => {
    activeLiveAudioNodesRef.current.forEach((node) => {
      try {
        node.stop();
      } catch {
        // ignore
      }
    });
    activeLiveAudioNodesRef.current.clear();
    nextStartTimeRef.current = 0;
  };

  const enqueueLivePcm24k = (base64Pcm: string) => {
    if (!voiceEnabledRef.current) return;
    const outCtx = liveOutputCtxRef.current;
    if (!outCtx) return;
    if (outCtx.state === 'suspended') {
      void outCtx.resume();
    }
    try {
      const binary = atob(base64Pcm);
      const byteLen = binary.length;
      const bytes = new Uint8Array(byteLen);
      for (let i = 0; i < byteLen; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const sampleCount = Math.floor(byteLen / 2);
      if (sampleCount === 0) return;

      const pcm16 = new Int16Array(bytes.buffer, bytes.byteOffset, sampleCount);
      const float32 = new Float32Array(sampleCount);
      for (let i = 0; i < sampleCount; i++) {
        float32[i] = pcm16[i] / 32768;
      }

      const audioBuffer = outCtx.createBuffer(1, sampleCount, 24000);
      audioBuffer.copyToChannel(float32, 0);

      const src = outCtx.createBufferSource();
      src.buffer = audioBuffer;
      src.connect(outCtx.destination);

      const startAt = Math.max(outCtx.currentTime + 0.015, nextStartTimeRef.current);
      nextStartTimeRef.current = startAt + audioBuffer.duration;

      activeLiveAudioNodesRef.current.add(src);
      src.onended = () => {
        activeLiveAudioNodesRef.current.delete(src);
        if (activeLiveAudioNodesRef.current.size === 0 && liveWsRef.current?.readyState === WebSocket.OPEN) {
          setOrbStatus('listening');
          setOrbVolume(0.2);
        }
      };
      src.start(startAt);
    } catch {
      // ignore malformed chunk
    }
  };

  const stopLiveVoiceSession = () => {
    stopLivePlaybackQueue();
    if (liveProcessorRef.current) {
      try {
        liveProcessorRef.current.onaudioprocess = null;
        liveProcessorRef.current.disconnect();
      } catch {
        // ignore
      }
      liveProcessorRef.current = null;
    }
    if (liveMicStreamRef.current) {
      liveMicStreamRef.current.getTracks().forEach((t) => t.stop());
      liveMicStreamRef.current = null;
    }
    if (liveInputCtxRef.current) {
      void liveInputCtxRef.current.close().catch(() => {});
      liveInputCtxRef.current = null;
    }
    if (liveWsRef.current) {
      try {
        liveWsRef.current.close();
      } catch {
        // ignore
      }
      liveWsRef.current = null;
    }
    liveInputBufRef.current = '';
    liveOutputBufRef.current = '';
    setLiveInputPreview('');
    setLiveOutputPreview('');
    setIsLiveConnecting(false);
    setLiveSessionActive(false);
    setIsListening(false);
    setOrbStatus('idle');
    setOrbVolume(0.08);
  };

  const startLiveVoiceSession = async (): Promise<boolean> => {
    if (quota.limitReached) {
      setShowUpgradeModal(true);
      return false;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      return false;
    }

    stopAllSpeech();
    stopLivePlaybackQueue();
    setApiError(null);
    setIsLiveConnecting(true);
    setOrbStatus('thinking');

    // Synchronously prepare 24kHz playback context within user tap gesture
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!liveOutputCtxRef.current || liveOutputCtxRef.current.state === 'closed') {
        liveOutputCtxRef.current = new AudioCtx({ sampleRate: 24000 });
      }
      if (liveOutputCtxRef.current.state === 'suspended') {
        void liveOutputCtxRef.current.resume();
      }
      const silentBuf = liveOutputCtxRef.current.createBuffer(1, 1, 24000);
      const silentSrc = liveOutputCtxRef.current.createBufferSource();
      silentSrc.buffer = silentBuf;
      silentSrc.connect(liveOutputCtxRef.current.destination);
      silentSrc.start(0);
    } catch {
      // ignore audio unlock error
    }

    let micStream: MediaStream;
    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
      liveMicStreamRef.current = micStream;
    } catch {
      setIsLiveConnecting(false);
      setOrbStatus('idle');
      setApiError('Microphone permission denied by browser/iframe. Please allow mic access or type below.');
      return false;
    }

    const shouldGreet = !hasGreetedInSessionRef.current;
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${wsProto}//${window.location.host}/api/vertexa-live?session=${encodeURIComponent(
      sessionId
    )}&greet=${shouldGreet ? '1' : '0'}`;

    return await new Promise<boolean>((resolve) => {
      let settled = false;
      const ws = new WebSocket(wsUrl);
      liveWsRef.current = ws;

      const connectTimeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          stopLiveVoiceSession();
          setApiError('Live Voice connection timed out. Please try again or type below.');
          resolve(false);
        }
      }, 9000);

      ws.onmessage = (ev) => {
        let msg: {
          type?: string;
          data?: string;
          text?: string;
          error?: string;
          quota?: DemoQuota;
          toolCall?: DemoToolCall;
          isGreeting?: boolean;
          userText?: string;
          assistantText?: string;
        };
        try {
          msg = JSON.parse(String(ev.data));
        } catch {
          return;
        }

        if (msg.type === 'ready') {
          clearTimeout(connectTimeout);
          hasGreetedInSessionRef.current = true;
          setIsLiveConnecting(false);
          setLiveSessionActive(true);
          setIsListening(true);
          setOrbStatus('listening');
          if (msg.quota) setQuota(msg.quota);

          ws.send(
            JSON.stringify({
              type: 'desktop_state',
              state: {
                openApps,
                activeApp,
                volume,
                brightness,
                noteTitle,
                noteContent,
                wordTitle,
                wordContent,
                latestCodeTitle,
                latestCodeHtml,
                files: files.map((f) => f.path),
                browserUrl,
              },
            })
          );

          // Start continuous 16kHz PCM capture now that auth & Gemini Live are ready
          try {
            const AudioCtx =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            const inCtx = new AudioCtx({ sampleRate: 16000 });
            liveInputCtxRef.current = inCtx;
            if (inCtx.state === 'suspended') {
              void inCtx.resume();
            }

            const micSource = inCtx.createMediaStreamSource(micStream);
            const processor = inCtx.createScriptProcessor(2048, 1, 1);
            const muteGain = inCtx.createGain();
            muteGain.gain.value = 0;

            processor.onaudioprocess = (procEv) => {
              if (ws.readyState !== WebSocket.OPEN) return;
              const channelData = procEv.inputBuffer.getChannelData(0);
              const { base64, rms } = downsampleTo16kInt16Base64(channelData, inCtx.sampleRate);
              if (activeLiveAudioNodesRef.current.size === 0) {
                setOrbVolume(Math.min(1, Math.max(0.14, rms * 8)));
              }
              ws.send(JSON.stringify({ type: 'audio', data: base64 }));
            };

            micSource.connect(processor);
            processor.connect(muteGain);
            muteGain.connect(inCtx.destination);
            liveProcessorRef.current = processor;
          } catch {
            stopLiveVoiceSession();
            if (!settled) {
              settled = true;
              resolve(false);
            }
            return;
          }

          if (!settled) {
            settled = true;
            resolve(true);
          }
          return;
        }

        if (msg.type === 'audio' && msg.data) {
          setOrbStatus('speaking');
          setOrbVolume(0.68);
          enqueueLivePcm24k(msg.data);
          return;
        }

        if (msg.type === 'interrupted') {
          stopLivePlaybackQueue();
          liveOutputBufRef.current = '';
          setLiveOutputPreview('');
          setOrbStatus('listening');
          setOrbVolume(0.32);
          return;
        }

        if (msg.type === 'input_transcript' && msg.text) {
          liveInputBufRef.current += msg.text;
          setLiveInputPreview(liveInputBufRef.current);
          if (activeLiveAudioNodesRef.current.size === 0) {
            setOrbStatus('listening');
          }
          return;
        }

        if (msg.type === 'output_transcript' && msg.text) {
          liveOutputBufRef.current += msg.text;
          const liveTxt = liveOutputBufRef.current.trim();
          setLiveOutputPreview(liveTxt);
          setLatestReply({ agent: 'Aegis', text: liveTxt, audioBase64: null });
          return;
        }

        if (msg.type === 'tool_call' && msg.toolCall) {
          const tc = msg.toolCall;
          setActiveAgentName(tc.agent);
          setOrbStatus('executing');
          applyToolCallRef.current(tc);

          setAgents((prev) =>
            prev.map((a) =>
              a.id === tc.agent
                ? {
                    ...a,
                    status: 'working',
                    currentTask: tc.name.replace(/_/g, ' '),
                    tasksCompleted: a.tasksCompleted + 1,
                  }
                : a
            )
          );
          setActivityLog((prev) => [
            {
              id: `act_${tc.id}`,
              agent: tc.agent,
              action: tc.name.toUpperCase(),
              detail: JSON.stringify(tc.args),
              status: 'ok',
              timestamp: nowTime(),
            },
            ...prev.slice(0, 29),
          ]);
          playFeedbackChime(true, sharedAudioCtxRef.current);
          setTimeout(() => {
            setAgents((prev) =>
              prev.map((a) => (a.id === tc.agent ? { ...a, status: 'completed', currentTask: null } : a))
            );
          }, 350);
          return;
        }

        if (msg.type === 'turn_complete') {
          if (msg.quota) setQuota(msg.quota);
          const uText = (msg.userText || liveInputBufRef.current).trim();
          const aText = (msg.assistantText || liveOutputBufRef.current).trim();

          if (uText && !msg.isGreeting) {
            setTranscript((prev) => [
              ...prev.slice(-24),
              { id: `lu_${Date.now()}`, sender: 'user', text: uText, timestamp: nowTime() },
            ]);
          }
          if (aText) {
            setLatestReply({ agent: 'Aegis', text: aText, audioBase64: null });
            setTranscript((prev) => [
              ...prev.slice(-24),
              { id: `lv_${Date.now()}`, sender: 'vertexa', agent: 'Aegis', text: aText, timestamp: nowTime() },
            ]);
            setTerminalLines((prev) => [...prev.slice(-85), `[VERTEXA Live] ${aText}`]);
          }

          liveInputBufRef.current = '';
          liveOutputBufRef.current = '';
          setLiveInputPreview('');
          setLiveOutputPreview('');

          if (activeLiveAudioNodesRef.current.size === 0) {
            setOrbStatus('listening');
            setOrbVolume(0.18);
          }
          return;
        }

        if (msg.type === 'limit_reached') {
          if (msg.quota) setQuota(msg.quota);
          stopLiveVoiceSession();
          setShowUpgradeModal(true);
          return;
        }

        if (msg.type === 'error') {
          setApiError(msg.error || 'Live Voice encountered an error.');
          stopLiveVoiceSession();
        }
      };

      ws.onerror = () => {
        clearTimeout(connectTimeout);
        stopLiveVoiceSession();
        setApiError('Unable to connect Live Voice WebSocket.');
        if (!settled) {
          settled = true;
          resolve(false);
        }
      };

      ws.onclose = () => {
        clearTimeout(connectTimeout);
        if (liveWsRef.current === ws) {
          stopLiveVoiceSession();
        }
      };
    });
  };

  const runVertexaCommand = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (isSending || !trimmed) return;

    if (quota.limitReached) {
      setShowUpgradeModal(true);
      return;
    }

    // If Live Voice session is open, route typed/1-click commands into the live duplex conversation
    if (liveSessionActive && liveWsRef.current && liveWsRef.current.readyState === WebSocket.OPEN) {
      stopLivePlaybackQueue();
      setCommandInput('');
      setTranscript((prev) => [
        ...prev.slice(-24),
        { id: `u_${Date.now()}`, sender: 'user', text: trimmed, timestamp: nowTime() },
      ]);
      setOrbStatus('thinking');
      liveWsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
      return;
    }

    // Unlock audio synchronously within user gesture so TTS plays cleanly after fetch resolves
    unlockAudioContext();
    stopAllSpeech();

    setApiError(null);
    setCommandInput('');
    setIsSending(true);
    setOrbStatus('thinking');

    setTranscript((prev) => [
      ...prev.slice(-24),
      { id: `u_${Date.now()}`, sender: 'user', text: trimmed, timestamp: nowTime() },
    ]);

    try {
      const response = await fetch('/api/vertexa-demo/command', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-demo-session': sessionId,
        },
        body: JSON.stringify({
          command: trimmed,
          voiceEnabled,
          desktopState: {
            openApps,
            activeApp,
            volume,
            brightness,
            noteTitle,
            noteContent,
            wordTitle,
            wordContent,
            latestCodeTitle,
            latestCodeHtml,
            files: files.map((f) => f.path),
            browserUrl,
            lastTerminalLine: terminalLines[terminalLines.length - 1] || '',
          },
        }),
      });

      const data = (await response.json()) as VertexaCommandResponse & {
        error?: string;
        limitReached?: boolean;
      };

      if (data.quota) {
        setQuota(data.quota);
      }

      if (!response.ok) {
        setApiError(data.error || 'Unable to execute VERTEXA command.');
        if (data.limitReached) {
          setShowUpgradeModal(true);
        }
        setOrbStatus('idle');
        playFeedbackChime(false, sharedAudioCtxRef.current);
        return;
      }

      const assigned = data.assignedAgent || 'Aegis';
      setActiveAgentName(assigned);
      setOrbStatus('executing');

      // Highlight dispatched agents and execute Virtual Linux PC actions
      const involvedAgents = new Set<AgentId>([assigned]);
      if (Array.isArray(data.toolCalls)) {
        data.toolCalls.forEach((tc) => involvedAgents.add(tc.agent));
      }

      setAgents((prev) =>
        prev.map((a) =>
          involvedAgents.has(a.id)
            ? {
                ...a,
                status: 'working',
                currentTask: trimmed.slice(0, 46),
                tasksCompleted: a.tasksCompleted + 1,
              }
            : a
        )
      );

      if (Array.isArray(data.toolCalls) && data.toolCalls.length > 0) {
        data.toolCalls.forEach((tc) => {
          applyToolCallToLinuxVM(tc);
          setActivityLog((prev) => [
            {
              id: `act_${tc.id}`,
              agent: tc.agent,
              action: tc.name.toUpperCase(),
              detail: JSON.stringify(tc.args),
              status: 'ok',
              timestamp: nowTime(),
            },
            ...prev.slice(0, 29),
          ]);
        });
      } else {
        setActivityLog((prev) => [
          {
            id: `act_${Date.now()}`,
            agent: assigned,
            action: 'DIRECT_RESPONSE',
            detail: data.reply,
            status: 'info',
            timestamp: nowTime(),
          },
          ...prev.slice(0, 29),
        ]);
      }

      setLatestReply({ agent: assigned, text: data.reply, audioBase64: data.audioBase64 ?? null });
      setTranscript((prev) => [
        ...prev.slice(-24),
        {
          id: `v_${Date.now()}`,
          sender: 'vertexa',
          agent: assigned,
          text: data.reply,
          timestamp: nowTime(),
        },
      ]);

      setTerminalLines((prev) => [
        ...prev.slice(-85),
        `[VERTEXA · ${assigned}] ${data.reply}`,
      ]);

      playFeedbackChime(true, sharedAudioCtxRef.current);
      void speakReply(data.reply, data.audioBase64);

      setTimeout(() => {
        setAgents((prev) =>
          prev.map((a) =>
            involvedAgents.has(a.id) ? { ...a, status: 'completed', currentTask: null } : a
          )
        );
      }, 350);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Network error connecting to VERTEXA backend.';
      setApiError(msg);
      setOrbStatus('idle');
      playFeedbackChime(false, sharedAudioCtxRef.current);
    } finally {
      setIsSending(false);
    }
  };

  const stopAudioRecorder = () => {
    if (micRafRef.current) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  };

  const startMediaRecorderCapture = async (): Promise<boolean> => {
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        return false;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredMimes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime = preferredMimes.find((m) => MediaRecorder.isTypeSupported(m)) || '';
      const cleanMimeType = (chosenMime || 'audio/webm').split(';')[0];
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mediaRecorderRef.current = recorder;

      // Live microphone orb reactivity while recording
      try {
        const ctx = unlockAudioContext();
        if (ctx) {
          const micSrc = ctx.createMediaStreamSource(stream);
          const micAnalyser = ctx.createAnalyser();
          micAnalyser.fftSize = 64;
          micSrc.connect(micAnalyser);
          const micArr = new Uint8Array(micAnalyser.frequencyBinCount);
          const tickMic = () => {
            if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') return;
            micAnalyser.getByteFrequencyData(micArr);
            let sum = 0;
            for (let i = 0; i < micArr.length; i++) sum += micArr[i];
            setOrbVolume(Math.min(1, Math.max(0.2, (sum / micArr.length) / 65)));
            micRafRef.current = requestAnimationFrame(tickMic);
          };
          tickMic();
        }
      } catch {
        // ignore mic analyser error
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = async () => {
        if (micRafRef.current) {
          cancelAnimationFrame(micRafRef.current);
          micRafRef.current = null;
        }
        setIsListening(false);
        setOrbVolume(0.08);
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;

        const blob = new Blob(chunks, { type: cleanMimeType });
        if (chunks.length === 0 || blob.size < 400) {
          setOrbStatus('idle');
          setApiError('Voice clip was too short or silent. Tap mic, speak for 1-3 seconds, then tap again.');
          return;
        }

        setIsTranscribing(true);
        setOrbStatus('thinking');
        try {
          const base64Audio = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = String(reader.result || '');
              const idx = result.indexOf(',');
              resolve(idx !== -1 ? result.slice(idx + 1) : result);
            };
            reader.onerror = () => reject(new Error('Failed to read audio'));
            reader.readAsDataURL(blob);
          });

          const res = await fetch('/api/vertexa-demo/transcribe', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ audio: base64Audio, mimeType: cleanMimeType }),
          });
          const data = await res.json();
          setIsTranscribing(false);
          if (res.ok && data?.text) {
            void runVertexaCommand(data.text);
          } else {
            setOrbStatus('idle');
            setApiError(data?.error || 'Could not understand speech. Try speaking closer or type below.');
          }
        } catch {
          setIsTranscribing(false);
          setOrbStatus('idle');
          setApiError('Voice transcription failed. You can type commands anytime.');
        }
      };

      setIsListening(true);
      setOrbStatus('listening');
      setOrbVolume(0.4);
      setApiError(null);
      recorder.start();

      // Auto-stop after 4.5 seconds if user doesn't tap stop first for snappy voice turnaround
      setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          stopAudioRecorder();
        }
      }, 4500);
      return true;
    } catch {
      setIsListening(false);
      setOrbStatus('idle');
      setApiError('Microphone permission denied by browser/iframe. Please allow mic access or type below.');
      return false;
    }
  };

  const toggleVoiceCapture = async () => {
    unlockAudioContext();
    stopAllSpeech();

    // Mic stays continuously ON until user explicitly clicks to stop it
    if (liveSessionActive || isLiveConnecting || isListening) {
      if (recognitionRef.current) {
        try {
          (recognitionRef.current as { stop: () => void }).stop();
        } catch {
          // ignore
        }
      }
      stopAudioRecorder();
      stopLiveVoiceSession();
      return;
    }

    // Primary: Continuous Gemini Live duplex voice (auto Assalam-o-Alaikum greeting on first mic ON + barge-in interruption)
    const liveStarted = await startLiveVoiceSession();
    if (liveStarted || !liveMicStreamRef.current) {
      // If live started OR mic permission was denied (no stream), don't double-prompt getUserMedia
      if (!liveStarted) {
        return;
      }
      return;
    }

    // Fallback: MediaRecorder + Gemini 3.5 Transcribe
    const startedRecorder = await startMediaRecorderCapture();
    if (startedRecorder) {
      return;
    }

    // Fallback: Browser Web SpeechRecognition if MediaRecorder unavailable
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setApiError('Microphone capture is unavailable in this browser. Type your command below.');
      return;
    }

    try {
      const rec = new (SpeechRec as new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: (e: { error?: string }) => void;
        onend: () => void;
        start: () => void;
      })();
      rec.lang = voiceLang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recognitionRef.current = rec;
      setIsListening(true);
      setOrbStatus('listening');
      setOrbVolume(0.45);
      setApiError(null);

      let gotResult = false;
      rec.onresult = (event) => {
        gotResult = true;
        const spoken = event.results?.[0]?.[0]?.transcript || '';
        setIsListening(false);
        setOrbVolume(0.08);
        if (spoken.trim()) {
          void runVertexaCommand(spoken);
        } else {
          setOrbStatus('idle');
        }
      };

      rec.onerror = () => {
        setIsListening(false);
        setOrbStatus('idle');
        setOrbVolume(0.08);
        setApiError('Microphone permission denied or no speech detected. Allow mic access or type below.');
      };

      rec.onend = () => {
        setIsListening(false);
        setOrbVolume(0.08);
        if (!gotResult) {
          setOrbStatus('idle');
        }
      };

      rec.start();
    } catch {
      setIsListening(false);
      setOrbStatus('idle');
      setApiError('Unable to start microphone. Please type your command below.');
    }
  };

  toggleVoiceCaptureRef.current = toggleVoiceCapture;

  const handleTestLocalBridge = () => {
    setBridgeStatus('connecting');
    setBridgeFeedback('Attempting WebSocket handshake with local vertexa_bridge.py...');
    try {
      const ws = new WebSocket(bridgeUrl, bridgeToken);
      const timer = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          ws.close();
          setBridgeStatus('error');
          setBridgeFeedback(
            'No local bridge detected on ws://localhost:8765. Use the Virtual Linux PC demo or contact Shaffan on +92 300 0115663 for Full VERTEXA (90,000 PKR / $320 USD One-Time + 40,000 PKR / $145 USD/yr, Year 1 Free).'
          );
        }
      }, 2800);

      ws.onopen = () => {
        clearTimeout(timer);
        setBridgeStatus('connected');
        setBridgeFeedback('Connected to local VERTEXA Python Bridge.');
        ws.close();
      };

      ws.onerror = () => {
        clearTimeout(timer);
        setBridgeStatus('error');
        setBridgeFeedback(
          'Local bridge unreachable. Start vertexa_bridge.py on your machine or test everything inside the Virtual Linux PC above.'
        );
      };
    } catch {
      setBridgeStatus('error');
      setBridgeFeedback('WebSocket connection blocked by browser security policy on this origin.');
    }
  };

  return (
    <motion.section
      id="vertexa"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="scroll-mt-24 space-y-8"
    >
      {/* Section Header */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl space-y-3">
          <div className="font-mono text-xs uppercase tracking-widest text-cyan-300">
            01. Flagship System · Interactive Sandbox
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            VERTEXA — Multi-Agent OS
          </h2>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            Command a live <span className="font-semibold text-white">Virtual Linux PC</span> in
            English or Roman Urdu. Five specialist agents write &amp; run website code in Chrome,
            search YouTube, manage files, draft MS Word docs, and inspect open windows—no sign-in
            required (<span className="font-mono text-cyan-300">{quota.remaining}/{quota.max}</span>{' '}
            free AI demo runs).
          </p>
        </div>

        {/* Mode Switcher + Upgrade Action */}
        <div className="flex w-full flex-wrap items-center gap-2.5 sm:gap-3 lg:w-auto lg:shrink-0">
          <div className="inline-flex w-full rounded-xl border border-white/10 bg-[#0d1322] p-1 sm:w-auto">
            <button
              type="button"
              onClick={() => setModeTab('linux-vm')}
              className={`min-w-0 flex-1 whitespace-normal rounded-lg px-2 py-2 text-center text-[11px] font-medium leading-tight transition sm:flex-none sm:whitespace-nowrap sm:px-3.5 sm:text-xs ${
                modeTab === 'linux-vm'
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Virtual Linux PC Demo
            </button>
            <button
              type="button"
              onClick={() => setModeTab('local-bridge')}
              className={`min-w-0 flex-1 whitespace-normal rounded-lg px-2 py-2 text-center text-[11px] font-medium leading-tight transition sm:flex-none sm:whitespace-nowrap sm:px-3.5 sm:text-xs ${
                modeTab === 'local-bridge'
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Full PC Bridge (Pro)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowUpgradeModal(true)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3.5 py-2.5 text-center text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400 hover:text-slate-950 sm:w-auto sm:px-4 sm:text-xs"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Unlock Unlimited · 90,000 PKR / $320 (Yr 1 Free)</span>
          </button>
        </div>
      </div>

      {/* Mode 1: Interactive Windows-Style Virtual PC + VERTEXA Console */}
      {modeTab === 'linux-vm' ? (
        <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
          {/* LEFT 8 COLS: WINDOWS-STYLE VIRTUAL PC ENVIRONMENT */}
          <div className="min-w-0 w-full flex flex-col gap-3 lg:col-span-8">
            <div
              className={`flex w-full min-w-0 flex-col overflow-hidden bg-[#070b14] shadow-[0_24px_60px_rgba(0,0,0,0.65)] ${
                isMobileFullscreen
                  ? 'fixed inset-0 z-50 h-[100dvh] rounded-none border-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:static sm:z-auto sm:h-auto sm:rounded-2xl sm:border sm:border-white/20 sm:p-0'
                  : 'rounded-2xl border border-white/20'
              }`}
            >
              {/* Sleek Monitor Desktop Canvas */}
              <div
                className={`relative flex w-full min-w-0 flex-col justify-between overflow-hidden ${
                  isMobileFullscreen
                    ? 'h-full flex-1 sm:min-h-[540px]'
                    : 'min-h-[470px] sm:min-h-[540px]'
                }`}
                style={{
                  filter: `brightness(${Math.max(0.55, brightness / 100)})`,
                }}
              >
                {/* Curated Modern Windows Bloom / Aurora Wallpaper */}
                <div
                  className="pointer-events-none absolute inset-0 bg-[#060d1c]"
                  aria-hidden="true"
                >
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(ellipse 75% 65% at 62% 45%, rgba(14, 165, 233, 0.34), transparent 65%), radial-gradient(ellipse 55% 55% at 30% 72%, rgba(16, 185, 129, 0.2), transparent 65%), radial-gradient(circle at 80% 18%, rgba(56, 189, 248, 0.22), transparent 50%), linear-gradient(155deg, #071124 0%, #091d38 45%, #061322 100%)',
                    }}
                  />
                  {/* Abstract Layered Glass Ribbons (Windows 11 Bloom Style) */}
                  <svg
                    viewBox="0 0 1200 720"
                    preserveAspectRatio="xMidYMid slice"
                    className="h-full w-full opacity-75"
                  >
                    <defs>
                      <linearGradient id="vxBloomA" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
                        <stop offset="55%" stopColor="#0284c7" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="vxBloomB" x1="100%" y1="0%" x2="15%" y2="100%">
                        <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.32" />
                        <stop offset="60%" stopColor="#0369a1" stopOpacity="0.24" />
                        <stop offset="100%" stopColor="#082f49" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M410,120 C590,40 820,160 880,350 C930,510 730,660 510,590 C320,530 250,210 410,120 Z"
                      fill="url(#vxBloomA)"
                    />
                    <path
                      d="M520,180 C680,120 960,220 940,410 C920,560 680,640 500,510 C370,410 380,240 520,180 Z"
                      fill="url(#vxBloomB)"
                    />
                    <path
                      d="M0,560 Q360,470 720,560 T1200,530 L1200,720 L0,720 Z"
                      fill="#040914"
                      fillOpacity="0.45"
                    />
                  </svg>
                </div>

                {/* Desktop Top Subtle Info Pill (Left clean, unobtrusive) */}
                <div className="relative z-10 flex items-center justify-between gap-2 px-2.5 pt-2.5 font-mono text-[10px] sm:px-4 sm:pt-3 sm:text-[11px]">
                  <span className="min-w-0 truncate text-slate-200/80 drop-shadow">
                    VERTEXA Virtual PC
                    <span className="hidden sm:inline"> · Windows Desktop Mode</span>
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`whitespace-nowrap rounded-md border px-2 py-0.5 backdrop-blur-md tabular-nums ${
                        quota.remaining === 0
                          ? 'border-rose-400/50 bg-rose-950/60 text-rose-200'
                          : 'border-cyan-300/35 bg-slate-950/55 text-cyan-200'
                      }`}
                    >
                      AI Runs Left: {quota.remaining}/{quota.max}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsMobileFullscreen((prev) => !prev)}
                      className="inline-flex sm:hidden items-center gap-1 rounded-md border border-white/20 bg-slate-950/70 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md transition hover:border-cyan-300/60"
                      aria-label={isMobileFullscreen ? 'Exit full screen' : 'Open Virtual PC full screen'}
                      title={isMobileFullscreen ? 'Exit full screen' : 'Full screen'}
                    >
                      {isMobileFullscreen ? (
                        <>
                          <Minimize2 className="h-3 w-3 text-cyan-300" />
                          <span>Exit</span>
                        </>
                      ) : (
                        <>
                          <Maximize2 className="h-3 w-3 text-cyan-300" />
                          <span>Full</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Desktop Workspace: Clean Minimal Icons Column + Active App Window */}
                <div className="relative z-10 flex min-h-0 min-w-0 flex-1 gap-2 p-2 sm:gap-4 sm:p-4">
                  {/* Minimal Clean Desktop Shortcuts (No Clutter!) */}
                  {!isWindowMaximized && (
                    <div className="hidden sm:flex w-[76px] shrink-0 flex-col gap-3 pt-1">
                      {(
                        [
                          { id: 'files', label: 'This PC' },
                          { id: 'browser', label: 'Chrome' },
                          { id: 'word', label: 'I am VERTEXA' },
                          { id: 'notes', label: 'Notepad' },
                          { id: 'whatsapp', label: 'WhatsApp' },
                        ] as const
                      ).map(({ id, label }) => {
                        const isFocused = activeApp === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => openAppWindow(id)}
                            className={`group flex flex-col items-center gap-1.5 rounded-lg p-1.5 text-center transition ${
                              isFocused
                                ? 'bg-white/15 ring-1 ring-white/30'
                                : 'hover:bg-white/10'
                            }`}
                          >
                            <OsAppIcon id={id} size="lg" />
                            <span className="w-full truncate text-[11px] font-medium leading-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                              {label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Active Window Container OR Clean Desktop View */}
                  <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                    {!activeApp ? (
                      <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-white/10 bg-slate-950/35 p-4 text-center backdrop-blur-[2px] sm:p-6">
                        <Monitor className="mb-2.5 h-9 w-9 text-cyan-300/80 sm:mb-3 sm:h-10 sm:w-10" />
                        <p className="font-display text-sm font-bold text-white drop-shadow sm:text-base">
                          Clean Desktop Workspace
                        </p>
                        <p className="mt-1 max-w-sm text-xs text-slate-200/85">
                          Click WhatsApp, Notepad, or MS Word in the bottom taskbar below — or speak
                          into the VERTEXA Live Mic to watch the AI work on any app.
                        </p>
                        {/* Mobile-only full desktop app grid (replaces hidden left desktop shortcuts column) */}
                        <div className="mt-4 grid w-full max-w-xs grid-cols-4 gap-2 sm:hidden">
                          {(
                            [
                              { id: 'files', label: 'This PC' },
                              { id: 'browser', label: 'Chrome' },
                              { id: 'word', label: 'MS Word' },
                              { id: 'notes', label: 'Notepad' },
                              { id: 'whatsapp', label: 'WhatsApp' },
                              { id: 'terminal', label: 'Terminal' },
                              { id: 'monitor', label: 'System' },
                            ] as const
                          ).map(({ id, label }) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => openAppWindow(id)}
                              className="flex flex-col items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-2 text-center transition hover:bg-white/15"
                            >
                              <OsAppIcon id={id} size="md" />
                              <span className="w-full truncate text-[10px] font-medium text-white">
                                {label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden rounded-xl border border-white/20 bg-[#0d1320]/95 shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-md">
                        {/* Authentic Windows-Style Title Bar */}
                        <div
                          className={`flex items-center justify-between gap-2 border-b border-white/10 px-2.5 py-2 sm:px-3 ${
                            activeApp === 'word'
                              ? 'bg-[#185ABD] text-white'
                              : activeApp === 'whatsapp'
                              ? 'bg-[#111b21] text-white'
                              : 'bg-[#151c2c] text-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <OsAppIcon id={activeApp} size="sm" />
                            <span className="truncate text-xs font-semibold">
                              {activeApp === 'word' && `${wordTitle} — Microsoft Word`}
                              {activeApp === 'notes' && `${noteTitle} — Notepad`}
                              {activeApp === 'whatsapp' && `WhatsApp Desktop — ${activeContact}`}
                              {activeApp === 'terminal' && 'Windows Terminal · bash — shaffan-os'}
                              {activeApp === 'files' && 'This PC — /home/visitor'}
                              {activeApp === 'browser' &&
                                (browserMode === 'preview'
                                  ? `${latestCodeTitle} — Live Code Runner · Google Chrome`
                                  : browserMode === 'youtube'
                                  ? `${activeYtVideo ? activeYtVideo.title : browserQuery || 'YouTube'} — Google Chrome`
                                  : `Google Chrome — ${browserOmnibox || browserUrl}`)}
                              {activeApp === 'monitor' && 'System Settings & Telemetry'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={minimizeActiveWindow}
                              className="rounded p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                              aria-label="Minimize window"
                              title="Minimize to taskbar"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.innerWidth < 640) {
                                  setIsMobileFullscreen((prev) => !prev);
                                } else {
                                  setIsWindowMaximized((prev) => !prev);
                                }
                              }}
                              className="rounded p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                              aria-label="Maximize window"
                              title={isWindowMaximized || isMobileFullscreen ? 'Restore size' : 'Maximize'}
                            >
                              {isMobileFullscreen ? (
                                <Minimize2 className="h-3 w-3" />
                              ) : isWindowMaximized ? (
                                <Maximize2 className="h-3 w-3" />
                              ) : (
                                <Square className="h-3 w-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => closeAppWindow(activeApp)}
                              className="rounded p-1.5 text-white/80 transition hover:bg-rose-500 hover:text-white"
                              aria-label="Close window"
                              title="Close app"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Window Content Area */}
                        <div ref={terminalScrollRef} className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-2 sm:p-4">
                          {/* 1. MICROSOFT WORD */}
                          {activeApp === 'word' && (
                            <div className="flex h-full min-h-[320px] min-w-0 flex-col gap-2.5 sm:min-h-[340px]">
                              {/* Word Mini Ribbon */}
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#141c2f] px-2.5 py-1.5 text-[11px] text-slate-300 sm:px-3">
                                <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
                                  <span className="shrink-0 font-semibold text-sky-300">Home</span>
                                  <span className="text-slate-600">|</span>
                                  <input
                                    type="text"
                                    value={wordTitle}
                                    onChange={(e) => setWordTitle(e.target.value)}
                                    className="min-w-0 flex-1 rounded border border-white/10 bg-[#0b101b] px-2 py-0.5 font-mono text-[11px] text-white focus:border-sky-400 focus:outline-none sm:w-52 sm:flex-none"
                                    aria-label="Word document filename"
                                  />
                                </div>
                                <div className="flex flex-wrap items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setWordBold((v) => !v)}
                                    className={`rounded p-1 transition ${
                                      wordBold ? 'bg-sky-500 text-white' : 'hover:bg-white/10'
                                    }`}
                                    title="Bold"
                                  >
                                    <Bold className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setWordItalic((v) => !v)}
                                    className={`rounded p-1 transition ${
                                      wordItalic ? 'bg-sky-500 text-white' : 'hover:bg-white/10'
                                    }`}
                                    title="Italic"
                                  >
                                    <Italic className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setWordAlign('left')}
                                    className={`rounded p-1 transition ${
                                      wordAlign === 'left' ? 'bg-white/15 text-white' : 'hover:bg-white/10'
                                    }`}
                                    title="Align Left"
                                  >
                                    <AlignLeft className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setWordAlign('center')}
                                    className={`rounded p-1 transition ${
                                      wordAlign === 'center' ? 'bg-white/15 text-white' : 'hover:bg-white/10'
                                    }`}
                                    title="Center"
                                  >
                                    <AlignCenter className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="ml-1 inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                                    <Save className="h-3 w-3" />
                                    Saved
                                  </span>
                                  <button
                                    type="button"
                                    onClick={downloadVirtualDoc}
                                    className="ml-1 inline-flex items-center gap-1 rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-medium text-sky-200 transition hover:bg-sky-500/35"
                                    title="Download as MS Word (.doc)"
                                  >
                                    <Download className="h-3 w-3" />
                                    .doc
                                  </button>
                                </div>
                              </div>

                              {/* Crisp White Word Document Page */}
                              <div className="flex flex-1 justify-center rounded-lg bg-[#182135] p-1.5 sm:p-4">
                                <textarea
                                  value={wordContent}
                                  onChange={(e) => setWordContent(e.target.value)}
                                  className={`min-h-[250px] w-full max-w-2xl resize-none rounded bg-white p-3 text-[13px] leading-relaxed text-slate-900 shadow-lg focus:outline-none sm:min-h-[265px] sm:p-5 ${
                                    wordBold ? 'font-bold' : 'font-normal'
                                  } ${wordItalic ? 'italic' : ''} ${
                                    wordAlign === 'center' ? 'text-center' : 'text-left'
                                  }`}
                                  placeholder="Type or ask VERTEXA to draft a document in MS Word..."
                                />
                              </div>
                            </div>
                          )}

                          {/* 2. WINDOWS NOTEPAD & CODE EDITOR */}
                          {activeApp === 'notes' && (
                            <div className="flex h-full min-h-[320px] min-w-0 flex-col gap-2 sm:min-h-[340px]">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 text-[11px] text-slate-400">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span>File</span>
                                  <span>Edit</span>
                                  <button
                                    type="button"
                                    onClick={downloadVirtualText}
                                    className="inline-flex items-center gap-1 rounded bg-cyan-500/15 px-2 py-0.5 text-[10px] font-medium text-cyan-200 transition hover:bg-cyan-500/30"
                                    title="Download file"
                                  >
                                    <Download className="h-3 w-3" />
                                    Export
                                  </button>
                                  {looksLikeHtmlCode(noteContent) && (
                                    <button
                                      type="button"
                                      onClick={() => runWebsitePreview(noteTitle, noteContent)}
                                      className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200 ring-1 ring-emerald-400/40 transition hover:bg-emerald-400 hover:text-slate-950"
                                      title="Run HTML website code inside Virtual Chrome"
                                    >
                                      <Play className="h-3 w-3" />
                                      Run in Chrome
                                    </button>
                                  )}
                                </div>
                                <input
                                  type="text"
                                  value={noteTitle}
                                  onChange={(e) => setNoteTitle(e.target.value)}
                                  className="w-full min-w-0 rounded border border-white/10 bg-[#070a12] px-2.5 py-1 font-mono text-[11px] text-cyan-300 focus:border-cyan-400/50 focus:outline-none sm:w-44"
                                  aria-label="Notepad filename"
                                />
                              </div>
                              <textarea
                                value={noteContent}
                                onChange={(e) => setNoteContent(e.target.value)}
                                className="min-h-[260px] w-full flex-1 resize-none rounded-lg border border-white/10 bg-[#080c15] p-2.5 font-mono text-[11px] leading-relaxed text-slate-100 focus:border-cyan-400/50 focus:outline-none sm:min-h-[285px] sm:p-3.5 sm:text-xs"
                              />
                            </div>
                          )}

                          {/* 3. WHATSAPP DESKTOP */}
                          {activeApp === 'whatsapp' && (
                            <div className="grid min-h-[320px] min-w-0 grid-cols-1 gap-2.5 sm:min-h-[340px] sm:grid-cols-12 sm:gap-3">
                              <div className="min-w-0 border-b border-white/10 pb-2 sm:col-span-4 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-2">
                                <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-emerald-400 sm:mb-2">
                                  Chats
                                </div>
                                <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 sm:block sm:space-y-1.5 sm:overflow-visible sm:pb-0">
                                  {Array.from(
                                    new Set([
                                      'Ahmed (Toyota Ops)',
                                      'Ali Kamran',
                                      'Client Support',
                                      ...whatsappMessages.map((m) => m.contact),
                                    ])
                                  ).map((contact) => (
                                    <button
                                      key={contact}
                                      type="button"
                                      onClick={() => setActiveContact(contact)}
                                      className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-left text-xs transition sm:w-full sm:whitespace-normal sm:py-2 ${
                                        activeContact === contact
                                          ? 'bg-emerald-500/20 text-emerald-200 font-semibold'
                                          : 'bg-white/5 text-slate-300 hover:bg-white/10 sm:bg-transparent sm:hover:bg-white/5'
                                      }`}
                                    >
                                      {contact}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="flex min-w-0 flex-col justify-between rounded-lg border border-white/10 bg-[#0b141a] p-2.5 sm:col-span-8 sm:p-3">
                                <div className="space-y-2.5 overflow-y-auto max-h-[245px]">
                                  {whatsappMessages
                                    .filter((m) => m.contact === activeContact)
                                    .map((m) => (
                                      <div
                                        key={m.id}
                                        className={`flex flex-col ${
                                          m.direction === 'out' ? 'items-end' : 'items-start'
                                        }`}
                                      >
                                        <div
                                          className={`max-w-[90%] break-words [overflow-wrap:anywhere] rounded-xl px-3 py-2 text-xs leading-relaxed sm:max-w-[85%] ${
                                            m.direction === 'out'
                                              ? 'bg-[#005c4b] text-emerald-50'
                                              : 'bg-[#202c33] text-slate-100'
                                          }`}
                                        >
                                          {m.text}
                                        </div>
                                        <span className="mt-1 font-mono text-[10px] text-slate-400">
                                          {m.direction === 'out' ? 'Hermes AI · ' : ''}
                                          {m.time}
                                        </span>
                                      </div>
                                    ))}
                                </div>

                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    const txt = waDraft.trim();
                                    if (!txt) return;
                                    setWhatsappMessages((prev) => [
                                      ...prev,
                                      {
                                        id: `wa_manual_${Date.now()}`,
                                        contact: activeContact,
                                        direction: 'out',
                                        text: txt,
                                        time: nowTime(),
                                      },
                                    ]);
                                    setWaDraft('');
                                  }}
                                  className="mt-3 flex items-center gap-2 border-t border-white/10 pt-2.5"
                                >
                                  <input
                                    type="text"
                                    value={waDraft}
                                    onChange={(e) => setWaDraft(e.target.value)}
                                    placeholder={`Message ${activeContact}...`}
                                    className="min-w-0 flex-1 rounded-lg bg-[#202c33] px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none"
                                  />
                                  <button
                                    type="submit"
                                    className="shrink-0 rounded-lg bg-[#25D366] px-2.5 py-1.5 text-xs font-semibold text-slate-950 hover:brightness-110"
                                  >
                                    Send
                                  </button>
                                </form>
                              </div>
                            </div>
                          )}

                          {/* 4. TERMINAL */}
                          {activeApp === 'terminal' && (
                            <div className="flex h-full min-h-[320px] min-w-0 flex-col justify-between font-mono text-[10.5px] sm:min-h-[340px] sm:text-xs">
                              <div className="space-y-1 overflow-x-auto whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed text-slate-200">
                                {terminalLines.map((line, i) => (
                                  <div
                                    key={i}
                                    className={
                                      line.startsWith('visitor@vertexa-vm')
                                        ? 'text-cyan-300 font-semibold'
                                        : 'text-slate-300'
                                    }
                                  >
                                    {line}
                                  </div>
                                ))}
                              </div>

                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  if (!terminalInput.trim()) return;
                                  executeLinuxShell(terminalInput);
                                  setTerminalInput('');
                                }}
                                className="mt-3 flex min-w-0 items-center gap-1.5 border-t border-white/10 pt-2.5 sm:gap-2"
                              >
                                <span className="shrink-0 text-emerald-400">
                                  <span className="hidden sm:inline">visitor@vertexa-vm</span>
                                  <span className="sm:hidden">vm</span>:~$
                                </span>
                                <input
                                  type="text"
                                  value={terminalInput}
                                  onChange={(e) => setTerminalInput(e.target.value)}
                                  placeholder="Type command (neofetch, ls -la, help)"
                                  className="min-w-0 flex-1 bg-transparent text-[11px] text-white placeholder-slate-600 focus:outline-none sm:text-xs"
                                />
                              </form>
                            </div>
                          )}

                          {/* 5. THIS PC / FILES EXPLORER */}
                          {activeApp === 'files' && (
                            <div className="grid min-h-[320px] min-w-0 grid-cols-1 gap-3 sm:min-h-[340px] sm:grid-cols-12 sm:gap-4">
                              <div className="max-h-[190px] min-w-0 space-y-1.5 overflow-y-auto border-b border-white/10 pb-2.5 sm:col-span-6 sm:max-h-none sm:border-b-0 sm:border-r sm:pb-0 sm:pr-2">
                                <div className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-500">
                                  This PC · /home/visitor ({files.length} items)
                                </div>
                                {files.map((item) => (
                                  <button
                                    key={item.path}
                                    type="button"
                                    onClick={() => setSelectedFile(item)}
                                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                                      selectedFile?.path === item.path
                                        ? 'bg-cyan-400/15 text-cyan-200'
                                        : 'text-slate-300 hover:bg-white/5'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2 truncate">
                                      {item.type === 'dir' ? (
                                        <Folder className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                                      ) : (
                                        <FileText className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                                      )}
                                      <span className="truncate font-mono">
                                        {item.path.replace('/home/visitor/', '')}
                                      </span>
                                    </span>
                                    <span className="ml-2 shrink-0 font-mono text-[10px] text-slate-500 tabular-nums">
                                      {item.type === 'dir' ? 'DIR' : `${item.size} B`}
                                    </span>
                                  </button>
                                ))}
                              </div>

                              <div className="flex min-w-0 flex-col sm:col-span-6">
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-slate-500">
                                  <span>File Preview</span>
                                  {selectedFile?.type === 'file' &&
                                    selectedFile.content &&
                                    looksLikeHtmlCode(selectedFile.content) && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          runWebsitePreview(
                                            selectedFile.name,
                                            selectedFile.content || ''
                                          )
                                        }
                                        className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200 ring-1 ring-emerald-400/40 transition hover:bg-emerald-400 hover:text-slate-950 normal-case"
                                      >
                                        <Play className="h-3 w-3" />
                                        Run in Chrome
                                      </button>
                                    )}
                                </div>
                                {selectedFile ? (
                                  <div className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-white/10 bg-[#070a12] p-3 font-mono text-[11px] text-slate-300 sm:text-xs">
                                    <div className="mb-2 break-all border-b border-white/10 pb-1.5 text-cyan-300">
                                      {selectedFile.path}
                                    </div>
                                    {selectedFile.type === 'dir' ? (
                                      <p className="text-slate-400">
                                        Folder updated at {selectedFile.updatedAt}. Ask Chronos to
                                        create files inside this path.
                                      </p>
                                    ) : (
                                      <pre className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed">
                                        {selectedFile.content || '(Empty file)'}
                                      </pre>
                                    )}
                                  </div>
                                ) : (
                                  <div className="flex min-h-[110px] flex-1 items-center justify-center rounded-lg border border-dashed border-white/10 p-4 text-xs text-slate-500">
                                    Select a file to inspect
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* 6. REAL GOOGLE CHROME & YOUTUBE BROWSER */}
                          {activeApp === 'browser' && (
                            <div className="flex min-h-[340px] w-full min-w-0 flex-col overflow-hidden rounded-lg border border-white/10 bg-[#0b0f17] sm:min-h-[355px]">
                              {/* Chrome Tab Strip */}
                              <div className="flex min-w-0 items-center gap-1.5 bg-[#121722] px-2 pt-2">
                                <div className="flex min-w-0 max-w-[calc(100%-36px)] items-center gap-2 rounded-t-lg border-x border-t border-white/10 bg-[#1e2636] px-2.5 py-1.5 text-[11px] font-medium text-white sm:max-w-[260px] sm:px-3">
                                  {browserMode === 'youtube' ? (
                                    <span className="inline-flex h-3.5 w-4.5 items-center justify-center rounded bg-[#FF0000] text-[8px] font-bold text-white">
                                      ▶
                                    </span>
                                  ) : browserMode === 'preview' ? (
                                    <Code className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                                  ) : (
                                    <Globe className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                                  )}
                                  <span className="truncate">
                                    {browserMode === 'preview'
                                      ? `${latestCodeTitle} — Live App`
                                      : browserMode === 'youtube'
                                      ? activeYtVideo
                                        ? activeYtVideo.title
                                        : browserQuery
                                        ? `${browserQuery} - YouTube`
                                        : 'YouTube'
                                      : browserMode === 'google'
                                      ? `${browserQuery || 'Google'} - Search`
                                      : browserMode === 'webpage'
                                      ? browserOmnibox.replace(/^https?:\/\//i, '')
                                      : 'New Tab'}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void navigateChrome('newtab', '')}
                                  className="rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                                  title="New Tab"
                                  aria-label="New Chrome Tab"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              {/* Chrome Omnibox & Navigation Toolbar */}
                              <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 bg-[#1e2636] px-2.5 py-2">
                                <button
                                  type="button"
                                  onClick={goChromeBack}
                                  disabled={browserHistoryIdx <= 0}
                                  className="rounded-md p-1.5 text-slate-300 transition hover:bg-white/10 disabled:opacity-35"
                                  title="Back"
                                >
                                  <ArrowLeft className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={goChromeForward}
                                  disabled={browserHistoryIdx >= browserHistory.length - 1}
                                  className="rounded-md p-1.5 text-slate-300 transition hover:bg-white/10 disabled:opacity-35"
                                  title="Forward"
                                >
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void navigateChrome(browserMode, browserQuery, { pushHistory: false })
                                  }
                                  className="rounded-md p-1.5 text-slate-300 transition hover:bg-white/10"
                                  title="Reload page"
                                >
                                  <RotateCw
                                    className={`h-3.5 w-3.5 ${browserLoading ? 'animate-spin text-cyan-300' : ''}`}
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void navigateChrome('newtab', '')}
                                  className="rounded-md p-1.5 text-slate-300 transition hover:bg-white/10"
                                  title="Home"
                                >
                                  <Home className="h-3.5 w-3.5" />
                                </button>

                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    handleChromeOmniboxSubmit(browserOmnibox);
                                  }}
                                  className="flex min-w-0 basis-full items-center gap-2 rounded-full border border-white/15 bg-[#0f141f] px-3 py-1 text-xs focus-within:border-sky-400 sm:min-w-[160px] sm:flex-1 sm:basis-auto"
                                >
                                  <Lock className="h-3 w-3 shrink-0 text-emerald-400" />
                                  <input
                                    type="text"
                                    value={browserOmnibox}
                                    onChange={(e) => setBrowserOmnibox(e.target.value)}
                                    placeholder="Search Google, type yt:query, or enter URL..."
                                    className="min-w-0 w-full bg-transparent text-[11px] text-slate-100 placeholder-slate-500 focus:outline-none"
                                  />
                                </form>
                              </div>

                              {/* Chrome Quick Bookmarks Bar */}
                              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-white/10 bg-[#181f2d] px-2.5 py-1.5 text-[10px] sm:flex-wrap sm:overflow-visible">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void navigateChrome('youtube', ytSearchInput || 'Toyota Fortuner review')
                                  }
                                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded px-2 py-0.5 font-medium transition ${
                                    browserMode === 'youtube'
                                      ? 'bg-[#FF0000]/20 text-rose-200 ring-1 ring-rose-500/40'
                                      : 'text-slate-300 hover:bg-white/10'
                                  }`}
                                >
                                  <span className="inline-block h-2 w-2.5 rounded-[2px] bg-[#FF0000]" />
                                  YouTube
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void navigateChrome('google', browserQuery || 'AI Agents automation 2025')
                                  }
                                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded px-2 py-0.5 font-medium transition ${
                                    browserMode === 'google'
                                      ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                                      : 'text-slate-300 hover:bg-white/10'
                                  }`}
                                >
                                  <Search className="h-2.5 w-2.5 text-sky-400" />
                                  Google
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void navigateChrome('webpage', 'https://en.wikipedia.org/wiki/Artificial_intelligence')
                                  }
                                  className="shrink-0 whitespace-nowrap rounded px-2 py-0.5 text-slate-300 transition hover:bg-white/10"
                                >
                                  Wikipedia AI
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void navigateChrome('youtube', 'Shaffan Masud AI automation')}
                                  className="shrink-0 whitespace-nowrap rounded px-2 py-0.5 text-slate-300 transition hover:bg-white/10"
                                >
                                  AI Demos
                                </button>
                                {(latestCodeHtml || looksLikeHtmlCode(noteContent)) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      runWebsitePreview(
                                        latestCodeTitle || noteTitle,
                                        latestCodeHtml || noteContent
                                      )
                                    }
                                    className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded px-2 py-0.5 font-medium transition ${
                                      browserMode === 'preview'
                                        ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                                        : 'text-emerald-300 hover:bg-white/10'
                                    }`}
                                  >
                                    <Code className="h-2.5 w-2.5" />
                                    Website Preview
                                  </button>
                                )}
                              </div>

                              {/* Chrome Page Viewport */}
                              <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-2 sm:p-3">
                                {browserError && (
                                  <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                                    {browserError}
                                  </div>
                                )}

                                {/* MODE A: NEW TAB */}
                                {browserMode === 'newtab' && (
                                  <div className="flex min-h-[255px] flex-col items-center justify-center gap-4 text-center py-4">
                                    <div className="font-display text-2xl font-extrabold tracking-tight text-white">
                                      <span className="text-[#4285F4]">G</span>
                                      <span className="text-[#EA4335]">o</span>
                                      <span className="text-[#FBBC05]">o</span>
                                      <span className="text-[#4285F4]">g</span>
                                      <span className="text-[#34A853]">l</span>
                                      <span className="text-[#EA4335]">e</span>
                                      <span className="ml-2 text-xs font-mono font-normal text-slate-400">
                                        Virtual Chrome
                                      </span>
                                    </div>
                                    <form
                                      onSubmit={(e) => {
                                        e.preventDefault();
                                        handleChromeOmniboxSubmit(ytSearchInput || 'Toyota Fortuner 2025');
                                      }}
                                      className="flex w-full max-w-md items-center gap-2 rounded-full border border-white/15 bg-[#151c2a] px-3.5 py-2"
                                    >
                                      <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                      <input
                                        type="text"
                                        value={ytSearchInput}
                                        onChange={(e) => setYtSearchInput(e.target.value)}
                                        placeholder="Search Google or click YouTube..."
                                        className="w-full bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void navigateChrome(
                                            'youtube',
                                            ytSearchInput.trim() || 'Toyota Fortuner review'
                                          )
                                        }
                                        className="shrink-0 rounded-full bg-[#FF0000] px-2.5 py-1 text-[10px] font-bold text-white transition hover:brightness-110"
                                      >
                                        YouTube
                                      </button>
                                    </form>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full max-w-md pt-1">
                                      {[
                                        {
                                          title: 'YouTube',
                                          sub: 'Live Video Search',
                                          action: () => void navigateChrome('youtube', 'Toyota Fortuner review'),
                                        },
                                        {
                                          title: 'Google',
                                          sub: 'Live Web Search',
                                          action: () => void navigateChrome('google', 'Latest AI Agents 2025'),
                                        },
                                        {
                                          title: 'Wikipedia',
                                          sub: 'AI Encyclopedia',
                                          action: () =>
                                            void navigateChrome(
                                              'webpage',
                                              'https://en.wikipedia.org/wiki/Artificial_intelligence'
                                            ),
                                        },
                                        {
                                          title: 'Music & Tech',
                                          sub: 'Coke Studio Live',
                                          action: () => void navigateChrome('youtube', 'Coke Studio Pakistan'),
                                        },
                                      ].map((tile) => (
                                        <button
                                          key={tile.title}
                                          type="button"
                                          onClick={tile.action}
                                          className="rounded-xl border border-white/10 bg-[#141b29] p-2.5 text-left transition hover:border-cyan-400/50 hover:bg-[#1a2436]"
                                        >
                                          <div className="text-xs font-semibold text-white">{tile.title}</div>
                                          <div className="text-[10px] text-slate-400">{tile.sub}</div>
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* MODE B: AUTHENTIC YOUTUBE UI + REAL VIDEO PLAYER */}
                                {browserMode === 'youtube' && (
                                  <div className="space-y-3">
                                    {/* YouTube Header Bar */}
                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0f0f0f] px-3 py-2 border border-white/10">
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <span className="inline-flex h-5 w-7 items-center justify-center rounded-md bg-[#FF0000] text-[10px] font-bold text-white">
                                          ▶
                                        </span>
                                        <span className="font-display text-sm font-bold tracking-tight text-white">
                                          YouTube
                                        </span>
                                      </div>

                                      <form
                                        onSubmit={(e) => {
                                          e.preventDefault();
                                          void navigateChrome('youtube', ytSearchInput);
                                        }}
                                        className="flex min-w-0 basis-full items-center overflow-hidden rounded-full border border-white/20 bg-[#121212] sm:min-w-[180px] sm:max-w-md sm:flex-1 sm:basis-auto"
                                      >
                                        <input
                                          type="text"
                                          value={ytSearchInput}
                                          onChange={(e) => setYtSearchInput(e.target.value)}
                                          placeholder="Search YouTube..."
                                          className="min-w-0 w-full bg-transparent px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none"
                                        />
                                        <button
                                          type="submit"
                                          className="shrink-0 border-l border-white/15 bg-[#222222] px-3 py-1.5 text-slate-200 transition hover:bg-[#303030]"
                                          aria-label="Search YouTube"
                                        >
                                          <Search className="h-3.5 w-3.5" />
                                        </button>
                                      </form>
                                    </div>

                                    {/* Category Chips */}
                                    <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
                                      {[
                                        'Toyota Fortuner review',
                                        'AI Automation 2025',
                                        'Coke Studio Pakistan',
                                        'Coding Tutorial',
                                        'Tech News',
                                      ].map((chip) => (
                                        <button
                                          key={chip}
                                          type="button"
                                          onClick={() => void navigateChrome('youtube', chip)}
                                          className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium transition ${
                                            browserQuery.toLowerCase() === chip.toLowerCase()
                                              ? 'bg-white text-slate-950'
                                              : 'bg-white/10 text-slate-200 hover:bg-white/20'
                                          }`}
                                        >
                                          {chip}
                                        </button>
                                      ))}
                                    </div>

                                    {/* Real Embedded YouTube Player */}
                                    {activeYtVideo && (
                                      <div className="rounded-xl border border-white/15 bg-black overflow-hidden">
                                        <div className="relative aspect-video w-full bg-black">
                                          <iframe
                                            key={activeYtVideo.videoId}
                                            src={`https://www.youtube.com/embed/${activeYtVideo.videoId}?autoplay=1&rel=0`}
                                            title={activeYtVideo.title}
                                            className="h-full w-full"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                          />
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#141414] px-3 py-2">
                                          <div className="min-w-0 flex-1">
                                            <div className="line-clamp-2 text-xs font-bold text-white sm:truncate">
                                              {activeYtVideo.title}
                                            </div>
                                            <div className="text-[10px] text-slate-400">
                                              {activeYtVideo.channel}
                                              {activeYtVideo.views ? ` · ${activeYtVideo.views}` : ''}
                                            </div>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => setActiveYtVideo(null)}
                                            className="shrink-0 rounded-md border border-white/15 px-2.5 py-1 text-[10px] font-medium text-slate-200 hover:bg-white/10"
                                          >
                                            Close Player
                                          </button>
                                        </div>
                                      </div>
                                    )}

                                    {/* Live YouTube Results Grid */}
                                    {browserLoading ? (
                                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                        {[1, 2, 3, 4].map((n) => (
                                          <div
                                            key={n}
                                            className="h-24 animate-pulse rounded-lg bg-white/5 border border-white/10"
                                          />
                                        ))}
                                      </div>
                                    ) : ytVideos.length > 0 ? (
                                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                        {ytVideos.map((vid) => {
                                          const isPlaying = activeYtVideo?.videoId === vid.videoId;
                                          return (
                                            <button
                                              key={vid.videoId}
                                              type="button"
                                              onClick={() => setActiveYtVideo(vid)}
                                              className={`group flex w-full min-w-0 gap-2 rounded-lg border p-2 text-left transition sm:gap-2.5 ${
                                                isPlaying
                                                  ? 'border-rose-500/60 bg-rose-500/10'
                                                  : 'border-white/10 bg-[#121620] hover:border-white/25 hover:bg-[#191f2d]'
                                              }`}
                                            >
                                              <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md bg-slate-900 sm:w-28">
                                                <img
                                                  src={vid.thumbnail}
                                                  alt={vid.title}
                                                  referrerPolicy="no-referrer"
                                                  onError={(e) => {
                                                    e.currentTarget.style.display = 'none';
                                                  }}
                                                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                                />
                                                <span className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition group-hover:opacity-100">
                                                  <Play className="h-4 w-4 fill-white text-white" />
                                                </span>
                                                {vid.duration && (
                                                  <span className="absolute bottom-1 right-1 rounded bg-black/85 px-1 py-0.5 font-mono text-[9px] font-semibold text-white">
                                                    {vid.duration}
                                                  </span>
                                                )}
                                              </div>
                                              <div className="min-w-0 flex-1">
                                                <div className="line-clamp-2 text-[11px] font-semibold leading-snug text-white">
                                                  {vid.title}
                                                </div>
                                                <div className="mt-1 truncate text-[10px] text-slate-400">
                                                  {vid.channel}
                                                </div>
                                                {(vid.views || vid.published) && (
                                                  <div className="truncate text-[10px] text-slate-500">
                                                    {[vid.views, vid.published].filter(Boolean).join(' · ')}
                                                  </div>
                                                )}
                                              </div>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <div className="rounded-lg border border-dashed border-white/15 p-6 text-center text-xs text-slate-400">
                                        Search anything above or ask VERTEXA via Live Mic: &ldquo;YouTube par
                                        Toyota Fortuner search karo&rdquo;.
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* MODE C: LIVE GOOGLE SEARCH / WEBPAGE READER */}
                                {(browserMode === 'google' || browserMode === 'webpage') && (
                                  <div className="space-y-3">
                                    {browserMode === 'google' && (
                                      <form
                                        onSubmit={(e) => {
                                          e.preventDefault();
                                          void navigateChrome('google', ytSearchInput || browserQuery);
                                        }}
                                        className="flex items-center gap-2 rounded-full border border-white/15 bg-[#151c2a] px-3.5 py-1.5"
                                      >
                                        <span className="font-display text-xs font-bold text-sky-400">G</span>
                                        <input
                                          type="text"
                                          value={ytSearchInput}
                                          onChange={(e) => setYtSearchInput(e.target.value)}
                                          placeholder="Search Google..."
                                          className="w-full bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none"
                                        />
                                        <button
                                          type="submit"
                                          className="text-sky-300 hover:text-white"
                                          aria-label="Search Google"
                                        >
                                          <Search className="h-3.5 w-3.5" />
                                        </button>
                                      </form>
                                    )}

                                    {browserLoading ? (
                                      <div className="space-y-2 py-4">
                                        <div className="h-4 w-40 animate-pulse rounded bg-white/10" />
                                        <div className="h-20 animate-pulse rounded-lg bg-white/5" />
                                      </div>
                                    ) : (
                                      <>
                                        <div className="min-w-0 rounded-xl border border-white/10 bg-[#121826] p-3 space-y-2 sm:p-3.5">
                                          <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                                              {browserMode === 'webpage'
                                                ? 'Live Webpage Reader'
                                                : 'Google Live Grounded Overview'}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                void navigateChrome('youtube', browserQuery || 'tech')
                                              }
                                              className="shrink-0 rounded bg-[#FF0000]/20 px-2 py-0.5 text-[10px] font-semibold text-rose-200 hover:bg-[#FF0000]/35"
                                            >
                                              Switch to YouTube →
                                            </button>
                                          </div>
                                          <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-slate-200">
                                            {browserSummary}
                                          </p>
                                        </div>

                                        {googleSources.length > 0 && (
                                          <div className="space-y-1.5">
                                            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                                              Verified Web Results ({googleSources.length})
                                            </div>
                                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                              {googleSources.map((src, idx) => (
                                                <div
                                                  key={`${src.url}-${idx}`}
                                                  className="flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#121826] px-3 py-2 transition hover:border-sky-400/40"
                                                >
                                                  <button
                                                    type="button"
                                                    onClick={() => void navigateChrome('webpage', src.url)}
                                                    className="min-w-0 flex-1 text-left"
                                                  >
                                                    <div className="truncate text-xs font-semibold text-sky-300 hover:underline">
                                                      {src.title}
                                                    </div>
                                                    <div className="truncate font-mono text-[10px] text-slate-400">
                                                      {src.url}
                                                    </div>
                                                  </button>
                                                  <a
                                                    href={src.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="shrink-0 rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                                                    title="Open in real tab"
                                                  >
                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                  </a>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        )}
                                      </>
                                    )}
                                  </div>
                                )}

                                {/* MODE D: SANDBOXED LIVE WEBSITE CODE PREVIEW */}
                                {browserMode === 'preview' && (
                                  <div className="min-w-0 space-y-2.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#121826] px-2.5 py-2 sm:px-3">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setPreviewTab('render')}
                                          className={`rounded-md px-2 py-1 text-[10px] font-semibold transition sm:px-2.5 sm:text-[11px] ${
                                            previewTab === 'render'
                                              ? 'bg-emerald-400 text-slate-950'
                                              : 'text-slate-300 hover:bg-white/10'
                                          }`}
                                        >
                                          Live Website Preview
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setPreviewTab('code')}
                                          className={`rounded-md px-2 py-1 text-[10px] font-semibold transition sm:px-2.5 sm:text-[11px] ${
                                            previewTab === 'code'
                                              ? 'bg-cyan-400 text-slate-950'
                                              : 'text-slate-300 hover:bg-white/10'
                                          }`}
                                        >
                                          HTML Source Code
                                        </button>
                                      </div>

                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => openAppWindow('notes')}
                                          className="rounded-md border border-white/15 px-2 py-1 text-[10px] font-medium text-slate-200 transition hover:bg-white/10 sm:px-2.5"
                                        >
                                          Edit in Notepad
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            downloadWebsiteHtml(latestCodeTitle, latestCodeHtml)
                                          }
                                          className="inline-flex items-center gap-1 rounded-md bg-cyan-500/20 px-2 py-1 text-[10px] font-semibold text-cyan-200 transition hover:bg-cyan-500/35 sm:px-2.5"
                                        >
                                          <Download className="h-3 w-3" />
                                          .html
                                        </button>
                                      </div>
                                    </div>

                                    {latestCodeHtml ? (
                                      previewTab === 'render' ? (
                                        <iframe
                                          title={`${latestCodeTitle} live website preview`}
                                          srcDoc={latestCodeHtml}
                                          sandbox="allow-scripts"
                                          className={`w-full rounded-lg border border-white/15 bg-white ${
                                            isMobileFullscreen ? 'h-[52dvh] sm:h-[315px]' : 'h-[280px] sm:h-[315px]'
                                          }`}
                                        />
                                      ) : (
                                        <pre
                                          className={`w-full max-w-full overflow-auto rounded-lg border border-white/10 bg-[#070a12] p-3 font-mono text-[11px] leading-relaxed text-emerald-200 ${
                                            isMobileFullscreen ? 'h-[52dvh] sm:h-[315px]' : 'h-[280px] sm:h-[315px]'
                                          }`}
                                        >
                                          {latestCodeHtml}
                                        </pre>
                                      )
                                    ) : (
                                      <div className="rounded-lg border border-dashed border-white/15 p-6 text-center text-xs text-slate-400">
                                        No website code generated yet. Ask VERTEXA: &ldquo;Coffee shop ki
                                        website ka code likho aur Chrome mein run karo&rdquo;.
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* 7. SYSTEM MONITOR */}
                          {activeApp === 'monitor' && (
                            <div className="min-w-0 min-h-[320px] space-y-5 sm:min-h-[340px]">
                              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                                <div className="min-w-0 rounded-lg border border-white/10 bg-[#070a12] p-2.5 sm:p-3">
                                  <div className="truncate font-mono text-[9px] text-slate-500 sm:text-[11px]">OPEN WINDOWS</div>
                                  <div className="mt-1 font-mono text-base font-bold text-white tabular-nums sm:text-xl">
                                    {openApps.length} / 7
                                  </div>
                                </div>
                                <div className="min-w-0 rounded-lg border border-white/10 bg-[#070a12] p-2.5 sm:p-3">
                                  <div className="truncate font-mono text-[9px] text-slate-500 sm:text-[11px]">SANDBOX FILES</div>
                                  <div className="mt-1 font-mono text-base font-bold text-cyan-300 tabular-nums sm:text-xl">
                                    {files.length}
                                  </div>
                                </div>
                                <div className="min-w-0 rounded-lg border border-white/10 bg-[#070a12] p-2.5 sm:p-3">
                                  <div className="truncate font-mono text-[9px] text-slate-500 sm:text-[11px]">ACTIVE PROFILE</div>
                                  <div className="mt-1 truncate font-mono text-xs font-semibold text-emerald-300 sm:text-sm">
                                    Shaffan-OS
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <label className="block rounded-lg border border-white/10 bg-[#070a12] p-3 text-xs">
                                  <div className="mb-2 flex justify-between font-mono">
                                    <span className="text-slate-300">System Volume</span>
                                    <span className="text-cyan-300 tabular-nums">{volume}%</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    value={volume}
                                    onChange={(e) => setVolume(Number(e.target.value))}
                                    className="w-full accent-cyan-400"
                                  />
                                </label>

                                <label className="block rounded-lg border border-white/10 bg-[#070a12] p-3 text-xs">
                                  <div className="mb-2 flex justify-between font-mono">
                                    <span className="text-slate-300">Display Brightness</span>
                                    <span className="text-amber-300 tabular-nums">{brightness}%</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={45}
                                    max={100}
                                    value={brightness}
                                    onChange={(e) => setBrightness(Number(e.target.value))}
                                    className="w-full accent-amber-400"
                                  />
                                </label>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Windows Start Menu Popover (anchored bottom-left above Power Bar) */}
                <AnimatePresence>
                  {startMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 12, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.97 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute bottom-14 left-2 right-2 z-30 w-auto max-w-[calc(100%-1rem)] rounded-xl border border-white/20 bg-[#0f172a]/95 p-3.5 shadow-2xl backdrop-blur-xl sm:left-3 sm:right-auto sm:w-80 sm:p-4"
                    >
                      <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                        <span className="font-display text-xs font-bold text-white">
                          VERTEXA Desktop Apps
                        </span>
                        <span className="font-mono text-[10px] text-cyan-300">shaffan-os</span>
                      </div>
                      {/* Mobile Search (replaces hidden md:flex taskbar search so zero features are lost) */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const q = taskbarSearch.trim();
                          if (!q) return;
                          const low = q.toLowerCase();
                          setTaskbarSearch('');
                          setStartMenuOpen(false);
                          if (low === 'word' || low === 'ms word') openAppWindow('word');
                          else if (low === 'notepad' || low === 'notes') openAppWindow('notes');
                          else if (low === 'whatsapp') openAppWindow('whatsapp');
                          else if (low === 'terminal' || low === 'cmd') openAppWindow('terminal');
                          else if (low === 'files' || low === 'this pc') openAppWindow('files');
                          else if (low === 'browser' || low === 'chrome') openAppWindow('browser');
                          else if (low === 'youtube' || low === 'yt') {
                            void navigateChrome('youtube', 'Toyota Fortuner review');
                          } else void runVertexaCommand(q);
                        }}
                        className="mb-3 flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/95 px-2.5 py-1.5 text-slate-900 shadow-inner md:hidden"
                      >
                        <Search className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                        <input
                          type="text"
                          value={taskbarSearch}
                          onChange={(e) => setTaskbarSearch(e.target.value)}
                          placeholder="Search apps or ask VERTEXA..."
                          className="min-w-0 w-full bg-transparent text-xs font-medium text-slate-900 placeholder-slate-500 focus:outline-none"
                        />
                      </form>
                      <div className="grid grid-cols-4 gap-2">
                        {(
                          [
                            { id: 'word', label: 'MS Word' },
                            { id: 'notes', label: 'Notepad' },
                            { id: 'whatsapp', label: 'WhatsApp' },
                            { id: 'terminal', label: 'Terminal' },
                            { id: 'files', label: 'This PC' },
                            { id: 'browser', label: 'Chrome' },
                            { id: 'monitor', label: 'System' },
                          ] as const
                        ).map(({ id, label }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => openAppWindow(id)}
                            className="flex flex-col items-center gap-1.5 rounded-lg p-2 text-center transition hover:bg-white/10"
                          >
                            <OsAppIcon id={id} size="md" />
                            <span className="text-[10px] font-medium text-slate-200 truncate w-full">
                              {label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Windows Quick Settings Flyout (anchored bottom-right above Power Bar) */}
                <AnimatePresence>
                  {quickTrayOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 12, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.97 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute bottom-14 left-2 right-2 z-30 w-auto max-w-[calc(100%-1rem)] space-y-3.5 rounded-xl border border-white/20 bg-[#0f172a]/95 p-4 shadow-2xl backdrop-blur-xl sm:left-auto sm:right-3 sm:w-68"
                    >
                      <div className="flex items-center justify-between border-b border-white/10 pb-2">
                        <span className="font-display text-xs font-bold text-white">Quick Settings</span>
                        <button
                          type="button"
                          onClick={() => openAppWindow('monitor')}
                          className="font-mono text-[10px] text-cyan-300 hover:underline"
                        >
                          All Settings →
                        </button>
                      </div>

                      <label className="block text-xs">
                        <div className="mb-1.5 flex items-center justify-between font-mono text-[11px]">
                          <span className="inline-flex items-center gap-1.5 text-slate-200">
                            <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
                            Volume
                          </span>
                          <span className="text-cyan-300 tabular-nums">{volume}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={volume}
                          onChange={(e) => setVolume(Number(e.target.value))}
                          className="w-full accent-cyan-400"
                        />
                      </label>

                      <label className="block text-xs">
                        <div className="mb-1.5 flex items-center justify-between font-mono text-[11px]">
                          <span className="inline-flex items-center gap-1.5 text-slate-200">
                            <Sun className="h-3.5 w-3.5 text-amber-300" />
                            Brightness
                          </span>
                          <span className="text-amber-300 tabular-nums">{brightness}%</span>
                        </div>
                        <input
                          type="range"
                          min={45}
                          max={100}
                          value={brightness}
                          onChange={(e) => setBrightness(Number(e.target.value))}
                          className="w-full accent-amber-400"
                        />
                      </label>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (voiceEnabled) {
                              stopAllSpeech();
                              stopLivePlaybackQueue();
                            }
                            setVoiceEnabled((prev) => !prev);
                          }}
                          className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[11px] font-semibold transition ${
                            voiceEnabled
                              ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                              : 'border-white/15 bg-white/5 text-slate-400'
                          }`}
                        >
                          {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                          {voiceEnabled ? 'Voice On' : 'Muted'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setVoiceLang((prev) => (prev === 'ur-PK' ? 'en-US' : 'ur-PK'))}
                          className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2 py-2 font-mono text-[11px] font-semibold text-slate-200 transition hover:bg-white/10"
                        >
                          {voiceLang === 'ur-PK' ? 'Lang: UR/EN' : 'Lang: ENG'}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* BOTTOM WINDOWS TASKBAR ("POWER BAR") */}
                <div className="relative z-20 flex min-w-0 items-center justify-between gap-1 border-t border-white/15 bg-[#0c1324]/95 px-1.5 py-1.5 backdrop-blur-xl sm:gap-2 sm:px-2.5">
                  {/* Left: Windows Start Logo + Taskbar Search Bar */}
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setQuickTrayOpen(false);
                        setStartMenuOpen((prev) => !prev);
                      }}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                        startMenuOpen
                          ? 'bg-sky-500/25 text-sky-300'
                          : 'text-sky-400 hover:bg-white/10 hover:text-sky-300'
                      }`}
                      title="Start Menu"
                      aria-label="Open Start Menu"
                    >
                      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
                        <path d="M3 3h8.5v8.5H3V3zm9.5 0H21v8.5h-8.5V3zM3 12.5h8.5V21H3v-8.5zm9.5 0H21V21h-8.5v-8.5z" />
                      </svg>
                    </button>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const q = taskbarSearch.trim();
                        if (!q) return;
                        const low = q.toLowerCase();
                        setTaskbarSearch('');
                        if (low === 'word' || low === 'ms word') openAppWindow('word');
                        else if (low === 'notepad' || low === 'notes') openAppWindow('notes');
                        else if (low === 'whatsapp') openAppWindow('whatsapp');
                        else if (low === 'terminal' || low === 'cmd') openAppWindow('terminal');
                        else if (low === 'files' || low === 'this pc') openAppWindow('files');
                        else if (low === 'browser' || low === 'chrome') openAppWindow('browser');
                        else if (low === 'youtube' || low === 'yt') {
                          void navigateChrome('youtube', 'Toyota Fortuner review');
                        } else void runVertexaCommand(q);
                      }}
                      className="hidden md:flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/95 px-2.5 py-1.5 text-slate-900 shadow-inner w-44 lg:w-52"
                    >
                      <Search className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <input
                        type="text"
                        value={taskbarSearch}
                        onChange={(e) => setTaskbarSearch(e.target.value)}
                        placeholder="Type here to search"
                        className="w-full bg-transparent text-[11px] font-medium text-slate-900 placeholder-slate-500 focus:outline-none"
                      />
                    </form>
                  </div>

                  {/* Center: Pinned Power Bar App Icons (WhatsApp, Notepad, MS Word, Terminal, This PC, Chrome, System) */}
                  <div className="no-scrollbar flex min-w-0 flex-1 items-center justify-start gap-0.5 overflow-x-auto py-0.5 sm:justify-center sm:gap-1.5">
                    {(
                      [
                        { id: 'files', label: 'This PC' },
                        { id: 'whatsapp', label: 'WhatsApp' },
                        { id: 'notes', label: 'Notepad' },
                        { id: 'word', label: 'MS Word' },
                        { id: 'terminal', label: 'Terminal' },
                        { id: 'browser', label: 'Chrome' },
                        { id: 'monitor', label: 'System' },
                      ] as const
                    ).map(({ id, label }) => {
                      const isOpen = openApps.includes(id);
                      const isFocused = activeApp === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleTaskbarAppClick(id)}
                          title={label}
                          aria-label={label}
                          className={`group relative flex h-9 min-w-[34px] shrink-0 flex-col items-center justify-center rounded-lg px-1 transition sm:min-w-[36px] sm:px-1.5 ${
                            isFocused
                              ? 'bg-white/15 ring-1 ring-white/25'
                              : isOpen
                              ? 'bg-white/5 hover:bg-white/12'
                              : 'hover:bg-white/10'
                          }`}
                        >
                          <OsAppIcon id={id} size="md" />
                          <span
                            className={`mt-0.5 h-[2.5px] rounded-full transition-all ${
                              isFocused
                                ? 'w-4 bg-cyan-400'
                                : isOpen
                                ? 'w-1.5 bg-slate-400'
                                : 'w-0 bg-transparent'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  {/* Right: Windows System Tray (Wi-Fi, Volume, Language, Live Time & Date) */}
                  <div className="flex shrink-0 items-center gap-1 pl-0.5 text-[11px] text-slate-200 sm:gap-2.5 sm:pl-1">
                    <button
                      type="button"
                      onClick={() => {
                        setStartMenuOpen(false);
                        setQuickTrayOpen((prev) => !prev);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 transition ${
                        quickTrayOpen ? 'bg-white/15' : 'hover:bg-white/10'
                      }`}
                      title={`Quick Settings · Volume: ${volume}%`}
                      aria-label="Open Quick Settings"
                    >
                      <Wifi className="hidden h-3.5 w-3.5 text-slate-200 sm:block" />
                      {volume === 0 ? (
                        <VolumeX className="h-3.5 w-3.5 text-rose-300" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setVoiceLang((prev) => (prev === 'ur-PK' ? 'en-US' : 'ur-PK'))}
                      className="hidden sm:inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-200 hover:bg-white/10"
                      title="Toggle voice language (ENG / UR)"
                    >
                      {voiceLang === 'ur-PK' ? 'UR/EN' : 'ENG'}
                    </button>

                    <div className="whitespace-nowrap pr-0.5 text-right font-mono text-[9.5px] leading-tight tabular-nums sm:text-[10px]">
                      <div className="text-white">
                        {trayClock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div className="text-slate-400">
                        {trayClock.toLocaleDateString('en-GB')}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={minimizeActiveWindow}
                      className="h-7 w-1.5 rounded-full bg-white/15 transition hover:bg-cyan-400"
                      title="Show Desktop"
                      aria-label="Minimize all windows"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Clean 1-Click AI Demo Prompts Row Below Monitor */}
            <div className="min-w-0 rounded-xl border border-white/10 bg-[#0a0f1c] p-3 space-y-2 sm:p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                <span>1-Click AI Demo Commands (Website Code · Chrome · YouTube · MS Word)</span>
                <span className="shrink-0 text-cyan-300 tabular-nums">
                  {quota.remaining}/{quota.max} demo runs left
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_DEMO_PROMPTS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    disabled={isSending || quota.limitReached}
                    onClick={() => void runVertexaCommand(sample)}
                    title={sample}
                    className="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-[#101728] px-2.5 py-1.5 text-left text-[11px] leading-snug text-slate-200 transition hover:border-cyan-400/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-45 whitespace-normal break-words"
                  >
                    <Play className="h-2.5 w-2.5 shrink-0 text-cyan-300" />
                    <span>{sample}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT 4 COLS: VERTEXA ORCHESTRATOR CONSOLE */}
          <div className="flex w-full min-w-0 flex-col justify-between gap-4 rounded-2xl border border-white/15 bg-[#0b101b] p-3.5 sm:p-5 lg:col-span-4">
            {/* Orb + Voice Toggle */}
            <div className="min-w-0 space-y-4">
              <div className="flex min-w-0 items-center justify-between gap-2 border-b border-white/10 pb-3">
                <OrbVisualizer
                  status={orbStatus}
                  volumeLevel={orbVolume}
                  assignedAgentName={activeAgentName}
                  onOrbClick={toggleVoiceCapture}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (voiceEnabled) {
                      stopAllSpeech();
                      stopLivePlaybackQueue();
                    }
                    setVoiceEnabled((prev) => !prev);
                  }}
                  className="shrink-0 self-start rounded-lg border border-white/10 bg-[#111828] p-2 text-slate-300 transition hover:text-white"
                  title={voiceEnabled ? 'Mute voice output' : 'Enable voice output'}
                >
                  {voiceEnabled ? <Volume2 className="h-4 w-4 text-cyan-300" /> : <VolumeX className="h-4 w-4" />}
                </button>
              </div>

              {/* Prominent Top Status / Error Banner (always visible without scrolling) */}
              {apiError && (
                <div className="flex items-start justify-between gap-2 rounded-xl border border-amber-400/45 bg-amber-500/12 px-3 py-2.5 text-xs leading-relaxed text-amber-100">
                  <span>{apiError}</span>
                  <button
                    type="button"
                    onClick={() => setApiError(null)}
                    className="shrink-0 rounded px-1.5 py-0.5 text-amber-200/80 transition hover:bg-white/10 hover:text-white"
                    aria-label="Dismiss message"
                  >
                    &times;
                  </button>
                </div>
              )}

              {!quota.limitReached && (
                <motion.button
                  type="button"
                  onClick={toggleVoiceCapture}
                  whileHover={{ y: -2, scale: 1.01 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className={`group relative w-full cursor-pointer overflow-hidden rounded-2xl border p-3 text-left transition sm:p-4 ${
                    liveSessionActive || isListening
                      ? 'border-rose-400 bg-gradient-to-r from-rose-600/30 via-rose-500/20 to-amber-500/15 shadow-[0_14px_34px_rgba(244,63,94,0.35)]'
                      : isLiveConnecting
                      ? 'border-amber-400/70 bg-gradient-to-r from-amber-500/20 to-cyan-500/10 shadow-[0_12px_30px_rgba(245,158,11,0.22)]'
                      : 'border-cyan-300/65 bg-gradient-to-r from-cyan-500/25 via-sky-500/15 to-emerald-500/25 shadow-[0_14px_38px_rgba(34,211,238,0.28)] hover:border-cyan-300 hover:shadow-[0_16px_44px_rgba(34,211,238,0.42)]'
                  }`}
                >
                  <div
                    className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
                      liveSessionActive || isListening
                        ? 'bg-gradient-to-r from-rose-400 via-amber-300 to-rose-400'
                        : 'bg-gradient-to-r from-cyan-400 via-emerald-300 to-sky-400'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="flex items-center justify-between gap-2.5 sm:gap-3.5">
                    <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
                      <span
                        className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition sm:h-12 sm:w-12 ${
                          liveSessionActive || isListening
                            ? 'bg-rose-500 text-white shadow-[0_0_24px_rgba(244,63,94,0.65)]'
                            : isLiveConnecting
                            ? 'bg-amber-400 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.5)]'
                            : 'bg-gradient-to-br from-cyan-400 to-emerald-400 text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.55)] group-hover:scale-105'
                        }`}
                      >
                        {liveSessionActive || isListening ? (
                          <MicOff className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                        ) : (
                          <Mic className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                        )}
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="line-clamp-2 font-display text-[13px] font-extrabold leading-tight tracking-tight text-white sm:truncate sm:text-[15px]">
                          {liveSessionActive || isListening
                            ? 'Live Mic ON — Listening Continuously'
                            : isLiveConnecting
                            ? 'Connecting VERTEXA Live Voice...'
                            : 'Press Live Mic to Talk to VERTEXA'}
                        </div>
                        <div className="line-clamp-2 text-[11px] leading-snug text-cyan-100/85 sm:truncate sm:text-xs">
                          {liveSessionActive || isListening
                            ? 'Speak freely or interrupt anytime · Tap here to stop'
                            : 'Says "Assalam-o-Alaikum!" first · Instant voice reply'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-xl px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition sm:px-3.5 sm:py-2 sm:text-[11px] ${
                        liveSessionActive || isListening
                          ? 'bg-rose-500 text-white'
                          : isLiveConnecting
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-cyan-400 text-slate-950 group-hover:bg-emerald-300'
                      }`}
                    >
                      {liveSessionActive || isListening
                        ? 'Stop'
                        : isLiveConnecting
                        ? '...'
                        : 'Talk Now'}
                    </span>
                  </div>
                </motion.button>
              )}

              {/* Command Input + Live Voice Capture */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runVertexaCommand(commandInput);
                }}
                className="space-y-2.5"
              >
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <input
                    type="text"
                    value={commandInput}
                    onChange={(e) => setCommandInput(e.target.value)}
                    maxLength={400}
                    disabled={isSending || isTranscribing || quota.limitReached}
                    placeholder={
                      quota.limitReached
                        ? `Demo limit reached (${quota.max}/${quota.max}) — Upgrade below`
                        : isLiveConnecting
                        ? 'Starting Live Voice & Assalam-o-Alaikum...'
                        : liveSessionActive
                        ? 'Live Mic ON · Speak freely or interrupt VERTEXA anytime'
                        : isListening
                        ? 'Listening... Speak now (tap mic to stop)'
                        : isTranscribing
                        ? 'Transcribing your voice...'
                        : 'Ask to write website code, run in Chrome, Word...'
                    }
                    className="min-w-0 w-full rounded-xl border border-white/15 bg-[#070a12] px-3.5 py-2.5 text-base text-white placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none disabled:opacity-50 sm:flex-1 sm:py-3 sm:text-xs"
                  />
                  <button
                    type="button"
                    onClick={toggleVoiceCapture}
                    disabled={isTranscribing || (quota.limitReached && !liveSessionActive)}
                    title={
                      liveSessionActive
                        ? 'Turn OFF Live Mic'
                        : 'Turn ON Continuous Live Voice (Assalam-o-Alaikum)'
                    }
                    className={`flex-1 shrink-0 cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-extrabold transition disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none sm:px-4 sm:py-3 ${
                      liveSessionActive || isListening
                        ? 'border-rose-400 bg-rose-500 text-white shadow-[0_0_22px_rgba(244,63,94,0.55)]'
                        : isLiveConnecting
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                        : 'border-cyan-300/80 bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.45)] hover:brightness-110'
                    }`}
                  >
                    {liveSessionActive || isListening ? (
                      <>
                        <MicOff className="h-4 w-4" />
                        <span>Mic ON</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" />
                        <span>Live Mic</span>
                      </>
                    )}
                  </button>
                  <button
                    type="submit"
                    disabled={
                      isSending ||
                      isTranscribing ||
                      !commandInput.trim() ||
                      quota.limitReached
                    }
                    className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#101726] px-4 py-2.5 text-cyan-300 transition hover:border-cyan-400/60 hover:bg-cyan-400 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-40 sm:p-2.5"
                    title="Send command to VERTEXA"
                  >
                    <Send className="h-4 w-4" />
                    <span className="text-xs font-bold sm:hidden">Send</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[11px] text-slate-500">
                  {liveSessionActive ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-300">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Live Call Active · Interrupt anytime · Tap Mic ON to stop</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setVoiceLang((prev) => (prev === 'ur-PK' ? 'en-US' : 'ur-PK'))}
                      className="hover:text-cyan-300"
                    >
                      Voice Lang: {voiceLang === 'ur-PK' ? 'Urdu / English' : 'English'}
                    </button>
                  )}
                  <span className="shrink-0 tabular-nums sm:ml-2">
                    {quota.remaining}/{quota.max} demo runs left
                  </span>
                </div>
              </form>

              {(liveInputPreview || liveOutputPreview) && liveSessionActive && (
                <div className="rounded-xl border border-cyan-400/30 bg-cyan-400/5 p-3 space-y-1.5 text-xs">
                  {liveInputPreview && (
                    <div className="text-slate-300">
                      <span className="font-mono text-[10px] text-cyan-300 mr-1.5">YOU:</span>
                      {liveInputPreview}
                    </div>
                  )}
                  {liveOutputPreview && (
                    <div className="text-white">
                      <span className="font-mono text-[10px] text-emerald-300 mr-1.5">VERTEXA:</span>
                      {liveOutputPreview}
                    </div>
                  )}
                </div>
              )}

              {/* Latest VERTEXA Response Card + Status */}
              {isTranscribing ? (
                <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-xs text-amber-200">
                  <span className="font-mono font-semibold">Transcribing Audio...</span> Converting
                  your voice into a VERTEXA command.
                </div>
              ) : isSending ? (
                <div className="rounded-xl border border-cyan-400/40 bg-cyan-400/10 p-3 text-xs text-cyan-200">
                  <span className="font-mono font-semibold">VERTEXA Thinking...</span> Dispatching
                  agents &amp; generating voice response.
                </div>
              ) : latestReply ? (
                <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-emerald-300">
                    <span>LATEST REPLY · {latestReply.agent.toUpperCase()}</span>
                    <button
                      type="button"
                      onClick={() => void handleReplayReplyVoice()}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
                        voiceTapPrompt
                          ? 'border-amber-300 bg-amber-400 text-slate-950'
                          : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-400 hover:text-slate-950'
                      }`}
                    >
                      <Volume2 className="h-3 w-3" />
                      <span>
                        {orbStatus === 'speaking'
                          ? 'Speaking...'
                          : voiceTapPrompt
                          ? 'Tap to Hear Voice'
                          : 'Play Voice'}
                      </span>
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-white">{latestReply.text}</p>
                </div>
              ) : null}

              {quota.limitReached && (
                <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3.5 space-y-2">
                  <div className="font-display text-sm font-bold text-amber-200">
                    Demo Quota Completed ({quota.max} / {quota.max})
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    You can still use the Linux terminal & apps manually, or upgrade to the Full
                    VERTEXA PC License for unlimited real Windows/Linux automation.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowUpgradeModal(true)}
                    className="w-full rounded-lg bg-amber-400 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                  >
                    Get Full License — 90,000 PKR / $320 · +92 300 0115663
                  </button>
                </div>
              )}

              {/* 5 Specialist Agents Compact Status */}
              <div className="space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Specialist Agents
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {agents.map((agent) => {
                    const Icon =
                      agent.id === 'Aegis'
                        ? Cpu
                        : agent.id === 'Hermes'
                        ? MessageSquare
                        : agent.id === 'Argus'
                        ? Eye
                        : agent.id === 'Chronos'
                        ? FolderArchive
                        : Globe;
                    return (
                      <div
                        key={agent.id}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
                          agent.status === 'working'
                            ? 'border-cyan-400/60 bg-cyan-400/10'
                            : 'border-white/10 bg-[#070a12]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: agent.accentHex }} />
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">{agent.id}</div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {agent.currentTask || agent.role}
                            </div>
                          </div>
                        </div>
                        <span className="ml-2 shrink-0 font-mono text-[10px] text-slate-400 tabular-nums">
                          {agent.status === 'working' ? 'ACTIVE' : `${agent.tasksCompleted} ops`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Transcript / Activity Log */}
            <div className="flex flex-col rounded-xl border border-white/10 bg-[#070a12] overflow-hidden">
              <div className="flex border-b border-white/10 text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setConsoleTab('transcript')}
                  className={`flex-1 py-2 font-medium transition ${
                    consoleTab === 'transcript'
                      ? 'bg-white/5 text-cyan-300'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Live Transcript
                </button>
                <button
                  type="button"
                  onClick={() => setConsoleTab('activity')}
                  className={`flex-1 py-2 font-medium transition ${
                    consoleTab === 'activity'
                      ? 'bg-white/5 text-cyan-300'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Agent Activity ({activityLog.length})
                </button>
              </div>

              <div ref={transcriptScrollRef} className="max-h-48 overflow-y-auto p-3 space-y-2.5 text-xs">
                {consoleTab === 'transcript' ? (
                  <>
                    {transcript.map((entry) => (
                      <div key={entry.id} className="space-y-0.5">
                        <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
                          <span
                            className={
                              entry.sender === 'user' ? 'text-slate-300' : 'text-cyan-300'
                            }
                          >
                            {entry.sender === 'user'
                              ? 'VISITOR'
                              : `VERTEXA · ${entry.agent || 'CORE'}`}
                          </span>
                          <span>{entry.timestamp}</span>
                        </div>
                        <p className="text-slate-200 leading-relaxed">{entry.text}</p>
                      </div>
                    ))}
                  </>
                ) : (
                  activityLog.map((item) => (
                    <div key={item.id} className="border-b border-white/5 pb-1.5 last:border-none">
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span className="text-emerald-300">
                          {item.agent} · {item.action}
                        </span>
                        <span className="text-slate-500">{item.timestamp}</span>
                      </div>
                      <div className="mt-0.5 line-clamp-2 break-words font-mono text-[11px] text-slate-400 sm:truncate">
                        {item.detail}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Mode 2: Local PC Bridge Architecture & Full License */
        <div className="grid grid-cols-1 gap-6 rounded-2xl border border-white/15 bg-[#0b101b] p-4 sm:p-8 lg:grid-cols-12">
          <div className="min-w-0 space-y-5 lg:col-span-7">
            <div className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              Full Production Deployment · Windows & Linux
            </div>
            <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Control Your Real Desktop with VERTEXA PC Bridge
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              While the Virtual Linux PC above gives every visitor a safe, rate-limited sandbox, the{' '}
              <strong className="text-white">
                Full VERTEXA Pro License (90,000 PKR / $320 USD One-Time + 40,000 PKR / $145 USD/Year · First Year Free!)
              </strong>{' '}
              deploys the dedicated Python WebSocket Bridge (`vertexa_bridge.py`) directly on your
              Windows or Linux machine for unlimited real-world automation.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs text-slate-200">
              <div className="rounded-xl border border-white/10 bg-[#070a12] p-4 space-y-1">
                <div className="font-semibold text-white">Real OS & App Control</div>
                <p className="text-slate-400">
                  Launch Word, Excel, Chrome, VS Code, type in Urdu/English, and run real shell scripts.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#070a12] p-4 space-y-1">
                <div className="font-semibold text-white">WhatsApp & Call Routing</div>
                <p className="text-slate-400">
                  Automate WhatsApp desktop chats, Instagram DMs, and VB-Cable voice call routing.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#070a12] p-4 space-y-1">
                <div className="font-semibold text-white">Live Screen OCR & Inspection</div>
                <p className="text-slate-400">
                  Argus captures real high-DPI screen frames to click buttons and read desktop windows.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#070a12] p-4 space-y-1">
                <div className="font-semibold text-white">Unlimited API & Custom Setup</div>
                <p className="text-slate-400">
                  Configured with your own API keys, zero hourly sandbox caps, and personalized onboarding.
                </p>
              </div>
            </div>

            {/* Optional Local Bridge Handshake Tester */}
            <div className="rounded-xl border border-white/10 bg-[#070a12] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="break-all font-mono text-xs font-semibold text-cyan-300 sm:break-normal">
                  Local Bridge Connection Tester (ws://localhost:8765)
                </span>
                <span className="font-mono text-[11px] text-slate-400 uppercase">{bridgeStatus}</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={bridgeUrl}
                  onChange={(e) => setBridgeUrl(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#0c1220] px-3 py-2 font-mono text-xs text-white focus:outline-none"
                  placeholder="ws://localhost:8765"
                />
                <input
                  type="password"
                  value={bridgeToken}
                  onChange={(e) => setBridgeToken(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#0c1220] px-3 py-2 font-mono text-xs text-white focus:outline-none"
                  placeholder="Bridge Auth Token"
                />
                <button
                  type="button"
                  onClick={handleTestLocalBridge}
                  className="rounded-lg border border-cyan-400/40 bg-cyan-400/15 px-3 py-2 font-mono text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400 hover:text-slate-950"
                >
                  Test Handshake
                </button>
              </div>
              <p className="text-xs text-slate-400">{bridgeFeedback}</p>
            </div>
          </div>

          <div className="flex min-w-0 flex-col justify-between space-y-6 rounded-2xl border border-cyan-400/35 bg-[#070a12] p-4 sm:p-6 lg:col-span-5">
            <div className="space-y-3">
              <div className="font-mono text-xs uppercase tracking-wider text-amber-300">
                Full VERTEXA Pro License
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="font-display text-3xl font-bold text-white tabular-nums sm:text-4xl">
                    90,000 PKR
                  </span>
                  <span className="font-mono text-xs text-cyan-300">One-Time Setup</span>
                </div>
                <div className="font-mono text-xs text-emerald-300">
                  + 40,000 PKR / Year · 1st Year 100% Free (Discounted!)
                </div>
                <div className="rounded-lg border border-white/10 bg-[#0d1322] px-3 py-1.5 font-mono text-[11px] text-cyan-200">
                  International USD: $320 One-Time + $145/yr (Yr 1 Free)
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                Complete source deployment, Python local bridge setup, custom agent configuration, and
                unlimited workflow capacity on your own PC. Contact Shaffan directly at{' '}
                <span className="font-mono text-white">+92 300 0115663</span>.
              </p>

              <ul className="space-y-2.5 pt-3 text-xs text-slate-200">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Unlimited daily VERTEXA voice & text tasks</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Full Windows & Linux Python Bridge (`vertexa_bridge.py`)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>First Year 40,000 PKR / $145 USD Annual Fee Waived (Year 2 Renewal)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>1-on-1 installation & onboarding with Shaffan Masud</span>
                </li>
              </ul>
            </div>

            <a
              href={buildWhatsAppLink(
                'Assalam-o-Alaikum Shaffan! I tested the VERTEXA Live Demo and want to purchase the Full VERTEXA Pro License (90,000 PKR / $320 USD One-Time + 40,000 PKR / $145 USD/yr with Year 1 Free).'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full rounded-xl bg-cyan-400 py-3.5 text-center text-sm font-bold text-slate-950 transition hover:bg-cyan-300"
            >
              Contact Shaffan (+92 300 0115663) →
            </a>
          </div>
        </div>
      )}

      {/* Upgrade Modal */}
      <AnimatePresence>
        {showUpgradeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 backdrop-blur-sm sm:p-4"
            onClick={() => setShowUpgradeModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative max-h-[90dvh] w-full max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-cyan-400/40 bg-[#0b101b] p-5 sm:p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close upgrade modal"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="space-y-2">
                <div className="font-mono text-xs uppercase tracking-widest text-amber-300">
                  VERTEXA Pro · Unlimited Access
                </div>
                <h3 className="font-display text-2xl font-bold text-white">
                  Deploy VERTEXA on Your Own PC
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  The open demo includes {quota.max} free AI commands in the
                  Virtual Linux sandbox. Upgrade for unlimited real PC control, WhatsApp automation, and custom workflows.
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070a12] p-3.5 sm:p-4">
                <div className="min-w-0">
                  <div className="text-xs text-slate-400">One-Time Setup + Annual Renewal</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-white tabular-nums sm:text-2xl">
                    90,000 PKR{' '}
                    <span className="font-mono text-xs text-cyan-300">One-Time</span>
                  </div>
                  <div className="font-mono text-[11px] text-emerald-300 mt-1">
                    + 40,000 PKR Annually · 1st Year 100% Free (Discounted!)
                  </div>
                  <div className="font-mono text-[11px] text-cyan-200 mt-1">
                    International USD: $320 One-Time + $145/yr (Yr 1 Free)
                  </div>
                </div>
                <HardDrive className="hidden h-8 w-8 shrink-0 text-cyan-300 sm:block" />
              </div>

              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Connects securely to your Windows / Linux machine via Local Bridge</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>First Year 40,000 PKR / $145 USD Annual Fee waived (renewal from Year 2)</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Direct setup with Shaffan Masud: +92 300 0115663</span>
                </li>
              </ul>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <a
                  href={buildWhatsAppLink(
                    'Assalam-o-Alaikum Shaffan! I want to upgrade to the Full VERTEXA Pro License (90,000 PKR / $320 USD One-Time + 40,000 PKR / $145 USD/yr with Year 1 Free).'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 rounded-xl bg-cyan-400 py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-950 transition hover:bg-cyan-300"
                >
                  Contact Shaffan (+92 300 0115663) →
                </a>
                <button
                  type="button"
                  onClick={() => setShowUpgradeModal(false)}
                  className="rounded-xl border border-white/15 px-4 py-3 text-xs font-medium text-slate-300 hover:text-white"
                >
                  Back to Sandbox
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
};
