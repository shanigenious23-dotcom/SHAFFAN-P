import { Agent, AgentId, AgentStatus, ToolCall } from '../types';

export const INITIAL_AGENTS: Agent[] = [
  {
    id: 'Aegis',
    name: 'Aegis-01',
    role: 'PC & System Operations',
    specialization: 'Process execution, application control, keyboard/mouse emulation, hardware power',
    status: 'idle',
    currentTask: null,
    progress: 0,
    tasksCompleted: 18,
    tasksFailed: 0,
    accentColor: '#00f0ff', // Cyan
    avatarIcon: 'Cpu',
  },
  {
    id: 'Hermes',
    name: 'Hermes-02',
    role: 'Communications & Social',
    specialization: 'WhatsApp messaging, Instagram Direct DMs, outbound notifications',
    status: 'idle',
    currentTask: null,
    progress: 0,
    tasksCompleted: 9,
    tasksFailed: 0,
    accentColor: '#10b981', // Emerald
    avatarIcon: 'MessageSquare',
  },
  {
    id: 'Argus',
    name: 'Argus-03',
    role: 'Visual & Screen Inspector',
    specialization: 'Screen OCR, display captures, neural window perception, visual verification',
    status: 'idle',
    currentTask: null,
    progress: 0,
    tasksCompleted: 14,
    tasksFailed: 0,
    accentColor: '#8b5cf6', // Violet
    avatarIcon: 'Eye',
  },
  {
    id: 'Chronos',
    name: 'Chronos-04',
    role: 'Filesystem & Storage Guardian',
    specialization: 'Local directory indexing, read/write streams, safe file quarantine, data movement',
    status: 'idle',
    currentTask: null,
    progress: 0,
    tasksCompleted: 27,
    tasksFailed: 0,
    accentColor: '#f59e0b', // Amber
    avatarIcon: 'FolderArchive',
  },
  {
    id: 'Nexus',
    name: 'Nexus-05',
    role: 'Web & Intelligence Scout',
    specialization: 'Browser automation, URL navigation, live web queries, research aggregation',
    status: 'idle',
    currentTask: null,
    progress: 0,
    tasksCompleted: 31,
    tasksFailed: 0,
    accentColor: '#3b82f6', // Blue
    avatarIcon: 'Globe',
  },
];

export function getAgentForTool(toolName: string): AgentId {
  if (toolName.includes('whatsapp') || toolName.includes('instagram') || toolName.includes('email')) {
    return 'Hermes';
  }
  if (toolName.includes('screenshot') || toolName.includes('screen')) {
    return 'Argus';
  }
  if (toolName.includes('file')) {
    return 'Chronos';
  }
  if (toolName.includes('url') || toolName.includes('search') || toolName.includes('news')) {
    return 'Nexus';
  }
  return 'Aegis';
}

export function isDestructiveOrSensitiveTool(toolName: string, args: Record<string, any> = {}): boolean {
  if (['delete_file', 'shutdown_pc', 'restart_pc'].includes(toolName)) {
    return true;
  }
  if (['send_whatsapp', 'send_instagram_dm'].includes(toolName)) {
    return true;
  }
  if (toolName === 'run_command') {
    const cmd = (args.command || '').toLowerCase();
    const riskyTokens = ['rm ', 'rmdir', 'del ', 'format', 'sudo', 'shutdown', 'reboot', 'kill -9', 'taskkill'];
    return riskyTokens.some((t) => cmd.includes(t));
  }
  return false;
}