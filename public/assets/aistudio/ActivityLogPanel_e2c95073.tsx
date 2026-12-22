import React, { useState } from 'react';
import { ActivityLogItem } from '../types';
import { ListFilter, Download, Trash2, CheckCircle, AlertTriangle, AlertOctagon, Info } from 'lucide-react';

interface ActivityLogPanelProps {
  logs: ActivityLogItem[];
  onClearLogs: () => void;
}

export const ActivityLogPanel: React.FC<ActivityLogPanelProps> = ({ logs, onClearLogs }) => {
  const [filterLevel, setFilterLevel] = useState<'all' | 'info' | 'success' | 'warning' | 'critical'>('all');

  const filteredLogs = logs.filter((item) => {
    if (filterLevel === 'all') return true;
    return item.level === filterLevel;
  });

  const handleExport = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `vertexa_activity_log_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getLevelBadge = (level: string) => {
    switch (level) {
      case 'success':
        return <CheckCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />;
      case 'warning':
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />;
      case 'critical':
        return <AlertOctagon className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />;
      default:
        return <Info className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />;
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/70 border border-cyan-900/40 rounded-xl overflow-hidden backdrop-blur-md shadow-[0_0_25px_rgba(6,182,212,0.06)]">
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-cyan-900/40 bg-slate-900/50">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <h2 className="text-xs font-mono font-bold tracking-widest uppercase text-cyan-300">
            SYSTEM TELEMETRY // AUDIT TRAIL
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {/* Level Filter */}
          <div className="flex items-center gap-1 bg-slate-900 border border-cyan-900/60 rounded px-1.5 py-0.5 text-[10px] font-mono">
            <ListFilter className="w-3 h-3 text-cyan-400" />
            <select
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value as any)}
              className="bg-transparent text-slate-300 outline-none cursor-pointer"
            >
              <option value="all">ALL ({logs.length})</option>
              <option value="info">INFO</option>
              <option value="success">SUCCESS</option>
              <option value="warning">WARNING</option>
              <option value="critical">CRITICAL</option>
            </select>
          </div>

          {/* Export JSON */}
          <button
            onClick={handleExport}
            className="p-1 rounded bg-slate-900 hover:bg-cyan-950 border border-cyan-900/60 text-cyan-400 hover:text-cyan-200 transition-colors"
            title="Export JSON audit logs"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          {/* Clear Logs */}
          <button
            onClick={onClearLogs}
            className="p-1 rounded bg-slate-900 hover:bg-rose-950 border border-cyan-900/60 text-slate-400 hover:text-rose-300 transition-colors"
            title="Clear current log trail"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Log Entries List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 font-mono text-xs scrollbar-thin scrollbar-thumb-cyan-900 scrollbar-track-slate-950">
        {filteredLogs.length === 0 ? (
          <div className="flex items-center justify-center h-full text-slate-500 text-xs">
            No audit records matching criteria.
          </div>
        ) : (
          filteredLogs.map((item) => (
            <div
              key={item.id}
              className={`p-2 rounded border transition-all ${
                item.level === 'critical'
                  ? 'bg-rose-950/20 border-rose-800/60 text-rose-200'
                  : item.level === 'warning'
                  ? 'bg-amber-950/20 border-amber-800/60 text-amber-200'
                  : item.level === 'success'
                  ? 'bg-emerald-950/20 border-emerald-800/60 text-emerald-200'
                  : 'bg-slate-900/40 border-cyan-950 text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                <div className="flex items-center gap-1.5">
                  {getLevelBadge(item.level)}
                  <span className="font-bold text-cyan-300">{item.action}</span>
                  <span className="px-1 rounded bg-cyan-950/80 border border-cyan-900/80 text-cyan-400 text-[9px]">
                    AGENT: {item.agent}
                  </span>
                </div>
                <span>{item.timestamp}</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">{item.details}</p>
              {item.rawPayload && (
                <pre className="mt-1 p-1 bg-black/40 rounded text-[10px] text-slate-400 overflow-x-auto">
                  {JSON.stringify(item.rawPayload, null, 2)}
                </pre>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
