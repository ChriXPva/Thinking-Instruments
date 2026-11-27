import { midiToFrequency } from '../music/notes';

export type KeyboardPreset = 'piano-eletrico' | 'orgao' | 'sintetizador' | 'cordas';

export const KEYBOARD_PRESETS: { id: KeyboardPreset; name: string }[] = [
  { id: 'piano-eletrico', name: 'Piano elétrico' },
  { id: 'orgao', name: 'Órgão' },
  { id: 'sintetizador', name: 'Sintetizador' },
  { id: 'cordas', name: 'Cordas' },
];

interface Voice {
  nodes: AudioScheduledSourceNode[];
  gain: GainNode;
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
 * Teclado eletrônico (polifônico) com quatro timbres. Diferente do piano,
 * a maioria dos timbres continua soando enquanto a tecla estiver apertada.
 */
export class KeyboardSynth {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private voices = new Map<number, Voice>();
  private sustain = false;
  private _volume = 0.5;
  preset: KeyboardPreset = 'piano-eletrico';

  set volume(v: number) {
    this._volume = v;
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  private init() {
    if (this.ctx) return;
    const ctx = new AudioContext();
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 5;
    comp.connect(ctx.destination);
    this.master = ctx.createGain();
    this.master.gain.value = this._volume;
    this.master.connect(comp);
  }

  noteOn(midi: number, velocity = 0.8) {
    this.init();
    const ctx = this.ctx!;
    if (ctx.state === 'suspended') void ctx.resume();
    if (this.voices.has(midi)) this.release(midi, 0.02);

    const t = ctx.currentTime;
    const f = midiToFrequency(midi);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    const nodes: AudioScheduledSourceNode[] = [];

    const osc = (type: OscillatorType, freq: number, level: number, dest: AudioNode, detune = 0) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      o.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = level;
      o.connect(g).connect(dest);
      o.start(t);
      nodes.push(o);
      return o;
    };

    switch (this.preset) {
      case 'piano-eletrico': {
        // Fundamental + "sino" agudo que some rápido, com tremolo suave
        const bell = ctx.createGain();
        bell.gain.setValueAtTime(0.35, t);
        bell.gain.setTargetAtTime(0, t, 0.15);
        bell.connect(gain);
        osc('sine', f, 1, gain);
        osc('sine', f * 2, 0.25, gain);
        osc('sine', f * 7, 1, bell);
        const trem = ctx.createOscillator();
        trem.frequency.value = 4.5;
        const tremDepth = ctx.createGain();
        tremDepth.gain.value = 0.08;
        trem.connect(tremDepth).connect(gain.gain);
        trem.start(t);
        nodes.push(trem);
        const peak = 0.3 * velocity;
        gain.gain.linearRampToValueAtTime(peak, t + 0.005);
        gain.gain.setTargetAtTime(peak * 0.35, t + 0.005, 1.2);
        break;
      }
      case 'orgao': {
        // "Drawbars": várias senoides em harmônicos fixos, som constante
        [
          [0.5, 0.5],
          [1, 1],
          [2, 0.7],
          [3, 0.45],
          [4, 0.35],
          [6, 0.2],
          [8, 0.15],
        ].forEach(([ratio, level]) => osc('sine', f * ratio, level * 0.3, gain));
        gain.gain.linearRampToValueAtTime(0.22 * velocity, t + 0.01);
        break;
      }
      case 'sintetizador': {
        // Duas ondas dente-de-serra desafinadas passando por um filtro que "abre e fecha"
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = 6;
        filter.frequency.setValueAtTime(f * 12, t);
        filter.frequency.setTargetAtTime(f * 3, t, 0.25);
        filter.connect(gain);
        osc('sawtooth', f, 0.5, filter, -7);
        osc('sawtooth', f, 0.5, filter, 7);
        osc('square', f / 2, 0.25, filter);
        gain.gain.linearRampToValueAtTime(0.2 * velocity, t + 0.01);
        gain.gain.setTargetAtTime(0.14 * velocity, t + 0.01, 0.3);
        break;
      }
      case 'cordas': {
        // Naipe de cordas: várias serras desafinadas, ataque lento e som macio
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = Math.min(2400, f * 6);
        filter.connect(gain);
        [-12, -5, 0, 5, 12].forEach((d) => osc('sawtooth', f, 0.2, filter, d));
        gain.gain.linearRampToValueAtTime(0.2 * velocity, t + 0.35);
        break;
      }
    }

    gain.connect(this.master);
    this.voices.set(midi, { nodes, gain, held: true });
  }

  noteOff(midi: number) {
    const v = this.voices.get(midi);
    if (!v) return;
    v.held = false;
    if (!this.sustain) this.release(midi);
  }

  setSustain(on: boolean) {
    this.sustain = on;
    if (!on) for (const [midi, v] of this.voices) if (!v.held) this.release(midi);
  }

  allNotesOff() {
    for (const midi of [...this.voices.keys()]) this.release(midi, 0.03);
  }

  private release(midi: number, tau?: number) {
    const v = this.voices.get(midi);
    if (!v || !this.ctx) return;
    const t = this.ctx.currentTime;
    const time = tau ?? (this.preset === 'cordas' ? 0.35 : this.preset === 'orgao' ? 0.02 : 0.12);
    holdNow(v.gain.gain, t);
    v.gain.gain.setTargetAtTime(0, t, time);
    for (const n of v.nodes) {
      try {
        n.stop(t + time * 8 + 0.05);
      } catch {
        // já parado
      }
    }
    this.voices.delete(midi);
  }
}
