// Small drawn things: the seven type emblems (line-art echoes of the emoji in the
// タイプ定義 sheet), the three rank badges from the result rough, and the confetti
// system that gives every screen its hand-made edges.

import { sparklePath, circlePath, curveThrough, seededRandom, TAU, lerp } from '../lib/geom.js';

// All emblems are authored in a 24×24 box. `stroke: true` marks paths that want the
// rounded open-contour treatment rather than a fill.
export const EMBLEMS = {
  visionary: [
    { d: 'M12,3a9,9 0 1,0 0,18a9,9 0 1,0 0,-18Z', stroke: true },
    { d: 'M12,3 A5.2,9 0 0,0 12,21 A5.2,9 0 0,0 12,3', stroke: true },
    { d: 'M3.6,9.2 Q12,7.6 20.4,9.2', stroke: true },
    { d: 'M3.6,14.8 Q12,16.4 20.4,14.8', stroke: true },
  ],
  supporter: [
    { d: 'M12,20.6 C6,16.5 3,13.3 3,9.7 A4.7,4.7 0 0,1 12,7.5 A4.7,4.7 0 0,1 21,9.7 C21,13.3 18,16.5 12,20.6 Z', stroke: true },
  ],
  challenger: [
    { d: 'M12,2.6 C15.4,5.7 17,9.5 17,13.3 L17,16.6 L7,16.6 L7,13.3 C7,9.5 8.6,5.7 12,2.6 Z', stroke: true },
    { d: 'M7,13.5 L3.9,17.7 L7,16.7', stroke: true },
    { d: 'M17,13.5 L20.1,17.7 L17,16.7', stroke: true },
    { d: 'M10.3,16.9 Q12,21.6 13.7,16.9', stroke: true },
    { d: circlePath(12, 10.4, 2.1), stroke: true },
  ],
  connector: [
    { d: circlePath(9.1, 12, 4.7), stroke: true },
    { d: circlePath(14.9, 12, 4.7), stroke: true },
  ],
  analyzer: [
    { d: 'M4,4 h6 a2,2 0 0,1 4,0 h6 v6 a2,2 0 0,0 0,4 v6 h-6 a2,2 0 0,0 -4,0 h-6 v-6 a2,2 0 0,1 0,-4 z', stroke: true },
  ],
  explorer: [
    { d: circlePath(10.4, 10.4, 6.3), stroke: true },
    { d: 'M15.1,15.1 L20.6,20.6', stroke: true },
  ],
  creator: [
    { d: 'M12,3.1 C17.9,3.1 21.5,7 21.5,11.6 C21.5,14.7 19.2,15.9 17.2,15.9 C15.5,15.9 14.5,16.7 14.5,17.9 C14.5,19.5 13.5,20.9 11.7,20.9 C6.5,20.9 2.5,16.6 2.5,11.8 C2.5,6.8 6.5,3.1 12,3.1 Z', stroke: true },
    { d: circlePath(8.1, 8.5, 1.35) },
    { d: circlePath(12.4, 7.1, 1.35) },
    { d: circlePath(16.5, 9.7, 1.35) },
    { d: circlePath(7.1, 13.5, 1.35) },
  ],
};

// メインDNA / サブDNA / かくれDNA, in the order the result rough shows them.
export const RANK_BADGES = {
  main: [{ d: 'M4,17.2 L4,7.6 L8.5,11.4 L12,5.2 L15.5,11.4 L20,7.6 L20,17.2 Z' }],
  sub: [
    { d: 'M12,20.4 C12,16 12,13.4 12,10.8', stroke: true },
    { d: 'M12,13.8 C8.5,13.8 6,11.8 6,8.7 C9.5,8.7 12,10.7 12,13.8 Z' },
    { d: 'M12,12 C15.5,12 18,9.7 18,6.4 C14.5,6.4 12,8.7 12,12 Z' },
  ],
  hidden: [{ d: sparklePath(12, 12, 9.2, { waist: 0.3 }) }],
};

const DECOR_COLOR_KEYS = ['visionary', 'supporter', 'challenger', 'connector', 'explorer', 'creator', 'analyzer'];

// Deterministic confetti. `keepOut` rectangles protect whatever the decoration is
// framing, so marks never land on the illustration itself.
export function scatter({ width, height, count = 26, seed = 7, keepOut = [], minSize = 3, maxSize = 9 }) {
  const rand = seededRandom(seed);
  const marks = [];
  let guard = 0;

  while (marks.length < count && guard < count * 40) {
    guard++;
    const x = rand() * width;
    const y = rand() * height;
    if (keepOut.some((r) => x > r.x && x < r.x + r.width && y > r.y && y < r.y + r.height)) continue;

    const size = lerp(minSize, maxSize, rand());
    const kind = rand();
    const color = DECOR_COLOR_KEYS[Math.floor(rand() * DECOR_COLOR_KEYS.length)];
    const rotate = rand() * TAU;

    if (kind < 0.3) {
      marks.push({ d: sparklePath(x, y, size * 1.15, { rotate }), color, kind: 'sparkle' });
    } else if (kind < 0.58) {
      marks.push({ d: circlePath(x, y, size * 0.4), color, kind: 'dot' });
    } else if (kind < 0.78) {
      const a = rotate;
      marks.push({
        d: curveThrough([
          [x - Math.cos(a) * size, y - Math.sin(a) * size],
          [x - Math.sin(a) * size * 0.45, y + Math.cos(a) * size * 0.45],
          [x + Math.cos(a) * size, y + Math.sin(a) * size],
        ]),
        color,
        kind: 'arc',
        stroke: true,
        weight: size * 0.28,
      });
    } else if (kind < 0.9) {
      const a = rotate;
      marks.push({
        d: `M${x - Math.cos(a) * size},${y - Math.sin(a) * size}L${x + Math.cos(a) * size},${y + Math.sin(a) * size}`,
        color,
        kind: 'tick',
        stroke: true,
        weight: size * 0.3,
      });
    } else {
      const r = size * 0.85;
      const pts = [0, 1, 2].map((i) => {
        const a = rotate + (i / 3) * TAU;
        return `${(x + Math.cos(a) * r).toFixed(2)},${(y + Math.sin(a) * r).toFixed(2)}`;
      });
      marks.push({ d: `M${pts[0]}L${pts[1]}L${pts[2]}Z`, color, kind: 'triangle' });
    }
  }
  return marks;
}

// The undulating ribbon of dots along the bottom of the result rough.
export function baselineWave({ width, y, amplitude = 9, periods = 3.4, seed = 3 }) {
  const rand = seededRandom(seed);
  const points = [];
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    points.push([t * width, y + Math.sin(t * periods * TAU) * amplitude]);
  }
  const dots = [];
  for (let i = 0; i < 16; i++) {
    const t = (i + 0.5) / 16;
    const x = t * width;
    const yy = y + Math.sin(t * periods * TAU + 1.1) * amplitude * 1.5;
    dots.push({
      d: circlePath(x, yy, lerp(1.8, 3.6, rand())),
      color: DECOR_COLOR_KEYS[Math.floor(rand() * DECOR_COLOR_KEYS.length)],
    });
  }
  return { path: curveThrough(points), dots };
}
