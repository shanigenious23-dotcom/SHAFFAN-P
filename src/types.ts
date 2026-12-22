export type AgentId = 'Aegis' | 'Hermes' | 'Argus' | 'Chronos' | 'Nexus';

export type AgentStatus = 'idle' | 'working' | 'completed' | 'error';

export interface AgentInfo {
  id: AgentId;
  codeName: string;
  role: string;
  specialization: string;
  status: AgentStatus;
  currentTask: string | null;
  tasksCompleted: number;
  accentHex: string;
}

export type LinuxAppId =
  | 'terminal'
  | 'files'
  | 'notes'
  | 'word'
  | 'whatsapp'
  | 'browser'
  | 'monitor';

export interface VirtualFile {
  path: string;
  name: string;
  type: 'file' | 'dir';
  content?: string;
  size: number;
  updatedAt: string;
}

export interface WhatsAppMessageItem {
  id: string;
  contact: string;
  direction: 'in' | 'out';
  text: string;
  time: string;
}

export interface DemoToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
  agent: AgentId;
}

export interface DemoQuota {
  used: number;
  remaining: number;
  max: number;
  limitReached: boolean;
  resetWindowMinutes: number;
}

export interface DesktopSnapshot {
  openApps: LinuxAppId[];
  activeApp: LinuxAppId | null;
  volume: number;
  brightness: number;
  noteTitle: string;
  noteContent: string;
  wordTitle?: string;
  wordContent?: string;
  latestCodeTitle?: string;
  latestCodeHtml?: string;
  files: string[];
  browserUrl: string;
  lastTerminalLine: string;
}

export interface VertexaCommandResponse {
  reply: string;
  assignedAgent: AgentId;
  toolCalls: DemoToolCall[];
  quota: DemoQuota;
  audioBase64?: string | null;
}

export interface TranscriptEntry {
  id: string;
  sender: 'user' | 'vertexa' | 'system';
  text: string;
  agent?: AgentId;
  timestamp: string;
}

export interface ActivityEntry {
  id: string;
  agent: AgentId;
  action: string;
  detail: string;
  status: 'ok' | 'blocked' | 'info';
  timestamp: string;
}

export type BrowserPageMode = 'newtab' | 'youtube' | 'google' | 'webpage' | 'preview';

export interface BrowserVideoResult {
  videoId: string;
  title: string;
  channel: string;
  views: string;
  published: string;
  duration: string;
  thumbnail: string;
}

export interface BrowserSearchSource {
  title: string;
  url: string;
}

