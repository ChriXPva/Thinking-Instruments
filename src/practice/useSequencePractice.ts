import { useReducer } from 'react';
import type { StepStatus } from '../components/Staff';
import type { NoteResult } from '../instruments/types';

/** anotar: só registra os erros · interromper: pausa e pergunta o que fazer */
export type FeedbackMode = 'anotar' | 'interromper';

export type Phase =
  | 'idle' // nada acontecendo
  | 'editing' // montando a sequência
  | 'choosing' // perguntando o modo de correção
  | 'playing' // tocando e acompanhando
  | 'interrupted' // errou no modo "interromper"
  | 'finished' // chegou ao fim
  | 'confirmRecord' // pedindo confirmação para apagar a partitura antes de gravar
  | 'countdown' // contagem regressiva antes de gravar
  | 'recording'; // gravando o que o usuário toca na sequência

export interface Step {
  midi: number;
  status: StepStatus;
  /** Última nota tocada errada nesta posição */
  played?: NoteResult;
}

export interface PracticeError {
  index: number;
  expected: number;
  played: NoteResult;
}

export interface PracticeState {
  phase: Phase;
  sequence: number[];
  steps: Step[];
  index: number;
  feedback: FeedbackMode;
  errors: PracticeError[];
  /** Onde o usuário estava ao clicar em Gravar (para voltar se cancelar) */
  phaseBeforeRecord: Phase;
}

type Action =
  | { type: 'openEditor' }
  | { type: 'add'; midi: number }
  | { type: 'insert'; midi: number; index: number }
  | { type: 'removeAt'; index: number }
  | { type: 'undo' }
  | { type: 'clear' }
  | { type: 'setSequence'; midis: number[] }
  | { type: 'requestStart' }
  | { type: 'start'; feedback: FeedbackMode }
  | { type: 'note'; note: NoteResult }
  | { type: 'restart' }
  | { type: 'continue' }
  | { type: 'close' }
  | { type: 'requestRecord' }
  | { type: 'confirmRecord' }
  | { type: 'cancelRecord' }
  | { type: 'startRecording' }
  | { type: 'stopRecording' };

const freshSteps = (sequence: number[]): Step[] => sequence.map((midi) => ({ midi, status: 'pending' }));

const initial: PracticeState = {
  phase: 'idle',
  sequence: [],
  steps: [],
  index: 0,
  feedback: 'anotar',
  errors: [],
  phaseBeforeRecord: 'idle',
};

function reducer(state: PracticeState, action: Action): PracticeState {
  switch (action.type) {
    case 'openEditor':
      return { ...state, phase: 'editing' };
    case 'requestRecord':
      // Gravar substitui a partitura: se já houver notas, pede confirmação antes
      return {
        ...state,
        phaseBeforeRecord: state.phase,
        phase: state.sequence.length ? 'confirmRecord' : 'countdown',
      };
    case 'confirmRecord':
      return state.phase === 'confirmRecord' ? { ...state, sequence: [], phase: 'countdown' } : state;
    case 'cancelRecord':
      return state.phase === 'confirmRecord' ? { ...state, phase: state.phaseBeforeRecord } : state;
    case 'startRecording':
      return state.phase === 'countdown' ? { ...state, phase: 'recording' } : state;
    case 'stopRecording':
      // Depois de gravar, abre o editor para revisar / corrigir a sequência
      return state.phase === 'countdown' || state.phase === 'recording' ? { ...state, phase: 'editing' } : state;
    case 'add':
      return { ...state, sequence: [...state.sequence, action.midi] };
    case 'insert': {
      // Insere na posição pedida; as notas seguintes andam uma casa para frente
      const sequence = [...state.sequence];
      sequence.splice(Math.max(0, Math.min(action.index, sequence.length)), 0, action.midi);
      return { ...state, sequence };
    }
    case 'removeAt':
      return { ...state, sequence: state.sequence.filter((_, i) => i !== action.index) };
    case 'undo':
      return { ...state, sequence: state.sequence.slice(0, -1) };
    case 'clear':
      return { ...state, sequence: [] };
    case 'setSequence':
      return { ...state, sequence: action.midis };
    case 'requestStart':
      return state.sequence.length ? { ...state, phase: 'choosing' } : state;
    case 'start':
    case 'restart':
      return {
        ...state,
        feedback: action.type === 'start' ? action.feedback : state.feedback,
        phase: 'playing',
        steps: freshSteps(state.sequence),
        index: 0,
        errors: [],
      };
    case 'continue':
      return state.phase === 'interrupted' ? { ...state, phase: 'playing' } : state;
    case 'close':
      return { ...state, phase: 'idle' };

    case 'note': {
      // Gravando: cada nota que soou entra no fim da sequência. No modo irrestrito,
      // um dedilhado que não existe soa como a nota mais parecida — e é essa nota
      // que fica gravada. (No modo restrito ele não soa, então nem chega aqui.)
      if (state.phase === 'recording') {
        return { ...state, sequence: [...state.sequence, action.note.midi] };
      }
      if (state.phase !== 'playing') return state;
      const { note } = action;
      const expected = state.steps[state.index];
      const steps = [...state.steps];
      const hit = !note.approximate && note.midi === expected.midi;

      if (hit) {
        steps[state.index] = { ...expected, status: 'correct', played: undefined };
        const index = state.index + 1;
        return { ...state, steps, index, phase: index >= steps.length ? 'finished' : 'playing' };
      }

      steps[state.index] = { ...expected, status: 'wrong', played: note };
      const errors = [...state.errors, { index: state.index, expected: expected.midi, played: note }];

      if (state.feedback === 'interromper') {
        return { ...state, steps, errors, phase: 'interrupted' };
      }
      // Modo "anotar": registra o erro e segue para a próxima nota
      const index = state.index + 1;
      return { ...state, steps, errors, index, phase: index >= steps.length ? 'finished' : 'playing' };
    }
  }
}

export function useSequencePractice() {
  const [state, dispatch] = useReducer(reducer, initial);
  return { state, dispatch };
}

export type PracticeDispatch = ReturnType<typeof useSequencePractice>['dispatch'];
