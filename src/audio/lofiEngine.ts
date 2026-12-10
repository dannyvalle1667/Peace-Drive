import { RADIO_STATIONS, RadioStation } from '../types/game';

interface StationChart {
  chords: number[][];
  bass: number[];
  melodyScale: number[];
  detuneCents: number;
  cutoffHz: number;
}

// MIDI to Hz helper
function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const STATION_CHARTS: Record<RadioStation['mood'], StationChart> = {
  kyoto: {
    // Dm9 -> G13 -> Cmaj9 -> A7alt
    chords: [
      [62, 65, 69, 72, 76],
      [67, 71, 74, 77, 81],
      [60, 64, 67, 71, 74],
      [57, 61, 64, 67, 72],
    ],
    bass: [38, 43, 36, 33],
    melodyScale: [74, 76, 79, 81, 84, 86],
    detuneCents: 6,
    cutoffHz: 1850,
  },
  coastal: {
    // Fmaj9 -> Em7 -> Dm9 -> Cmaj7
    chords: [
      [65, 69, 72, 76, 79],
      [64, 67, 71, 74, 79],
      [62, 65, 69, 72, 76],
      [60, 64, 67, 71, 76],
    ],
    bass: [41, 40, 38, 36],
    melodyScale: [72, 74, 76, 79, 83, 84],
    detuneCents: 4,
    cutoffHz: 2200,
  },
  cassette: {
    // Bbmaj7 -> Gm9 -> Ebmaj7 -> F6
    chords: [
      [58, 62, 65, 69, 72],
      [55, 58, 62, 65, 69],
      [63, 67, 70, 74, 77],
      [53, 57, 60, 62, 67],
    ],
    bass: [34, 43, 39, 41],
    melodyScale: [70, 72, 74, 77, 79, 82],
    detuneCents: 14, // warbly lo-fi tape
    cutoffHz: 1450,
  },
  ambient: {
    // Lush beatless suspended & major9 drones
    chords: [
      [60, 67, 71, 74, 76],
      [65, 72, 76, 79, 81],
      [57, 64, 67, 71, 74],
      [62, 69, 72, 76, 79],
    ],
    bass: [36, 41, 33, 38],
    melodyScale: [72, 76, 79, 83, 86, 88],
    detuneCents: 9,
    cutoffHz: 1650,
  },
};

export class LofiAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private radioBus: GainNode | null = null;
  private radioFilter: BiquadFilterNode | null = null;
  private ambienceBus: GainNode | null = null;

  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  private roadNoiseSource: AudioBufferSourceNode | null = null;
  private roadFilter: BiquadFilterNode | null = null;
  private roadGain: GainNode | null = null;

  private rainNoiseSource: AudioBufferSourceNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;

  private vinylSource: AudioBufferSourceNode | null = null;
  private vinylGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private vinylBuffer: AudioBuffer | null = null;

  private isInitialized = false;
  private isMuted = false;
  private radioVolume = 0.72;
  private stationIndex = 0;
  private radioEnabled = true;

  private schedulerTimer: number | null = null;
  private stepCount = 0;
  private nextStepTime = 0;

  public start(): void {
    if (this.isInitialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.isMuted ? 0 : 0.85;
    masterGain.connect(ctx.destination);
    this.masterGain = masterGain;

    // Radio bus with warm tape lowpass
    const radioFilter = ctx.createBiquadFilter();
    radioFilter.type = 'lowpass';
    radioFilter.frequency.value = 1850;
    radioFilter.Q.value = 0.7;

    const radioBus = ctx.createGain();
    radioBus.gain.value = this.radioEnabled ? this.radioVolume : 0;
    radioFilter.connect(radioBus);
    radioBus.connect(masterGain);
    this.radioFilter = radioFilter;
    this.radioBus = radioBus;

    // Ambience bus
    const ambienceBus = ctx.createGain();
    ambienceBus.gain.value = 0.65;
    ambienceBus.connect(masterGain);
    this.ambienceBus = ambienceBus;

    // Pre-generate noise & vinyl crackle buffers
    this.noiseBuffer = this.createPinkNoiseBuffer(ctx, 3);
    this.vinylBuffer = this.createVinylCrackleBuffer(ctx, 4);

    // Continuous vinyl crackle on radio bus
    const vinylSource = ctx.createBufferSource();
    vinylSource.buffer = this.vinylBuffer;
    vinylSource.loop = true;
    const vinylGain = ctx.createGain();
    vinylGain.gain.value = 0.032;
    vinylSource.connect(vinylGain);
    vinylGain.connect(radioBus);
    vinylSource.start();
    this.vinylSource = vinylSource;
    this.vinylGain = vinylGain;

    // Continuous warm car engine purr
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 150;
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0.04;

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.value = 54;
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = 108;

    osc1.connect(engineFilter);
    osc2.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(ambienceBus);
    osc1.start();
    osc2.start();
    this.engineOsc1 = osc1;
    this.engineOsc2 = osc2;
    this.engineFilter = engineFilter;
    this.engineGain = engineGain;

    // Continuous tire / road noise
    const roadNoiseSource = ctx.createBufferSource();
    roadNoiseSource.buffer = this.noiseBuffer;
    roadNoiseSource.loop = true;
    const roadFilter = ctx.createBiquadFilter();
    roadFilter.type = 'bandpass';
    roadFilter.frequency.value = 340;
    roadFilter.Q.value = 0.6;
    const roadGain = ctx.createGain();
    roadGain.gain.value = 0.0;
    roadNoiseSource.connect(roadFilter);
    roadFilter.connect(roadGain);
    roadGain.connect(ambienceBus);
    roadNoiseSource.start();
    this.roadNoiseSource = roadNoiseSource;
    this.roadFilter = roadFilter;
    this.roadGain = roadGain;

    // Continuous rain patter
    const rainNoiseSource = ctx.createBufferSource();
    rainNoiseSource.buffer = this.noiseBuffer;
    rainNoiseSource.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1400;
    rainFilter.Q.value = 0.5;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.0;
    rainNoiseSource.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(ambienceBus);
    rainNoiseSource.start();
    this.rainNoiseSource = rainNoiseSource;
    this.rainFilter = rainFilter;
    this.rainGain = rainGain;

    this.isInitialized = true;
    this.nextStepTime = ctx.currentTime + 0.05;
    this.startScheduler();
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private createVinylCrackleBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const hiss = (Math.random() * 2 - 1) * 0.05;
      const pop = Math.random() < 0.0007 ? (Math.random() * 2 - 1) * 0.55 : 0;
      data[i] = hiss + pop;
    }
    return buffer;
  }

  private startScheduler(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
    }
    this.schedulerTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const station = RADIO_STATIONS[this.stationIndex];
      const stepDuration = 60 / station.bpm / 2; // eighth-note steps
      while (this.nextStepTime < this.ctx.currentTime + 0.18) {
        this.scheduleStep(this.nextStepTime, this.stepCount, station);
        this.nextStepTime += stepDuration;
        this.stepCount++;
      }
    }, 50);
  }

  private scheduleStep(time: number, step: number, station: RadioStation): void {
    if (!this.ctx || !this.radioFilter) return;
    const chart = STATION_CHARTS[station.mood];
    const barStep = step % 8; // 8 eighth notes per bar
    const chordIdx = Math.floor(step / 8) % chart.chords.length;
    const stepDuration = 60 / station.bpm / 2;

    // Chord & Bass on beat 1 (barStep === 0)
    if (barStep === 0) {
      const chord = chart.chords[chordIdx];
      const duration = stepDuration * 7.6;
      this.playWarmChord(time, chord, duration, chart.detuneCents, station.mood === 'ambient');
      this.playSubBass(time, chart.bass[chordIdx], stepDuration * 6.5);
    }

    // Gentle second chord swell on beat 3.5 for Rhodes groove
    if (barStep === 5 && station.mood !== 'ambient' && Math.random() < 0.45) {
      const chord = chart.chords[chordIdx];
      this.playWarmChord(time, chord.slice(1, 4), stepDuration * 2.5, chart.detuneCents, false, 0.045);
    }

    // Sparse delicate melody notes
    if (
      (barStep === 2 || barStep === 4 || barStep === 6 || barStep === 7) &&
      Math.random() < (station.mood === 'ambient' ? 0.35 : 0.48)
    ) {
      const note = chart.melodyScale[Math.floor(Math.random() * chart.melodyScale.length)];
      this.playMelodyBell(time, note, stepDuration * 3.2, chart.detuneCents);
    }

    // Soft lo-fi drums (never harsh)
    if (station.hasBeat) {
      if (barStep === 0 || (barStep === 3 && Math.random() < 0.7)) {
        this.playSoftKick(time);
      }
      if (barStep === 4) {
        this.playBrushedSnare(time);
      }
      if (barStep % 2 === 1 && Math.random() < 0.65) {
        this.playSoftHat(time);
      }
    }
  }

  private playWarmChord(
    time: number,
    notes: number[],
    duration: number,
    detuneCents: number,
    isPad: boolean,
    peakGain = 0.075
  ): void {
    if (!this.ctx || !this.radioFilter) return;
    const perNote = peakGain / Math.max(1, notes.length * 0.65);

    notes.forEach((midi, idx) => {
      if (!this.ctx || !this.radioFilter) return;
      const osc = this.ctx.createOscillator();
      osc.type = isPad ? 'sine' : idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToHz(midi), time);
      const drift = (Math.random() * 2 - 1) * detuneCents;
      osc.detune.setValueAtTime(drift, time);
      osc.detune.linearRampToValueAtTime(drift + (Math.random() * 4 - 2), time + duration);

      const gain = this.ctx.createGain();
      const attack = isPad ? 0.45 : 0.03 + idx * 0.018; // soft strum
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(perNote, time + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(gain);
      gain.connect(this.radioFilter);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    });
  }

  private playSubBass(time: number, midi: number, duration: number): void {
    if (!this.ctx || !this.radioFilter) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(midi), time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.14, time + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(gain);
    gain.connect(this.radioFilter);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  private playMelodyBell(time: number, midi: number, duration: number, detuneCents: number): void {
    if (!this.ctx || !this.radioFilter) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(midi), time);
    osc.detune.setValueAtTime((Math.random() * 2 - 1) * detuneCents, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.042, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(gain);
    gain.connect(this.radioFilter);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  private playSoftKick(time: number): void {
    if (!this.ctx || !this.radioBus) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.14);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.16, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.radioBus);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  private playBrushedSnare(time: number): void {
    if (!this.ctx || !this.radioBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1250, time);
    filter.Q.value = 0.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.075, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.radioBus);
    src.start(time, Math.random() * 1.5, 0.18);
  }

  private playSoftHat(time: number): void {
    if (!this.ctx || !this.radioBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(4200, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.025, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.radioBus);
    src.start(time, Math.random() * 1.5, 0.07);
  }

  public setStation(index: number): void {
    const clamped = ((index % RADIO_STATIONS.length) + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    if (clamped === this.stationIndex && this.isInitialized) return;
    this.stationIndex = clamped;

    const station = RADIO_STATIONS[clamped];
    const chart = STATION_CHARTS[station.mood];

    if (this.ctx && this.radioFilter) {
      const now = this.ctx.currentTime;
      this.radioFilter.frequency.setTargetAtTime(chart.cutoffHz, now, 0.15);
      this.playTuningStaticBurst();
    }
  }

  private playTuningStaticBurst(): void {
    if (!this.ctx || !this.radioBus || !this.noiseBuffer || !this.radioEnabled) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.18);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.radioBus);
    src.start(now, Math.random() * 1.0, 0.26);
  }

  public setRadioEnabled(enabled: boolean): void {
    this.radioEnabled = enabled;
    if (this.ctx && this.radioBus) {
      this.radioBus.gain.setTargetAtTime(enabled ? this.radioVolume : 0, this.ctx.currentTime, 0.08);
    }
  }

  public setRadioVolume(volume: number): void {
    this.radioVolume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.radioBus && this.radioEnabled) {
      this.radioBus.gain.setTargetAtTime(this.radioVolume, this.ctx.currentTime, 0.06);
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.08);
    }
  }

  public updateDrivingAmbience(
    speedKmh: number,
    throttle: number,
    rainIntensity: number,
    inCockpit: boolean
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const normSpeed = Math.min(1, speedKmh / 140);

    if (this.engineOsc1 && this.engineOsc2 && this.engineFilter && this.engineGain) {
      const baseHz = 46 + normSpeed * 52 + throttle * 14;
      this.engineOsc1.frequency.setTargetAtTime(baseHz, now, 0.1);
      this.engineOsc2.frequency.setTargetAtTime(baseHz * 2, now, 0.1);
      this.engineFilter.frequency.setTargetAtTime(120 + normSpeed * 140 + throttle * 60, now, 0.12);
      this.engineGain.gain.setTargetAtTime(
        (inCockpit ? 0.055 : 0.032) + normSpeed * 0.025,
        now,
        0.1
      );
    }

    if (this.roadGain && this.roadFilter) {
      const wetBoost = rainIntensity * 0.04;
      this.roadGain.gain.setTargetAtTime(normSpeed * (0.045 + wetBoost), now, 0.12);
      this.roadFilter.frequency.setTargetAtTime(280 + normSpeed * 420 + rainIntensity * 350, now, 0.15);
    }

    if (this.rainGain && this.rainFilter) {
      const targetRain = rainIntensity * (inCockpit ? 0.12 : 0.085);
      this.rainGain.gain.setTargetAtTime(targetRain, now, 0.25);
      this.rainFilter.frequency.setTargetAtTime(inCockpit ? 950 : 1450, now, 0.25);
    }

    if (this.vinylGain) {
      this.vinylGain.gain.setTargetAtTime(this.radioEnabled ? 0.032 : 0, now, 0.1);
    }
  }

  public playMirrorClick(): void {
    if (!this.ctx || this.isMuted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.035);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public dispose(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.isInitialized = false;
  }
}
