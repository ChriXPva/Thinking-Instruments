export type InstrumentId = 'flauta-doce' | 'flauta-transversal' | 'violao' | 'guitarra' | 'teclado' | 'piano';

export interface InstrumentInfo {
  id: InstrumentId;
  name: string;
  description: string;
  /** false = aparece no menu como "em breve" */
  available: boolean;
}

/** Instrumentos mostrados no menu inicial, na ordem de exibição. */
export const INSTRUMENTS: InstrumentInfo[] = [
  {
    id: 'flauta-doce',
    name: 'Flauta doce',
    description: 'Oito orifícios em linha reta, tocados com uma fileira do teclado.',
    available: true,
  },
  {
    id: 'flauta-transversal',
    name: 'Flauta transversal',
    description: 'Chaves de metal tocadas de lado, com sopro na embocadura.',
    available: true,
  },
  {
    id: 'violao',
    name: 'Violão',
    description: 'Seis cordas de nylon: escolha os trastes e dedilhe as cordas.',
    available: false,
  },
  {
    id: 'guitarra',
    name: 'Guitarra',
    description: 'Seis cordas de aço com som elétrico e acordes.',
    available: false,
  },
  {
    id: 'teclado',
    name: 'Teclado',
    description: 'Teclas brancas e pretas com timbres eletrônicos.',
    available: false,
  },
  {
    id: 'piano',
    name: 'Piano',
    description: 'O teclado do computador vira as teclas do piano.',
    available: true,
  },
];
