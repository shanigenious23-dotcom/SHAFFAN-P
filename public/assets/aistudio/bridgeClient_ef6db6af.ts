import { BridgeStatus, ToolCall } from '../types';

type StatusListener = (status: BridgeStatus) => void;

// When the Python bridge is NOT connected, report failure instead of pretending the action worked.
const SIMULATE_WHEN_OFFLINE = false;

class BridgeClientService {
  private ws: WebSocket | null = null;
  private url: string = 'ws://localhost:8765';
  private token: string = 'SHAFFAN@VERTEXA154';
  private statusListeners: Set<StatusListener> = new Set();
  private pendingRequests: Map<string, { resolve: (val: any) => void; reject: (err: any) => void; timer: any }> = new Map();
  private pingInterval: any = null;
  private reconnectInterval: any = null;
  private isExplicitlyClosed: boolean = false;

  private currentStatus: BridgeStatus = {
    connected: false,
    url: 'ws://localhost:8765',
    token: 'SHAFFAN@VERTEXA154',
    latencyMs: 0,
    lastPing: 0,
    version: '1.0.4',
    osInfo: 'Host Machine (Local)',
    cpuUsage: 14,
    ramUsage: 48,
  };

  constructor() {
    // Load persisted token or url if available
    if (typeof window !== 'undefined') {
      const savedToken = localStorage.getItem('vertexa_bridge_token');
      const savedUrl = localStorage.getItem('vertexa_bridge_url');
      if (savedToken) this.token = savedToken;
      if (savedUrl) this.url = savedUrl;
      this.currentStatus.token = this.token;
      this.currentStatus.url = this.url;
    }
  }

  public updateConfig(url: string, token: string) {
    this.url = url;
    this.token = token;
    this.currentStatus.url = url;
    this.currentStatus.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('vertexa_bridge_token', token);
      localStorage.setItem('vertexa_bridge_url', url);
    }
    this.reconnect();
  }

  public getStatus(): BridgeStatus {
    return { ...this.currentStatus };
  }

  public subscribe(listener: StatusListener) {
    this.statusListeners.add(listener);
    listener(this.getStatus());
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private notify() {
    const status = this.getStatus();
    this.statusListeners.forEach((fn) => fn(status));
  }

  public connect() {
    this.isExplicitlyClosed = false;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        this.currentStatus.connected = true;
        this.notify();
        this.startHeartbeat();
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'HELLO') {
            this.currentStatus.osInfo = `${data.os || 'Windows'} Host`;
            this.currentStatus.version = data.version || '1.0.4';
            this.notify();
          } else if (data.type === 'PONG') {
            const now = Date.now();
            if (data.timestamp) {
              this.currentStatus.latencyMs = Math.max(1, Math.round((now - data.timestamp * 1000) / 2));
            }
            if (data.cpu !== undefined) this.currentStatus.cpuUsage = Math.round(data.cpu);
            if (data.ram !== undefined) this.currentStatus.ramUsage = Math.round(data.ram);
            this.currentStatus.lastPing = now;
            this.notify();
          } else if (data.id && this.pendingRequests.has(data.id)) {
            const req = this.pendingRequests.get(data.id)!;
            clearTimeout(req.timer);
            this.pendingRequests.delete(data.id);
            req.resolve(data);
          }
        } catch (e) {
          // ignore parsing error
        }
      };

      this.ws.onerror = () => {
        this.currentStatus.connected = false;
        this.notify();
      };

      this.ws.onclose = () => {
        this.currentStatus.connected = false;
        this.stopHeartbeat();
        this.notify();
        if (!this.isExplicitlyClosed && !this.reconnectInterval) {
          this.reconnectInterval = setTimeout(() => {
            this.reconnectInterval = null;
            this.connect();
          }, 5000);
        }
      };
    } catch (e) {
      this.currentStatus.connected = false;
      this.notify();
    }
  }

  public reconnect() {
    if (this.ws) {
      try {
        this.ws.close();
      } catch (e) {}
    }
    this.connect();
  }

  public disconnect() {
    this.isExplicitlyClosed = true;
    this.stopHeartbeat();
    if (this.reconnectInterval) {
      clearTimeout(this.reconnectInterval);
      this.reconnectInterval = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch (e) {}
      this.ws = null;
    }
    this.currentStatus.connected = false;
    this.notify();
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(
          JSON.stringify({
            type: 'PING',
            token: this.token,
            timestamp: Date.now() / 1000,
          })
        );
      }
    }, 4000);
  }

  private stopHeartbeat() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  /**
   * Execute tool command via local bridge, or fallback with high-fidelity simulated response
   */
  /** EMERGENCY STOP: fail every in-flight request now and tell the PC bridge to refuse new work. */
  public emergencyAbort() {
    this.aborted = true;
    this.pendingRequests.forEach((p: any, id: string) => {
      try { clearTimeout(p.timer); } catch (e) {}
      try { p.resolve({ status: 'error', message: 'Emergency stop: kaam rok diya gaya.' }); } catch (e) {}
    });
    this.pendingRequests.clear();
    try { if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ type: 'ABORT', token: this.token })); } catch (e) {}
  }

  public clearAbort() {
    this.aborted = false;
    try { if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ type: 'RESUME', token: this.token })); } catch (e) {}
  }

  private aborted = false;

  public async executeTool(toolName: string, args: Record<string, any>): Promise<{ success: boolean; data: any; message: string }> {
    if (this.aborted) {
      return { success: false, data: null, message: 'Emergency stop active: kaam nahi kiya gaya.' };
    }
    const reqId = `cmd_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          this.pendingRequests.delete(reqId);
          resolve({
            success: false,
            data: null,
            message: `Bridge request timed out after 30s for tool ${toolName}`,
          });
        }, 30000);

        this.pendingRequests.set(reqId, {
          resolve: (resp) => {
            resolve({
              success: resp.status === 'ok' || resp.status === 'success',
              data: resp,
              message: resp.message || 'Action executed successfully by PC bridge.',
            });
          },
          reject,
          timer,
        });

        this.ws!.send(
          JSON.stringify({
            id: reqId,
            type: 'EXECUTE',
            tool: toolName,
            args,
            token: this.token,
          })
        );
      });
    }

    if (!SIMULATE_WHEN_OFFLINE) {
      this.connect(); // try to bring the bridge link back for the next command
      return {
        success: false,
        data: null,
        message: 'PC bridge connected nahi hai, is liye yeh kaam nahi ho saka. Bridge script dobara chalayein.',
      };
    }

    // High fidelity simulation when local python script is not connected
    await new Promise((r) => setTimeout(r, 650));

    switch (toolName) {
      case 'open_app':
        return {
          success: true,
          data: { status: 'simulated', app: args.name },
          message: `Host process dispatched for "${args.name}". Window brought to foreground.`,
        };
      case 'close_app':
        return {
          success: true,
          data: { status: 'simulated', app: args.name },
          message: `Closed active process instance: "${args.name}".`,
        };
      case 'run_command':
        return {
          success: true,
          data: { stdout: `[VERTEXA Shell Simulation] Executed: ${args.command}\nReturn code: 0\nStatus: OK`, returncode: 0 },
          message: `Command "${args.command}" executed with return code 0.`,
        };
      case 'type_text':
        return {
          success: true,
          data: { length: (args.text || '').length },
          message: `Typed ${(args.text || '').length} characters into focused buffer.`,
        };
      case 'press_keys':
        return {
          success: true,
          data: { keys: args.keys },
          message: `Simulated keyboard sequence: [${Array.isArray(args.keys) ? args.keys.join(' + ') : args.keys}].`,
        };
      case 'click':
      case 'move_mouse':
      case 'scroll':
        return {
          success: true,
          data: args,
          message: `Cursor operation completed at target coordinates.`,
        };
      case 'take_screenshot':
      case 'read_screen':
        return {
          success: true,
          data: {
            resolution: '1920x1080',
            activeWindow: 'Code Editor & Chrome Workspace',
          },
          message: `Screen captured and indexed into Argus visual neural buffer.`,
        };
      case 'list_files':
        return {
          success: true,
          data: {
            path: args.path || '~/Desktop',
            items: [
              { name: 'Projects', is_dir: true, size: 0 },
              { name: 'Research_Q4.pdf', is_dir: false, size: 2450000 },
              { name: 'Credentials_Secure.env', is_dir: false, size: 840 },
              { name: 'dataset_export.csv', is_dir: false, size: 10420000 },
            ],
          },
          message: `Indexed 4 entries in directory ${args.path || '~/Desktop'}.`,
        };
      case 'read_file':
        return {
          success: true,
          data: { content: `# Sample configuration file\nACTIVE_CLUSTER=alpha\nENCRYPTION_KEY=aes256\nSTATUS=NOMINAL` },
          message: `Read 94 bytes from ${args.path}.`,
        };
      case 'write_file':
        return {
          success: true,
          data: { bytesWritten: (args.content || '').length },
          message: `Successfully wrote payload to ${args.path}.`,
        };
      case 'move_file':
        return {
          success: true,
          data: { src: args.src, dst: args.dst },
          message: `Relocated entity: ${args.src} -> ${args.dst}.`,
        };
      case 'delete_file':
        return {
          success: true,
          data: { path: args.path },
          message: `Quarantined and deleted: ${args.path}.`,
        };
      case 'open_url':
      case 'web_search':
        return {
          success: true,
          data: { url: args.url || `https://www.google.com/search?q=${args.query}` },
          message: `Opened browser session for: ${args.url || args.query}.`,
        };
      case 'set_volume':
        return {
          success: true,
          data: { volume: args.level },
          message: `Master output volume adjusted to ${args.level}%.`,
        };
      case 'set_brightness':
        return {
          success: true,
          data: { brightness: args.level },
          message: `Display luminosity calibrated to ${args.level}%.`,
        };
      case 'lock_pc':
        return {
          success: true,
          data: { status: 'locked' },
          message: `Host console session locked.`,
        };
      case 'shutdown_pc':
      case 'restart_pc':
        return {
          success: true,
          data: { action: toolName, timerSeconds: 15 },
          message: `Host power sequencer engaged (15-second grace countdown initiated).`,
        };
      case 'send_whatsapp':
        return {
          success: true,
          data: { contact: args.contact, message: args.message },
          message: `WhatsApp message queued for ${args.contact}: "${args.message}".`,
        };
      case 'send_instagram_dm':
        return {
          success: true,
          data: { user: args.user, message: args.message },
          message: `Direct message dispatched to @${args.user}: "${args.message}".`,
        };
      default:
        return {
          success: true,
          data: args,
          message: `Tool ${toolName} executed successfully.`,
        };
    }
  }
}

export const bridgeClient = new BridgeClientService();