import type { ComponentType } from 'react';
import type { InstrumentId } from './catalog';

/**
 * Estado de um orifício/chave: aberto, fechado pelo dedo, meio fechado
 * (polegar da flauta doce, ou só o furo MAIOR de um orifício duplo) ou, num
 * orifício duplo, só o furo MENOR tapado — que não faz parte de nenhum
 * dedilhado padrão.
 */
export type HoleState = 'open' | 'closed' | 'half' | 'small';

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

/**
 * Orifício duplo (furos 6 e 7 da flauta doce): um furo maior e um menor lado a
 * lado, cada um com a sua tecla. Estados: os dois tapados = 'closed', só o maior
 * = 'half' (o meio furo de verdade, sobe um semitom), só o menor = 'small'
 * (não é dedilhado padrão), nenhum = 'open'.
 */
export interface DoubleHole extends Hole {
  /** Raio do orifício menor, ao lado do maior */
  r2: number;
  /** Posição horizontal do orifício menor */
  x2: number;
  /** Tecla do orifício menor (KeyboardEvent.code) */
  code2: string;
  /** Letra da tecla do orifício menor */
  keyLabel2: string;
}

export function isDoubleHole(h: Hole): h is DoubleHole {
  return 'code2' in h;
}

/** id da "tecla do furo menor" de um orifício duplo, nas listas de teclas */
export const SECOND_HOLE_ID = (holeId: number) => 100 + holeId;

/**
 * Todas as teclas de um instrumento como uma lista simples: um item por tecla.
 * Orifícios duplos viram dois itens (o furo menor com id 100 + id do orifício).
 * É o que a configuração de teclas e o teclado na tela usam.
 */
export function keySlots(holes: Hole[]): Hole[] {
  return holes.flatMap((h) =>
    isDoubleHole(h)
      ? [
          { id: h.id, name: h.name, code: h.code, keyLabel: h.keyLabel, x: h.x, r: h.r },
          {
            id: SECOND_HOLE_ID(h.id),
            name: `${h.name} (furo menor)`,
            code: h.code2,
            keyLabel: h.keyLabel2,
            x: h.x2,
            r: h.r2,
          },
        ]
      : [h],
  );
}

/** Ordem das teclas (ids da lista de keySlots) a partir da ordem dos orifícios. */
export function slotOrder(holes: Hole[], order: number[]): number[] {
  return order.flatMap((id) => (isDoubleHole(holes[id]) ? [id, SECOND_HOLE_ID(id)] : [id]));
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
  /** ids das teclas apertadas (ver keySlots) — mostra qual furo de um orifício duplo está tapado */
  down: Set<number>;
  /** Recebe o id da tecla (ver keySlots) */
  onHoleDown: (id: number) => void;
  onHoleUp: () => void;
}

/** Um sistema de dedilhado (ex.: barroco ou germânico na flauta doce). */
export interface FingeringSystem {
  id: string;
  name: string;
  /** Explicação curta mostrada junto da escolha */
  description: string;
  playable: Fingering[];
  resolve: (states: HoleState[], shift: boolean) => NoteResult;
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
  /**
   * Sistemas de dedilhado que o usuário pode escolher. Quando existe, o
   * escolhido substitui `playable` e `resolve` (que valem como padrão).
   */
  systems?: FingeringSystem[];
}

/** Guitarra elétrica / violão: mesmo braço e mesmas teclas, corpo e som diferentes. */
export interface StringInstrument {
  id: InstrumentId;
  name: string;
  subtitle: string;
  /** Desenho do corpo */
  body: 'eletrica' | 'violao';
  /** Timbre das cordas */
  tone: 'eletrica' | 'nylon';
  /** Tem amplificador (limpo/distorcido)? */
  amp: boolean;
}

/** Piano / teclado eletrônico: mesmas teclas, timbres e extensão diferentes. */
export interface KeyInstrument {
  id: InstrumentId;
  name: string;
  subtitle: string;
  /** piano = som de piano acústico · teclado = vários timbres e painel com visor */
  kind: 'piano' | 'teclado';
  /** Limites das setas ← → (0 = janela começando no Dó3) */
  minOctave: number;
  maxOctave: number;
}

/**
 * Converte um padrão de dedilhado na lista de teclas a apertar.
 * `order` = ordem dos orifícios da esquerda para a direita no desenho
 * (drawingOrder), para as letras aparecerem na mesma ordem do desenho.
 */
export function fingeringKeys(f: Fingering, holes: Hole[], order?: number[]): string[] {
  const keys: string[] = f.overblow ? ['Shift'] : [];
  const ids = order ?? holes.map((h) => h.id);
  ids.forEach((i) => {
    const c = f.pattern[i];
    const h = holes[i];
    if (isDoubleHole(h)) {
      // Orifício duplo: '1' = os dois furos; 'h' = só o furo maior
      if (c === '1') keys.push(h.keyLabel, h.keyLabel2);
      if (c === 'h') keys.push(h.keyLabel);
      if (c === 'x') keys.push(`(${h.keyLabel} ${h.keyLabel2})`);
      return;
    }
    if (c === '1') keys.push(h.keyLabel);
    if (c === 'h') keys.push(`Shift+${h.keyLabel}`);
    if (c === 'x') keys.push(`(${h.keyLabel})`);
  });
  return keys;
}

/** O padrão do dedilhado aceita este estado de orifício? */
export function patternMatches(pattern: string, states: HoleState[]): boolean {
  return states.every((s, i) => {
    const c = pattern[i];
    if (c === 'x') return true;
    if (c === 'h') return s === 'half';
    if (c === '1') return s === 'closed';
    return s === 'open';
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
