/**
 * Rep visual system: "Pixel".
 * A retro handheld feel: near-black screen with a faint pixel grid, solid panels with
 * cut (stepped) corners and a chunky bottom bevel, zero rounded corners, pixel icons.
 * Every green is the lime #3DF115 hue at a different brightness. Orange stays for PRs.
 * Jersey 15 (pixel athletic-jersey numerals) for headings and numbers, Silkscreen for small HUD labels, Inter for body text.
 */
export const C = {
  bg: '#040704',
  surface: '#0A1109',
  card: '#111A0F',
  surface2: '#152112',
  line: '#1A2D16',
  text: '#EEF6EC',
  muted: '#8A9787',
  faint: '#56634F',
  volt: '#3DF115',
  voltInk: '#082202',
  voltDeep: '#163B0E',
  voltShade: '#268A0F',
  glow: '#2CC00C',
  frost: '#152112',
  frostLine: '#1D3B16',
  bevel: 'rgba(0,0,0,0.38)',
  pr: '#FF7A45',
  danger: '#FF5A5A',
};

export const F = {
  display: 'Jersey15_400Regular',
  displayMed: 'Jersey15_400Regular',
  pixel: 'Silkscreen_400Regular',
  pixelBold: 'Silkscreen_700Bold',
  body: 'Inter_400Regular',
  bodyMed: 'Inter_500Medium',
  bodyBold: 'Inter_600SemiBold',
};

/** No rounded corners anywhere: pixel corners come from `notch()` instead. */
export const R = { sm: 0, md: 0, lg: 0, xl: 0, pill: 0 };
export const S = (n: number) => n * 4;
/** The pixel unit used for cut corners and bevels. */
export const PX = 3;

/**
 * Cut corners without an outline: four hard shadows in the panel's own colour push each
 * edge out by one pixel unit, leaving the corners notched, like a sprite.
 * `bevel` adds a darker strip along the bottom edge for a chunky pressed-in-plastic feel.
 */
export function notch(color: string, { px = PX, bevel = 0, bevelColor = C.bevel }: { px?: number; bevel?: number; bevelColor?: string } = {}) {
  const ring = `0 -${px}px 0 0 ${color}, 0 ${px}px 0 0 ${color}, -${px}px 0 0 0 ${color}, ${px}px 0 0 0 ${color}`;
  return { boxShadow: bevel ? `inset 0 -${bevel}px 0 0 ${bevelColor}, ${ring}` : ring } as object;
}
