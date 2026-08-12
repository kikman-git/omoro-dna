// The seven ウズ. Each type gets its own drawn character, not just its own hue —
// so the set stays readable in greyscale and for colour-blind viewers, which is
// what 結果画面仕様 A35「色だけで識別させない」 asks for.
//
// The reference rough draws a ウズ as a dense disc with a thin groove, not a thin
// line on a wide gap: arm width runs about 0.6 of the radial pitch. Every generator
// is authored against a 100-unit outer radius, scaled by k, and reports its own
// bounds so callers can centre it optically.

import {
  ribbon,
  spiralPoints,
  circlePath,
  circleBounds,
  pointsBounds,
  unionBounds,
  lerp,
  TAU,
} from '../lib/geom.js';

const pitch = (inner, outer, turns) => (outer - inner) / turns;

const taperEnds = (t, head = 0.06, tail = 0.12) => {
  const inFade = Math.min(t / head, 1);
  const outFade = Math.min((1 - t) / tail, 1);
  return Math.pow(inFade, 0.6) * Math.pow(outFade, 0.7);
};

const stroke = (points, widthAt) => ({
  shape: { d: ribbon(points, widthAt) },
  bounds: pointsBounds(points, widthAt),
});

const dot = (cx, cy, r, opacity) => ({
  shape: { d: circlePath(cx, cy, r), opacity },
  bounds: circleBounds(cx, cy, r),
});

const collect = (parts) => ({
  shapes: parts.map((p) => p.shape),
  bounds: unionBounds(...parts.map((p) => p.bounds)),
});

// 🌏 かなえる人 — the groove widens the further out it travels. Open, generous.
function visionary(k) {
  const [inner, outer, turns] = [10, 96, 2.5];
  const p = pitch(inner, outer, turns);
  const points = spiralPoints({ turns, ease: 1.06, innerRadius: inner * k, outerRadius: outer * k, phase: -Math.PI / 2 });
  return collect([stroke(points, (t) => lerp(p * 0.44, p * 0.74, Math.pow(t, 0.8)) * k)]);
}

// ❤️ そだてる人 — one even, full-bodied coil with a faint organic sway.
function supporter(k) {
  const [inner, outer, turns] = [12, 94, 2.7];
  const p = pitch(inner, outer, turns);
  const points = spiralPoints({
    turns,
    ease: 1.0,
    innerRadius: inner * k,
    outerRadius: outer * k,
    phase: -Math.PI / 2,
    wobble: { freq: 1.5, amp: 0.026 },
  });
  return collect([stroke(points, (t) => (p * 0.66 + p * 0.08 * Math.sin(t * Math.PI)) * k)]);
}

// 🚀 うごかす人 — a comet: heavy body, tail whipping out to a point, speed streaks.
function challenger(k) {
  const [inner, outer, turns] = [10, 92, 2.4];
  const p = pitch(inner, outer, turns);
  const points = spiralPoints({ turns, ease: 1.14, innerRadius: inner * k, outerRadius: outer * k, phase: -Math.PI / 2 });
  const width = (t) =>
    (t < 0.55 ? lerp(p * 0.46, p * 0.74, t / 0.55) : lerp(p * 0.74, p * 0.05, Math.pow((t - 0.55) / 0.45, 1.5))) * k;

  const parts = [stroke(points, width)];
  for (let i = 0; i < 3; i++) {
    const streak = spiralPoints({
      turns: 0.36,
      ease: 1,
      innerRadius: (70 + i * 10) * k,
      outerRadius: (94 + i * 5) * k,
      phase: -Math.PI / 2 + turns * TAU - 0.78 - i * 0.36,
    });
    const part = stroke(streak, (t) => lerp(8 - i * 1.6, 1, Math.pow(t, 0.9)) * k);
    part.shape.opacity = 0.5 - i * 0.1;
    parts.push(part);
  }
  return collect(parts);
}

// 🤝 つなぐ人 — two arms winding out of one centre. The shape is the idea.
function connector(k) {
  const [inner, outer, turns] = [14, 92, 1.7];
  const armGap = pitch(inner, outer, turns) / 2;
  const width = (t) => (armGap * 0.62 * taperEnds(t, 0.14, 0.2) + armGap * 0.14) * k;
  return collect([0, Math.PI].map((phase) =>
    stroke(
      spiralPoints({ turns, ease: 1.0, innerRadius: inner * k, outerRadius: outer * k, phase: phase - Math.PI / 2 }),
      width
    )
  ));
}

// 🧩 整理する人 — many turns at exactly even spacing and one constant width.
function analyzer(k) {
  const [inner, outer, turns] = [8, 94, 3.6];
  const p = pitch(inner, outer, turns);
  const points = spiralPoints({ turns, ease: 1.0, innerRadius: inner * k, outerRadius: outer * k, phase: -Math.PI / 2, samplesPerTurn: 34 });
  return collect([stroke(points, () => p * 0.6 * k)]);
}

// 🔍 みつける人 — solid at the known centre, breaking into a trail of finds.
function explorer(k) {
  const [inner, outer, turns] = [8, 95, 2.7];
  const p = pitch(inner, outer, turns);
  const points = spiralPoints({ turns, ease: 1.04, innerRadius: inner * k, outerRadius: outer * k, phase: -Math.PI / 2, samplesPerTurn: 40 });
  const solidCount = Math.floor(points.length * 0.7);
  const parts = [stroke(points.slice(0, solidCount), (t) => lerp(p * 0.66, p * 0.42, Math.pow(t, 1.2)) * k)];

  const trail = points.slice(solidCount);
  const dots = 7;
  for (let i = 0; i < dots; i++) {
    const t = i / (dots - 1);
    const point = trail[Math.round(t * (trail.length - 1))];
    parts.push(dot(point[0], point[1], lerp(p * 0.2, p * 0.34, Math.pow(t, 0.8)) * k));
  }
  return collect(parts);
}

// 🎨 えがく人 — one brush stroke: it breathes, it wobbles, it lifts off at both ends.
function creator(k) {
  const [inner, outer, turns] = [10, 93, 2.6];
  const p = pitch(inner, outer, turns);
  const points = spiralPoints({
    turns,
    ease: 1.04,
    innerRadius: inner * k,
    outerRadius: outer * k,
    phase: -Math.PI / 2,
    wobble: { freq: 3.1, amp: 0.024 },
    samplesPerTurn: 36,
  });
  return collect([
    stroke(points, (t) => (p * 0.62 + p * 0.18 * Math.sin(t * 6.5 + 0.8)) * taperEnds(t, 0.1, 0.15) * k),
    dot(-38 * k, -74 * k, 5 * k, 0.85),
    dot(-56 * k, -58 * k, 2.8 * k, 0.6),
  ]);
}

const GENERATORS = { visionary, supporter, challenger, connector, analyzer, explorer, creator };

export function spiralShapes(typeId, radius = 100) {
  const make = GENERATORS[typeId];
  if (!make) throw new Error(`unknown type: ${typeId}`);
  return make(radius / 100);
}

export const SPIRAL_IDS = Object.keys(GENERATORS);
