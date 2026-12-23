/**
 * Rant V2 Audio Manager ("Ash & Silver")
 * Subtle, dry, close; no autoplay.
 * Unlock on first user gesture, per-category gain buses, and ~6 dB ducking while mic is live.
 */

export type AudioCategory = 'voice' | 'burn' | 'envelope';

class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private buses: Record<AudioCategory, GainNode | null> = {
    voice: null,
    burn: null,
    envelope: null,
  };
  private isMuted = false;
  private isMicLive = false;
  private crackleTimer: number | null = null;
  private crackleIntensity = 0;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 1;

      this.duckGain = this.ctx.createGain();
      this.duckGain.gain.value = this.isMicLive ? 0.5 : 1; // ~6 dB ducking

      this.duckGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      (['voice', 'burn', 'envelope'] as AudioCategory[]).forEach((cat) => {
        if (!this.ctx || !this.duckGain) return;
        const g = this.ctx.createGain();
        g.gain.value = 1;
        g.connect(this.duckGain);
        this.buses[cat] = g;
      });
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setMicLive(live: boolean): void {
    this.isMicLive = live;
    if (!this.ctx || !this.duckGain) return;
    const now = this.ctx.currentTime;
    this.duckGain.gain.cancelScheduledValues(now);
    this.duckGain.gain.setTargetAtTime(live ? 0.5 : 1.0, now, 0.08);
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (!this.ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.05);
  }

  private getBus(cat: AudioCategory): GainNode | null {
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.buses[cat];
  }

  /** Tiny relay click when mic is armed */
  public playRelayClick(): void {
    const bus = this.getBus('voice');
    if (!this.ctx || !bus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.018);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  /** Match strike: dry, close one-shot */
  public playMatchStrike(): void {
    const bus = this.getBus('burn');
    if (!this.ctx || !bus) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.14);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 1.8);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(now);
  }

  /** Ignition: low warm flare */
  public playIgnitionFlare(): void {
    const bus = this.getBus('burn');
    if (!this.ctx || !bus) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.55);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const env = Math.sin(t * Math.PI) * (1 - t * 0.5);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.55);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(now);
  }

  /** Start/update close dry paper crackle; gain follows flame-front length (0..1) */
  public setCrackleIntensity(intensity: number): void {
    this.crackleIntensity = Math.max(0, Math.min(1, intensity));
    if (this.crackleIntensity > 0.02 && this.crackleTimer === null) {
      this.scheduleNextCrackle();
    } else if (this.crackleIntensity <= 0.02 && this.crackleTimer !== null) {
      window.clearTimeout(this.crackleTimer);
      this.crackleTimer = null;
    }
  }

  private scheduleNextCrackle(): void {
    if (this.crackleIntensity <= 0.02) {
      this.crackleTimer = null;
      return;
    }
    this.playSingleCrackle(this.crackleIntensity);
    const delay = 45 + Math.random() * (140 - this.crackleIntensity * 85);
    this.crackleTimer = window.setTimeout(() => this.scheduleNextCrackle(), delay);
  }

  private playSingleCrackle(intensity: number): void {
    const bus = this.getBus('burn');
    if (!this.ctx || !bus) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * (0.012 + Math.random() * 0.018));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800 + Math.random() * 2400;

    const gain = this.ctx.createGain();
    gain.gain.value = (0.02 + Math.random() * 0.05) * intensity;

    src.connect(hp);
    hp.connect(gain);
    gain.connect(bus);
    src.start(now);
  }

  /** Soft fibre slip when balloon detaches */
  public playStringSlip(): void {
    const bus = this.getBus('voice');
    if (!this.ctx || !bus) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.18);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(3200, now + 0.18);
    bp.Q.value = 2.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(bus);
    src.start(now);
  }

  public stopAll(): void {
    this.setCrackleIntensity(0);
  }
}

export const audioManager = new AudioManager();
