export type AgentId = 'Aegis' | 'Hermes' | 'Argus' | 'Chronos' | 'Nexus';

export type AgentStatus = 'idle' | 'listening' | 'thinking' | 'executing' | 'done' | 'failed';

export interface Agent {
  id: AgentId;
  name: string;
  role: string;
  specialization: string;
  status: AgentStatus;
  currentTask: string | null;
  progress: number; // 0 - 100
  tasksCompleted: number;
  tasksFailed: number;
  accentColor: string;
  avatarIcon: string;
}

export type ToolCategory = 'system' | 'social' | 'vision' | 'filesystem' | 'web';

export interface ToolCall {
  id: string;
  name: string;
  category: ToolCategory;
  args: Record<string, any>;
  status: 'pending' | 'executing' | 'completed' | 'failed' | 'cancelled' | 'awaiting_confirmation';
  result?: any;
  error?: string;
  timestamp: string;
  isDestructive?: boolean;
}

export interface TranscriptItem {
  id: string;
  sender: 'user' | 'vertexa';
  text: string;
  timestamp: string;
  language: 'en' | 'ur';
  agentAssigned?: AgentId;
  toolsCalled?: string[];
  audioUrl?: string;
}

export interface ActivityLogItem {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warning' | 'critical';
  agent: AgentId;
  action: string;
  details: string;
  status: 'executed' | 'pending' | 'denied' | 'cancelled' | 'failed';
  rawPayload?: any;
}

export interface BridgeStatus {
  connected: boolean;
  url: string;
  token: string;
  latencyMs: number;
  lastPing: number;
  version: string;
  osInfo: string;
  cpuUsage: number;
  ramUsage: number;
}

export interface IntegrationsState {
  whatsapp: {
    status: 'connected' | 'standby' | 'disconnected';
    lastContact?: string;
    messagesSent: number;
    unreadCount?: number;
  };
  instagram: {
    status: 'connected' | 'standby' | 'disconnected';
    lastUser?: string;
    dmsSent: number;
  };
  pcControl: {
    status: 'connected' | 'disconnected';
    hostName: string;
    os: string;
    volume: number;
    brightness: number;
  };
  files: {
    status: 'connected' | 'restricted';
    rootPath: string;
    indexedCount: number;
  };
  browser: {
    status: 'ready' | 'idle';
    defaultBrowser: string;
    tabsOpened: number;
  };
}

export interface WhatsAppContact {
  id: string;
  name: string;
  phoneNumber: string;
  avatar?: string;
  unreadCount?: number;
  lastMessage?: string;
  lastTimestamp?: string;
}

export interface WhatsAppMessage {
  id: string;
  senderName: string;
  senderPhone: string;
  recipientPhone?: string;
  recipientName?: string;
  messageText: string;
  timestamp: string;
  direction: 'incoming' | 'outgoing';
  status: 'sent' | 'delivered' | 'read' | 'unread' | 'failed';
  language: 'ur' | 'roman_ur' | 'en';
}

export interface WhatsAppIntentResult {
  intent: 'send_message' | 'reply_message' | 'read_last_message' | 'read_unread_messages' | 'confirm_send' | 'cancel_send' | 'disambiguate_contact' | 'unknown';
  contact?: string;
  message_text?: string;
  language?: 'ur' | 'roman_ur' | 'en';
  expanded_reply?: string;
  disambiguation_needed?: boolean;
  matching_contacts?: WhatsAppContact[];
  speech_prompt?: string;
  error?: string;
}

export type WhatsAppVoiceStatus = 'idle' | 'listening' | 'speaking' | 'sending' | 'waiting_confirmation';

export interface AppSettings {
  voice: 'Charon' | 'Fenrir' | 'Orus' | 'Puck';
  useLiveApi: boolean;
  liveModel: 'gemini-3.8-live';
  wakeWordEnabled: boolean;
  wakeWord: string;
  confirmationLevel: 'immediate' | 'paranoid' | 'standard' | 'minimal';
  autoSpeak: boolean;
  bridgeUrl: string;
  bridgeToken: string;
  soundEffects: boolean;
  urduAutoDetect: boolean;
  audioFeedbackVol: number;
}
