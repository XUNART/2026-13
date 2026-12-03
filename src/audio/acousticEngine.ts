/**
 * Real-time Web Audio Synthesizer + Microphone Pitch Detector for Chladni Resonance
 */
export class AcousticEngine {
  private ctx: AudioContext | null = null;
  private oscPrimary: OscillatorNode | null = null;
  private oscHarmonic: OscillatorNode | null = null;
  private masterGain: GainNode | null = null;
  private harmonicGain: GainNode | null = null;
  private isPlaying = false;

  // Microphone stream state
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private timeBuffer: Float32Array<ArrayBuffer> | null = null;
  private isMicActive = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public startTone(frequency: number, volume = 0.14): void {
    const ctx = this.ensureContext();
    if (this.isPlaying) {
      this.updateTone(frequency, volume);
      return;
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), ctx.currentTime + 0.12);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.14, ctx.currentTime);

    const oscPrimary = ctx.createOscillator();
    oscPrimary.type = 'sine';
    oscPrimary.frequency.setValueAtTime(frequency, ctx.currentTime);

    const oscHarmonic = ctx.createOscillator();
    oscHarmonic.type = 'triangle';
    oscHarmonic.frequency.setValueAtTime(frequency * 2, ctx.currentTime);

    oscPrimary.connect(masterGain);
    oscHarmonic.connect(harmonicGain);
    harmonicGain.connect(masterGain);
    masterGain.connect(ctx.destination);

    oscPrimary.start();
    oscHarmonic.start();

    this.oscPrimary = oscPrimary;
    this.oscHarmonic = oscHarmonic;
    this.masterGain = masterGain;
    this.harmonicGain = harmonicGain;
    this.isPlaying = true;
  }

  public updateTone(frequency: number, volume = 0.14): void {
    if (!this.ctx || !this.isPlaying || !this.oscPrimary || !this.oscHarmonic || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const safeFreq = Math.max(60, Math.min(2600, frequency));
    this.oscPrimary.frequency.setTargetAtTime(safeFreq, now, 0.025);
    this.oscHarmonic.frequency.setTargetAtTime(safeFreq * 2, now, 0.025);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, volume), now, 0.04);
  }

  public stopTone(): void {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.04);
    }
    const p = this.oscPrimary;
    const h = this.oscHarmonic;
    const g = this.masterGain;
    const hg = this.harmonicGain;

    setTimeout(() => {
      try {
        p?.stop();
        p?.disconnect();
        h?.stop();
        h?.disconnect();
        hg?.disconnect();
        g?.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    }, 120);

    this.oscPrimary = null;
    this.oscHarmonic = null;
    this.masterGain = null;
    this.harmonicGain = null;
    this.isPlaying = false;
  }

  public async startMicrophone(): Promise<void> {
    if (this.isMicActive) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('当前浏览器不支持麦克风音频采集。');
    }
    const ctx = this.ensureContext();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.75;
    source.connect(analyser);

    this.micStream = stream;
    this.micSource = source;
    this.analyser = analyser;
    this.timeBuffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
    this.isMicActive = true;
  }

  public stopMicrophone(): void {
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) {
        track.stop();
      }
      this.micStream = null;
    }
    this.analyser = null;
    this.timeBuffer = null;
    this.isMicActive = false;
  }

  /**
   * Autocorrelation pitch & RMS level detector for live acoustic resonance
   */
  public sampleMicrophone(): { frequency: number | null; level: number } {
    if (!this.isMicActive || !this.analyser || !this.timeBuffer || !this.ctx) {
      return { frequency: null, level: 0 };
    }

    this.analyser.getFloatTimeDomainData(this.timeBuffer);
    const buf = this.timeBuffer;
    const size = buf.length;

    let rms = 0;
    for (let i = 0; i < size; i++) {
      rms += buf[i] * buf[i];
    }
    rms = Math.sqrt(rms / size);
    const level = Math.min(1, rms * 8);

    if (rms < 0.012) {
      return { frequency: null, level };
    }

    // Simple autocorrelation in 100 Hz .. 2000 Hz range
    const sampleRate = this.ctx.sampleRate;
    const minLag = Math.floor(sampleRate / 2000);
    const maxLag = Math.min(Math.floor(size / 2), Math.floor(sampleRate / 100));

    let bestLag = -1;
    let bestCorr = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let corr = 0;
      for (let i = 0; i < size - lag; i += 2) {
        corr += buf[i] * buf[i + lag];
      }
      if (corr > bestCorr) {
        bestCorr = corr;
        bestLag = lag;
      }
    }

    if (bestLag <= 0 || bestCorr <= 0) {
      return { frequency: null, level };
    }

    const detectedFreq = sampleRate / bestLag;
    if (detectedFreq < 100 || detectedFreq > 2100) {
      return { frequency: null, level };
    }

    return { frequency: detectedFreq, level };
  }

  public dispose(): void {
    this.stopTone();
    this.stopMicrophone();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
