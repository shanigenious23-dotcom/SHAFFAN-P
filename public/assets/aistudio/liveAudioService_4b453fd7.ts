import { speechArbiter } from './speechArbiter';

export interface LiveAudioCallbacks {
  onTranscript: (text: string, sender: 'user' | 'vertexa') => void;
  onAudioChunk: (level: number) => void;
  onInterrupted: () => void;
  onToolCall: (toolCall: any) => void;
  onEmergencyStop?: () => void;
  onCallMode?: (on: boolean) => void;
  onStatusChange: (status: 'disconnected' | 'connecting' | 'connected' | 'live_active') => void;
  onSpeakingStateChange?: (speaking: boolean) => void;
  onScreenShareChange?: (sharing: boolean) => void;
  onUserActivity?: () => void;
  onWakeState?: (awake: boolean, announce: boolean) => void;
  onError: (err: string) => void;
}

// Inline AudioWorklet processor sending 32ms (512 samples @ 16kHz) chunks
const PCM_WORKLET_CODE = `
class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.bufferSize = 512; // 32ms at 16000Hz
    this.buffer = new Float32Array(this.bufferSize);
    this.bufferIndex = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) return true;
    const channelData = input[0];

    for (let i = 0; i < channelData.length; i++) {
      this.buffer[this.bufferIndex++] = channelData[i];
      if (this.bufferIndex >= this.bufferSize) {
        this.port.postMessage(this.buffer.slice(0));
        this.bufferIndex = 0;
      }
    }
    return true;
  }
}

registerProcessor('pcm-capture-processor', PcmCaptureProcessor);
`;

class LiveAudioService {
  private ws: WebSocket | null = null;
  private inputAudioCtx: AudioContext | null = null;
  private outputAudioCtx: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private scriptProcessor: ScriptProcessorNode | null = null;
  private isConnected: boolean = false;
  private isRecording: boolean = false;
  private isMuted: boolean = false;
  private callbacks: Partial<LiveAudioCallbacks> = {};

  // Turn ID tracking for instant interruption & stale chunk dropping
  private currentTurnId: number = 0;

  // Screen sharing (VERTEXA can see the PC screen)
  private screenStream: MediaStream | null = null;
  private screenVideo: HTMLVideoElement | null = null;
  private screenCanvas: HTMLCanvasElement | null = null;
  private screenTimer: any = null;
  private micDeviceId: string | null = null;
  private callOutDest: MediaStreamAudioDestinationNode | null = null;
  private callOutEl: HTMLAudioElement | null = null;
  private callAudioOn: boolean = false;
  private savedPhysMic: string | null = null;
  private callDirect: boolean = false;
  private callRouteFailed: boolean = false; // call mode but the cable sink could not be set: stay SILENT instead of talking on the PC speakers
  private callNoise: AudioBufferSourceNode | null = null;
  private gateUntil: number = 0;

  // ---- Call-mic auto selection ----------------------------------------------------------------------------------
  // Where the phone's voice arrives depends on WhatsApp's own Speaker setting:
  //   second : CABLE In/Out 16ch or CABLE-A (clean, preferred)
  //   main   : "CABLE Input" -> "CABLE Output" (WhatsApp speaker pinned to CABLE Input). VERTEXA's own voice is on this
  //            cable too, so it is only judged while VERTEXA is silent, and the mic gate (micGated) stays on.
  //   real   : phone voice plays on the PC speakers and the PC mic picks it up (old fallback)
  // We listen to both cables (analyser only, nothing is played) and move VERTEXA's mic to the one that really
  // carries the phone's voice.
  private probeCtx: AudioContext | null = null;
  private probes: Array<{ kind: 'second' | 'main'; dev: MediaDeviceInfo; stream: MediaStream; an: AnalyserNode; buf: any; hits: number }> = [];
  private probeTimer: any = null;
  private probeGen: number = 0;
  private callMicKind: 'second' | 'main' | 'real' = 'real';
  private callMicSwitching: boolean = false;
  private callMicStartedAt: number = 0;
  private callMicReported: boolean = false;
  private callMicSilentReported: boolean = false;

  private async startCallProbes(second: MediaDeviceInfo | null, main: MediaDeviceInfo | null) {
    this.stopCallProbes();
    const gen = ++this.probeGen;
    this.callMicStartedAt = Date.now();
    this.callMicReported = false;
    this.callMicSilentReported = false;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.probeCtx = new AudioCtx();
      if (this.probeCtx && this.probeCtx.state === 'suspended') await this.probeCtx.resume();
    } catch (e) {
      this.probeCtx = null;
      return;
    }
    const wanted: Array<['second' | 'main', MediaDeviceInfo | null]> = [['second', second], ['main', main]];
    for (const [kind, dev] of wanted) {
      if (!dev || !this.probeCtx) continue;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { deviceId: { exact: dev.deviceId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
        if (gen !== this.probeGen || !this.probeCtx) { stream.getTracks().forEach((t) => t.stop()); return; }
        const an = this.probeCtx.createAnalyser();
        an.fftSize = 8192;
        this.probeCtx.createMediaStreamSource(stream).connect(an); // analyser only: nothing is played
        this.probes.push({ kind, dev, stream, an, buf: new Float32Array(an.fftSize), hits: 0 });
      } catch (e) {
        console.warn('[VERTEXA Live Client] Probe open failed for', dev.label, e);
      }
    }
    if (gen !== this.probeGen || !this.callAudioOn) { this.stopCallProbes(); return; }
    if (this.probes.length) this.probeTimer = setInterval(() => this.probeTick(), 150);
  }

  private stopCallProbes() {
    this.probeGen++;
    if (this.probeTimer) { clearInterval(this.probeTimer); this.probeTimer = null; }
    for (const p of this.probes) { try { p.stream.getTracks().forEach((t) => t.stop()); } catch (e) {} }
    this.probes = [];
    try { this.probeCtx?.close(); } catch (e) {}
    this.probeCtx = null;
  }

  private probeTick() {
    if (!this.callAudioOn) { this.stopCallProbes(); return; }
    const vertexaQuiet = this.activeSources.length === 0 && Date.now() >= this.gateUntil + 300;
    for (const p of this.probes) {
      p.an.getFloatTimeDomainData(p.buf);
      let pk = 0;
      for (let i = 0; i < p.buf.length; i++) { const a = Math.abs(p.buf[i]); if (a > pk) pk = a; }
      if (p.kind === 'main' && !vertexaQuiet) continue; // the main cable also carries VERTEXA's own voice
      if (pk > 0.01) p.hits++;
    }
    this.decideCallMic();
  }

  private decideCallMic() {
    if (this.callMicSwitching) return;
    const second = this.probes.find((p) => p.kind === 'second');
    const main = this.probes.find((p) => p.kind === 'main');
    const secondHot = !!second && second.hits >= 5; // ~0.75 s of real sound
    const mainHot = !!main && main.hits >= 5;
    const elapsed = Date.now() - this.callMicStartedAt;

    if (secondHot && second && this.callMicKind !== 'second') {
      void this.switchCallMic('second', second.dev.deviceId, true, `[CALL AUDIO] Phone ki awaaz 2nd cable (${second.dev.label}) par aa rahi hai - VERTEXA ka mic wahan kar diya.`);
    } else if (secondHot && !this.callMicReported) {
      this.callMicReported = true;
      this.callbacks.onError?.('[CALL AUDIO] Phone ki awaaz 2nd cable par aa rahi hai - routing theek hai.');
    } else if (!secondHot && mainHot && main && this.callMicKind !== 'main' && elapsed > 4000) {
      void this.switchCallMic('main', main.dev.deviceId, true, `[CALL AUDIO] Phone ki awaaz main cable (${main.dev.label}) par aa rahi hai (WhatsApp ka Speaker 'CABLE Input' par hai) - VERTEXA ka mic wahan kar diya. Saaf awaaz/echo khatam karne ke liye WhatsApp ka Speaker 'CABLE In 16ch' karein.`);
    } else if (!secondHot && !mainHot && elapsed > 30000 && this.callMicKind === 'second' && this.savedPhysMic) {
      void this.switchCallMic('real', this.savedPhysMic, false, `[CALL AUDIO] 30 second tak phone ki awaaz kisi cable par nahi aayi (WhatsApp ka Speaker na 'CABLE In 16ch' hai na 'CABLE Input') - abhi VERTEXA PC mic se sun raha hai. Phone ke mic ke liye WhatsApp ka Speaker 'CABLE In 16ch' karein.`);
    }
  }

  private async switchCallMic(kind: 'second' | 'main' | 'real', deviceId: string | null, virtual: boolean, msg: string) {
    if (this.callMicSwitching || !this.isRecording || this.paused) return;
    this.callMicSwitching = true;
    const prevId = this.micDeviceId;
    const prevVirt = this.micIsVirtual;
    try {
      this.micDeviceId = deviceId;
      this.micIsVirtual = virtual;
      this.stopLiveStreaming(true);
      const ok = await this.startLiveStreaming(true);
      if (ok) {
        this.callMicKind = kind;
        this.callbacks.onError?.(msg);
      } else {
        this.micDeviceId = prevId;
        this.micIsVirtual = prevVirt;
        await this.startLiveStreaming(true);
      }
    } finally {
      this.callMicSwitching = false;
    }
  }
  // During a phone call: don't feed the mic to the model while VERTEXA is talking (+0.5s), otherwise the caller's echo
  // through the PC speakers interrupts VERTEXA and its voice keeps cutting out.
  private micGated(): boolean {
    return this.callAudioOn && (this.activeSources.length > 0 || Date.now() < this.gateUntil);
  }
  private lastFrameW: number = 0;
  private lastFrameH: number = 0;
  private screenCheckTimer: any = null;
  private reconnectTimer: any = null;
  private SCREEN_CHECK_MS = 150000; // light-humour check every 2.5 minutes

  // Output audio scheduling
  private nextStartTime: number = 0;
  private activeSources: AudioBufferSourceNode[] = [];

  public init(callbacks: Partial<LiveAudioCallbacks>) {
    this.callbacks = callbacks;
  }

  public getIsActive(): boolean {
    return this.isConnected && this.isRecording;
  }

  public connect(): Promise<boolean> {
    return new Promise((resolve) => {
      if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
        resolve(true);
        return;
      }

      this.callbacks.onStatusChange?.('connecting');
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/live`;

      try {
        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          this.isConnected = true;
          this.callbacks.onStatusChange?.('connected');
          resolve(true);
        };

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);

            if (data.type === 'LIVE_CONNECTED') {
              this.callbacks.onStatusChange?.('live_active');
            } else if (data.type === 'WAKE_STATE') {
              this.callbacks.onWakeState?.(Boolean(data.awake), data.announce !== false);
            } else if (data.type === 'SESSION_CLOSED') {
              this.callbacks.onStatusChange?.('disconnected');
            } else if (data.type === 'LIVE_FALLBACK') {
              this.callbacks.onStatusChange?.('connected');
            } else if (data.type === 'INTERRUPTED') {
              // Advance turn ID and drop any lingering audio chunks
              if (typeof data.turnId === 'number') {
                this.currentTurnId = data.turnId;
              } else {
                this.currentTurnId++;
              }
              this.stopAllAudio();
              this.callbacks.onInterrupted?.();
            } else if (data.type === 'AUDIO' && data.audio) {
              // If turnId is provided, discard stale chunks from older turn
              if (typeof data.turnId === 'number') {
                if (data.turnId < this.currentTurnId) {
                  return;
                }
                if (data.turnId > this.currentTurnId) {
                  this.currentTurnId = data.turnId;
                }
              }
              this.playRawPcmChunk(data.audio);
            } else if (data.type === 'TRANSCRIPT' && data.text) {
              this.callbacks.onTranscript?.(data.text, data.sender || 'vertexa');
            } else if (data.type === 'USER_ACTIVITY') {
              this.callbacks.onUserActivity?.();
            } else if (data.type === 'CALL_MODE') {
              this.enableCallAudio(Boolean(data.on)).catch(() => {});
              this.callbacks.onCallMode?.(Boolean(data.on));
            } else if (data.type === 'SERVER_TOOL' && data.name) {
              if (this.paused) return;
              this.callbacks.onToolCall?.({ functionCalls: [{ id: data.id, name: data.name, args: data.args || {}, synthetic: true }] });
            } else if (data.type === 'EMERGENCY_STOP') {
              this.callbacks.onEmergencyStop?.();
            } else if (data.type === 'TOOL_CALL' && data.toolCall) {
              if (this.paused) return;
              this.callbacks.onToolCall?.(data.toolCall);
            }
          } catch (e) {
            // ignore non-json
          }
        };

        this.ws.onerror = (e) => {
          console.warn('[VERTEXA Live Client] Socket error:', e);
          this.callbacks.onError?.('Live API socket error');
          resolve(false);
        };

        this.ws.onclose = () => {
          this.isConnected = false;
          this.callbacks.onStatusChange?.('disconnected');
          // Auto-reconnect so the voice never stays stuck in Fallback
          if (!this.reconnectTimer) {
            this.reconnectTimer = setTimeout(() => {
              this.reconnectTimer = null;
              if (!this.isConnected) this.connect();
            }, 2000);
          }
        };
      } catch (err: any) {
        this.callbacks.onError?.(err.message || 'Connection failed');
        resolve(false);
      }
    });
  }

  public async startLiveStreaming(keepOutput: boolean = false): Promise<boolean> {
    if (!this.isConnected) {
      await this.connect();
    }

    try {
      // 0. Close old contexts first (they used to leak on every mic restart during calls)
      try { await this.inputAudioCtx?.close(); } catch (e) {}
      if (!keepOutput) {
        try { await this.outputAudioCtx?.close(); } catch (e) {}
        this.outputAudioCtx = null;
        this.callOutDest = null;
      }
      this.inputAudioCtx = null;

      // 1. Initialize 16kHz input context for microphone streaming
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.inputAudioCtx = new AudioCtx({ sampleRate: 16000 });
      if (this.inputAudioCtx.state === 'suspended') {
        await this.inputAudioCtx.resume();
      }

      // 2. Initialize 24kHz output context for model playback
      if (!this.outputAudioCtx || this.outputAudioCtx.state === 'closed') {
        this.outputAudioCtx = new AudioCtx({ sampleRate: 24000 });
      }
      if (this.outputAudioCtx.state === 'suspended') {
        await this.outputAudioCtx.resume();
      }

      // getUserMedia with echoCancellation, noiseSuppression, autoGainControl
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          // When a virtual cable is the mic (phone-call mode) the audio is already clean: no processing
          echoCancellation: !this.micIsVirtual,
          noiseSuppression: !this.micIsVirtual,
          autoGainControl: !this.micIsVirtual,
          ...(this.micDeviceId ? { deviceId: { exact: this.micDeviceId } } : {}),
        },
      });

      const source = this.inputAudioCtx.createMediaStreamSource(this.mediaStream);

      // Attempt to load AudioWorklet with 20-40ms chunks (32ms / 512 samples)
      let workletLoaded = false;
      if (this.inputAudioCtx.audioWorklet) {
        try {
          const blob = new Blob([PCM_WORKLET_CODE], { type: 'application/javascript' });
          const workletUrl = URL.createObjectURL(blob);
          await this.inputAudioCtx.audioWorklet.addModule(workletUrl);
          URL.revokeObjectURL(workletUrl);

          this.workletNode = new AudioWorkletNode(this.inputAudioCtx, 'pcm-capture-processor');
          this.workletNode.port.onmessage = (e) => {
            if (!this.isRecording || this.isMuted || this.micGated()) return;
            const inputData = e.data as Float32Array;

            // Volume level for visualizer
            let sum = 0;
            for (let i = 0; i < inputData.length; i++) {
              sum += Math.abs(inputData[i]);
            }
            const vol = Math.min(1, (sum / inputData.length) * 5);
            this.callbacks.onAudioChunk?.(vol);

            // Convert Float32 to 16-bit PCM Little Endian Base64
            const base64Audio = this.float32ToPcmBase64(inputData);
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              this.ws.send(JSON.stringify({ type: 'AUDIO', audio: base64Audio }));
            }
          };

          source.connect(this.workletNode);
          this.workletNode.connect(this.inputAudioCtx.destination);
          workletLoaded = true;
        } catch (workletErr) {
          console.warn('[VERTEXA Live] AudioWorklet load notice, falling back to buffer node:', workletErr);
        }
      }

      // Fallback to ScriptProcessor if AudioWorklet wasn't available
      if (!workletLoaded) {
        this.scriptProcessor = this.inputAudioCtx.createScriptProcessor(512, 1, 1);
        this.scriptProcessor.onaudioprocess = (e) => {
          if (!this.isRecording || this.isMuted || this.micGated()) return;
          const inputData = e.inputBuffer.getChannelData(0);

          let sum = 0;
          for (let i = 0; i < inputData.length; i++) {
            sum += Math.abs(inputData[i]);
          }
          const vol = Math.min(1, (sum / inputData.length) * 5);
          this.callbacks.onAudioChunk?.(vol);

          const base64Audio = this.float32ToPcmBase64(inputData);
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'AUDIO', audio: base64Audio }));
          }
        };

        source.connect(this.scriptProcessor);
        this.scriptProcessor.connect(this.inputAudioCtx.destination);
      }

      this.isRecording = true;
      return true;
    } catch (err: any) {
      const isDenied = err.name === 'NotAllowedError' || err.name === 'SecurityError' || String(err.message).toLowerCase().includes('permission');
      if (isDenied) {
        console.warn('[VERTEXA Live Client] Live audio input awaiting microphone permission authorization:', err.message);
      } else {
        console.warn('[VERTEXA Live Client] Audio input device notice:', err.message);
      }
      this.callbacks.onError?.(err.message || 'Microphone initialization notice');
      return false;
    }
  }

  /** Size (pixels) of the most recent frame sent to the model. Model click coordinates are in this space. */
  public getLastFrameSize(): { w: number; h: number } | null {
    return this.screenStream && this.lastFrameW && this.lastFrameH ? { w: this.lastFrameW, h: this.lastFrameH } : null;
  }

  public isScreenSharing(): boolean {
    return !!this.screenStream;
  }

  public async startScreenShare(): Promise<boolean> {
    if (this.screenStream) return true;
    try {
      // The browser asks the user which screen to share (explicit consent)
      this.screenStream = await (navigator.mediaDevices as any).getDisplayMedia({
        video: { frameRate: 2 },
        audio: false,
      });
      const stream = this.screenStream as MediaStream;
      this.screenVideo = document.createElement('video');
      this.screenVideo.srcObject = stream;
      this.screenVideo.muted = true;
      await this.screenVideo.play();
      this.screenCanvas = document.createElement('canvas');

      // If the user clicks "Stop sharing" in the browser bar
      stream.getVideoTracks()[0].addEventListener('ended', () => this.stopScreenShare());

      // Send one frame every 2 seconds (~1024px JPEG)
      this.screenTimer = setInterval(() => this.sendScreenFrame(), 2000);
      // Occasionally invite VERTEXA to make a light remark
      this.screenCheckTimer = setInterval(() => {
        if (this.activeSources.length === 0 && !this.isMuted) {
          this.sendTextDirective('[SCREEN_CHECK] Look at the current screen and follow rule 18.');
        }
      }, this.SCREEN_CHECK_MS);

      this.callbacks.onScreenShareChange?.(true);
      return true;
    } catch (err: any) {
      console.warn('[VERTEXA Live] Screen share not started:', err?.message);
      this.screenStream = null;
      this.callbacks.onScreenShareChange?.(false);
      return false;
    }
  }

  public stopScreenShare() {
    if (this.screenTimer) clearInterval(this.screenTimer);
    if (this.screenCheckTimer) clearInterval(this.screenCheckTimer);
    this.screenTimer = null;
    this.screenCheckTimer = null;
    if (this.screenStream) {
      this.screenStream.getTracks().forEach((t) => t.stop());
      this.screenStream = null;
    }
    if (this.screenVideo) {
      this.screenVideo.srcObject = null;
      this.screenVideo = null;
    }
    this.screenCanvas = null;
    this.callbacks.onScreenShareChange?.(false);
  }

  private sendScreenFrame() {
    if (!this.screenVideo || !this.screenCanvas || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const vw = this.screenVideo.videoWidth;
    const vh = this.screenVideo.videoHeight;
    if (!vw || !vh) return;
    const scale = Math.min(1, 1024 / vw);
    this.screenCanvas.width = Math.round(vw * scale);
    this.screenCanvas.height = Math.round(vh * scale);
    const ctx = this.screenCanvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(this.screenVideo, 0, 0, this.screenCanvas.width, this.screenCanvas.height);
    this.lastFrameW = this.screenCanvas.width;
    this.lastFrameH = this.screenCanvas.height;
    // Coordinate grid: faint lines every 100px with pixel labels so the model can read
    // exact click coordinates instead of guessing (guessing was landing ~1 row off).
    const W = this.screenCanvas.width;
    const H = this.screenCanvas.height;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.font = 'bold 11px monospace';
    for (let x = 100; x < W; x += 100) {
      ctx.strokeStyle = 'rgba(255,0,0,0.35)';
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 100; y < H; y += 100) {
      ctx.strokeStyle = 'rgba(255,0,0,0.35)';
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,0,0.95)';
    ctx.strokeStyle = 'rgba(0,0,0,0.9)';
    ctx.lineWidth = 3;
    for (let x = 100; x < W; x += 100) {
      for (let y = 100; y < H; y += 100) {
        const t = `${x},${y}`;
        ctx.strokeText(t, x + 2, y - 3);
        ctx.fillText(t, x + 2, y - 3);
      }
    }
    ctx.restore();
    const dataUrl = this.screenCanvas.toDataURL('image/jpeg', 0.75);
    this.ws.send(JSON.stringify({ type: 'VIDEO', image: dataUrl.split(',')[1] }));
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.stopAllAudio();
    }
  }

  private paused: boolean = false;

  /** EMERGENCY STOP: stops mic, screen share, audio playback and the Live session on the server. */
  public pauseAll() {
    this.paused = true;
    try { this.ws?.send(JSON.stringify({ type: 'PAUSE' })); } catch (e) {}
    this.stopScreenShare();
    this.stopLiveStreaming();
  }

  /** Lift the emergency stop (server re-opens the Live session). */
  public resumeAll() {
    this.paused = false;
    try { this.ws?.send(JSON.stringify({ type: 'RESUME' })); } catch (e) {}
  }

  public isPaused() { return this.paused; }

  /** Heartbeat while the WhatsApp call window is still open. */
  public notifyCallAlive() {
    try { this.ws?.send(JSON.stringify({ type: 'CALL_ALIVE' })); } catch (e) {}
  }

  /** Tell the server the phone call is over (detected on the PC). */
  public notifyCallEnded() {
    try { this.ws?.send(JSON.stringify({ type: 'CALL_ENDED' })); } catch (e) {}
  }

  /** The speaker that feeds the PHONE: exactly "CABLE Input" (never "CABLE In 16ch" - that one carries the caller's voice). */
  private async findCableInput(): Promise<{ dev: MediaDeviceInfo | null; labels: string }> {
    try {
      const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput');
      const clean = (l: string) => l.replace(/^(default|communications)\s*-\s*/i, '').trim();
      const labels = devs.map((d) => d.label).join(' | ');
      const real = devs.filter((d) => d.deviceId !== 'default' && d.deviceId !== 'communications');
      const dev =
        real.find((d) => /^cable input\b/i.test(clean(d.label)) && !/16ch|cable-a|hi-fi/i.test(d.label)) ||
        real.find((d) => /cable input/i.test(d.label) && !/16ch|cable-a|hi-fi/i.test(d.label)) ||
        null;
      return { dev, labels };
    } catch (e) {
      return { dev: null, labels: '' };
    }
  }

  private async findAudioDevice(kind: MediaDeviceKind, re: RegExp): Promise<MediaDeviceInfo | null> {
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      return devs.find((d) => d.kind === kind && re.test(d.label)) || null;
    } catch (e) {
      return null;
    }
  }

  /**
   * Phone-call mode: send VERTEXA's voice into a virtual audio cable ("CABLE Input", VB-Audio) so WhatsApp can
   * pick it up as its microphone, and (optionally) listen to the call through a second cable ("CABLE-A Output").
   * Without the cable nothing changes (falls back to speakers/laptop mic).
   */
  /** The real (non-virtual) microphone currently behind the "default" device. */
  private async physicalMicId(): Promise<string | null> {
    try {
      const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
      const def = devs.find((d) => d.deviceId === 'default');
      const real = devs.filter((d) => d.deviceId !== 'default' && d.deviceId !== 'communications' && !/cable|vb-audio|virtual/i.test(d.label));
      if (def) {
        const m = real.find((d) => d.groupId === def.groupId);
        if (m) return m.deviceId;
      }
      return real[0]?.deviceId || null;
    } catch (e) {
      return null;
    }
  }

  private callAudioBusy: Promise<void> | null = null;
  private micIsVirtual: boolean = false;

  public async enableCallAudio(on: boolean): Promise<void> {
    if (this.callAudioBusy) { try { await this.callAudioBusy; } catch (e) {} }
    const run = this.enableCallAudioInner(on);
    this.callAudioBusy = run.finally(() => { this.callAudioBusy = null; });
    return this.callAudioBusy;
  }

  private async enableCallAudioInner(on: boolean): Promise<void> {
    if (on === this.callAudioOn) return;
    this.callAudioOn = on;
    if (this.paused) return;
    if (on) {
      this.savedPhysMic = await this.physicalMicId();
      // Windows will switch its DEFAULT mic to the virtual cable during the call, so pin VERTEXA's own mic to the real
      // microphone (or the second cable, if present) - otherwise VERTEXA would hear its own voice coming back.
      // Find the SECOND cable's output (the one carrying the caller's voice). Any virtual-cable microphone that is not the
      // main "CABLE Output" (which carries VERTEXA's own voice to the phone) qualifies: 16ch, CABLE-A, Hi-Fi...
      let cableA: MediaDeviceInfo | null = null;
      let ins: MediaDeviceInfo[] = [];
      let micLabels = '';
      try {
        ins = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
        micLabels = ins.map((d) => d.label).join(' | ');
        cableA =
          ins.find((d) => /16ch|cable-a|cable a|hi-fi cable/i.test(d.label) && d.deviceId !== 'default' && d.deviceId !== 'communications') ||
          ins.find((d) => /cable|vb-audio/i.test(d.label) && !/^\s*cable output/i.test(d.label.replace(/^(default|communications) - /i, '')) && d.deviceId !== 'default' && d.deviceId !== 'communications') ||
          null;
      } catch (e) {}
      const mainCable: MediaDeviceInfo | null =
        ins.find((d) => d.deviceId !== 'default' && d.deviceId !== 'communications' && /^\s*cable output/i.test(d.label.replace(/^(default|communications) - /i, ''))) || null;
      console.log('[VERTEXA Live Client] Call mic chosen:', cableA?.label || '(real microphone)', '| all mics:', micLabels);
      this.callbacks.onError?.(cableA
        ? `[CALL AUDIO] VERTEXA ka mic: ${cableA.label}`
        : `[CALL AUDIO] 2nd cable ka mic NAHI mila - VERTEXA PC ke asli mic se sunega (phone ki awaaz nahi sunega). Maujooda mics: ${micLabels}`);
      const mic = cableA || (await this.physicalMicId().then((id) => (id ? ({ deviceId: id } as MediaDeviceInfo) : null)));
      if (mic && this.isRecording) {
        this.micDeviceId = mic.deviceId;
        this.micIsVirtual = Boolean(cableA);
        this.stopLiveStreaming();
        const ok = await this.startLiveStreaming();
        let kind: 'second' | 'real' = cableA ? 'second' : 'real';
        if (!ok) {
          if (cableA) this.callbacks.onError?.(`[CALL AUDIO] 2nd cable mic (${cableA.label}) khul nahi saka - VERTEXA PC mic se sunega, phone ki awaaz nahi sunega.`);
          kind = 'real';
          this.micDeviceId = this.savedPhysMic || null; // explicit real mic: Windows' default mic is the cable during the call
          this.micIsVirtual = false;
          await this.startLiveStreaming();
        }
        // Listen to both cables and move VERTEXA's mic to the one that really carries the phone's voice
        this.startCallProbes(cableA, mainCable).catch(() => {});
        this.callMicKind = kind;
      }
      const found = await this.findCableInput();
      const out = found.dev;
      this.callRouteFailed = false;
      if (!this.outputAudioCtx) {
        try { this.outputAudioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 }); } catch (e) {}
      }
      let direct = false;
      if (out && this.outputAudioCtx && typeof (this.outputAudioCtx as any).setSinkId === 'function') {
        // Best path: the whole output context writes straight to the cable (no MediaStream/audio-element hop = no drift/dropouts)
        try {
          await (this.outputAudioCtx as any).setSinkId(out.deviceId);
          direct = true;
          this.callDirect = true;
          this.callOutDest = null;
          if ((this.outputAudioCtx as any).sinkId !== undefined && (this.outputAudioCtx as any).sinkId !== out.deviceId) {
            throw new Error('sink not applied (ctx.sinkId=' + String((this.outputAudioCtx as any).sinkId) + ')');
          }
          console.log('[VERTEXA Live Client] Call audio routed DIRECTLY to', out.label);
          this.callbacks.onError?.(`[CALL AUDIO] VERTEXA ki awaaz ja rahi hai: ${out.label}`);
          try {
            const ctx = this.outputAudioCtx;
            const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
            const d = nb.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.0015;
            const ns = ctx.createBufferSource();
            ns.buffer = nb; ns.loop = true;
            ns.connect(ctx.destination);
            ns.start();
            this.callNoise = ns;
          } catch (e) {}
        } catch (e) {
          console.warn('[VERTEXA Live Client] Direct sink failed, using element path:', e);
          this.callDirect = false;
          try { await (this.outputAudioCtx as any).setSinkId(''); } catch (e2) {}
        }
      }
      if (!direct && out && this.outputAudioCtx) {
        try {
          this.callOutDest = this.outputAudioCtx.createMediaStreamDestination();
          const el = new Audio();
          el.srcObject = this.callOutDest.stream;
          await (el as any).setSinkId(out.deviceId);
          if ((el as any).sinkId !== out.deviceId) throw new Error('sink not applied');
          await el.play();
          this.callOutEl = el;
          // Faint constant noise keeps the cable "alive" so WhatsApp's noise gate doesn't swallow the first words
          try {
            const ctx = this.outputAudioCtx;
            const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
            const d = nb.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.0015;
            const ns = ctx.createBufferSource();
            ns.buffer = nb; ns.loop = true;
            ns.connect(this.callOutDest);
            ns.start();
            this.callNoise = ns;
          } catch (e) {}
          console.log('[VERTEXA Live Client] Call audio routed to', out.label);
          this.callbacks.onError?.(`[CALL AUDIO] VERTEXA ki awaaz ja rahi hai: ${out.label}`);
        } catch (e) {
          console.warn('[VERTEXA Live Client] Could not route to virtual cable:', e);
          this.callOutDest = null;
          this.callRouteFailed = true;
          this.callbacks.onError?.(`[CALL AUDIO] 'CABLE Input' (${out.label}) par awaaz bhejna fail hua (${(e as any)?.message || e}) - VERTEXA ki awaaz PC speaker par NAHI chalegi. Chrome/Edge update karein ya page ko HTTPS/localhost par kholein.`);
        }
      } else if (!direct) {
        console.warn('[VERTEXA Live Client] Virtual cable output ("CABLE Input") not found');
        this.callRouteFailed = true;
        this.callbacks.onError?.(`[CALL AUDIO] 'CABLE Input' speaker nahi mila - VERTEXA ki awaaz phone tak nahi ja sakti. Maujooda speakers: ${found.labels || '(koi nahi)'}`);
      }
    } else {
      this.stopCallProbes();
      this.callMicKind = 'real';
      try { this.callNoise?.stop(); } catch (e) {}
      this.callNoise = null;
      // Keep the SAME output context (so VERTEXA's speech is not cut) and just send it back to the PC speakers
      if (this.callDirect && this.outputAudioCtx) {
        try { await (this.outputAudioCtx as any).setSinkId(''); } catch (e) {
          try { await this.outputAudioCtx.close(); } catch (e2) {}
          this.outputAudioCtx = null;
        }
      }
      this.callDirect = false;
      this.callRouteFailed = false;
      try { this.callOutEl?.pause(); } catch (e) {}
      this.callOutEl = null;
      this.callOutDest = null;
      if (this.micDeviceId && this.isRecording) {
        // Pin to the REAL microphone explicitly: Windows' "default" mic may still be the (silent) virtual cable for a few
        // seconds after the call, which made VERTEXA deaf after every call.
        this.micDeviceId = this.savedPhysMic || null;
        this.micIsVirtual = false;
        this.stopLiveStreaming(true);
        let ok = await this.startLiveStreaming(true);
        if (!ok) {
          await new Promise((r) => setTimeout(r, 800));
          this.micDeviceId = null;
          await this.startLiveStreaming(true);
        }
      } else {
        this.micDeviceId = null;
        this.micIsVirtual = false;
      }
    }
  }

  public stopLiveStreaming(keepAudio: boolean = false) {
    this.isRecording = false;

    if (this.workletNode) {
      this.workletNode.disconnect();
      this.workletNode.port.onmessage = null;
      this.workletNode = null;
    }

    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect();
      this.scriptProcessor = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }

    if (!keepAudio) this.stopAllAudio();
  }

  public sendTextDirective(text: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'TEXT', text }));
    }
  }

  public sendToolResponse(response: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'TOOL_RESPONSE', response }));
    }
  }

  public stopAllAudio() {
    this.activeSources.forEach((src) => {
      try {
        src.stop();
      } catch (e) {}
    });
    this.activeSources = [];
    this.nextStartTime = 0;
    this.callbacks.onSpeakingStateChange?.(false);
    speechArbiter.release('live');
  }

  private playRawPcmChunk(base64Pcm: string) {
    if (!this.outputAudioCtx) return;

    // Acquire speaker lock for Live: stops any competing classic output
    const acquired = speechArbiter.claim('live', () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    });

    if (!acquired) {
      return;
    }

    try {
      // Decode base64 to 16-bit PCM Little Endian
      const binaryString = atob(base64Pcm);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const pcm16 = new Int16Array(bytes.buffer);
      const float32 = new Float32Array(pcm16.length);
      for (let i = 0; i < pcm16.length; i++) {
        float32[i] = pcm16[i] / 32768.0;
      }

      // Create audio buffer at 24kHz mono
      const audioBuffer = this.outputAudioCtx.createBuffer(1, float32.length, 24000);
      audioBuffer.copyToChannel(float32, 0);

      if (this.callRouteFailed) return; // call mode without a working cable: never leak the voice to the PC speakers
      const sourceNode = this.outputAudioCtx.createBufferSource();
      sourceNode.buffer = audioBuffer;
      if (this.callOutDest) {
        // Phone-call mode: the voice goes ONLY into the virtual cable (to the phone). Playing it on the PC speakers
        // as well makes a delayed double voice. Set localStorage VERTEXA_CALL_MONITOR=1 to also hear it on the PC.
        sourceNode.connect(this.callOutDest);
        let monitor = false;
        try { monitor = window.localStorage.getItem('VERTEXA_CALL_MONITOR') === '1'; } catch (e) {}
        if (monitor) sourceNode.connect(this.outputAudioCtx.destination);
      } else {
        sourceNode.connect(this.outputAudioCtx.destination);
      }

      // Gapless scheduled playback
      const currentTime = this.outputAudioCtx.currentTime;
      if (this.nextStartTime < currentTime) {
        // Phone call: small lead so network jitter doesn't create gaps/dropouts in the voice
        this.nextStartTime = currentTime + (this.callOutDest || this.callDirect ? 0.25 : 0);
      }

      sourceNode.start(this.nextStartTime);
      this.nextStartTime += audioBuffer.duration;

      this.activeSources.push(sourceNode);
      this.callbacks.onSpeakingStateChange?.(true);

      sourceNode.onended = () => {
        const idx = this.activeSources.indexOf(sourceNode);
        if (idx !== -1) this.activeSources.splice(idx, 1);
        if (this.activeSources.length === 0) {
          this.gateUntil = Date.now() + 500;
          this.callbacks.onSpeakingStateChange?.(false);
          speechArbiter.release('live');
        }
      };
    } catch (e) {
      console.warn('[VERTEXA Live Client] PCM play error:', e);
    }
  }

  private float32ToPcmBase64(float32Array: Float32Array): string {
    const pcm16 = new Int16Array(float32Array.length);
    for (let i = 0; i < float32Array.length; i++) {
      const s = Math.max(-1, Math.min(1, float32Array[i]));
      pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }

    const uint8 = new Uint8Array(pcm16.buffer);
    let binary = '';
    const chunk = 8192;
    for (let i = 0; i < uint8.length; i += chunk) {
      binary += String.fromCharCode.apply(null, Array.from(uint8.subarray(i, i + chunk)));
    }
    return btoa(binary);
  }
}

export const liveAudioService = new LiveAudioService();