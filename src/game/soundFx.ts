class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'triangle', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * (0.95 + Math.random() * 0.1), now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playTill() {
    this.tone(130, 0.09, 'square', 0.05);
    this.tone(95, 0.11, 'triangle', 0.06, 0.03);
  }

  playWater() {
    this.tone(420, 0.08, 'sine', 0.05);
    this.tone(560, 0.1, 'sine', 0.04, 0.04);
  }

  playPlant() {
    this.tone(330, 0.07, 'triangle', 0.06);
    this.tone(440, 0.09, 'triangle', 0.05, 0.05);
  }

  playHarvest() {
    this.tone(523, 0.09, 'triangle', 0.08);
    this.tone(659, 0.09, 'triangle', 0.08, 0.06);
    this.tone(784, 0.14, 'triangle', 0.08, 0.12);
  }

  playCoin() {
    this.tone(987, 0.07, 'square', 0.04);
    this.tone(1318, 0.16, 'square', 0.05, 0.06);
  }

  playHeart() {
    this.tone(587, 0.1, 'sine', 0.08);
    this.tone(740, 0.12, 'sine', 0.08, 0.08);
    this.tone(880, 0.18, 'sine', 0.08, 0.16);
  }

  playAnimal(kind: string) {
    if (kind === 'dog') {
      this.tone(260, 0.08, 'sawtooth', 0.04);
      this.tone(340, 0.09, 'sawtooth', 0.04, 0.08);
    } else if (kind === 'cat') {
      this.tone(660, 0.16, 'sine', 0.05);
    } else if (kind === 'cow') {
      this.tone(140, 0.25, 'sawtooth', 0.04);
    } else if (kind === 'pig') {
      this.tone(175, 0.09, 'sawtooth', 0.04);
      this.tone(150, 0.12, 'sawtooth', 0.04, 0.09);
    } else if (kind === 'duck') {
      this.tone(420, 0.07, 'square', 0.03);
      this.tone(390, 0.09, 'square', 0.03, 0.07);
    } else if (kind === 'rabbit') {
      this.tone(720, 0.06, 'sine', 0.04);
      this.tone(860, 0.07, 'sine', 0.04, 0.05);
    } else if (kind === 'horse') {
      this.tone(310, 0.08, 'sawtooth', 0.04);
      this.tone(420, 0.11, 'sawtooth', 0.04, 0.07);
      this.tone(240, 0.14, 'triangle', 0.04, 0.14);
    } else {
      this.tone(520, 0.06, 'triangle', 0.05);
      this.tone(600, 0.07, 'triangle', 0.05, 0.06);
    }
  }

  playDoor() {
    this.tone(220, 0.07, 'triangle', 0.05);
    this.tone(280, 0.09, 'triangle', 0.04, 0.06);
  }

  playCook() {
    this.tone(440, 0.07, 'sine', 0.06);
    this.tone(554, 0.08, 'sine', 0.06, 0.07);
    this.tone(659, 0.12, 'triangle', 0.07, 0.14);
  }

  playMine() {
    this.tone(420, 0.05, 'triangle', 0.06);
    this.tone(760, 0.09, 'sine', 0.05, 0.03);
  }

  playForage() {
    this.tone(360, 0.06, 'sine', 0.06);
    this.tone(540, 0.09, 'triangle', 0.06, 0.04);
  }

  playTreasure() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, i) => this.tone(n, 0.16, 'triangle', 0.075, i * 0.07));
  }

  playFanfare() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.tone(n, 0.18, 'triangle', 0.08, i * 0.09));
  }
}

export const soundFx = new SoundEngine();
