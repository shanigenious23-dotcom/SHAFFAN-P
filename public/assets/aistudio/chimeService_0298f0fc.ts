/**
 * VERTEXA activation sounds, synthesised live with the Web Audio API (no audio files).
 *  - 'wake'  : advanced AI chirp - rising three-note arpeggio, shimmer layer, filter sweep, echo tail
 *  - 'sleep' : softer two-note descending tone, played when VERTEXA goes back to standby
 * These are plain beeps, independent of the speech engines, so they never take the speaker lock.
 */
class ChimeService {
  private ctx: AudioContext | null = null;

  private ensure(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public play(kind: 'wake' | 'sleep', volume = 0.8) {
    const ctx = this.ensure();
    if (!ctx) return;
    const vol = Math.max(0, Math.min(1, volume));
    if (vol === 0) return;

    const now = ctx.currentTime + 0.01;

    // Master chain: gain -> lowpass -> destination, plus a short echo tail
    const master = ctx.createGain();
    master.gain.value = (kind === 'wake' ? 0.22 : 0.12) * vol;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 4;
    if (kind === 'wake') {
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(7000, now + 0.28); // futuristic "opening" sweep
    } else {
      filter.frequency.setValueAtTime(5000, now);
      filter.frequency.exponentialRampToValueAtTime(1200, now + 0.3);
    }
    const delay = ctx.createDelay(0.5);
    delay.delayTime.value = 0.085;
    const feedback = ctx.createGain();
    feedback.gain.value = kind === 'wake' ? 0.32 : 0.2;
    delay.connect(feedback);
    feedback.connect(delay);

    master.connect(filter);
    filter.connect(ctx.destination);
    filter.connect(delay);
    delay.connect(ctx.destination);

    const note = (freq: number, start: number, dur: number, type: OscillatorType, level: number) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      g.gain.setValueAtTime(0.0001, now + start);
      g.gain.exponentialRampToValueAtTime(level, now + start + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.05);
    };

    if (kind === 'wake') {
      // E5 -> A5 -> E6, each with a detuned octave-up shimmer
      const seq: Array<[number, number]> = [
        [659.25, 0],
        [880.0, 0.075],
        [1318.5, 0.15],
      ];
      for (const [f, t] of seq) {
        note(f, t, 0.16, 'triangle', 0.9);
        note(f * 2.005, t, 0.1, 'sine', 0.25);
      }
      // final held "lock-on" tone
      note(1318.5, 0.225, 0.22, 'sine', 0.55);
    } else {
      note(880.0, 0, 0.13, 'sine', 0.8);
      note(587.33, 0.09, 0.2, 'sine', 0.7);
    }

    // Free the nodes after the tail has died out
    setTimeout(() => {
      try {
        master.disconnect();
        filter.disconnect();
        delay.disconnect();
        feedback.disconnect();
      } catch {}
    }, 1500);
  }
}

export const chimeService = new ChimeService();