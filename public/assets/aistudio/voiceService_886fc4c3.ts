import { speechArbiter } from './speechArbiter';
import { liveAudioService } from './liveAudioService';

export type VoiceName = 'Charon' | 'Fenrir' | 'Orus' | 'Puck';

interface VoiceServiceCallbacks {
  onTranscript: (text: string, isFinal: boolean) => void;
  onWakeWordDetected?: () => void;
  onListeningStateChange: (isListening: boolean) => void;
  onSpeakingStateChange: (isSpeaking: boolean) => void;
  onVolumeLevel: (level: number, isAssistant: boolean) => void;
  onPermissionDenied?: (reason: string) => void;
  onError: (error: string) => void;
}

class VoiceService {
  private recognition: any = null;
  private isListening: boolean = false;
  private isRecognitionActive: boolean = true;
  private isMuted: boolean = false;
  private isSpeaking: boolean = false;
  private isPermissionDenied: boolean = false;
  private callbacks: Partial<VoiceServiceCallbacks> = {};

  // Audio Context & Analysis
  private audioCtx: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private micAnalyser: AnalyserNode | null = null;
  private outputAnalyser: AnalyserNode | null = null;
  private currentAudioSource: AudioBufferSourceNode | HTMLAudioElement | null = null;
  private animFrameId: number | null = null;

  // Settings
  private wakeWordEnabled: boolean = false;
  private wakeWord: string = 'vertexa';
  private selectedVoice: VoiceName = 'Charon';
  private recognitionLang: string = 'ur-PK'; // Urdu Pakistan speech recognition
  private isServerTtsExhausted: boolean = false;
  private fallbackVolumeInterval: any = null;

  public init(callbacks: Partial<VoiceServiceCallbacks>) {
    this.callbacks = callbacks;
  }

  public setRecognitionLanguage(lang: 'ur-PK' | 'en-US' | 'auto') {
    this.recognitionLang = lang === 'auto' ? 'ur-PK' : lang;
    if (this.recognition) {
      try {
        this.recognition.lang = this.recognitionLang;
      } catch (e) {}
    }
  }

  public getRecognitionLanguage(): string {
    return this.recognitionLang;
  }

  public updateConfig(config: { wakeWordEnabled?: boolean; wakeWord?: string; voice?: VoiceName; recognitionLang?: string }) {
    if (config.wakeWordEnabled !== undefined) this.wakeWordEnabled = config.wakeWordEnabled;
    if (config.wakeWord) this.wakeWord = config.wakeWord.toLowerCase();
    if (config.voice) this.selectedVoice = config.voice;
    if (config.recognitionLang) this.setRecognitionLanguage(config.recognitionLang as any);
  }

  public async startMicrophone(): Promise<boolean> {
    if (this.isListening) return true;

    try {
      // 1. Setup AudioContext for real-time waveform reactions
      if (!this.audioCtx) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        this.audioCtx = new AudioContextClass();
      }
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }

      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const source = this.audioCtx.createMediaStreamSource(this.mediaStream);
      this.micAnalyser = this.audioCtx.createAnalyser();
      this.micAnalyser.fftSize = 256;
      source.connect(this.micAnalyser);

      // Start volume monitor loop
      this.startVolumeMonitoring();

      // 2. Setup Speech Recognition with ur-PK support
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = this.recognitionLang; // Default ur-PK (Urdu Pakistan)

        this.recognition.onstart = () => {
          this.isListening = true;
          this.callbacks.onListeningStateChange?.(true);
        };

        this.recognition.onresult = (event: any) => {
          if (this.isMuted) return;

          let interimTranscript = '';
          let finalTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interimTranscript += transcript;
            }
          }

          const rawText = (finalTranscript || interimTranscript).trim();
          if (!rawText) return;

          const configuredWakeWord = this.wakeWord.trim().toLowerCase() || 'vertexa';
          const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const wakeWords = configuredWakeWord === 'vertexa'
            ? ['vertexa', 'vertex', 'vertax', 'vartexa', 'verteksa', 'ورٹیکسا', 'ورٹیکسہ', 'ورٹکسا', 'وارٹیکسا', 'ویرٹیکسا', 'ورٹیکس', 'ویرٹیکس']
            : [configuredWakeWord];
          const wakePattern = new RegExp(`(^|[^\\p{L}\\p{N}])(?:${wakeWords.map(escapeRegExp).join('|')})(?=$|[^\\p{L}\\p{N}])`, 'iu');
          const wakeMatch = this.wakeWordEnabled ? wakePattern.test(rawText) : true;
          // Only a bare "stop" / "emergency stop" is an emergency; "notepad band karo" must NOT trigger it.
          const strippedForStop = rawText.replace(wakePattern, ' ').replace(/[,،:;.!?\s-]+/g, ' ').trim().toLowerCase();
          const emergencyStop = wakeMatch && (/\bemergency\s+stop\b/i.test(rawText) || ['stop', 'band karo', 'ruk jao', 'ruko'].includes(strippedForStop));

          // Never let coughs, background conversation, or unrelated speech interrupt VERTEXA.
          // With wake-word mode enabled, only speech containing the wake word is forwarded at all.
          if (this.wakeWordEnabled && !wakeMatch) return;

          if (emergencyStop) {
            this.callbacks.onTranscript?.('EMERGENCY_STOP', true);
            return;
          }

          if (this.isSpeaking && rawText.length > 2) {
            this.stopSpeaking();
          }

          if (this.wakeWordEnabled) {
            this.callbacks.onWakeWordDetected?.();
            const cleaned = rawText.replace(wakePattern, ' ').replace(/^[,،:;\s-]+|[,،:;\s-]+$/g, '').trim();
            if (cleaned.length > 1) {
              this.callbacks.onTranscript?.(cleaned, Boolean(finalTranscript));
            }
          } else {
            this.callbacks.onTranscript?.(rawText, Boolean(finalTranscript));
          }
        };

        this.recognition.onerror = (e: any) => {
          if (e.error !== 'no-speech' && e.error !== 'aborted') {
            console.warn('[VERTEXA Voice] Recognition warning:', e.error);
          }
        };

        this.recognition.onend = () => {
          // Restart recognition loop only if microphone is still active and recognition is enabled
          if (this.mediaStream && !this.isMuted && this.isRecognitionActive) {
            try {
              this.recognition.start();
            } catch (e) {}
          }
        };

        if (this.isRecognitionActive) {
          try {
            this.recognition.start();
          } catch (e) {}
        }
      }

      this.isListening = true;
      this.isPermissionDenied = false;
      this.callbacks.onListeningStateChange?.(true);
      return true;
    } catch (err: any) {
      const isDenied = err.name === 'NotAllowedError' || err.name === 'SecurityError' || String(err.message).toLowerCase().includes('permission');
      if (isDenied) {
        this.isPermissionDenied = true;
        console.warn('[VERTEXA Voice] Microphone permission awaiting authorization or blocked by browser:', err.message);
        this.callbacks.onPermissionDenied?.(err.message || 'Microphone permission blocked');
      } else {
        console.warn('[VERTEXA Voice] Audio interface notice:', err.message);
        this.callbacks.onError?.(err.message || 'Microphone initialization notice');
      }
      return false;
    }
  }

  public setRecognitionEnabled(enabled: boolean) {
    this.isRecognitionActive = enabled;
    if (!enabled) {
      if (this.recognition) {
        try {
          this.recognition.stop();
        } catch (e) {}
      }
    } else {
      if (this.recognition && this.mediaStream && !this.isMuted) {
        try {
          this.recognition.start();
        } catch (e) {}
      }
    }
  }

  public getIsPermissionDenied(): boolean {
    return this.isPermissionDenied;
  }

  public stopMicrophone() {
    this.isListening = false;
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {}
      this.recognition = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }

    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }

    this.callbacks.onListeningStateChange?.(false);
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    if (muted && this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {}
    } else if (!muted && this.isListening && this.recognition && this.isRecognitionActive) {
      try {
        this.recognition.start();
      } catch (e) {}
    }
  }

  public isMicrophoneMuted(): boolean {
    return this.isMuted;
  }

  public isCurrentlyListening(): boolean {
    return this.isListening && !this.isMuted;
  }

  public isCurrentlySpeaking(): boolean {
    return this.isSpeaking;
  }

  /**
   * Spoken Output:
   * Uses browser SpeechSynthesis with Urdu/Roman voices as primary,
   * with fallback to Gemini TTS (gemini-3.8-flash-lite-tts via /api/tts).
   * Gated by speechArbiter: dropped if Gemini Live owns the speaker channel.
   */
  public async speak(text: string, voiceOverride?: VoiceName): Promise<void> {
    if (!text || !text.trim()) return;

    // Drop immediately if Gemini Live holds the speaker lock
    if (speechArbiter.getOwner() === 'live') {
      return;
    }

    const acquired = speechArbiter.claim('classic', () => {
      liveAudioService.stopAllAudio();
    });
    if (!acquired) {
      return;
    }

    // Interrupt any previous playback
    this.stopSpeakingInternal();

    this.isSpeaking = true;
    this.callbacks.onSpeakingStateChange?.(true);

    try {
      // Primary: browser SpeechSynthesis with Urdu/Roman/Hindi voices
      if ('speechSynthesis' in window) {
        try {
          const played = await this.speakBrowserSpeechSynthesis(text);
          if (played) {
            speechArbiter.release('classic');
            return;
          }
        } catch (e) {
          console.warn('[VERTEXA Voice] Browser SpeechSynthesis error, falling back to Gemini TTS:', e);
        }
      }

      // Fallback: Gemini TTS via backend
      await this.speakGeminiTTS(text, voiceOverride);
    } finally {
      speechArbiter.release('classic');
    }
  }

  /**
   * Speak error prompt out loud
   */
  public speakError(errorType: 'contact_not_found' | 'send_failed' | 'mic_denied' | string) {
    if (speechArbiter.getOwner() === 'live') {
      return;
    }
    let errorUrduText = errorType;
    if (errorType === 'contact_not_found' || errorType.includes('contact')) {
      errorUrduText = 'Contact nahi mila.';
    } else if (errorType === 'send_failed' || errorType.includes('send')) {
      errorUrduText = 'Message bhejna nakam raha.';
    } else if (errorType === 'mic_denied' || errorType.includes('mic')) {
      errorUrduText = 'Microphone permission nahi mili.';
    }
    this.speak(errorUrduText);
  }

  private speakBrowserSpeechSynthesis(text: string): Promise<boolean> {
    return new Promise((resolve) => {
      if (!('speechSynthesis' in window)) {
        resolve(false);
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);

      const voices = window.speechSynthesis.getVoices();
      const isUrduScript = /[\u0600-\u06FF]/.test(text);

      // Best voice selection:
      // 1. Urdu voice ('ur-PK', 'ur')
      // 2. Hindi voice ('hi-IN') which speaks Roman Urdu with perfect native accent
      // 3. Indian English or default voice
      const urduVoice = voices.find(
        (v) => v.lang.toLowerCase().startsWith('ur') || v.name.toLowerCase().includes('urdu')
      );
      const hindiVoice = voices.find(
        (v) => v.lang.toLowerCase().startsWith('hi') || v.name.toLowerCase().includes('hindi')
      );
      const inEnglishVoice = voices.find(
        (v) => v.lang.toLowerCase().includes('en-in') || v.name.toLowerCase().includes('india')
      );

      if (isUrduScript && urduVoice) {
        utterance.voice = urduVoice;
        utterance.lang = urduVoice.lang;
      } else if (urduVoice) {
        utterance.voice = urduVoice;
        utterance.lang = urduVoice.lang;
      } else if (hindiVoice) {
        utterance.voice = hindiVoice;
        utterance.lang = hindiVoice.lang;
      } else if (inEnglishVoice) {
        utterance.voice = inEnglishVoice;
        utterance.lang = inEnglishVoice.lang;
      } else {
        utterance.lang = 'ur-PK';
      }

      utterance.pitch = 0.95;
      utterance.rate = 1.0;

      // Pulse visualizer with synthetic volume during browser speech playback
      if (this.fallbackVolumeInterval) {
        clearInterval(this.fallbackVolumeInterval);
      }
      this.fallbackVolumeInterval = setInterval(() => {
        if (this.isSpeaking) {
          const simLevel = 0.25 + Math.random() * 0.45;
          this.callbacks.onVolumeLevel?.(simLevel, true);
        }
      }, 80);

      utterance.onend = () => {
        if (this.fallbackVolumeInterval) {
          clearInterval(this.fallbackVolumeInterval);
          this.fallbackVolumeInterval = null;
        }
        this.callbacks.onVolumeLevel?.(0, true);
        this.isSpeaking = false;
        this.callbacks.onSpeakingStateChange?.(false);
        resolve(true);
      };

      utterance.onerror = () => {
        if (this.fallbackVolumeInterval) {
          clearInterval(this.fallbackVolumeInterval);
          this.fallbackVolumeInterval = null;
        }
        this.callbacks.onVolumeLevel?.(0, true);
        this.isSpeaking = false;
        this.callbacks.onSpeakingStateChange?.(false);
        resolve(false);
      };

      window.speechSynthesis.speak(utterance);
    });
  }

  private async speakGeminiTTS(text: string, voiceOverride?: VoiceName): Promise<void> {
    const targetVoice = voiceOverride || this.selectedVoice;

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voice: targetVoice,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.audio) {
          await this.playBase64WavAudio(data.audio);
          return;
        }
      }
    } catch (e) {
      console.warn('[VERTEXA Voice] Gemini TTS fetch failed:', e);
    }

    this.isSpeaking = false;
    this.callbacks.onSpeakingStateChange?.(false);
  }

  private async playBase64WavAudio(base64Data: string): Promise<void> {
    return new Promise((resolve) => {
      try {
        const audioSrc = `data:audio/wav;base64,${base64Data}`;
        const audio = new Audio(audioSrc);
        this.currentAudioSource = audio;

        // Setup audio element volume visualization
        if (this.audioCtx && this.audioCtx.state === 'running') {
          try {
            const track = this.audioCtx.createMediaElementSource(audio);
            this.outputAnalyser = this.audioCtx.createAnalyser();
            this.outputAnalyser.fftSize = 256;
            track.connect(this.outputAnalyser);
            this.outputAnalyser.connect(this.audioCtx.destination);
          } catch (e) {
            // Already connected or cross-origin
          }
        }

        audio.onended = () => {
          this.isSpeaking = false;
          this.currentAudioSource = null;
          this.callbacks.onSpeakingStateChange?.(false);
          resolve();
        };

        audio.onerror = () => {
          this.isSpeaking = false;
          this.currentAudioSource = null;
          this.callbacks.onSpeakingStateChange?.(false);
          resolve();
        };

        audio.play().catch(() => {
          this.isSpeaking = false;
          this.currentAudioSource = null;
          this.callbacks.onSpeakingStateChange?.(false);
          resolve();
        });
      } catch (err) {
        this.isSpeaking = false;
        this.currentAudioSource = null;
        this.callbacks.onSpeakingStateChange?.(false);
        resolve();
      }
    });
  }

  public stopSpeaking() {
    this.stopSpeakingInternal();
    speechArbiter.release('classic');
  }

  private stopSpeakingInternal() {
    if (this.fallbackVolumeInterval) {
      clearInterval(this.fallbackVolumeInterval);
      this.fallbackVolumeInterval = null;
    }
    this.callbacks.onVolumeLevel?.(0, true);

    if (this.currentAudioSource) {
      if ('pause' in this.currentAudioSource) {
        this.currentAudioSource.pause();
      } else if ('stop' in this.currentAudioSource) {
        try {
          (this.currentAudioSource as AudioBufferSourceNode).stop();
        } catch (e) {}
      }
      this.currentAudioSource = null;
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    this.isSpeaking = false;
    this.callbacks.onSpeakingStateChange?.(false);
  }

  private startVolumeMonitoring() {
    const dataArray = new Uint8Array(128);

    const checkVolume = () => {
      let level = 0;

      if (this.isSpeaking && this.outputAnalyser) {
        this.outputAnalyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        level = Math.min(1, (sum / dataArray.length) / 128);
        this.callbacks.onVolumeLevel?.(level, true);
      } else if (this.isListening && !this.isMuted && this.micAnalyser) {
        this.micAnalyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        level = Math.min(1, (sum / dataArray.length) / 80);
        this.callbacks.onVolumeLevel?.(level, false);
      } else {
        this.callbacks.onVolumeLevel?.(0, false);
      }

      this.animFrameId = requestAnimationFrame(checkVolume);
    };

    checkVolume();
  }
}

export const voiceService = new VoiceService();