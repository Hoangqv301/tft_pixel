// Retro 8-bit/16-bit Web Audio Chiptune Synthesizer (zero external audio files needed)

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.playTone(520, 0.05, 'square', 0.05, 0, 680);
  }

  public playBuy() {
    this.playTone(523.25, 0.07, 'square', 0.07, 0);
    this.playTone(659.25, 0.09, 'square', 0.07, 0.05);
  }

  public playSell() {
    this.playTone(620, 0.06, 'triangle', 0.08, 0, 420);
    this.playTone(440, 0.08, 'triangle', 0.06, 0.05, 320);
  }

  public playRoll() {
    this.playTone(320, 0.05, 'square', 0.05, 0, 480);
    this.playTone(460, 0.06, 'square', 0.05, 0.04, 620);
  }

  public playStarUp(stars: 2 | 3) {
    const notes = stars === 3 ? [523, 659, 784, 1046, 1318] : [440, 554, 659, 880];
    notes.forEach((n, i) => {
      this.playTone(n, 0.14, 'square', 0.08, i * 0.065);
    });
  }

  public playLevelUp() {
    [392, 493.88, 587.33, 783.99].forEach((n, i) => {
      this.playTone(n, 0.13, 'triangle', 0.09, i * 0.06);
    });
  }

  public playItemCombine() {
    this.playTone(300, 0.08, 'sawtooth', 0.06, 0, 600);
    this.playTone(880, 0.18, 'square', 0.08, 0.07, 1175);
  }

  public playHit(isCrit = false) {
    if (isCrit) {
      this.playTone(260, 0.09, 'sawtooth', 0.06, 0, 90);
      this.playTone(720, 0.07, 'square', 0.05, 0.02, 420);
    } else {
      this.playTone(180, 0.05, 'triangle', 0.04, 0, 80);
    }
  }

  public playCast() {
    this.playTone(380, 0.14, 'sawtooth', 0.06, 0, 860);
    this.playTone(620, 0.12, 'triangle', 0.05, 0.05, 320);
  }

  public playOrbCollect() {
    this.playTone(740, 0.07, 'square', 0.07, 0);
    this.playTone(987, 0.12, 'square', 0.07, 0.06);
  }

  public playVictory() {
    [523, 659, 784, 1046].forEach((n, i) => {
      this.playTone(n, 0.18, 'square', 0.07, i * 0.09);
    });
  }

  public playDefeat() {
    [392, 349, 311, 261].forEach((n, i) => {
      this.playTone(n, 0.2, 'sawtooth', 0.06, i * 0.11);
    });
  }

  public playAugmentPick() {
    [440, 587, 880, 1174].forEach((n, i) => {
      this.playTone(n, 0.16, 'triangle', 0.08, i * 0.07);
    });
  }

  // === SET 19 PRISMATIC TOUR ADAPTIVE BAND REMIX GROOVE ===
  private musicTimer: number | null = null;
  private musicStep = 0;
  private activeBands: string[] = [];

  public updateBandRemix(activeOrigins: string[], isPlaying: boolean) {
    this.activeBands = activeOrigins;
    if (!isPlaying || this.muted) {
      this.stopBandRemix();
      return;
    }
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const step = this.musicStep++ % 8;
      const bands = this.activeBands;

      // Base soft festival pulse
      const rootNotes = [130.81, 146.83, 164.81, 196.0]; // C3 D3 E3 G3
      if (step % 2 === 0) {
        const isHeavy = bands.includes('pentakill') || bands.includes('rock') || bands.includes('heartsteel');
        this.playTone(
          rootNotes[(step / 2) % rootNotes.length] * (isHeavy ? 0.5 : 1),
          0.18,
          isHeavy ? 'sawtooth' : 'triangle',
          0.018
        );
      }
      // K/DA / Hyperpop / EDM / Disco shimmering synth melody
      if (bands.some((b) => ['kda', 'hyperpop', 'edm', 'disco', 'ionicspark'].includes(b))) {
        const arp = [523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 659.25];
        this.playTone(arp[step], 0.11, 'sine', 0.014, 0.01);
      }
      // 8-Bit retro square lead
      if (bands.includes('eightbit')) {
        const chip = [523.25, 0, 659.25, 783.99, 0, 1046.5, 783.99, 659.25];
        if (chip[step] > 0) this.playTone(chip[step], 0.09, 'square', 0.012);
      }
      // Classical / Gu Feng / Jazz gentle harmonic chime
      if (bands.some((b) => ['classical', 'gufeng', 'jazz', 'tango'].includes(b)) && (step === 0 || step === 4)) {
        const chord = step === 0 ? [329.63, 392.0] : [293.66, 392.0];
        chord.forEach((n) => this.playTone(n, 0.32, 'sine', 0.013));
      }
    }, 360);
  }

  public stopBandRemix() {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const sfx = new RetroAudioEngine();
