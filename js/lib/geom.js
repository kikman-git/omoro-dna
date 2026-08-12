// Path primitives shared by the DOM illustrations and the share-image canvas.
// Everything here emits SVG path data strings so the same `d` can be handed to
// new Path2D(d) without a second implementation.

const round = (n) => Math.round(n * 100) / 100;

export const pt = (p) => `${round(p[0])},${round(p[1])}`;

export const TAU = Math.PI * 2;

export const lerp = (a, b, t) => a + (b - a) * t;

export const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

// Catmull-Rom through the given points, converted to cubic beziers. Keeps sample
// counts low while staying visually smooth on large-radius curves.
export function curveThrough(points, { closed = false } = {}) {
  const n = points.length;
  if (n < 2) return '';
  const at = (i) => (closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)]);
  let d = `M${pt(points[0])}`;
  const segments = closed ? n : n - 1;
  for (let i = 0; i < segments; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return closed ? `${d}Z` : d;
}

function normalsFor(points) {
  const n = points.length;
  return points.map((_, i) => {
    const a = points[Math.max(i - 1, 0)];
    const b = points[Math.min(i + 1, n - 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return [-dy / len, dx / len];
  });
}

function capArc(center, radius, fromAngle, steps) {
  const out = [];
  for (let k = 1; k < steps; k++) {
    const a = fromAngle - (k / steps) * Math.PI;
    out.push([center[0] + Math.cos(a) * radius, center[1] + Math.sin(a) * radius]);
  }
  return out;
}

// Variable-width stroke as a filled outline. `widthAt(t)` receives 0..1 along the
// centerline. Filled ribbons are what let a spiral taper like a real brush stroke —
// SVG stroke-width cannot vary along a path.
export function ribbon(points, widthAt, { caps = 'round' } = {}) {
  const n = points.length;
  if (n < 2) return '';
  const normals = normalsFor(points);
  const half = points.map((_, i) => Math.max(widthAt(i / (n - 1)) / 2, 0.01));

  const left = points.map((p, i) => [p[0] + normals[i][0] * half[i], p[1] + normals[i][1] * half[i]]);
  const right = points.map((p, i) => [p[0] - normals[i][0] * half[i], p[1] - normals[i][1] * half[i]]);

  const outline = [...left];
  if (caps === 'round') {
    const endAngle = Math.atan2(normals[n - 1][1], normals[n - 1][0]);
    outline.push(...capArc(points[n - 1], half[n - 1], endAngle, 10));
  }
  outline.push(...right.reverse());
  if (caps === 'round') {
    const startAngle = Math.atan2(normals[0][1], normals[0][0]) + Math.PI;
    outline.push(...capArc(points[0], half[0], startAngle, 10));
  }
  return curveThrough(outline, { closed: true });
}

// Archimedean-family spiral sampled from the centre outward. `ease` bends how fast
// the radius grows: 1 keeps turn spacing even, >1 bunches turns near the centre.
export function spiralPoints({
  turns = 2.6,
  innerRadius = 4,
  outerRadius = 100,
  phase = -Math.PI / 2,
  ease = 1,
  direction = 1,
  wobble = null,
  samplesPerTurn = 30,
}) {
  const sweep = turns * TAU * direction;
  const count = Math.max(28, Math.round(turns * samplesPerTurn));
  const points = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const angle = phase + t * sweep;
    let r = lerp(innerRadius, outerRadius, Math.pow(t, ease));
    if (wobble) r *= 1 + Math.sin(t * wobble.freq * TAU + (wobble.phase || 0)) * wobble.amp;
    points.push([Math.cos(angle) * r, Math.sin(angle) * r]);
  }
  return points;
}

export const EMPTY_BOUNDS = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };

export function unionBounds(...boxes) {
  return boxes.reduce((acc, b) => ({
    minX: Math.min(acc.minX, b.minX),
    minY: Math.min(acc.minY, b.minY),
    maxX: Math.max(acc.maxX, b.maxX),
    maxY: Math.max(acc.maxY, b.maxY),
  }), EMPTY_BOUNDS);
}

// Bounds from geometry rather than getBBox, so illustrations can be measured
// without touching the DOM — the share canvas needs the same numbers.
export function pointsBounds(points, widthAt) {
  const n = points.length;
  let box = EMPTY_BOUNDS;
  points.forEach((p, i) => {
    const w = widthAt ? widthAt(i / (n - 1)) / 2 : 0;
    box = unionBounds(box, { minX: p[0] - w, minY: p[1] - w, maxX: p[0] + w, maxY: p[1] + w });
  });
  return box;
}

export const circleBounds = (cx, cy, r) => ({ minX: cx - r, minY: cy - r, maxX: cx + r, maxY: cy + r });

export function circlePath(cx, cy, r) {
  return `M${round(cx - r)},${round(cy)}a${round(r)},${round(r)} 0 1,0 ${round(r * 2)},0a${round(r)},${round(r)} 0 1,0 ${round(-r * 2)},0Z`;
}

// Four-point star with concave sides — the sparkle used throughout the decor system.
export function sparklePath(cx, cy, r, { waist = 0.26, rotate = 0 } = {}) {
  const points = [];
  for (let i = 0; i < 8; i++) {
    const a = rotate + (i / 8) * TAU;
    const radius = i % 2 === 0 ? r : r * waist;
    points.push([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius]);
  }
  let d = `M${pt(points[0])}`;
  for (let i = 0; i < 8; i++) {
    const tip = points[i];
    const next = points[(i + 1) % 8];
    d += `Q${pt([cx + (tip[0] - cx) * 0.18 + (next[0] - cx) * 0.18, cy + (tip[1] - cy) * 0.18 + (next[1] - cy) * 0.18])} ${pt(next)}`;
  }
  return `${d}Z`;
}

// Deterministic PRNG so decorative scatter is stable across reloads and identical
// between the DOM render and the exported share image.
export function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}
