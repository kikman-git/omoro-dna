// The head is the original artwork from the reference roughs, not a redraw: the
// ウズ were lifted out of both PNGs so the line work stays exactly as drawn while
// the app places live ウズ inside it. See tools/extract-line-art.py.
//
// Slot positions and radii below are measured off the roughs' own composition, in
// the pixel space of the extracted images.

import { circlePath, lerp, clamp } from '../lib/geom.js';

// Resolved against this module rather than the domain root, so the app works served
// from a subdirectory as happily as from a root domain.
const asset = (name) => new URL(`../../assets/${name}`, import.meta.url).href;

export const HEAD_IMAGE = { src: asset('head.png'), width: 729, height: 705 };
export const SCAN_IMAGE = { src: asset('head-scan.png'), width: 655, height: 696 };
export const HEAD_BOX = { width: HEAD_IMAGE.width, height: HEAD_IMAGE.height };

// Margin around the artwork so the confetti has somewhere to sit that isn't the face.
export const HEAD_PAD = { x: 70, y: 54 };
export const SCAN_PAD = { x: 56, y: 44 };

// The rough's blush is a flat peach disc; it is redrawn rather than extracted so it
// can follow the palette.
export const blushPath = () => circlePath(168, 465, 33);

// Traced from where the rough puts each ウズ, then ordered so slot 0 is the largest
// and most central per A34「上位DNAほど大きく、中心寄りに配置」.
export const SLOTS = [
  { x: 237, y: 180, cap: 138 },
  { x: 377, y: 420, cap: 128 },
  { x: 547, y: 206, cap: 122 },
  { x: 605, y: 398, cap: 80 },
  { x: 419, y: 88, cap: 54 },
  { x: 211, y: 380, cap: 50 },
  { x: 545, y: 498, cap: 50 },
];

// Percentages now separate properly (see js/lib/scoring.js), so radii can track them
// closely rather than leaning on the stretch A19 permits. The remaining floor keeps
// seventh place drawn rather than vanishing.
export function spiralRadii(percentages) {
  const max = Math.max(...percentages);
  const min = Math.min(...percentages);
  const span = Math.max(max - min, 1);
  return percentages.map((p, i) => {
    const relative = clamp((p - min) / span, 0, 1);
    return SLOTS[i].cap * lerp(0.5, 1, Math.pow(relative, 0.85));
  });
}

// Tighter placement for the scan screen, where the ウズ sit on the drawn brain.
export const SCAN_SLOTS = [
  { x: 250, y: 180, r: 78 },
  { x: 430, y: 170, r: 68 },
  { x: 330, y: 330, r: 70 },
  { x: 500, y: 320, r: 48 },
  { x: 185, y: 300, r: 36 },
  { x: 360, y: 95, r: 32 },
  { x: 480, y: 440, r: 32 },
];
