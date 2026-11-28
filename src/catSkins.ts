export interface CatSpot {
  part: 'head' | 'body' | 'leftArm' | 'rightArm';
  x: number;
  y: number;
  rx: number;
  ry: number;
  rotation?: number;
  color: string;
  opacity?: number;
}

export type CatPattern = 'solid' | 'bicolor' | 'tuxedo' | 'tabby' | 'calico' | 'siamese';
export type CatFaceShape = 'round' | 'square' | 'wide' | 'fox' | 'oval';
export type CatEarShape = 'cat' | 'round' | 'tall' | 'small' | 'wide' | 'folded' | 'floppy' | 'tipped';
/** 'dog' adds a muzzle/snout, a dog nose and mouth, and drops cat-only cues (whiskers, purring). */
export type PetSpecies = 'cat' | 'dog';
/** Dog coat: 'short' (smooth, default) or 'fluffy' (long wavy locks on ears, chest ruff, cheeks, tail). */
export type PetCoat = 'short' | 'fluffy';
export type CatPupilShape = 'oval' | 'round' | 'slit' | 'dot' | 'star';
export type CatNoseShape = 'cat' | 'round' | 'wide' | 'small' | 'none';
export type CatMouthShape = 'w' | 'smile' | 'flat' | 'open' | 'blep' | 'none';
export type CatEyebrowStyle = 'none' | 'soft' | 'thick' | 'angry' | 'worried';

export interface CatContourResolved {
  faceShape: CatFaceShape;
  headWidth: number;
  jawSquareness: number;
  earShape: CatEarShape;
  earScale: number;
  earSpacing: number;
  earTilt: number;
  eyeSquint: number;
  eyeScale: number;
  eyeAspect: number;
  eyeSpacing: number;
  eyeOffsetY: number;
  eyeTilt: number;
  pupilShape: CatPupilShape;
  pupilScale: number;
  noseShape: CatNoseShape;
  noseScale: number;
  noseOffsetY: number;
  mouthShape: CatMouthShape;
  mouthScale: number;
  mouthOffsetY: number;
  whiskerLength: number;
  eyebrowStyle: CatEyebrowStyle;
  blushAlways: boolean;
  blushScale: number;
  bodyChubbiness: number;
  muzzleScale: number;
  muzzleLength: number;
}

export interface CatSkinConfig {
  id: string;
  name: string;
  emoji?: string;
  builtin?: boolean;
  /** Defaults to 'cat'. 'dog' turns on the muzzle and dog face in both renderers. */
  species?: PetSpecies;

  furColor: string;
  furSecondaryColor?: string;
  outlineColor?: string;
  legLineColor?: string;

  pattern?: CatPattern;
  maskColor?: string;
  foreheadBridgeColor?: string;
  flankColor?: string;
  bellyBibColor?: string;
  stripeColor?: string;
  calicoPatchColor?: string;

  earOuterColor?: string;
  earTipColor?: string;
  earInnerColor?: string;
  earTuftColor?: string;

  tailColor?: string;
  tailTipColor?: string;
  tailFluffy?: boolean;
  tailStripes?: boolean;
  /** Tail curls up and over the back (Indie / Spitz style) instead of the cat S-hook. */
  tailCurl?: boolean;

  /** Dog muzzle / snout fill colour (only used when species is 'dog'). */
  muzzleColor?: string;
  /** Dog coat length. 'fluffy' adds feathered ears, a chest ruff, cheek fluff and a plume tail. */
  coat?: PetCoat;

  eyeColorTop: string;
  eyeColorBottom?: string;
  pupilColor?: string;
  eyeCatchlight?: boolean;
  eyeRimColor?: string;
  squintColor?: string;
  squintGlowColor?: string;
  noseColor?: string;
  mouthColor?: string;
  blushColor?: string;
  whiskerColor?: string;

  armColor?: string;
  pawColor?: string;
  pawOutlineColor?: string;
  armCreaseColor?: string;

  accentColor?: string;
  accentSideColor?: string;

  // Optional contour & full facial sculpting overrides (v5.1.3+)
  faceShape?: CatFaceShape;
  headWidth?: number;
  jawSquareness?: number;
  earShape?: CatEarShape;
  earScale?: number;
  earSpacing?: number;
  earTilt?: number;
  eyeSquint?: number;
  eyeScale?: number;
  eyeAspect?: number;
  eyeSpacing?: number;
  eyeOffsetY?: number;
  eyeTilt?: number;
  pupilShape?: CatPupilShape;
  pupilScale?: number;
  rightEyeColorTop?: string;
  rightEyeColorBottom?: string;
  noseShape?: CatNoseShape;
  noseScale?: number;
  noseOffsetY?: number;
  mouthShape?: CatMouthShape;
  mouthScale?: number;
  mouthOffsetY?: number;
  whiskerLength?: number;
  eyebrowStyle?: CatEyebrowStyle;
  eyebrowColor?: string;
  blushAlways?: boolean;
  blushScale?: number;
  bodyChubbiness?: number;
  /** Dog muzzle size multiplier (0.70..1.40, default 1.0). */
  muzzleScale?: number;
  /** Dog snout length (0.70 short & broad .. 1.50 long & slim, default 1.0). */
  muzzleLength?: number;

  spots?: CatSpot[];
}

export interface ResolvedSkin {
  id: string;
  name: string;
  species: PetSpecies;
  isDarkBase: boolean;
  furColor: string;
  furSecondaryColor: string;
  outlineColor: string | null;
  legLineColor: string;
  pattern: CatPattern;
  maskColor: string | null;
  foreheadBridgeColor: string | null;
  flankColor: string | null;
  bellyBibColor: string | null;
  stripeColor: string | null;
  calicoPatchColor: string | null;
  earOuterColor: string;
  earTipColor: string | null;
  earInnerColor: string | null;
  earTuftColor: string | null;
  tailColor: string;
  tailTipColor: string;
  tailFluffy: boolean;
  tailStripes: boolean;
  tailCurl: boolean;
  muzzleColor: string | null;
  coat: PetCoat;
  eyeColorTop: string;
  eyeColorBottom: string;
  rightEyeColorTop: string;
  rightEyeColorBottom: string;
  pupilColor: string;
  eyeCatchlight: boolean;
  eyeRimColor: string | null;
  squintColor: string;
  squintGlowColor: string | null;
  noseColor: string | null;
  mouthColor: string | null;
  blushColor: string | null;
  whiskerColor: string;
  eyebrowColor: string;
  armColor: string;
  pawColor: string;
  pawOutlineColor: string | null;
  armCreaseColor: string | null;
  accentColor: string;
  accentSideColor: string;
  contour: CatContourResolved;
  spots: CatSpot[];
}

function clampNum(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function resolveSpecies(raw?: Partial<CatSkinConfig> | null): PetSpecies {
  return String(raw?.species || '').toLowerCase() === 'dog' ? 'dog' : 'cat';
}

export function resolveCatContour(raw?: Partial<CatSkinConfig> | null): CatContourResolved {
  // Dogs get dog-shaped defaults (floppy ears, round pupils, button nose, no whiskers) so a bare
  // `species: 'dog'` already reads as a dog; every field can still be overridden explicitly.
  const isDog = resolveSpecies(raw) === 'dog';
  const fsRaw = (raw?.faceShape || 'round').toLowerCase();
  const faceShape: CatFaceShape =
    fsRaw === 'square' || fsRaw === 'wide' || fsRaw === 'fox' || fsRaw === 'oval'
      ? fsRaw
      : 'round';

  const esRaw = (raw?.earShape || (isDog ? 'floppy' : 'cat')).toLowerCase();
  const earShape: CatEarShape =
    esRaw === 'round' ||
    esRaw === 'tall' ||
    esRaw === 'small' ||
    esRaw === 'wide' ||
    esRaw === 'folded' ||
    esRaw === 'floppy' ||
    esRaw === 'tipped'
      ? esRaw
      : 'cat';

  const psRaw = (raw?.pupilShape || (isDog ? 'round' : 'oval')).toLowerCase();
  const pupilShape: CatPupilShape =
    psRaw === 'round' || psRaw === 'slit' || psRaw === 'dot' || psRaw === 'star'
      ? psRaw
      : 'oval';

  const nsRaw = (raw?.noseShape || (isDog ? 'round' : 'cat')).toLowerCase();
  const noseShape: CatNoseShape =
    nsRaw === 'round' || nsRaw === 'wide' || nsRaw === 'small' || nsRaw === 'none'
      ? nsRaw
      : 'cat';

  const msRaw = (raw?.mouthShape || (isDog ? 'smile' : 'w')).toLowerCase();
  const mouthShape: CatMouthShape =
    msRaw === 'smile' || msRaw === 'flat' || msRaw === 'open' || msRaw === 'blep' || msRaw === 'none'
      ? msRaw
      : 'w';

  const ebRaw = (raw?.eyebrowStyle || 'none').toLowerCase();
  const eyebrowStyle: CatEyebrowStyle =
    ebRaw === 'soft' || ebRaw === 'thick' || ebRaw === 'angry' || ebRaw === 'worried'
      ? ebRaw
      : 'none';

  const numOr = (val: number | undefined, lo: number, hi: number, fallback: number): number =>
    typeof val === 'number' && Number.isFinite(val) ? clampNum(val, lo, hi) : fallback;

  const defaultHeadWidth =
    faceShape === 'square'
      ? 1.14
      : faceShape === 'wide'
        ? 1.12
        : faceShape === 'fox'
          ? 0.98
          : faceShape === 'oval'
            ? 0.93
            : 1.0;

  const defaultJawSquareness =
    faceShape === 'square' ? 0.88 : faceShape === 'wide' ? 0.36 : 0.0;

  return {
    faceShape,
    headWidth: numOr(raw?.headWidth, 0.78, 1.32, defaultHeadWidth),
    jawSquareness: numOr(raw?.jawSquareness, 0.0, 1.0, defaultJawSquareness),
    earShape,
    earScale: numOr(raw?.earScale, 0.55, 1.55, 1.0),
    earSpacing: numOr(raw?.earSpacing, 0.70, 1.35, 1.0),
    earTilt: numOr(raw?.earTilt, -0.45, 0.65, 0.0),
    eyeSquint: numOr(raw?.eyeSquint, 0.0, 0.75, 0.0),
    eyeScale: numOr(raw?.eyeScale, 0.55, 1.45, 1.0),
    eyeAspect: numOr(raw?.eyeAspect, 0.60, 1.40, 1.0),
    eyeSpacing: numOr(raw?.eyeSpacing, 0.72, 1.35, 1.0),
    eyeOffsetY: numOr(raw?.eyeOffsetY, -1.0, 1.0, 0.0),
    eyeTilt: numOr(raw?.eyeTilt, -0.50, 0.50, 0.0),
    pupilShape,
    pupilScale: numOr(raw?.pupilScale, 0.40, 1.45, 1.0),
    noseShape,
    noseScale: numOr(raw?.noseScale, 0.50, 1.80, 1.0),
    noseOffsetY: numOr(raw?.noseOffsetY, -1.0, 1.0, 0.0),
    mouthShape,
    mouthScale: numOr(raw?.mouthScale, 0.55, 1.70, 1.0),
    mouthOffsetY: numOr(raw?.mouthOffsetY, -1.0, 1.0, 0.0),
    whiskerLength: numOr(raw?.whiskerLength, 0.0, 1.60, isDog ? 0.0 : 1.0),
    eyebrowStyle,
    blushAlways: Boolean(raw?.blushAlways),
    blushScale: numOr(raw?.blushScale, 0.50, 1.60, 1.0),
    bodyChubbiness: numOr(raw?.bodyChubbiness, 0.80, 1.25, 1.0),
    muzzleScale: numOr(raw?.muzzleScale, 0.70, 1.40, 1.0),
    muzzleLength: numOr(raw?.muzzleLength, 0.70, 1.50, 1.0),
  };
}

function parseHexLuminance(hex: string): number {
  const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return 0.5;
  let h = m[1];
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export function isLightColor(hex: string): boolean {
  return parseHexLuminance(hex) > 0.48;
}

/** Mixes a #rgb/#rrggbb colour toward white (amt > 0) or black (amt < 0). */
export function shadeHex(hex: string, amt: number): string {
  const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return hex;
  let h = m[1];
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const t = amt >= 0 ? 255 : 0;
  const k = Math.min(1, Math.abs(amt));
  const ch = (i: number) => {
    const v = parseInt(h.slice(i, i + 2), 16);
    return Math.round(v + (t - v) * k)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${ch(0)}${ch(2)}${ch(4)}`;
}

export function resolveCustomSkin(raw: CatSkinConfig): ResolvedSkin {
  const species = resolveSpecies(raw);
  const isDog = species === 'dog';
  const fur = raw.furColor || '#f2a452';
  const darkBase = !isLightColor(fur);
  const pattern: CatPattern = raw.pattern || 'solid';
  const defaultOutline = darkBase ? null : '#524840';
  const outlineColor = raw.outlineColor !== undefined ? (raw.outlineColor || null) : defaultOutline;
  const pawColor = raw.pawColor || (pattern === 'tuxedo' ? '#faf9f5' : fur);
  const armColor = raw.armColor || fur;
  const pawIsLight = isLightColor(pawColor);

  return {
    id: raw.id,
    name: raw.name || raw.id,
    species,
    isDarkBase: darkBase,
    furColor: fur,
    furSecondaryColor: raw.furSecondaryColor || fur,
    outlineColor,
    legLineColor:
      raw.legLineColor || (darkBase ? 'rgba(214, 218, 224, 0.62)' : 'rgba(82, 72, 64, 0.62)'),
    pattern,
    maskColor: raw.maskColor || (pattern === 'siamese' ? '#4a382c' : pattern === 'bicolor' ? '#9e8e7f' : null),
    foreheadBridgeColor: raw.foreheadBridgeColor || null,
    flankColor: raw.flankColor || null,
    bellyBibColor:
      raw.bellyBibColor || (pattern === 'tuxedo' ? '#faf9f5' : null),
    stripeColor:
      raw.stripeColor || (pattern === 'tabby' ? '#9e5318' : null),
    calicoPatchColor:
      raw.calicoPatchColor || (pattern === 'calico' ? '#3a3533' : null),
    earOuterColor: raw.earOuterColor || raw.maskColor || fur,
    earTipColor: raw.earTipColor || null,
    earInnerColor: raw.earInnerColor || (darkBase || isDog ? null : '#efc4c8'),
    earTuftColor: raw.earTuftColor || null,
    tailColor: raw.tailColor || raw.earOuterColor || raw.maskColor || fur,
    tailTipColor: raw.tailTipColor || raw.earTipColor || raw.tailColor || fur,
    tailFluffy: Boolean(raw.tailFluffy),
    tailStripes: Boolean(raw.tailStripes || pattern === 'tabby'),
    tailCurl: Boolean(raw.tailCurl),
    coat: isDog && String(raw.coat || '').toLowerCase() === 'fluffy' ? 'fluffy' : 'short',
    muzzleColor: isDog
      ? raw.muzzleColor || raw.bellyBibColor || (fur.startsWith('#') ? shadeHex(fur, darkBase ? 0.22 : 0.42) : fur)
      : null,
    eyeColorTop: raw.eyeColorTop || '#5a94d6',
    eyeColorBottom: raw.eyeColorBottom || raw.eyeColorTop || '#a3d2f2',
    rightEyeColorTop: raw.rightEyeColorTop || raw.eyeColorTop || '#5a94d6',
    rightEyeColorBottom:
      raw.rightEyeColorBottom ||
      raw.rightEyeColorTop ||
      raw.eyeColorBottom ||
      raw.eyeColorTop ||
      '#a3d2f2',
    pupilColor: raw.pupilColor || '#10141e',
    eyeCatchlight: raw.eyeCatchlight ?? !darkBase,
    eyeRimColor: raw.eyeRimColor || (darkBase ? null : 'rgba(42, 46, 58, 0.78)'),
    squintColor: raw.squintColor || (darkBase ? raw.eyeColorTop || '#d4f044' : '#2c2928'),
    squintGlowColor: raw.squintGlowColor || null,
    noseColor:
      raw.noseColor !== undefined
        ? (raw.noseColor || null)
        : isDog
          ? '#2a2220'
          : darkBase
            ? null
            : '#ee8e9e',
    mouthColor: raw.mouthColor || (darkBase ? null : 'rgba(72, 68, 76, 0.78)'),
    blushColor: raw.blushColor || (darkBase ? null : '#f492a6'),
    whiskerColor:
      raw.whiskerColor || (darkBase ? 'rgba(210, 214, 220, 0.56)' : 'rgba(84, 76, 70, 0.56)'),
    eyebrowColor: raw.eyebrowColor || (darkBase ? '#e8e2d4' : outlineColor || '#4a3d35'),
    armColor,
    pawColor,
    pawOutlineColor:
      raw.pawOutlineColor !== undefined
        ? (raw.pawOutlineColor || null)
        : (pawIsLight ? outlineColor || '#524840' : null),
    armCreaseColor:
      raw.armCreaseColor !== undefined
        ? (raw.armCreaseColor || null)
        : (!pawIsLight ? 'rgba(216, 218, 222, 0.62)' : null),
    accentColor: raw.accentColor || '#d2f244',
    accentSideColor: raw.accentSideColor || '#8cb014',
    contour: resolveCatContour(raw),
    spots: Array.isArray(raw.spots) ? raw.spots : [],
  };
}

/** Id of the pet shown on first run and whenever a saved pet id no longer exists. */
export const DEFAULT_PET_ID = 'golden-retriever';

// KuroDog built-ins. Both are drawn by the same procedural 2D / 3D renderers as the original
// KuroCat skins; `species: 'dog'` switches on the muzzle, dog nose/mouth and dog tail behaviour.
export const DEFAULT_BUILTIN_CATS: CatSkinConfig[] = [
  {
    // Fluffy light-golden puppy: feathered drop ears, cream chest ruff, white muzzle, plume tail
    id: 'golden-retriever',
    name: 'Golden Retriever',
    emoji: '🐕',
    builtin: true,
    species: 'dog',
    coat: 'fluffy',
    furColor: '#e3b46e',
    furSecondaryColor: '#d9a660',
    outlineColor: '#8a5e2c',
    legLineColor: 'rgba(138, 94, 44, 0.45)',
    pattern: 'solid',
    bellyBibColor: '#f5e2bb',
    muzzleColor: '#fcf4e4',
    earOuterColor: '#d9a457',
    earTipColor: '#c98f45',
    tailColor: '#e0ad66',
    tailTipColor: '#f1d39d',
    tailFluffy: true,
    eyeColorTop: '#3a1c0a',
    eyeColorBottom: '#9a561c',
    pupilColor: '#120804',
    eyeCatchlight: true,
    eyeRimColor: 'rgba(40, 22, 10, 0.92)',
    squintColor: '#4a2c14',
    noseColor: '#1c1412',
    mouthColor: 'rgba(70, 36, 22, 0.92)',
    blushColor: '#f2a28c',
    eyebrowColor: '#c08a45',
    armColor: '#e3b46e',
    pawColor: '#ecc485',
    pawOutlineColor: '#8a5e2c',
    earShape: 'floppy',
    earScale: 1.2,
    eyeScale: 0.72,
    eyeAspect: 1.02,
    eyeSpacing: 1.2,
    eyeOffsetY: 0.05,
    pupilShape: 'round',
    pupilScale: 1.25,
    noseShape: 'wide',
    noseScale: 1.8,
    muzzleScale: 1.3,
    muzzleLength: 0.8,
    mouthShape: 'open',
    mouthScale: 1.35,
    whiskerLength: 0,
    eyebrowStyle: 'soft',
    headWidth: 1.06,
    bodyChubbiness: 1.02,
    accentColor: '#ffc65c',
    accentSideColor: '#c88a36',
  },
  {
    // Indian street dog: short fawn coat, white blaze and socks, dark muzzle mask, folded ears
    id: 'indie',
    name: 'Indie',
    emoji: '🐶',
    builtin: true,
    species: 'dog',
    coat: 'short',
    furColor: '#c9935c',
    furSecondaryColor: '#bb8550',
    outlineColor: '#6a4426',
    legLineColor: 'rgba(106, 68, 38, 0.45)',
    pattern: 'solid',
    bellyBibColor: '#fbf7f0',
    muzzleColor: '#4f3b33',
    earOuterColor: '#c48a52',
    earTipColor: '#b27a44',
    earInnerColor: '#e9a3a3',
    tailColor: '#c48e58',
    tailTipColor: '#fbf7f0',
    tailCurl: true,
    eyeColorTop: '#3a1a08',
    eyeColorBottom: '#a4581e',
    pupilColor: '#100804',
    eyeCatchlight: true,
    eyeRimColor: 'rgba(36, 20, 10, 0.92)',
    squintColor: '#3e2612',
    noseColor: '#1a1414',
    mouthColor: 'rgba(40, 26, 22, 0.92)',
    blushColor: '#f0a088',
    eyebrowColor: '#3a2416',
    armColor: '#c9935c',
    pawColor: '#fbf7f0',
    pawOutlineColor: '#6a4426',
    earShape: 'tipped',
    earScale: 1.05,
    earTilt: 0.36,
    earSpacing: 1.08,
    eyeScale: 0.76,
    eyeAspect: 0.88,
    eyeSpacing: 1.14,
    eyeOffsetY: 0.0,
    pupilShape: 'round',
    pupilScale: 1.15,
    noseShape: 'round',
    noseScale: 1.25,
    muzzleScale: 1.08,
    muzzleLength: 1.5,
    mouthShape: 'smile',
    whiskerLength: 0,
    eyebrowStyle: 'worried',
    headWidth: 0.9,
    bodyChubbiness: 0.84,
    accentColor: '#ff9f43',
    accentSideColor: '#c46a1c',
  },
];
