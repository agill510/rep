import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { View, type StyleProp, type TextStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/**
 * Pixel-art icon set. Each icon is a small bitmap ('#' = lit pixel) turned into one crisp SVG path.
 * Outline and filled Ionicons names share a sprite, so call sites keep working unchanged.
 * Anything not drawn here falls back to the matching Ionicon.
 */
const SPRITES: Record<string, string[]> = {
  add: ['...##...', '...##...', '...##...', '########', '########', '...##...', '...##...', '...##...'],
  remove: ['........', '........', '........', '########', '########', '........', '........', '........'],
  checkmark: ['........', '.......#', '......##', '#....##.', '##..##..', '.####...', '..##....', '........'],
  close: ['##....##', '###..###', '.######.', '..####..', '..####..', '.######.', '###..###', '##....##'],
  'chevron-forward': ['..##....', '...##...', '....##..', '.....##.', '.....##.', '....##..', '...##...', '..##....'],
  'chevron-back': ['....##..', '...##...', '..##....', '.##.....', '.##.....', '..##....', '...##...', '....##..'],
  'chevron-down': ['........', '........', '##....##', '.##..##.', '..####..', '...##...', '........', '........'],
  'arrow-up': ['...##...', '..####..', '.######.', '##.##.##', '...##...', '...##...', '...##...', '...##...'],
  flame: ['....#.....', '....##....', '...###....', '...####...', '..#####.#.', '..########', '.#########', '.####.####', '.###...###', '.###...###', '..##...##.', '...#####..'],
  barbell: ['............', '.##......##.', '###......###', '############', '############', '###......###', '.##......##.', '............'],
  time: ['..######..', '.#......#.', '#....#...#', '#....#...#', '#....#...#', '#....###.#', '#........#', '#........#', '.#......#.', '..######..'],
  'trending-up': ['.......##.', '.......##.', '....##.##.', '....##.##.', '.##.##.##.', '.##.##.##.', '.##.##.##.', '##########'],
  person: ['...####...', '..######..', '..######..', '..######..', '...####...', '..........', '.########.', '##########', '##########', '##########'],
  calendar: ['..#....#..', '##########', '##########', '#........#', '#.##.##..#', '#........#', '#.##.##..#', '#........#', '##########'],
  footsteps: ['.##.......', '####......', '####...##.', '####..####', '.##...####', '......####', '.##....##.', '.##.......', '......##..', '......##..'],
  trash: ['...####...', '##########', '..........', '.########.', '.#.#..#.#.', '.#.#..#.#.', '.#.#..#.#.', '.#.#..#.#.', '.########.'],
  pencil: ['.....##.', '....####', '...####.', '..####..', '.####...', '####....', '##......', '#.......'],
  trophy: ['.########.', '##.####.##', '#..####..#', '##.####.##', '..######..', '...####...', '....##....', '....##....', '..######..', '..######..'],
  search: ['..####....', '.#....#...', '#......#..', '#......#..', '#......#..', '.#....#...', '..#####...', '......###.', '.......###', '........##'],
  notifications: ['....##....', '..######..', '.########.', '.########.', '.########.', '.########.', '##########', '##########', '..........', '....##....'],
  'add-circle': ['##########', '##########', '####..####', '####..####', '##......##', '##......##', '####..####', '####..####', '##########', '##########'],
};
const ALIAS: Record<string, string> = { 'create-outline': 'pencil', 'calendar-outline': 'calendar' };

const paths: Record<string, { d: string; w: number; h: number }> = {};
for (const [name, rows] of Object.entries(SPRITES)) {
  let d = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      if (row[x] !== '#') { x++; continue; }
      let n = 0;
      while (row[x + n] === '#') n++;
      d += `M${x} ${y}h${n}v1h-${n}z`;
      x += n;
    }
  });
  paths[name] = { d, w: rows[0].length, h: rows.length };
}

const spriteFor = (name: string) => {
  const base = ALIAS[name] ?? name.replace(/-outline$/, '');
  return paths[base];
};

type Props = ComponentProps<typeof Ionicons>;

export function PixelIcon({ name, size = 20, color = '#fff', style }: { name: string; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const p = spriteFor(name);
  if (!p) return <Ionicons name={name as Props['name']} size={size} color={color} style={style} />;
  // Fit the bitmap in a size x size box, snapping each pixel to a whole number of points where possible.
  const scale = Math.max(1, Math.round(size / Math.max(p.w, p.h)));
  const w = p.w * scale;
  const h = p.h * scale;
  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style as object]}>
      <Svg width={w} height={h} viewBox={`0 0 ${p.w} ${p.h}`} {...({ shapeRendering: "crispEdges" } as object)}>
        <Path d={p.d} fill={color} />
      </Svg>
    </View>
  );
}

/** Drop-in for `@expo/vector-icons/Ionicons` default import. */
export default function PixelIonicons(props: Props) {
  return <PixelIcon name={String(props.name)} size={props.size} color={props.color as string} style={props.style} />;
}
