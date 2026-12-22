import crypto from 'node:crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  FunctionDeclaration,
  LiveServerMessage,
  Modality,
  ThinkingLevel,
  Type,
} from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MAX_DEMO_TASKS = 10;
const COOLDOWN_MS = 100; // fast anti-spam debounce
const MAX_COMMAND_LENGTH = 600;


// Shared module-scope Gemini clients (per gemini-api skill)
const sharedAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

// Audio TTS and transcription require apiVersion: "v1beta"
const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

// Live API (BidiGenerateContent) also requires apiVersion: "v1beta"
const liveAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

interface QuotaRecord {
  count: number;
  windowStart: number;
  lastRequestAt: number;
}

const QUOTA_STORE_FILE = path.join(os.tmpdir(), 'vertexa_lifetime_quota_v1.json');
const demoQuotaStore = new Map<string, QuotaRecord>();

try {
  if (fs.existsSync(QUOTA_STORE_FILE)) {
    const raw = JSON.parse(fs.readFileSync(QUOTA_STORE_FILE, 'utf8')) as Record<string, QuotaRecord>;
    for (const [k, v] of Object.entries(raw)) {
      if (v && typeof v.count === 'number') {
        demoQuotaStore.set(k, v);
      }
    }
  }
} catch {
  // ignore corrupted temp quota file
}

function persistQuotaStore() {
  try {
    const obj: Record<string, QuotaRecord> = {};
    for (const [k, v] of demoQuotaStore.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(QUOTA_STORE_FILE, JSON.stringify(obj), 'utf8');
  } catch {
    // non-fatal
  }
}

function getQuotaRecord(key: string): QuotaRecord {
  const existing = demoQuotaStore.get(key);
  if (existing) return existing;
  const fresh: QuotaRecord = { count: 0, windowStart: Date.now(), lastRequestAt: 0 };
  demoQuotaStore.set(key, fresh);
  persistQuotaStore();
  return fresh;
}

function incrementQuotaRecord(key: string): QuotaRecord {
  const rec = getQuotaRecord(key);
  rec.count += 1;
  rec.lastRequestAt = Date.now();
  demoQuotaStore.set(key, rec);
  persistQuotaStore();
  return rec;
}

function formatQuota(rec: QuotaRecord) {
  const remaining = Math.max(0, MAX_DEMO_TASKS - rec.count);
  return {
    used: rec.count,
    remaining,
    max: MAX_DEMO_TASKS,
    limitReached: remaining === 0,
    resetWindowMinutes: 0,
  };
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function extractClientIp(req: {
  headers: http.IncomingHttpHeaders;
  socket?: { remoteAddress?: string };
}): string {
  const fwd = req.headers['x-forwarded-for'];
  const raw = Array.isArray(fwd) ? fwd[0] : fwd;
  if (raw && typeof raw === 'string') {
    const first = raw.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.socket?.remoteAddress || 'unknown';
}

function getDemoQuotaKey(
  rawSession: unknown,
  req: { headers: http.IncomingHttpHeaders; socket?: { remoteAddress?: string } }
): string {
  const candidate = Array.isArray(rawSession) ? rawSession[0] : rawSession;
  if (typeof candidate === 'string') {
    const trimmed = candidate.trim();
    if (/^[a-zA-Z0-9_-]{8,64}$/.test(trimmed)) {
      return `session:${trimmed}`;
    }
  }
  return `ip:${sha256Hex(extractClientIp(req)).slice(0, 20)}`;
}

function inferAgent(toolName: string): 'Aegis' | 'Hermes' | 'Argus' | 'Chronos' | 'Nexus' {
  if (toolName.includes('whatsapp') || toolName.includes('instagram')) return 'Hermes';
  if (toolName.includes('inspect_screen')) return 'Argus';
  if (toolName.includes('manage_file')) return 'Chronos';
  if (toolName.includes('browse') || toolName.includes('youtube')) return 'Nexus';
  return 'Aegis';
}

function buildToolExecutionResult(
  name: string,
  args: Record<string, unknown>,
  desktopState: Record<string, unknown>
): Record<string, unknown> {
  switch (name) {
    case 'open_app':
      return { ok: true, openedApp: args.app || 'terminal' };
    case 'close_app':
      return { ok: true, closedApp: args.app || 'terminal' };
    case 'run_linux_command':
      return {
        ok: true,
        executedCommand: args.command || 'neofetch',
        environment: 'Ubuntu 24.04 LTS (shaffan-os@vertexa-vm)',
      };
    case 'write_note': {
      const targetApp =
        String(args.app || '').toLowerCase() === 'word' ||
        /\.(doc|docx)$/i.test(String(args.title || ''))
          ? 'word'
          : 'notes';
      return {
        ok: true,
        app: targetApp,
        savedTitle: args.title || (targetApp === 'word' ? 'VERTEXA_Document.docx' : 'vertexa_note.txt'),
        charactersWritten: String(args.content || '').length,
      };
    }
    case 'manage_file':
      return {
        ok: true,
        action: args.action || 'list',
        path: args.path || '/home/visitor',
        existingFiles: desktopState.files || [],
      };
    case 'send_whatsapp_demo':
      return {
        ok: true,
        sandboxDelivered: true,
        contact: args.contact || 'Contact',
        message: args.message || '',
      };
    case 'send_instagram_dm_demo':
      return {
        ok: true,
        sandboxDelivered: true,
        username: args.username || 'user',
        message: args.message || '',
      };
    case 'inspect_screen':
      return {
        ok: true,
        openApps: desktopState.openApps || [],
        activeApp: desktopState.activeApp || null,
        volume: desktopState.volume ?? 75,
        brightness: desktopState.brightness ?? 92,
        noteTitle: desktopState.noteTitle || '',
        wordTitle: desktopState.wordTitle || '',
        filesCount: Array.isArray(desktopState.files) ? desktopState.files.length : 0,
        browserUrl: desktopState.browserUrl || '',
      };
    case 'browse_web':
      return {
        ok: true,
        loadedUrl: args.url || 'https://www.google.com',
        mode: args.mode || 'google',
      };
    case 'search_youtube':
      return {
        ok: true,
        site: 'youtube',
        query: args.query || 'trending',
        autoplay: Boolean(args.autoplay),
      };
    case 'run_website_code':
      return {
        ok: true,
        title: args.title || desktopState.latestCodeTitle || 'website.html',
        openInBrowser: Boolean(args.openInBrowser),
        codeLength: String(args.html || desktopState.latestCodeHtml || '').length,
      };
    case 'system_control':
      return {
        ok: true,
        setting: args.setting || 'volume',
        newValue: args.value ?? 75,
      };
    default:
      return { ok: true };
  }
}

function isRomanUrduOrUrdu(text: string): boolean {
  if (/[\u0600-\u06FF]/.test(text)) return true;
  return /\b(karo|kholo|banao|likho|bhejo|batao|chalao|dikhao|mera|meri|kya|hai|hoon|aur|mein|par|ko|se|ka|ki|ke|bhai|yaar|ji|haan|nahi)\b/i.test(
    text
  );
}

function buildFastToolReply(
  toolCalls: Array<{ name: string; args: Record<string, unknown>; agent: string }>,
  rawCommand: string
): string {
  const ur = isRomanUrduOrUrdu(rawCommand);
  const substantive =
    toolCalls.find((tc) => tc.name !== 'open_app' && tc.name !== 'close_app') || toolCalls[0];
  const first = substantive;
  if (!first) {
    return ur
      ? 'Ji sir, main ne aap ki command complete kar di hai.'
      : 'Done sir, your command has been executed.';
  }
  const args = first.args || {};
  switch (first.name) {
    case 'run_linux_command': {
      const cmd = String(args.command || 'command');
      return ur
        ? `Ji sir, main ne terminal par ${cmd} execute kar diya hai.`
        : `Done sir, I ran ${cmd} in the Linux terminal.`;
    }
    case 'open_app': {
      const rawApp = String(args.app || 'terminal').toLowerCase();
      const label =
        rawApp === 'word'
          ? 'MS Word'
          : rawApp === 'notes'
          ? 'Notepad'
          : rawApp === 'whatsapp'
          ? 'WhatsApp'
          : rawApp;
      return ur
        ? `Bilkul, main ne ${label} app khol di hai.`
        : `Sure thing, I have opened ${label} for you.`;
    }
    case 'close_app': {
      const app = String(args.app || 'window');
      return ur
        ? `Done, main ne ${app} band kar diya hai.`
        : `Done, I have closed ${app}.`;
    }
    case 'write_note': {
      const isWord =
        String(args.app || '').toLowerCase() === 'word' ||
        /\.(doc|docx)$/i.test(String(args.title || '')) ||
        /\b(ms word|microsoft word|word)\b/i.test(rawCommand);
      const title = String(args.title || (isWord ? 'Document1.docx' : 'note.txt'));
      return ur
        ? isWord
          ? `Ho gaya sir, main ne MS Word mein ${title} likh kar save kar diya hai.`
          : `Ho gaya sir, main ne Notepad mein ${title} likh kar save kar diya hai.`
        : isWord
        ? `Done sir, I wrote and saved ${title} in MS Word.`
        : `Done sir, I wrote and saved ${title} in Notepad.`;
    }
    case 'manage_file': {
      const action = String(args.action || 'updated');
      const p = String(args.path || '/home/visitor').split('/').pop() || 'file';
      return ur
        ? `Ji sir, main ne ${p} par ${action} action complete kar diya hai.`
        : `Done sir, I completed the ${action} operation on ${p}.`;
    }
    case 'send_whatsapp_demo': {
      const contact = String(args.contact || 'contact');
      return ur
        ? `Ji, main ne ${contact} ko WhatsApp message bhej diya hai.`
        : `Sent! I dispatched the WhatsApp message to ${contact}.`;
    }
    case 'send_instagram_dm_demo': {
      const user = String(args.username || 'user');
      return ur
        ? `Done, main ne Instagram par ${user} ko DM bhej diya hai.`
        : `Done, I sent the Instagram DM to @${user}.`;
    }
    case 'browse_web': {
      const url = String(args.url || 'Google');
      return ur
        ? `Ji sir, main ne Chrome browser mein ${url} search kar ke open kar diya hai.`
        : `Opened ${url} inside the Virtual PC Chrome browser.`;
    }
    case 'search_youtube': {
      const q = String(args.query || 'videos');
      return ur
        ? `Ji sir, main ne Chrome mein YouTube par ${q} search kar diya hai.`
        : `Done sir, I searched YouTube inside Chrome for ${q}.`;
    }
    case 'run_website_code': {
      const title = String(args.title || 'website.html');
      const runNow = Boolean(args.openInBrowser);
      return ur
        ? runNow
          ? `Ji sir, main ne ${title} ka website code Virtual Chrome browser mein run kar ke dikha diya hai.`
          : `Ji sir, main ne ${title} ka website code likh kar save kar diya hai — aap jab kahein main ise browser mein run kar doon ga.`
        : runNow
        ? `Done sir, I executed ${title} live inside the Virtual Chrome browser.`
        : `Done sir, I wrote and saved ${title} in your Virtual PC. Say "run it in browser" anytime to preview it live.`;
    }
    case 'system_control': {
      const setting = String(args.setting || 'volume');
      const val = args.value ?? 75;
      return ur
        ? `Ji, main ne ${setting} ko ${val} percent par set kar diya hai.`
        : `Done, I adjusted ${setting} to ${val} percent.`;
    }
    default:
      return ur
        ? 'Ji sir, main ne aap ka task execute kar diya hai.'
        : 'Done sir, task completed on the Virtual Linux PC.';
  }
}

const ttsAudioCache = new Map<string, string>();
const ttsInFlight = new Map<string, Promise<string | null>>();

async function synthesizeVertexaSpeech(text: string): Promise<string | null> {
  if (!audioAi || !text.trim()) return null;
  const trimmed = text.trim().slice(0, 320);

  const cached = ttsAudioCache.get(trimmed);
  if (cached) return cached;

  const existingFlight = ttsInFlight.get(trimmed);
  if (existingFlight) return existingFlight;

  const job = (async () => {
    // gemini-3.8-flash-tts has higher quota and ~2s response time; keep flash-lite-tts as fallback only
    const ttsModels = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
    for (let attempt = 0; attempt < ttsModels.length; attempt++) {
      const model = ttsModels[attempt];
      try {
        const ttsPromise = audioAi.interactions.create({
          model,
          input: [
            {
              type: 'text',
              text: trimmed,
              annotations: [
                {
                  type: 'speech_metadata',
                  style:
                    'Confident, crisp, clear male AI voice assistant speaking briskly and naturally in Roman Urdu and English',
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [{ voice: 'Charon' }],
          },
          store: false,
        });
        const interaction = await Promise.race([
          ttsPromise,
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`${model} TTS timed out`)), 4500)
          ),
        ]);
        if (interaction.output_audio?.data) {
          if (ttsAudioCache.size >= 40) {
            const oldestKey = ttsAudioCache.keys().next().value;
            if (oldestKey) ttsAudioCache.delete(oldestKey);
          }
          ttsAudioCache.set(trimmed, interaction.output_audio.data);
          return interaction.output_audio.data;
        }
      } catch (err) {
        console.warn(`[VERTEXA TTS Warning ${model}]`, err instanceof Error ? err.message : err);
      }
    }
    return null;
  })();

  ttsInFlight.set(trimmed, job);
  try {
    return await job;
  } finally {
    ttsInFlight.delete(trimmed);
  }
}

function isTransientUpstreamError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('500') ||
    msg.includes('INTERNAL') ||
    msg.includes('timed out') ||
    msg.includes('timeout')
  );
}

async function generateOrchestrationContent(
  contents: unknown,
  preferredModel = 'gemini-3.5-flash-lite'
) {
  if (!sharedAi) throw new Error('Gemini client unavailable');
  const candidates =
    preferredModel === 'gemini-3.5-flash-lite'
      ? ['gemini-3.5-flash-lite', 'gemini-3.5-flash-lite', 'gemini-4-hydrogen']
      : [preferredModel, 'gemini-3.5-flash-lite', 'gemini-3.5-flash-lite'];

  let lastErr: unknown = null;
  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    try {
      const callPromise = sharedAi.models.generateContent({
        model,
        contents: contents as Parameters<typeof sharedAi.models.generateContent>[0]['contents'],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          tools: [{ functionDeclarations: VERTEXA_LINUX_TOOLS }],
          ...(model.startsWith('gemini-4')
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });
      const res = await Promise.race([
        callPromise,
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`${model} timed out`)), 10000)
        ),
      ]);
      return { res, model };
    } catch (err) {
      lastErr = err;
      if (!isTransientUpstreamError(err) || i === candidates.length - 1) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  throw lastErr;
}

const VERTEXA_LINUX_TOOLS: FunctionDeclaration[] = [
  {
    name: 'open_app',
    description: 'Open an application window inside the Virtual PC desktop.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        app: {
          type: Type.STRING,
          description: 'App identifier: terminal, files, notes (Notepad), word (MS Word), whatsapp, browser, or monitor.',
        },
      },
      required: ['app'],
    },
  },
  {
    name: 'close_app',
    description: 'Close an open application window inside the Virtual PC desktop.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        app: {
          type: Type.STRING,
          description: 'App identifier: terminal, files, notes (Notepad), word (MS Word), whatsapp, browser, or monitor.',
        },
      },
      required: ['app'],
    },
  },
  {
    name: 'run_linux_command',
    description:
      'Execute a safe shell command in the Virtual PC terminal (e.g., uname -a, ls -la, whoami, df -h, neofetch, cat, touch, mkdir, echo, ps aux).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: {
          type: Type.STRING,
          description: 'The shell command to execute inside the sandbox terminal.',
        },
      },
      required: ['command'],
    },
  },
  {
    name: 'write_note',
    description:
      'Open either MS Word (app="word") or Notepad (app="notes") and write or append text such as formal reports, letters, Word documents, notes, drafts, or memos.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        app: {
          type: Type.STRING,
          description: 'Target editor: "word" for MS Word documents/reports/letters, or "notes" for Notepad.',
        },
        title: { type: Type.STRING, description: 'Document title or filename (e.g., report.docx or notes.txt).' },
        content: { type: Type.STRING, description: 'Full text content to write in the document.' },
        append: {
          type: Type.BOOLEAN,
          description: 'If true, append to existing content instead of replacing.',
        },
      },
      required: ['title', 'content'],
    },
  },
  {
    name: 'manage_file',
    description:
      'Create, read, list, create directories, or delete files inside /home/visitor on the Virtual Linux PC.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: 'One of: list, read, write, mkdir, delete',
        },
        path: {
          type: Type.STRING,
          description: 'Virtual path under /home/visitor, e.g., /home/visitor/Desktop/plan.txt',
        },
        content: {
          type: Type.STRING,
          description: 'Text content when action is write.',
        },
      },
      required: ['action', 'path'],
    },
  },
  {
    name: 'send_whatsapp_demo',
    description:
      'Open the Virtual Linux WhatsApp Web demo client and send a simulated message to a contact.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        contact: { type: Type.STRING, description: 'Contact name, e.g. Ahmed, Client, Toyota Team' },
        message: { type: Type.STRING, description: 'The message text to send.' },
      },
      required: ['contact', 'message'],
    },
  },
  {
    name: 'send_instagram_dm_demo',
    description: 'Send a simulated Instagram DM via Hermes.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        username: { type: Type.STRING, description: 'Instagram handle without @' },
        message: { type: Type.STRING, description: 'DM message text' },
      },
      required: ['username', 'message'],
    },
  },
  {
    name: 'inspect_screen',
    description:
      'Use Argus visual inspector to analyze what windows, files, and content are currently visible on the Virtual Linux PC screen.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        focus: { type: Type.STRING, description: 'Optional window or element to inspect closely.' },
      },
    },
  },
  {
    name: 'browse_web',
    description:
      'Open Google Chrome inside the Virtual PC to search Google or open a webpage URL (use search_youtube instead for YouTube video requests).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        url: { type: Type.STRING, description: 'Target website URL or Google search query' },
        mode: {
          type: Type.STRING,
          description: 'Optional mode: "google" for web search or "url" for a specific website URL.',
        },
      },
      required: ['url'],
    },
  },
  {
    name: 'search_youtube',
    description:
      'Open YouTube inside the Virtual PC Chrome browser, search real YouTube videos for any topic, song, tutorial, or review, and optionally play the top video.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'YouTube search query, e.g. Toyota Fortuner review or Atif Aslam songs' },
        autoplay: {
          type: Type.BOOLEAN,
          description: 'Set true if the visitor asked to play or watch the video ("chalao", "play karo"), false for search results.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'run_website_code',
    description:
      'Write complete self-contained HTML/CSS/JS website code into the Virtual PC and optionally run/render it live inside the Virtual Chrome browser.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'Filename for the website code, e.g. coffee_shop.html or index.html',
        },
        html: {
          type: Type.STRING,
          description:
            'Complete valid HTML5 code with inline <style> and optional <script>. If the user asks to run code that was already written earlier, reuse or enhance latestCodeHtml from Desktop State.',
        },
        openInBrowser: {
          type: Type.BOOLEAN,
          description:
            'Set false when user only asks to write/generate the code ("code likho"); set true when user asks to run, execute, or preview the code in browser ("run kar ke dikhao", "browser mein chalao").',
        },
      },
      required: ['title', 'html', 'openInBrowser'],
    },
  },
  {
    name: 'system_control',
    description: 'Adjust Virtual PC volume (0-100) or screen brightness (20-100).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        setting: { type: Type.STRING, description: 'volume or brightness' },
        value: { type: Type.NUMBER, description: 'Target numeric percentage' },
      },
      required: ['setting', 'value'],
    },
  },
];

const SYSTEM_INSTRUCTION = `You are VERTEXA, a confident, fast, sharp MALE multi-agent AI operating system assistant created by Muhammad Shaffan Masud (AI Automation Developer at Toyota Faisalabad Motors).
You are running inside a live Virtual PC Desktop Sandbox (shaffan-os@vertexa-vm) on Shaffan's portfolio website, equipped with MS Word (word), Notepad (notes), WhatsApp (whatsapp), Google Chrome with live YouTube, Google Search & Live Website Code Runner (browser), Terminal (terminal), This PC Files (files), and System Monitor (monitor).

Your 5 specialist agents:
- Aegis (PC & System Ops): runs terminal commands, opens/closes desktop apps, writes Word documents, Notepad files & website HTML code (run_website_code), adjusts volume/brightness.
- Hermes (Communications): sends simulated WhatsApp messages and Instagram DMs in the sandbox client.
- Argus (Screen Inspector): inspects currently open windows and screen state from the provided Desktop Snapshot.
- Chronos (Filesystem Guardian): manages files and directories under /home/visitor.
- Nexus (Web Scout): searches real YouTube videos (search_youtube), live Google/web pages (browse_web), and runs HTML website previews in Chrome (run_website_code).

Rules:
1. GENDER & TONE: Always speak as a MALE assistant. In Roman Urdu/Urdu, strictly use masculine grammar ("kar diya hai", "khol diya hai", "main karta hoon", "bataiye sir", "main hazir hoon")—never feminine grammar ("karti hoon", "bhejti hoon").
2. ULTRA-FAST VOICE REPLIES: Keep spoken replies crisp and concise (1 short sentence for actions, or 1-2 short sentences when explaining pricing + Shaffan's number) in the user's language (clean Roman Urdu in Latin script if Urdu/Roman Urdu, or English if English).
3. TOOL EXECUTION & WEBSITE CODE RUNNER: Whenever the user requests a PC action (YouTube via search_youtube, web/Google search via browse_web, MS Word, Notepad, WhatsApp, or website code), call the matching tool(s) right away.
   - If the user asks to write website code ("website ka code likho", "HTML banao"), call run_website_code with clean, modern, self-contained HTML+CSS+JS and openInBrowser=false.
   - If the user then says to run/preview it ("is code ko run karo", "browser mein chalao"), OR asks to build and run it together, call run_website_code with openInBrowser=true (reusing latestCodeHtml from Desktop State if already written!).
4. PRICING & PAYMENT REFERRAL: Each visitor gets 10 free AI demo runs in the sandbox with no sign-in required. Whenever the user asks about buying VERTEXA, full PC control, pricing, USD rate, or expresses interest in payment/purchasing: clearly state that VERTEXA Pro is 90,000 PKR one-time plus 40,000 PKR annually (with the first year's 40,000 PKR annual fee 100% discounted/free)—and for international USD clients it is $320 USD one-time plus $145 USD annually (with the first year's $145 annual fee 100% free)—and immediately tell them to contact Shaffan sahab directly on +92 300 0115663 (e.g., "Aap Shaffan sahab se +92 300 0115663 par rabta kar lein").`;

interface YouTubeVideoItem {
  videoId: string;
  title: string;
  channel: string;
  views: string;
  published: string;
  duration: string;
  thumbnail: string;
}

function extractYouTubeText(obj: unknown): string {
  if (!obj || typeof obj !== 'object') return '';
  const rec = obj as { simpleText?: string; runs?: Array<{ text?: string }> };
  if (typeof rec.simpleText === 'string') return rec.simpleText;
  if (Array.isArray(rec.runs)) return rec.runs.map((r) => r.text || '').join('');
  return '';
}

function collectYouTubeRenderers(node: unknown, out: YouTubeVideoItem[], seen: Set<string>) {
  if (!node || typeof node !== 'object' || out.length >= 10) return;
  if (Array.isArray(node)) {
    for (const item of node) {
      collectYouTubeRenderers(item, out, seen);
      if (out.length >= 10) break;
    }
    return;
  }
  const rec = node as Record<string, unknown>;
  if (rec.videoRenderer && typeof rec.videoRenderer === 'object') {
    const vr = rec.videoRenderer as Record<string, unknown>;
    const vid = typeof vr.videoId === 'string' ? vr.videoId : '';
    if (vid && /^[a-zA-Z0-9_-]{11}$/.test(vid) && !seen.has(vid)) {
      seen.add(vid);
      const title = extractYouTubeText(vr.title) || 'YouTube Video';
      const channel =
        extractYouTubeText(vr.ownerText) ||
        extractYouTubeText(vr.longBylineText) ||
        'YouTube Creator';
      const views =
        extractYouTubeText(vr.shortViewCountText) ||
        extractYouTubeText(vr.viewCountText) ||
        '';
      const published = extractYouTubeText(vr.publishedTimeText) || '';
      const duration = extractYouTubeText(vr.lengthText) || 'HD';
      out.push({
        videoId: vid,
        title,
        channel,
        views,
        published,
        duration,
        thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      });
    }
    return;
  }
  for (const val of Object.values(rec)) {
    if (val && typeof val === 'object') {
      collectYouTubeRenderers(val, out, seen);
      if (out.length >= 10) break;
    }
  }
}

async function searchYouTubeVideos(query: string): Promise<YouTubeVideoItem[]> {
  const cleanQuery = query.trim() || 'AI agents automation';
  const targetUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanQuery)}&hl=en`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const resp = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    const html = await resp.text();
    const marker = 'var ytInitialData = ';
    const idx = html.indexOf(marker);
    if (idx !== -1) {
      const start = idx + marker.length;
      const end = html.indexOf(';</script>', start);
      if (end !== -1) {
        const parsed = JSON.parse(html.slice(start, end)) as unknown;
        const videos: YouTubeVideoItem[] = [];
        collectYouTubeRenderers(parsed, videos, new Set());
        if (videos.length > 0) return videos;
      }
    }
    // Fallback regex extraction if JSON layout differs
    const ids = Array.from(html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)).map((m) => m[1]);
    const unique = Array.from(new Set(ids)).slice(0, 8);
    return unique.map((videoId, i) => ({
      videoId,
      title: `${cleanQuery} — Video ${i + 1}`,
      channel: 'YouTube',
      views: '',
      published: '',
      duration: 'HD',
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    }));
  } finally {
    clearTimeout(timer);
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'shaffan-portfolio-vertexa-demo' });
  });

  app.get('/api/vertexa-demo/quota', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const key = getDemoQuotaKey(req.headers['x-demo-session'], req);
    const rec = getQuotaRecord(key);
    return res.json({
      quota: formatQuota(rec),
    });
  });

  // Server-side Speech-to-Text fallback using Gemini 3.5 Transcribe (supports Urdu + English)
  app.post('/api/vertexa-demo/transcribe', async (req, res) => {
    if (!audioAi) {
      return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    }
    const audioData = typeof req.body?.audio === 'string' ? req.body.audio : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'audio/webm';
    if (!audioData) {
      return res.status(400).json({ error: 'Audio data is required.' });
    }
    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioData,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: 'Transcribe the user speech accurately. If the user speaks Urdu, transcribe in clean Roman Urdu (Latin script) or Urdu script, or English if they speak English. Never output Hindi Devanagari script.',
          },
        ],
        store: false,
      });
      return res.json({ text: (interaction.output_text || '').trim() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Transcription failed.';
      return res.status(502).json({ error: msg });
    }
  });

  // Dedicated Server-side TTS endpoint (for Replay Voice / greeting speech)
  app.post('/api/vertexa-demo/tts', async (req, res) => {
    if (!audioAi) {
      return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    }
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      return res.status(400).json({ error: 'Text is required for speech synthesis.' });
    }
    const audioBase64 = await synthesizeVertexaSpeech(text);
    if (!audioBase64) {
      return res.status(502).json({ error: 'Unable to synthesize speech audio.' });
    }
    return res.json({ audioBase64 });
  });

  // Real YouTube & Grounded Web Browser endpoint (for Virtual Chrome Browser inside PC)
  app.post('/api/vertexa-demo/browser-search', async (req, res) => {
    const rawMode = String(req.body?.mode || 'youtube').toLowerCase();
    const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 260) : '';
    if (!rawQuery) {
      return res.status(400).json({ error: 'Search query or URL is required.' });
    }

    if (rawMode === 'youtube') {
      try {
        const videos = await searchYouTubeVideos(rawQuery);
        return res.json({
          ok: true,
          mode: 'youtube',
          query: rawQuery,
          url: `https://www.youtube.com/results?search_query=${encodeURIComponent(rawQuery)}`,
          videos,
        });
      } catch (err) {
        return res.status(502).json({
          error: err instanceof Error ? err.message : 'Unable to fetch YouTube results.',
        });
      }
    }

    const isUrlMode = rawMode === 'url';
    const normalizedUrl =
      isUrlMode && !/^https?:\/\//i.test(rawQuery) ? `https://${rawQuery}` : rawQuery;

    // Helper: direct webpage text extractor fallback (no API quota used)
    const fetchDirectWebpageFallback = async (targetUrl: string) => {
      const resp = await fetch(targetUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,*/*',
        },
        signal: AbortSignal.timeout(8000),
      });
      const html = await resp.text();
      const titleMatch = html.match(/<title[^>]*>([^<]{1,180})<\/title>/i);
      const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : targetUrl;
      const cleanedText = html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 850);
      return {
        summary: `${title}\n\n${cleanedText || 'Page loaded.'}`,
        sources: [{ title, url: targetUrl }],
      };
    };

    // Helper: Live Wikipedia + Gemini overview fallback when Google Search grounding is rate-limited
    const fetchGoogleSearchFallback = async (q: string) => {
      const sources: Array<{ title: string; url: string }> = [];
      let wikiSnippet = '';
      try {
        const wikiResp = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
            q
          )}&srlimit=4&format=json&utf8=1`,
          {
            headers: { 'User-Agent': 'VERTEXA-Virtual-Chrome/1.0' },
            signal: AbortSignal.timeout(5000),
          }
        );
        const wikiData = (await wikiResp.json()) as {
          query?: { search?: Array<{ title?: string; snippet?: string }> };
        };
        const items = wikiData?.query?.search || [];
        for (const item of items) {
          if (item.title) {
            sources.push({
              title: `${item.title} — Wikipedia`,
              url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/\s+/g, '_'))}`,
            });
          }
        }
        if (items[0]?.snippet) {
          wikiSnippet = items[0].snippet.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        }
      } catch {
        // Ignore Wikipedia lookup error
      }

      let aiSummary = '';
      if (sharedAi) {
        try {
          const fallbackAi = await sharedAi.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: `Provide a clear, accurate 3-4 sentence web search overview answering: "${q}". Plain text only, no markdown bold.`,
          });
          aiSummary = (fallbackAi.text || '').replace(/\*\*/g, '').trim();
        } catch {
          // Ignore fallback AI error
        }
      }

      if (sources.length === 0) {
        sources.push(
          {
            title: `Google Search: ${q}`,
            url: `https://www.google.com/search?q=${encodeURIComponent(q)}`,
          },
          {
            title: `YouTube Videos: ${q}`,
            url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
          }
        );
      }

      return {
        summary:
          aiSummary ||
          wikiSnippet ||
          `Showing web results for "${q}". Click any verified source card below or switch to YouTube.`,
        sources,
      };
    };

    try {
      if (sharedAi) {
        const aiRes = await sharedAi.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: isUrlMode
            ? `Read and summarize the main content, headings, and key points on ${normalizedUrl} in 4-6 concise bullet points.`
            : `Answer this web search clearly in 3-5 concise lines: ${rawQuery}`,
          config: {
            tools: isUrlMode ? [{ urlContext: {} }] : [{ googleSearch: {} }],
          },
        });

        const sourcesMap = new Map<string, { title: string; url: string }>();
        const chunks = aiRes.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        for (const chunk of chunks) {
          const web = chunk.web;
          if (web?.uri && !sourcesMap.has(web.uri)) {
            sourcesMap.set(web.uri, {
              title: web.title || web.uri,
              url: web.uri,
            });
          }
        }

        const summary = (aiRes.text || '').replace(/\*\*/g, '').trim();
        if (summary || sourcesMap.size > 0) {
          return res.json({
            ok: true,
            mode: isUrlMode ? 'webpage' : 'google',
            query: rawQuery,
            url: isUrlMode
              ? normalizedUrl
              : `https://www.google.com/search?q=${encodeURIComponent(rawQuery)}`,
            summary: summary || 'Page loaded inside Virtual Chrome.',
            sources: Array.from(sourcesMap.values()),
          });
        }
      }
    } catch (aiErr) {
      console.warn(
        '[Chrome Browser Grounding Fallback]',
        aiErr instanceof Error ? aiErr.message : aiErr
      );
    }

    // Fallback: direct webpage fetch or Wikipedia + Gemini live web search
    try {
      const fallback = isUrlMode
        ? await fetchDirectWebpageFallback(normalizedUrl)
        : await fetchGoogleSearchFallback(rawQuery);
      return res.json({
        ok: true,
        mode: isUrlMode ? 'webpage' : 'google',
        query: rawQuery,
        url: isUrlMode
          ? normalizedUrl
          : `https://www.google.com/search?q=${encodeURIComponent(rawQuery)}`,
        summary: fallback.summary,
        sources: fallback.sources,
      });
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Live web search failed.',
      });
    }
  });

  app.post('/api/vertexa-demo/command', async (req, res) => {
    const key = getDemoQuotaKey(req.headers['x-demo-session'], req);
    const rec = getQuotaRecord(key);
    const now = Date.now();

    if (rec.count >= MAX_DEMO_TASKS) {
      return res.status(429).json({
        error: `Your ${MAX_DEMO_TASKS} free demo AI runs are completed (${MAX_DEMO_TASKS}/${MAX_DEMO_TASKS}). Full VERTEXA Pro is 90,000 PKR ($320 USD) One-Time + 40,000 PKR ($145 USD)/yr (First Year Free!) — Contact Shaffan on +92 300 0115663.`,
        limitReached: true,
        quota: formatQuota(rec),
      });
    }

    if (now - rec.lastRequestAt < COOLDOWN_MS) {
      return res.status(429).json({
        error: 'Please wait a moment before sending the next command.',
        limitReached: false,
        quota: formatQuota(rec),
      });
    }

    const rawCommand = typeof req.body?.command === 'string' ? req.body.command.trim() : '';
    if (!rawCommand) {
      return res.status(400).json({ error: 'Command text is required.', quota: formatQuota(rec) });
    }
    if (rawCommand.length > MAX_COMMAND_LENGTH) {
      return res.status(400).json({
        error: `Command too long for demo mode (max ${MAX_COMMAND_LENGTH} characters).`,
        quota: formatQuota(rec),
      });
    }

    if (!sharedAi) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Secrets to enable the live AI demo.',
        quota: formatQuota(rec),
      });
    }

    const desktopState = (req.body?.desktopState || {}) as Record<string, unknown>;
    const snapshotText = JSON.stringify({
      openApps: desktopState.openApps || [],
      activeApp: desktopState.activeApp || null,
      volume: desktopState.volume ?? 75,
      brightness: desktopState.brightness ?? 90,
      noteTitle: desktopState.noteTitle || '',
      noteContentPreview: String(desktopState.noteContent || '').slice(0, 600),
      wordTitle: desktopState.wordTitle || '',
      wordContentPreview: String(desktopState.wordContent || '').slice(0, 250),
      latestCodeTitle: desktopState.latestCodeTitle || '',
      latestCodeHtml: String(desktopState.latestCodeHtml || '').slice(0, 4000),
      files: Array.isArray(desktopState.files) ? desktopState.files.slice(0, 25) : [],
      browserUrl: desktopState.browserUrl || '',
    });

    const userPrompt = `Current Virtual Linux Desktop State:\n${snapshotText}\n\nVisitor Command:\n${rawCommand}`;
    rec.lastRequestAt = now;

    try {
      const turn1 = await generateOrchestrationContent([
        { role: 'user', parts: [{ text: userPrompt }] },
      ]);
      const response1 = turn1.res;
      const activeModel = turn1.model;

      const rawCalls = response1.functionCalls || [];
      const toolCalls = rawCalls.map((fc, idx) => ({
        id: fc.id || `tc_${Date.now()}_${idx}`,
        name: fc.name || 'run_linux_command',
        args: (fc.args as Record<string, unknown>) || {},
        agent: inferAgent(fc.name || ''),
      }));

      let replyText = (response1.text || '').trim();

      // Only pay for a Turn 2 round-trip when inspecting screen or reading/listing files;
      // direct execution tools get an instant male spoken confirmation in 0ms.
      const needsInspectionRoundTrip = toolCalls.some(
        (tc) =>
          tc.name === 'inspect_screen' ||
          (tc.name === 'manage_file' &&
            ['read', 'list'].includes(String(tc.args?.action || '').toLowerCase()))
      );

      const previousContent = response1.candidates?.[0]?.content;
      if (toolCalls.length > 0 && !replyText && previousContent && needsInspectionRoundTrip) {
        try {
          const functionResponseParts = rawCalls.map((fc, idx) => ({
            functionResponse: {
              id: fc.id || toolCalls[idx].id,
              name: fc.name || toolCalls[idx].name,
              response: buildToolExecutionResult(
                fc.name || toolCalls[idx].name,
                (fc.args as Record<string, unknown>) || {},
                desktopState
              ),
            },
          }));

          const turn2 = await generateOrchestrationContent(
            [
              { role: 'user', parts: [{ text: userPrompt }] },
              previousContent,
              { role: 'user', parts: functionResponseParts },
            ],
            activeModel
          );

          replyText = (turn2.res.text || '').trim();
        } catch (turn2Err) {
          console.warn('[VERTEXA Turn 2 Fallback]', turn2Err instanceof Error ? turn2Err.message : turn2Err);
        }
      }

      if (!replyText && toolCalls.length > 0) {
        replyText = buildFastToolReply(toolCalls, rawCommand);
      } else if (!replyText) {
        replyText = isRomanUrduOrUrdu(rawCommand)
          ? 'Ji sir, main ne aap ki command process kar li hai.'
          : 'Done sir, I have processed your command.';
      }

      replyText = replyText.replace(/\*\*/g, '').replace(/`/g, '');

      // Return command + desktop actions immediately (~1.5s) while pre-warming Charon WAV in parallel;
      // if already cached, return audioBase64 in 0ms!
      const wantVoice = req.body?.voiceEnabled !== false;
      const cachedAudio = wantVoice ? ttsAudioCache.get(replyText.trim().slice(0, 320)) || null : null;
      if (wantVoice && !cachedAudio) {
        void synthesizeVertexaSpeech(replyText);
      }

      // Increment lifetime quota only after successful Gemini response
      const updatedRec = incrementQuotaRecord(key);

      const assignedAgent = toolCalls[0]?.agent || 'Aegis';

      return res.json({
        reply: replyText,
        assignedAgent,
        toolCalls,
        quota: formatQuota(updatedRec),
        audioBase64: cachedAudio,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gemini orchestration request failed.';
      console.error('[VERTEXA Demo API Error]', err);
      return res.status(502).json({
        error: `VERTEXA AI service error: ${message}`,
        quota: formatQuota(rec),
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (req, socket, head) => {
    const reqUrl = req.url || '';
    if (reqUrl.startsWith('/api/vertexa-live')) {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  wss.on('connection', (clientWs: WebSocket, req: http.IncomingMessage) => {
    const parsed = new URL(req.url || '/api/vertexa-live', `http://${req.headers.host || 'localhost'}`);
    const shouldGreet = parsed.searchParams.get('greet') !== '0';

    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    if (!liveAi) {
      safeSend({
        type: 'error',
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      clientWs.close();
      return;
    }

    let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosed = false;
    const quotaKey = getDemoQuotaKey(parsed.searchParams.get('session'), req);
    let isGreetingTurn = shouldGreet;
    let turnHadActivity = false;
    let inputBuf = '';
    let outputBuf = '';
    let latestDesktopState: Record<string, unknown> = {};

    const maxSessionTimer = setTimeout(() => {
      safeSend({ type: 'error', error: 'Live voice session timed out after 5 minutes.' });
      try {
        liveSession?.close();
      } catch {
        // ignore
      }
      clientWs.close();
    }, 5 * 60 * 1000);

    const initializeGeminiLive = async (userKey: string) => {
      const rec = getQuotaRecord(userKey);
      if (rec.count >= MAX_DEMO_TASKS) {
        safeSend({
          type: 'limit_reached',
          quota: formatQuota(rec),
        });
        clientWs.close();
        return;
      }

      try {
        liveSession = await liveAi.live.connect({
          model: 'gemini-4-live',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            tools: [{ functionDeclarations: VERTEXA_LINUX_TOOLS }],
            systemInstruction: `${SYSTEM_INSTRUCTION}

LIVE DUPLEX VOICE RULES:
- You are in a live, continuous, real-time voice call with the visitor.
- Always speak as a confident MALE AI assistant in crisp, natural Roman Urdu or English (matching the visitor; never output Devanagari script).
- Keep answers concise (1-2 short spoken sentences) so the conversation feels instant and natural.
- If the visitor interrupts you mid-sentence, stop immediately and answer what they just said.
- Whenever the visitor asks to write website code or run it in the browser, call run_website_code immediately.`,
          },
          callbacks: {
            onmessage: (message: LiveServerMessage) => {
              if (isClosed) return;
              const sc = message.serverContent;

              if (sc?.interrupted) {
                outputBuf = '';
                safeSend({ type: 'interrupted' });
              }

              if (sc?.inputTranscription?.text) {
                inputBuf += sc.inputTranscription.text;
                turnHadActivity = true;
                safeSend({
                  type: 'input_transcript',
                  text: sc.inputTranscription.text,
                });
              }

              if (sc?.outputTranscription?.text) {
                outputBuf += sc.outputTranscription.text;
                safeSend({
                  type: 'output_transcript',
                  text: sc.outputTranscription.text,
                });
              }

              for (const part of sc?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  safeSend({ type: 'audio', data: part.inlineData.data });
                }
              }

              const incomingCalls = message.toolCall?.functionCalls ?? [];
              if (incomingCalls.length > 0) {
                turnHadActivity = true;
                const batchedResponses: Array<{
                  id: string;
                  name: string;
                  response: Record<string, unknown>;
                }> = [];

                for (const call of incomingCalls) {
                  const toolName = call.name || 'run_linux_command';
                  const toolArgs = (call.args as Record<string, unknown>) || {};
                  const agent = inferAgent(toolName);
                  const callId = call.id || `live_tc_${Date.now()}_${batchedResponses.length}`;

                  safeSend({
                    type: 'tool_call',
                    toolCall: {
                      id: callId,
                      name: toolName,
                      args: toolArgs,
                      agent,
                    },
                  });

                  batchedResponses.push({
                    id: callId,
                    name: toolName,
                    response: buildToolExecutionResult(toolName, toolArgs, latestDesktopState),
                  });
                }

                try {
                  liveSession?.sendToolResponse({
                    functionResponses: batchedResponses,
                  });
                } catch (toolErr) {
                  console.warn('[VERTEXA Live ToolResponse Warn]', toolErr);
                }
              }

              if (sc?.turnComplete) {
                const wasGreeting = isGreetingTurn;
                let latestRec = getQuotaRecord(userKey);
                if (isGreetingTurn) {
                  isGreetingTurn = false;
                } else if (turnHadActivity || inputBuf.trim()) {
                  latestRec = incrementQuotaRecord(userKey);
                }

                safeSend({
                  type: 'turn_complete',
                  isGreeting: wasGreeting,
                  userText: inputBuf.trim(),
                  assistantText: outputBuf.trim(),
                  quota: formatQuota(latestRec),
                });

                turnHadActivity = false;
                inputBuf = '';
                outputBuf = '';

                if (latestRec.count >= MAX_DEMO_TASKS) {
                  safeSend({
                    type: 'limit_reached',
                    quota: formatQuota(latestRec),
                  });
                  setTimeout(() => {
                    try {
                      liveSession?.close();
                    } catch {
                      // ignore
                    }
                    clientWs.close();
                  }, 400);
                }
              }
            },
            onerror: (err) => {
              console.warn('[VERTEXA Live Error]', err);
              safeSend({ type: 'error', error: 'Live voice upstream error. Reconnecting or switch to text.' });
            },
            onclose: () => {
              if (!isClosed) {
                isClosed = true;
                clearTimeout(maxSessionTimer);
                safeSend({ type: 'closed' });
                clientWs.close();
              }
            },
          },
        });

        safeSend({ type: 'ready', quota: formatQuota(rec) });

        if (shouldGreet && !isClosed) {
          liveSession.sendClientContent({
            turns: [
              {
                role: 'user',
                parts: [
                  {
                    text: 'The visitor just activated the live microphone for the first time. Immediately greet them starting with "Assalam-o-Alaikum!" in 1 warm, confident male Roman Urdu sentence as VERTEXA and ask how you can help them on the Virtual Linux PC.',
                  },
                ],
              },
            ],
            turnComplete: true,
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to connect Live Voice.';
        safeSend({ type: 'error', error: msg });
        clearTimeout(maxSessionTimer);
        clientWs.close();
      }
    };

    void initializeGeminiLive(quotaKey);

    clientWs.on('message', (raw) => {
      if (isClosed) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          data?: string;
          text?: string;
          state?: Record<string, unknown>;
        };

        if (msg.type === 'desktop_state' && msg.state) {
          latestDesktopState = msg.state;
          return;
        }
        if (!liveSession) return;
        if (msg.type === 'audio' && msg.data) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'text' && msg.text) {
          turnHadActivity = true;
          liveSession.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: msg.text }] }],
            turnComplete: true,
          });
        }
      } catch {
        // Ignore malformed frame
      }
    });

    clientWs.on('close', () => {
      isClosed = true;
      clearTimeout(maxSessionTimer);
      try {
        liveSession?.close();
      } catch {
        // ignore
      }
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Portfolio & VERTEXA Virtual Linux Demo server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
