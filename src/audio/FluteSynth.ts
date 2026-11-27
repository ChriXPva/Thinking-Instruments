/**
 * Sintetizador simples com timbre de flauta usando Web Audio:
 * fundamental senoidal + harmônicos fracos + ruído de sopro + vibrato.
 */
export class FluteSynth {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private oscillators: { osc: OscillatorNode; ratio: number }[] = [];
  private noiseFilter!: BiquadFilterNode;
  private noiseGain!: GainNode;
  private playing = false;
  volume = 0.25;
  private breath: number;
  private vibratoCents: number;
  private harmonics: number[];

  /**
   * @param breath quantidade de ruído de ar
   * @param vibratoCents profundidade do vibrato
   * @param harmonics volume do 2º, 3º... harmônico em relação à fundamental
   */
  constructor(options: { breath?: number; vibratoCents?: number; harmonics?: number[] } = {}) {
    this.breath = options.breath ?? 0.06;
    this.vibratoCents = options.vibratoCents ?? 10;
    this.harmonics = options.harmonics ?? [0.18, 0.06];
  }

  private init() {
    if (this.ctx) return;
    const ctx = new AudioContext();
    this.ctx = ctx;

    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 4500;
    tone.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(tone);

    // Vibrato (em cents) aplicado a todos os osciladores
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.2;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = this.vibratoCents;
    lfo.connect(lfoDepth);
    lfo.start();

    const partials = [{ ratio: 1, gain: 1 }, ...this.harmonics.map((gain, i) => ({ ratio: i + 2, gain }))];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const g = ctx.createGain();
      g.gain.value = p.gain;
      osc.connect(g).connect(this.master);
      lfoDepth.connect(osc.detune);
      osc.start();
      this.oscillators.push({ osc, ratio: p.ratio });
    }

    // Ruído de sopro
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    this.noiseFilter = ctx.createBiquadFilter();
    this.noiseFilter.type = 'bandpass';
    this.noiseFilter.Q.value = 1.2;
    this.noiseGain = ctx.createGain();
    this.noiseGain.gain.value = this.breath;
    noise.connect(this.noiseFilter).connect(this.noiseGain).connect(this.master);
    noise.start();
  }

  play(frequency: number) {
    this.init();
    const ctx = this.ctx!;
    if (ctx.state === 'suspended') void ctx.resume();
    const t = ctx.currentTime;

    for (const { osc, ratio } of this.oscillators) {
      if (this.playing) osc.frequency.setTargetAtTime(frequency * ratio, t, 0.012);
      else osc.frequency.setValueAtTime(frequency * ratio, t);
    }
    this.noiseFilter.frequency.setTargetAtTime(frequency * 2, t, 0.012);

    if (!this.playing) {
      // Ataque com um pequeno "chiff" de ar
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.volume, t, 0.025);
      this.noiseGain.gain.cancelScheduledValues(t);
      this.noiseGain.gain.setValueAtTime(0.25, t);
      this.noiseGain.gain.setTargetAtTime(this.breath, t + 0.02, 0.04);
      this.playing = true;
    }
  }

  stop() {
    if (!this.ctx || !this.playing) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(0, t, 0.05);
    this.playing = false;
  }
}
