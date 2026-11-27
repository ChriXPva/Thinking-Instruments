import { midiToFrequency } from '../music/notes';

interface Voice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

export type AmpMode = 'limpo' | 'distorcido';

/** eletrica: cordas de aço + amplificador · nylon: violão acústico */
export type StringTone = 'eletrica' | 'nylon';

/**
 * Guitarra elétrica / violão sintetizados.
 *
 * Cada corda usa o algoritmo de Karplus-Strong: um ruído curto circula numa
 * linha de atraso do tamanho de um período e vai sendo suavizado, como uma
 * corda real perdendo energia. Na guitarra, o som passa por um "amplificador"
 * limpo ou distorcido; no violão, por filtros que imitam a caixa de madeira.
 */
export class GuitarSynth {
  private ctx: AudioContext | null = null;
  private input!: GainNode;
  private shaper!: WaveShaperNode;
  private bodyLow!: BiquadFilterNode;
  private bodyMid!: BiquadFilterNode;
  private cabinet!: BiquadFilterNode;
  private master!: GainNode;
  private readonly tone: StringTone;

  constructor(tone: StringTone = 'eletrica') {
    this.tone = tone;
  }
  private voices = new Map<number, Voice>();
  private buffers = new Map<number, AudioBuffer>();
  private _volume = 0.6;
  private _amp: AmpMode = 'limpo';

  set volume(v: number) {
    this._volume = v;
    if (this.ctx) this.master.gain.setTargetAtTime(this.outputLevel(), this.ctx.currentTime, 0.02);
  }

  set amp(mode: AmpMode) {
    this._amp = mode;
    if (this.ctx) this.configureAmp();
  }

  private outputLevel() {
    return this._volume * (this._amp === 'distorcido' ? 0.35 : 1);
  }

  private init() {
    if (this.ctx) return;
    const ctx = new AudioContext();
    this.ctx = ctx;

    this.input = ctx.createGain();
    this.shaper = ctx.createWaveShaper();
    this.shaper.oversample = '4x';
    this.cabinet = ctx.createBiquadFilter();
    this.cabinet.type = 'lowpass';
    // Ressonâncias da caixa do violão (sem efeito na guitarra elétrica)
    const nylon = this.tone === 'nylon';
    this.bodyLow = ctx.createBiquadFilter();
    this.bodyLow.type = 'peaking';
    this.bodyLow.frequency.value = 110;
    this.bodyLow.Q.value = 1.2;
    this.bodyLow.gain.value = nylon ? 5 : 0;
    this.bodyMid = ctx.createBiquadFilter();
    this.bodyMid.type = 'peaking';
    this.bodyMid.frequency.value = 2600;
    this.bodyMid.Q.value = 0.8;
    this.bodyMid.gain.value = nylon ? -4 : 0;
    this.master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;

    this.input
      .connect(this.shaper)
      .connect(this.bodyLow)
      .connect(this.bodyMid)
      .connect(this.cabinet)
      .connect(this.master)
      .connect(comp)
      .connect(ctx.destination);
    this.configureAmp();
  }

  private configureAmp() {
    const ctx = this.ctx!;
    const nylon = this.tone === 'nylon';
    const distorted = !nylon && this._amp === 'distorcido';
    const drive = distorted ? 18 : nylon ? 0.6 : 1.2;
    const n = 2048;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      curve[i] = Math.tanh(drive * x) / Math.tanh(drive);
    }
    this.shaper.curve = curve;
    this.input.gain.setTargetAtTime(distorted ? 1.6 : 0.9, ctx.currentTime, 0.02);
    this.cabinet.frequency.setTargetAtTime(distorted ? 3800 : nylon ? 4200 : 6500, ctx.currentTime, 0.02);
    this.master.gain.setTargetAtTime(this.outputLevel(), ctx.currentTime, 0.02);
  }

  /** Gera (e guarda) a vibração de uma corda para a nota pedida. */
  private bufferFor(midi: number): { buffer: AudioBuffer; rate: number } {
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const freq = midiToFrequency(midi);
    const period = Math.max(2, Math.round(sr / freq));
    // O filtro de média adiciona meio sample de atraso: corrigimos a afinação
    // tocando o buffer um pouco mais rápido ou mais devagar.
    const rate = freq / (sr / (period + 0.5));

    let buffer = this.buffers.get(midi);
    if (!buffer) {
      const seconds = midi < 52 ? 4.5 : midi < 64 ? 3.5 : 2.6;
      const length = Math.floor(sr * seconds);
      buffer = ctx.createBuffer(1, length, sr);
      const out = buffer.getChannelData(0);
      const ring = new Float32Array(period);
      // Ruído inicial filtrado: palheta (aço) é mais brilhante que o dedo no nylon
      const nylon = this.tone === 'nylon';
      const soft = nylon ? 0.72 : 0.4;
      let last = 0;
      for (let i = 0; i < period; i++) {
        const noise = Math.random() * 2 - 1;
        last = (1 - soft) * noise + soft * last;
        ring[i] = last;
      }
      // Notas agudas perdem energia mais rápido (ainda mais no nylon)
      const damping = nylon
        ? 0.4975 + 0.0023 * Math.min(1, 220 / freq)
        : 0.4985 + 0.0013 * Math.min(1, 220 / freq);
      let idx = 0;
      for (let i = 0; i < length; i++) {
        const next = (idx + 1) % period;
        out[i] = ring[idx];
        ring[idx] = damping * (ring[idx] + ring[next]);
        idx = next;
      }
      this.buffers.set(midi, buffer);
    }
    return { buffer, rate };
  }

  /** Toca uma corda. Se ela já estava soando, a nota anterior é substituída. */
  pluck(string: number, midi: number, velocity = 0.9) {
    this.init();
    const ctx = this.ctx!;
    if (ctx.state === 'suspended') void ctx.resume();
    this.damp(string, 0.008);

    const { buffer, rate } = this.bufferFor(midi);
    const t = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const gain = ctx.createGain();
    gain.gain.value = velocity;
    source.connect(gain).connect(this.input);
    source.start(t);
    const voice = { source, gain };
    this.voices.set(string, voice);
    source.onended = () => {
      if (this.voices.get(string) === voice) this.voices.delete(string);
    };
  }

  /** Abafa uma corda (o dedo sai da casa ou a mão encosta nela). */
  damp(string: number, tau = 0.03) {
    const v = this.voices.get(string);
    if (!v || !this.ctx) return;
    const t = this.ctx.currentTime;
    v.gain.gain.cancelScheduledValues(t);
    v.gain.gain.setValueAtTime(v.gain.gain.value, t);
    v.gain.gain.setTargetAtTime(0, t, tau);
    try {
      v.source.stop(t + tau * 8);
    } catch {
      // já parado
    }
    this.voices.delete(string);
  }

  isRinging(string: number) {
    return this.voices.has(string);
  }

  dampAll() {
    for (const s of [...this.voices.keys()]) this.damp(s);
  }
}
