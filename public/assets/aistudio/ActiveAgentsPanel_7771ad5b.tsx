import React from 'react';
import { Agent, AgentStatus } from '../types';
import { Cpu, MessageSquare, Eye, FolderArchive, Globe, Play, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';

interface ActiveAgentsPanelProps {
  agents: Agent[];
  onTriggerTestTask?: (agentId: string) => void;
}

export const ActiveAgentsPanel: React.FC<ActiveAgentsPanelProps> = ({
  agents,
  onTriggerTestTask,
}) => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Cpu':
        return <Cpu className="w-4 h-4 text-cyan-400" />;
      case 'MessageSquare':
        return <MessageSquare className="w-4 h-4 text-emerald-400" />;
      case 'Eye':
        return <Eye className="w-4 h-4 text-purple-400" />;
      case 'FolderArchive':
        return <FolderArchive className="w-4 h-4 text-amber-400" />;
      case 'Globe':
        return <Globe className="w-4 h-4 text-blue-400" />;
      default:
        return <Cpu className="w-4 h-4 text-cyan-400" />;
    }
  };

  const getStatusBadge = (status: AgentStatus) => {
    switch (status) {
      case 'idle':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-900 border border-slate-700 text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
            IDLE
          </span>
        );
      case 'listening':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-cyan-950/80 border border-cyan-500/50 text-cyan-300 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            LISTENING
          </span>
        );
      case 'thinking':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-amber-950/80 border border-amber-500/50 text-amber-300">
            <Loader2 className="w-3 h-3 animate-spin text-amber-400" />
            THINKING
          </span>
        );
      case 'executing':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-emerald-950/90 border border-emerald-500/60 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.3)]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" />
            EXECUTING
          </span>
        );
      case 'done':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-cyan-950/90 border border-cyan-400/60 text-cyan-300">
            <CheckCircle2 className="w-3 h-3 text-cyan-400" />
            DONE
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-rose-950/90 border border-rose-500/60 text-rose-300">
            <AlertTriangle className="w-3 h-3 text-rose-400" />
            FAILED
          </span>
        );
      default:
        return null;
    }
  };

  const totalExecuting = agents.filter((a) => a.status === 'executing' || a.status === 'thinking').length;

  return (
    <div className="flex flex-col h-full bg-slate-950/70 border border-cyan-900/40 rounded-xl overflow-hidden backdrop-blur-md shadow-[0_0_25px_rgba(6,182,212,0.06)]">
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-cyan-900/40 bg-slate-900/50">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <h2 className="text-xs font-mono font-bold tracking-widest uppercase text-cyan-300">
            ACTIVE WORKERS // DIGITAL AGENTS
          </h2>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono">
          <span className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/40 text-cyan-300">
            {totalExecuting > 0 ? `${totalExecuting} AGENTS ENGAGED` : 'ALL AGENTS READY'}
          </span>
        </div>
      </div>

      {/* Agents Grid List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin scrollbar-thumb-cyan-900 scrollbar-track-slate-950">
        {agents.map((agent) => {
          const isBusy = agent.status === 'executing' || agent.status === 'thinking';

          return (
            <div
              key={agent.id}
              className={`p-3 rounded-lg border transition-all ${
                isBusy
                  ? 'bg-slate-900/90 border-cyan-500/60 shadow-[0_0_15px_rgba(6,182,212,0.12)]'
                  : 'bg-slate-900/40 border-cyan-950/80 hover:border-cyan-800/60'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className="p-1.5 rounded-md border border-cyan-800/40 bg-slate-950 flex items-center justify-center shadow-inner"
                    style={{ borderColor: `${agent.accentColor}40` }}
                  >
                    {getIcon(agent.avatarIcon)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-100">{agent.name}</span>
                      <span className="text-[10px] font-mono text-slate-400">({agent.role})</span>
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{agent.specialization}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {getStatusBadge(agent.status)}
                </div>
              </div>

              {/* Current Task Banner if active */}
              {agent.currentTask && (
                <div className="mt-2.5 p-2 rounded bg-slate-950/80 border border-cyan-900/60 text-xs font-mono">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                    <span className="text-cyan-400 font-semibold uppercase">ACTIVE DIRECTIVE:</span>
                    <span>{agent.progress}%</span>
                  </div>
                  <p className="text-slate-200 text-[11px] truncate">{agent.currentTask}</p>

                  {/* Progress Bar */}
                  <div className="w-full h-1 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-300"
                      style={{ width: `${agent.progress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Task Counters & Quick Trigger Footer */}
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/60 text-[10px] font-mono text-slate-400">
                <div className="flex items-center gap-3">
                  <span>
                    COMPLETED: <strong className="text-cyan-400">{agent.tasksCompleted}</strong>
                  </span>
                  <span>
                    FAILED: <strong className="text-slate-500">{agent.tasksFailed}</strong>
                  </span>
                </div>

                {onTriggerTestTask && (
                  <button
                    onClick={() => onTriggerTestTask(agent.id)}
                    className="flex items-center gap-1 text-[10px] text-cyan-400 hover:text-cyan-200 hover:underline cursor-pointer"
                    title="Dispatch diagnostic test task to this agent"
                  >
                    <Play className="w-2.5 h-2.5" />
                    <span>Run Diagnostic</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
