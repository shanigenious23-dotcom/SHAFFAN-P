export type SpeakerOwner = 'live' | 'classic' | null;

class SpeechArbiter {
  private currentOwner: SpeakerOwner = null;
  private listeners: Set<(owner: SpeakerOwner) => void> = new Set();

  public getOwner(): SpeakerOwner {
    return this.currentOwner;
  }

  public subscribe(listener: (owner: SpeakerOwner) => void): () => void {
    this.listeners.add(listener);
    listener(this.currentOwner);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    for (const listener of this.listeners) {
      try {
        listener(this.currentOwner);
      } catch (e) {
        console.warn('[speechArbiter] listener error:', e);
      }
    }
  }

  /**
   * Acquire speaker lock.
   * Returns true if lock was acquired, false if held by another owner.
   */
  public acquire(owner: 'live' | 'classic'): boolean {
    if (this.currentOwner === owner) {
      return true;
    }

    if (this.currentOwner !== null && this.currentOwner !== owner) {
      // Locked by other source - drop new audio
      return false;
    }

    this.currentOwner = owner;
    this.notify();
    return true;
  }

  /**
   * Force lock acquisition: stop the other audio source immediately and claim lock.
   */
  public claim(owner: 'live' | 'classic', stopCallback?: () => void): boolean {
    if (this.currentOwner && this.currentOwner !== owner && stopCallback) {
      stopCallback();
    }
    this.currentOwner = owner;
    this.notify();
    return true;
  }

  public release(owner: 'live' | 'classic') {
    if (this.currentOwner === owner) {
      this.currentOwner = null;
      this.notify();
    }
  }

  public forceReset() {
    this.currentOwner = null;
    this.notify();
  }
}

export const speechArbiter = new SpeechArbiter();
