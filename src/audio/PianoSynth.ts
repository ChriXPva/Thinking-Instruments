import { midiToFrequency } from '../music/notes';

interface Voice {
  oscillators: OscillatorNode[];
  gain: GainNode;
  /** A tecla ainda está apertada (o pedal só segura notas já soltas) */
  held: boolean;
}

/** Corta suavemente um parâmetro a partir do valor atual. */
function holdNow(param: AudioParam, t: number) {
  const p = param as AudioParam & { cancelAndHoldAtTime?: (t: number) => void };
  if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
  else {
    const v = param.value;
    param.cancelScheduledValues(t);
    param.setValueAtTime(v, t);
  }
}

/**
 * Piano sintetizado (polifônico) com Web Audio: cada nota tem um ataque
 * rápido, decaimento natural (mais longo nos graves) e brilho que diminui
 * com o tempo. O pedal de sustentação mantém as notas soltas soando.
 */
export class PianoSynth {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private wave!: PeriodicWave;
  private voices = new Map<number, Voice>();
  private sustain = false;
  private _volume = 0.5;

  set volume(v: number) {
    this._volume = v;
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  private init() {
    if (this.ctx) return;
    const ctx = new AudioContext();
    this.ctx = ctx;

    // Compressor evita distorção quando muitas notas tocam juntas
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 4;
    comp.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.gain.value = this._volume;
    this.master.connect(comp);

    // Timbre: harmônicos que enfraquecem rapidamente, como uma corda percutida
    const amps = [0, 1, 0.55, 0.32, 0.22, 0.12, 0.09, 0.05, 0.04, 0.02];
    this.wave = ctx.createPeriodicWave(new Float32Array(amps.length), new Float32Array(amps));
  }

  noteOn(midi: number, velocity = 0.8) {
    this.init();
    const ctx = this.ctx!;
    if (ctx.state === 'suspended') void ctx.resume();
    if (this.voices.has(midi)) this.release(midi, 0.03);

    const t = ctx.currentTime;
    const freq = midiToFrequency(midi);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(freq * 10 + 2500, 16000), t);
    filter.frequency.setTargetAtTime(Math.min(freq * 3 + 700, 12000), t, 0.35);

    const gain = ctx.createGain();
    const peak = 0.32 * velocity;
    // Graves soam por mais tempo que agudos
    const decay = Math.min(3.2, Math.max(0.35, 1.9 * Math.pow(2, -(midi - 48) / 22)));
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.004);
    gain.gain.setTargetAtTime(peak * 0.45, t + 0.004, 0.08); // queda inicial após o martelo
    gain.gain.setTargetAtTime(0, t + 0.12, decay);

    filter.connect(gain).connect(this.master);

    // Duas "cordas" levemente desafinadas entre si dão o coro típico do piano
    const oscillators = [-3, 3].map((cents) => {
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(this.wave);
      osc.frequency.value = freq;
      osc.detune.value = cents;
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + decay * 7 + 0.5);
      return osc;
    });

    this.voices.set(midi, { oscillators, gain, held: true });
  }

  noteOff(midi: number) {
    const v = this.voices.get(midi);
    if (!v) return;
    v.held = false;
    if (!this.sustain) this.release(midi);
  }

  setSustain(on: boolean) {
    this.sustain = on;
    if (!on) {
      for (const [midi, v] of this.voices) if (!v.held) this.release(midi);
    }
  }

  allNotesOff() {
    for (const midi of [...this.voices.keys()]) this.release(midi);
  }

  private release(midi: number, tau = 0.09) {
    const v = this.voices.get(midi);
    if (!v || !this.ctx) return;
    const t = this.ctx.currentTime;
    holdNow(v.gain.gain, t);
    v.gain.gain.setTargetAtTime(0, t, tau);
    for (const o of v.oscillators) {
      try {
        o.stop(t + tau * 8);
      } catch {
        // já parado
      }
    }
    this.voices.delete(midi);
  }
}
