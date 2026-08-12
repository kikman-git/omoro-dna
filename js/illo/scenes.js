// Composed illustrations: the result hero (ウズウズ脳) and the scan interstitial.
// Both are built from the same head geometry so the two screens read as one drawing.

import { el, path, group, svgRoot, strokeAttrs } from '../lib/svg.js';
import { theme } from '../lib/theme.js';
import { spiralShapes } from './spirals.js';
import { scatter, baselineWave } from './marks.js';
import { TYPE_BY_ID } from '../data/types.js';
import { HEAD_BOX, HEAD_IMAGE, SCAN_IMAGE, HEAD_PAD, SCAN_PAD, SLOTS, SCAN_SLOTS, spiralRadii, blushPath } from './head.js';

const SLOT_ROTATION = [-0.18, 0.42, -0.55, 0.24, 0.9, -0.86, 0.6];

function rotateBounds(bounds, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const corners = [
    [bounds.minX, bounds.minY], [bounds.maxX, bounds.minY],
    [bounds.maxX, bounds.maxY], [bounds.minX, bounds.maxY],
  ].map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

// Each ウズ has a different natural extent, so a raw radius would render seven
// visually inconsistent sizes. Normalise on the drawn bounding box instead.
const halfSizeCache = new Map();
function unitHalfSize(typeId) {
  if (!halfSizeCache.has(typeId)) {
    const { bounds } = spiralShapes(typeId, 100);
    halfSizeCache.set(typeId, Math.max(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) / 2);
  }
  return halfSizeCache.get(typeId);
}

function buildSpiral(typeId, visualRadius, rotation) {
  const scaled = (visualRadius * 100) / unitHalfSize(typeId);
  const { shapes, bounds } = spiralShapes(typeId, scaled);
  const rotated = rotateBounds(bounds, rotation);
  return {
    shapes,
    center: [(rotated.minX + rotated.maxX) / 2, (rotated.minY + rotated.maxY) / 2],
    box: rotated,
  };
}

function paintSpiral(typeId, shapes, radius) {
  const type = TYPE_BY_ID[typeId];
  return shapes.map((shape) =>
    path(shape.d, {
      fill: type.color,
      'fill-opacity': shape.opacity ?? 1,
      stroke: type.edge || null,
      'stroke-width': type.edge ? Math.max(radius * 0.024, 1.2) : null,
      'stroke-linejoin': 'round',
    })
  );
}

// Places a ウズ so its drawn centre — not its mathematical origin — lands on (x, y).
function spiralGroup(typeId, radius, { x, y, rotation = 0 }) {
  const { shapes, center } = buildSpiral(typeId, radius, rotation);
  const deg = ((rotation * 180) / Math.PI).toFixed(2);
  return group(
    { transform: `translate(${(x - center[0]).toFixed(2)} ${(y - center[1]).toFixed(2)}) rotate(${deg})`, 'data-type': typeId },
    paintSpiral(typeId, shapes, radius)
  );
}

// A standalone ウズ for legends, cards and the answer scale.
export function spiralMark(typeId, { size = 64, rotation = -0.2, title = null, padding = 0.04 } = {}) {
  const { shapes, box } = buildSpiral(typeId, 50, rotation);
  const pad = Math.max(box.maxX - box.minX, box.maxY - box.minY) * padding;
  const width = box.maxX - box.minX + pad * 2;
  const height = box.maxY - box.minY + pad * 2;
  const span = Math.max(width, height);
  const viewBox = [
    (box.minX + (width - span) / 2 - pad).toFixed(2),
    (box.minY + (height - span) / 2 - pad).toFixed(2),
    span.toFixed(2),
    span.toFixed(2),
  ].join(' ');

  return svgRoot(
    { viewBox, className: 'uzu-mark', width: size, height: size, title },
    [group({ transform: `rotate(${((rotation * 180) / Math.PI).toFixed(2)})` }, paintSpiral(typeId, shapes, 50))]
  );
}

// Placement data for the hero, shared by the SVG renderer and the share canvas so
// the exported image is the same drawing rather than a second implementation.
export function heroPlacements(ranked) {
  const radii = spiralRadii(ranked.map((entry) => entry.percent));
  return ranked.map((entry, i) => {
    const rotation = SLOT_ROTATION[i];
    const { shapes, center } = buildSpiral(entry.typeId, radii[i], rotation);
    return {
      typeId: entry.typeId,
      shapes,
      rotation,
      radius: radii[i],
      tx: SLOTS[i].x - center[0],
      ty: SLOTS[i].y - center[1],
    };
  });
}

export function heroDecor(seed = 11, count = 30) {
  return scatter({
    width: HEAD_IMAGE.width + HEAD_PAD.x * 2,
    height: HEAD_IMAGE.height + HEAD_PAD.y * 2,
    count,
    seed,
    keepOut: [{ x: HEAD_PAD.x, y: HEAD_PAD.y, width: HEAD_IMAGE.width, height: HEAD_IMAGE.height }],
    minSize: 4,
    maxSize: 14,
  });
}

export { HEAD_PAD };

export function spiralPlacement(typeId, radius, rotation = -0.2) {
  const { shapes, center, box } = buildSpiral(typeId, radius, rotation);
  return { shapes, center, box, rotation };
}

// Type emblems and rank badges, drawn at a shared 24-unit grid.
export function emblem(shapes, { size = 24, color = 'currentColor', weight = 1.7 } = {}) {
  return svgRoot(
    { viewBox: '0 0 24 24', className: 'emblem', width: size, height: size },
    shapes.map((shape) =>
      path(shape.d, shape.stroke
        ? { fill: 'none', stroke: color, 'stroke-width': weight, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }
        : { fill: color })
    )
  );
}

// The answer scale: one neutral ウズ shrinking from 5 to 1. Deliberately ink-coloured
// rather than type-coloured — tinting it would leak which DNA a question feeds.
export function scaleMark(step, { size = 46 } = {}) {
  const fraction = [0.22, 0.4, 0.6, 0.8, 1][step - 1];
  const { shapes, box } = buildSpiral('supporter', 50, -0.3);
  const span = Math.max(box.maxX - box.minX, box.maxY - box.minY) / fraction;
  const cx = (box.minX + box.maxX) / 2;
  const cy = (box.minY + box.maxY) / 2;

  return svgRoot(
    {
      viewBox: `${(cx - span / 2).toFixed(2)} ${(cy - span / 2).toFixed(2)} ${span.toFixed(2)} ${span.toFixed(2)}`,
      className: 'scale-mark',
      width: size,
      height: size,
    },
    [group({ transform: 'rotate(-17.19)' }, shapes.map((shape) => path(shape.d, { fill: 'currentColor' })))]
  );
}

// Scattered across the padded frame with the artwork itself masked out, then shifted
// back so the drawing still sits at the origin.
function decorLayer(pad, art, seed, count, scale = 1) {
  const marks = scatter({
    width: art.width + pad.x * 2,
    height: art.height + pad.y * 2,
    count,
    seed,
    keepOut: [{ x: pad.x, y: pad.y, width: art.width, height: art.height }],
    minSize: 4 * scale,
    maxSize: 14 * scale,
  });
  return group({ class: 'decor', transform: `translate(${-pad.x} ${-pad.y})` }, marks.map((mark) => {
    const type = TYPE_BY_ID[mark.color];
    const color = mark.color === 'connector' ? type.edge : type.color;
    return path(mark.d, mark.stroke
      ? { ...strokeAttrs(color, mark.weight), opacity: 0.75 }
      : { fill: color, opacity: 0.8 });
  }));
}

// 結果画面: the seven ウズ packed into the original head artwork, largest and most
// central first.
export function brainHero(ranked, { decor = true, seed = 11 } = {}) {
  const { width, height } = HEAD_BOX;
  const radii = spiralRadii(ranked.map((r) => r.percent));

  const spirals = ranked.map((entry, i) =>
    spiralGroup(entry.typeId, radii[i], { ...SLOTS[i], rotation: SLOT_ROTATION[i] })
  );

  const children = [];
  if (decor) children.push(decorLayer(HEAD_PAD, HEAD_IMAGE, seed, 30));
  children.push(
    path(blushPath(), { fill: theme.blush, opacity: 0.85 }),
    el('image', { href: HEAD_IMAGE.src, x: 0, y: 0, width, height, class: 'head-art' }),
    group({ class: 'uzu-field' }, spirals)
  );

  return svgRoot(
    {
      viewBox: `${-HEAD_PAD.x} ${-HEAD_PAD.y} ${width + HEAD_PAD.x * 2} ${height + HEAD_PAD.y * 2}`,
      className: 'brain-hero',
      title: 'あなたのウズウズ脳',
    },
    children
  );
}

// スキャン演出: the rough's own head-and-brain drawing, with the ウズ lighting up on
// top of it and a scan line sweeping through.
export function scanScene({ types, animated = true } = {}) {
  const { width, height } = SCAN_IMAGE;
  const ids = types || Object.keys(TYPE_BY_ID);

  const spirals = ids.map((id, i) =>
    group({ class: 'scan-uzu', style: animated ? `--i:${i}` : null },
      [spiralGroup(id, SCAN_SLOTS[i].r, { ...SCAN_SLOTS[i], rotation: SLOT_ROTATION[i] })])
  );

  const scanLine = group({ class: 'scan-line' }, [
    el('rect', { x: 40, y: -3, width: width - 80, height: 6, rx: 3, fill: TYPE_BY_ID.explorer.color, opacity: 0.9 }),
    el('rect', { x: 40, y: -11, width: width - 80, height: 22, rx: 11, fill: TYPE_BY_ID.explorer.color, opacity: 0.22 }),
  ]);

  return svgRoot(
    {
      viewBox: `${-SCAN_PAD.x} ${-SCAN_PAD.y} ${width + SCAN_PAD.x * 2} ${height + SCAN_PAD.y * 2}`,
      className: 'scan-scene',
      title: '勝手にOMORO DNAスキャン中',
    },
    [
      decorLayer(SCAN_PAD, SCAN_IMAGE, 23, 22),
      el('image', { href: SCAN_IMAGE.src, x: 0, y: 0, width, height, class: 'head-art' }),
      group({ class: 'uzu-field' }, spirals),
      scanLine,
    ]
  );
}

export function waveDivider(width = 400) {
  const { path: wave, dots } = baselineWave({ width, y: 18, amplitude: 7, periods: 2.6 });
  return svgRoot({ viewBox: `0 0 ${width} 40`, className: 'wave-divider', preserveAspectRatio: 'none' }, [
    path(wave, strokeAttrs(theme.hairline, 2.4)),
    ...dots.map((dot) => {
      const type = TYPE_BY_ID[dot.color];
      return path(dot.d, { fill: dot.color === 'connector' ? type.edge : type.color, opacity: 0.85 });
    }),
  ]);
}

export { SLOTS, HEAD_IMAGE, SCAN_IMAGE };
