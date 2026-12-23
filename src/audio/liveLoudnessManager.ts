import { MOTION_CONFIG } from '../config/motionConfig';

export interface LoudnessCallbacks {
  onCalibrating?: () => void;
  onLevel: (inflation: number, rawRms: number) => void;
  onPause: () => void;
  onResume: () => void;
}

/**
 * Live-only microphone loudness analyser.
 * Uses Web Audio API AnalyserNode (fftSize 1024, smoothing 0.8).
 * Never records or stores audio. Stops all tracks on stop().
 */
export class LiveLoudnessManager {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private dataArray: Uint8Array<ArrayBuffer> | null = null;
  private rafId: number | null = null;

  private noiseFloor = 0.015;
  private calibrated = false;
  private calibrationSamples: number[] = [];
  private startTime = 0;
  private lastTickTime = 0;

  private currentLevel = 0;
  private sessionPeak = 0;
  private lastVoiceTime = 0;
  private isPaused = false;

  public async start(callbacks: LoudnessCallbacks): Promise<void> {
    this.stop();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: false,
      },
      video: false,
    });

    this.stream = stream;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.8;

    this.source = this.ctx.createMediaStreamSource(stream);
    this.source.connect(this.analyser);

    this.dataArray = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    this.calibrated = false;
    this.calibrationSamples = [];
    this.currentLevel = 0;
    this.sessionPeak = 0;
    this.isPaused = false;
    this.startTime = performance.now();
    this.lastTickTime = this.startTime;
    this.lastVoiceTime = this.startTime;

    callbacks.onCalibrating?.();

    const tick = (now: number) => {
      if (!this.analyser || !this.dataArray) return;
      const dt = Math.min(now - this.lastTickTime, 60);
      this.lastTickTime = now;

      this.analyser.getByteTimeDomainData(this.dataArray);
      let sumSq = 0;
      for (let i = 0; i < this.dataArray.length; i++) {
        const v = (this.dataArray[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / this.dataArray.length);

      // Calibrate noise floor in first 500ms
      if (!this.calibrated) {
        this.calibrationSamples.push(rms);
        if (now - this.startTime >= MOTION_CONFIG.voice.noiseFloorCalibrationMs) {
          const avg =
            this.calibrationSamples.reduce((a, b) => a + b, 0) /
            Math.max(1, this.calibrationSamples.length);
          this.noiseFloor = Math.max(0.008, avg * 1.35);
          this.calibrated = true;
        }
        this.rafId = requestAnimationFrame(tick);
        return;
      }

      // Hysteresis thresholds
      const activeThreshold = this.noiseFloor * 1.35;
      const resumeThreshold = this.noiseFloor * 1.75;
      const isSpeaking = this.isPaused ? rms > resumeThreshold : rms > activeThreshold;

      if (isSpeaking) {
        this.lastVoiceTime = now;
        if (this.isPaused) {
          this.isPaused = false;
          callbacks.onResume();
        }
      } else if (!this.isPaused && now - this.lastVoiceTime >= MOTION_CONFIG.voice.pauseSilenceMs) {
        this.isPaused = true;
        callbacks.onPause();
      }

      // Map RMS above noise floor to target 0..1 (sensitive to normal speech)
      const normalized = Math.max(0, Math.min(1, (rms - this.noiseFloor) / 0.075));

      // Slow attack (~400ms) and slower release (~1200ms)
      const tau = normalized > this.currentLevel ? MOTION_CONFIG.voice.attackMs : MOTION_CONFIG.voice.releaseMs;
      const alpha = 1 - Math.exp(-dt / tau);
      this.currentLevel += (normalized - this.currentLevel) * alpha;

      // Cumulative step-by-step growth while speaking so each phrase visibly fills the balloon
      if (isSpeaking) {
        this.sessionPeak = Math.min(1, this.sessionPeak + (dt / 1000) * 0.14);
      }
      if (this.currentLevel > this.sessionPeak) {
        this.sessionPeak = this.currentLevel;
      }
      const minAllowed = Math.max(0, this.sessionPeak - MOTION_CONFIG.voice.maxRelaxationRatio);
      const inflation = Math.max(minAllowed, this.currentLevel);

      callbacks.onLevel(inflation, rms);
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.analyser = null;
    this.dataArray = null;
  }
}
