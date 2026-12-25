import { View } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';

import type { Badge } from '../lib/badges';
import { C, F } from './theme';

// Palette: mint, PR orange, ink, deep lime, near-black. Every badge mixes these differently.
const LIME = C.volt;
const ORANGE = C.pr;
const INK = '#082003';
const DEEP = '#2AA50F';

type Shape = 'circle' | 'hex' | 'shield' | 'oct' | 'burst' | 'diamond' | 'pent';
type Pattern = 'stripes' | 'hstripes' | 'chevrons' | 'dots' | 'rings' | 'rays' | 'checker' | 'waves' | 'grid' | 'triangles' | 'duorays';
type Design = { shape: Shape; pattern: Pattern; bg: string; fg: string; fg2?: string; plate: string; text: string; edge: string; op?: number };

const DESIGNS: Record<string, Design> = {
  'streak-7': { shape: 'hex', pattern: 'stripes', bg: LIME, fg: INK, plate: INK, text: LIME, edge: INK, op: 0.18 },
  'streak-14': { shape: 'shield', pattern: 'chevrons', bg: ORANGE, fg: INK, plate: INK, text: ORANGE, edge: INK, op: 0.25 },
  'streak-30': { shape: 'oct', pattern: 'rings', bg: INK, fg: LIME, plate: LIME, text: INK, edge: LIME, op: 0.55 },
  'streak-90': { shape: 'burst', pattern: 'rays', bg: LIME, fg: ORANGE, plate: INK, text: LIME, edge: INK, op: 0.75 },
  'streak-180': { shape: 'diamond', pattern: 'checker', bg: ORANGE, fg: INK, plate: INK, text: ORANGE, edge: INK, op: 0.2 },
  'streak-365': { shape: 'circle', pattern: 'waves', bg: INK, fg: LIME, fg2: ORANGE, plate: LIME, text: INK, edge: ORANGE, op: 0.9 },
  'reps-100': { shape: 'circle', pattern: 'dots', bg: LIME, fg: INK, plate: INK, text: LIME, edge: INK, op: 0.3 },
  'reps-1000': { shape: 'hex', pattern: 'grid', bg: INK, fg: LIME, plate: LIME, text: INK, edge: LIME, op: 0.4 },
  'reps-2500': { shape: 'pent', pattern: 'triangles', bg: DEEP, fg: LIME, plate: INK, text: LIME, edge: INK, op: 0.6 },
  'reps-5000': { shape: 'shield', pattern: 'hstripes', bg: LIME, fg: INK, plate: INK, text: LIME, edge: INK, op: 0.85 },
  'reps-10000': { shape: 'oct', pattern: 'rays', bg: ORANGE, fg: INK, plate: INK, text: ORANGE, edge: INK, op: 0.22 },
  'reps-25000': { shape: 'burst', pattern: 'rings', bg: INK, fg: ORANGE, plate: ORANGE, text: INK, edge: ORANGE, op: 0.7 },
  'reps-50000': { shape: 'diamond', pattern: 'chevrons', bg: LIME, fg: DEEP, plate: INK, text: LIME, edge: INK, op: 0.9 },
  'reps-100000': { shape: 'circle', pattern: 'duorays', bg: INK, fg: LIME, fg2: ORANGE, plate: LIME, text: INK, edge: LIME, op: 0.85 },
};

const poly = (n: number, r: number, rot = -90, rIn?: number) =>
  Array.from({ length: rIn ? n * 2 : n }, (_, i) => {
    const rr = rIn && i % 2 ? rIn : r;
    const a = ((rot + (360 / (rIn ? n * 2 : n)) * i) * Math.PI) / 180;
    return `${(50 + rr * Math.cos(a)).toFixed(2)},${(50 + rr * Math.sin(a)).toFixed(2)}`;
  }).join(' ');

const words = (b: Badge): [string, string] => {
  if (b.kind === 'reps') return [b.label, 'REPS'];
  const [n, unit] = b.label.split(' ');
  return [n, unit.toUpperCase()];
};

/** Point-in-polygon for the badge outlines (points as "x,y x,y ..."). */
function inPoly(pts: string, x: number, y: number) {
  const v = pts.split(' ').map((q) => q.split(',').map(Number));
  let inside = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
    const [xi, yi] = v[i], [xj, yj] = v[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inShape(shape: Shape, x: number, y: number) {
  switch (shape) {
    case 'circle': return (x - 50) ** 2 + (y - 50) ** 2 <= 47 ** 2;
    case 'hex': return inPoly(poly(6, 48), x, y);
    case 'oct': return inPoly(poly(8, 48, -67.5), x, y);
    case 'pent': return inPoly(poly(5, 50), x, y);
    case 'burst': return inPoly(poly(16, 49, -90, 42), x, y);
    case 'diamond': return Math.abs(x - 50) + Math.abs(y - 50) <= 48;
    case 'shield': return y >= 3 && y <= 97 && Math.abs(x - 50) <= (y < 47 ? 42 : 42 * Math.sqrt(Math.max(0, 1 - ((y - 47) / 50) ** 2)));
  }
}

/** Is this spot lit by the pattern? Returns 0 (background), 1 (fg) or 2 (fg2). */
function patternAt(p: Pattern, x: number, y: number): 0 | 1 | 2 {
  const m = (a: number, b: number) => ((a % b) + b) % b;
  const ang = (Math.atan2(y - 50, x - 50) * 180) / Math.PI + 360;
  switch (p) {
    case 'stripes': return m(x - y, 12) < 5 ? 1 : 0;
    case 'hstripes': return m(y - 2, 10) < 4 ? 1 : 0;
    case 'chevrons': return m(y + Math.abs(x - 50) * 0.25, 14) < 5 ? 1 : 0;
    case 'dots': return m(x, 10) < 5 && m(y, 10) < 5 ? 1 : 0;
    case 'rings': return m(Math.hypot(x - 50, y - 50) - 10, 9) < 4 ? 1 : 0;
    case 'rays': return m(ang + 7, 22.5) < 14 ? 1 : 0;
    case 'duorays': return m(ang + 7, 22.5) < 14 ? (m(Math.floor((ang + 7) / 22.5), 2) ? 2 : 1) : 0;
    case 'checker': return (Math.floor(x / 12.5) + Math.floor(y / 12.5)) % 2 === 0 ? 1 : 0;
    case 'waves': { const v = y + 3.5 * Math.sin((x / 12.5) * Math.PI); return m(v, 12) < 4 ? (m(Math.floor(v / 12), 2) ? 2 : 1) : 0; }
    case 'grid': return m(x, 12) < 3 || m(y, 12) < 3 ? 1 : 0;
    case 'triangles': return m(y, 15) / 13 > Math.abs(m(x + (m(Math.floor(y / 15), 2) ? 7.5 : 0), 15) - 7.5) / 7.5 ? 1 : 0;
  }
}

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

const GRID = 20;

/** The badge as a GRID x GRID sprite: shape, edge, pattern and a notched centre plate, one path per colour. */
function sprite(d: Design, c: { bg: string; fg: string; fg2?: string; plate: string; edge: string; op?: number }) {
  const u = 100 / GRID;
  const at = (gx: number, gy: number) => gx >= 0 && gy >= 0 && gx < GRID && gy < GRID && inShape(d.shape, (gx + 0.5) * u, (gy + 0.5) * u);
  const op = c.op ?? 0.4;
  const paths: Record<string, string> = {};
  for (let gy = 0; gy < GRID; gy++)
    for (let gx = 0; gx < GRID; gx++) {
      if (!at(gx, gy)) continue;
      const cx = (gx + 0.5) * u, cy = (gy + 0.5) * u;
      const edge = !at(gx - 1, gy) || !at(gx + 1, gy) || !at(gx, gy - 1) || !at(gx, gy + 1);
      // Centre plate: 8 x 8 cells with its corners cut, ringed by the edge colour.
      const px = gx - 6, py = gy - 6;
      const inPlate = px >= 0 && py >= 0 && px < 8 && py < 8 && !((px === 0 || px === 7) && (py === 0 || py === 7));
      const plateEdge = inPlate && (px === 0 || py === 0 || px === 7 || py === 7 || ((px === 1 || px === 6) && (py === 1 || py === 6)));
      let col: string;
      if (edge || plateEdge) col = c.edge;
      else if (inPlate) col = c.plate;
      else {
        const lit = patternAt(d.pattern, cx, cy);
        col = lit ? mix(c.bg, lit === 2 && c.fg2 ? c.fg2 : c.fg, op) : c.bg;
      }
      paths[col] = (paths[col] ?? '') + `M${gx} ${gy}h1v1h-1z`;
    }
  return paths;
}

/** Pixel-art badge in the app palette. Locked badges keep their shape and pattern, drawn in dim greys. */
export function BadgeIcon({ badge, earned, size = 64 }: { badge: Badge; earned: boolean; size?: number }) {
  const d = DESIGNS[badge.id];
  const lock = { bg: C.surface2, fg: '#2A3527', plate: '#0E150C', text: C.faint, edge: C.line };
  const c = earned ? d : { ...d, ...lock, fg2: undefined, op: 0.9 };
  const [big, small] = words(badge);
  const paths = sprite(d, c);
  return (
    <View style={{ width: size, height: size }} accessibilityLabel={`${badge.title} badge, ${earned ? 'earned' : 'locked'}`}>
      <Svg width={size} height={size} viewBox={`0 0 ${GRID} ${GRID}`} {...({ shapeRendering: "crispEdges" } as object)}>
        {Object.entries(paths).map(([col, dd]) => <Path key={col} d={dd} fill={col} />)}
        <SvgText x={10} y={big.length > 3 ? 11.1 : 11.7} fontSize={big.length > 3 ? 3.8 : 5} fontFamily={F.display} fill={c.text} textAnchor="middle">{big}</SvgText>
        <SvgText x={10} y={13.1} fontSize={1.25} fontFamily={F.pixel} fill={c.text} textAnchor="middle">{small}</SvgText>
      </Svg>
    </View>
  );
}
