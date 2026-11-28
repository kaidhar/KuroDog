// Dog chew sticks. The ids are the old KuroCat flavour ids, kept so saved settings still load:
// tuna = chicken jerky, chicken = lamb, salmon = peanut butter, bonito = sweet potato.
export type TreatFlavor = 'tuna' | 'chicken' | 'salmon' | 'bonito';

export type TreatPhase =
  | 'idle'
  | 'tracking'
  | 'approach'
  | 'licking'
  | 'impatient'
  | 'afterglow';

export interface TreatFlavorSpec {
  id: TreatFlavor;
  name: string;
  shortName: string;
  labelEn: string;
  icon: string;
  /** Warm matte ivory/cream upper-pouch tone */
  pouchBase: string;
  /** Natural muted gourmet packaging primary tone */
  tubePrimary: string;
  tubeDark: string;
  tubeLight: string;
  /** Refined brushed champagne-gold / accent trim */
  stripeColor: string;
  /** Natural appetizing meat-puree paste tones */
  pureeColor: string;
  pureeSpeck: string;
  pureeHighlight: string;
}

export interface TreatStatusSnapshot {
  active: boolean;
  phase: TreatPhase;
  /** Remaining puree amount from 1.0 (full) to 0.0 (empty). */
  amount: number;
  flavor: TreatFlavor;
  fedCount: number;
  autoDemo: boolean;
}

export const TREAT_FLAVORS: Record<TreatFlavor, TreatFlavorSpec> = {
  tuna: {
    id: 'tuna',
    name: '鸡肉干咬棒',
    shortName: '鸡肉干',
    labelEn: 'CHICKEN',
    icon: '🍗',
    pouchBase: '#f3e6cf',
    tubePrimary: '#b8743a',
    tubeDark: '#7d4a1f',
    tubeLight: '#dca36b',
    stripeColor: '#e8c38f',
    pureeColor: '#d9a86e',
    pureeSpeck: '#a7743f',
    pureeHighlight: '#f3dcb4',
  },
  chicken: {
    id: 'chicken',
    name: '羊肉咬棒',
    shortName: '羊肉',
    labelEn: 'LAMB',
    icon: '🦴',
    pouchBase: '#f2e4cc',
    tubePrimary: '#9c5f34',
    tubeDark: '#683c1d',
    tubeLight: '#c98d5f',
    stripeColor: '#d9b48a',
    pureeColor: '#c99466',
    pureeSpeck: '#8f5f36',
    pureeHighlight: '#efd6b2',
  },
  salmon: {
    id: 'salmon',
    name: '花生酱咬棒',
    shortName: '花生酱',
    labelEn: 'PEANUT',
    icon: '🥜',
    pouchBase: '#f4e8d2',
    tubePrimary: '#c08a4a',
    tubeDark: '#85592a',
    tubeLight: '#e2b77f',
    stripeColor: '#e5c79a',
    pureeColor: '#dcb07a',
    pureeSpeck: '#ad8048',
    pureeHighlight: '#f5e2c0',
  },
  bonito: {
    id: 'bonito',
    name: '红薯咬棒',
    shortName: '红薯',
    labelEn: 'SWEET POTATO',
    icon: '🍠',
    pouchBase: '#f3e3cf',
    tubePrimary: '#c9693a',
    tubeDark: '#8e421f',
    tubeLight: '#e89c6c',
    stripeColor: '#ecc29a',
    pureeColor: '#de9f6f',
    pureeSpeck: '#b26a3e',
    pureeHighlight: '#f6dcc0',
  },
};

export const TREAT_FLAVOR_LIST: readonly TreatFlavorSpec[] = [
  TREAT_FLAVORS.tuna,
  TREAT_FLAVORS.chicken,
  TREAT_FLAVORS.salmon,
  TREAT_FLAVORS.bonito,
];
