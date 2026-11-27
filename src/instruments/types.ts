import type { ComponentType } from 'react';
import type { InstrumentId } from './catalog';

/** Estado de um orifício/chave: aberto, fechado pelo dedo ou meio fechado (polegar da flauta doce). */
export type HoleState = 'open' | 'closed' | 'half';

export interface Hole {
  /** Índice do orifício/chave no padrão de dedilhado */
  id: number;
  /** Nome curto exibido (ex.: "1", "E1", "Mi♭") */
  name: string;
  /** KeyboardEvent.code — independe do layout (ABNT2, US...) */
  code: string;
  /** Letra mostrada na tela */
  keyLabel: string;
  /** Posição horizontal no desenho SVG */
  x: number;
  /** Raio do orifício no desenho */
  r: number;
  /** Fica na parte de trás do instrumento (polegar) */
  back?: boolean;
}

export interface Fingering {
  midi: number;
  /**
   * Um caractere por orifício/chave, na ordem dos ids:
   * '1' fechado · '0' aberto · 'h' meio fechado (Shift) · 'x' tanto faz (opcional)
   */
  pattern: string;
  /** Exige soprar mais forte (Shift) — flauta transversal */
  overblow?: boolean;
}

export interface NoteResult {
  midi: number;
  /** true quando o dedilhado não é padrão e a nota foi estimada */
  approximate: boolean;
}

export interface InstrumentViewProps {
  holes: Hole[];
  states: HoleState[];
  blowing: boolean;
  /** Dedilhado sugerido, desenhado como contorno tracejado */
  hint?: string;
  onHoleDown: (id: number) => void;
  onHoleUp: () => void;
}

/** Tudo o que a página genérica precisa saber sobre um instrumento de sopro. */
export interface WindInstrument {
  id: InstrumentId;
  name: string;
  subtitle: string;
  holes: Hole[];
  /** Ordem dos orifícios da esquerda para a direita no desenho */
  drawingOrder: number[];
  /** Orifício que fica meio aberto quando o Shift está apertado (flauta doce) */
  shiftHalfHole?: number;
  /** O que o Shift faz, para a ajuda: [teclas, descrição] */
  shiftHelp: (holes: Hole[]) => [string, string];
  /** Grupos de teclas explicados na ajuda */
  helpGroups: { ids: number[]; text: string }[];
  /** Todas as notas tocáveis sem aproximação */
  playable: Fingering[];
  resolve: (states: HoleState[], shift: boolean) => NoteResult;
  /** Semitons entre a nota escrita na partitura e a que soa (flauta doce soprano: -12) */
  staffTranspose: number;
  /** Sequência pronta do botão "Exemplo" */
  example: number[];
  View: ComponentType<InstrumentViewProps>;
  synth?: { breath?: number; vibratoCents?: number; harmonics?: number[] };
}

/** Converte um padrão de dedilhado na lista de teclas a apertar. */
export function fingeringKeys(f: Fingering, holes: Hole[]): string[] {
  const keys: string[] = f.overblow ? ['Shift'] : [];
  f.pattern.split('').forEach((c, i) => {
    if (c === '1') keys.push(holes[i].keyLabel);
    if (c === 'h') keys.push(`Shift+${holes[i].keyLabel}`);
    if (c === 'x') keys.push(`(${holes[i].keyLabel})`);
  });
  return keys;
}

/** O padrão do dedilhado aceita este estado de orifício? */
export function patternMatches(pattern: string, states: HoleState[]): boolean {
  return states.every((s, i) => {
    const c = pattern[i];
    if (c === 'x') return true;
    if (c === 'h') return s === 'half';
    return c === (s === 'open' ? '0' : '1');
  });
}

/** Quantos orifícios diferem do padrão (ignorando os opcionais). */
export function patternDistance(pattern: string, states: HoleState[]): number {
  let d = 0;
  states.forEach((s, i) => {
    const c = pattern[i];
    if (c === 'x') return;
    const want = c === 'h' ? 'half' : c === '1' ? 'closed' : 'open';
    if (want !== s) d++;
  });
  return d;
}
