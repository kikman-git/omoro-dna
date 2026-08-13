// Canvas primitives shared by the social card and the full-page poster. Every path
// comes from the same generators the screen uses — Path2D accepts the SVG `d` strings
// verbatim, so there is one implementation of each shape and two outputs.

import { theme } from '../lib/theme.js';
import { TYPE_BY_ID } from '../data/types.js';
import { heroPlacements, heroDecor, spiralPlacement } from '../illo/scenes.js';
import { HEAD_IMAGE, HEAD_PAD, blushPath } from '../illo/head.js';

export const DISPLAY = 'Zen Maru Gothic, Hiragino Maru Gothic ProN, Hiragino Sans, sans-serif';

export const FRAME = {
  width: HEAD_IMAGE.width + HEAD_PAD.x * 2,
  height: HEAD_IMAGE.height + HEAD_PAD.y * 2,
};

export const fill = (ctx, d, color, alpha = 1) => {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill(new Path2D(d));
  ctx.globalAlpha = 1;
};

export const strokePath = (ctx, d, color, width, alpha = 1) => {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(d));
  ctx.globalAlpha = 1;
};

export function drawSpiral(ctx, typeId, shapes, { tx, ty, rotation, radius }) {
  const type = TYPE_BY_ID[typeId];
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(rotation);
  for (const shape of shapes) {
    fill(ctx, shape.d, type.color, shape.opacity ?? 1);
    if (type.edge) strokePath(ctx, shape.d, type.edge, Math.max(radius * 0.024, 1.2));
  }
  ctx.restore();
}

// One type's ウズ, centred on (cx, cy) — the legend/summary/card mark at any size.
export function drawMark(ctx, typeId, cx, cy, radius) {
  const type = TYPE_BY_ID[typeId];
  const { shapes, center } = spiralPlacement(typeId, radius, -0.2);
  ctx.save();
  ctx.translate(cx - center[0], cy - center[1]);
  for (const shape of shapes) {
    fill(ctx, shape.d, type.color, shape.opacity ?? 1);
    if (type.edge) strokePath(ctx, shape.d, type.edge, Math.max(radius * 0.04, 1.2));
  }
  ctx.restore();
}

// The emblems and rank badges are authored in a 24×24 box (see illo/marks.js).
export function drawEmblem(ctx, shapes, { x, y, size = 24, color = theme.ink, weight = 1.7 }) {
  const scale = size / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  for (const shape of shapes) {
    if (shape.stroke) strokePath(ctx, shape.d, color, weight / scale);
    else fill(ctx, shape.d, color);
  }
  ctx.restore();
}

let headArt = null;
export async function loadHeadArt() {
  if (!headArt) {
    headArt = new Image();
    headArt.src = HEAD_IMAGE.src;
    await headArt.decode();
  }
  return headArt;
}

export function drawHead(ctx, ranked, art, { x, y, scale }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.save();
  ctx.translate(-HEAD_PAD.x, -HEAD_PAD.y);
  for (const mark of heroDecor()) {
    const type = TYPE_BY_ID[mark.color];
    const color = mark.color === 'connector' ? type.edge : type.color;
    if (mark.stroke) strokePath(ctx, mark.d, color, mark.weight, 0.75);
    else fill(ctx, mark.d, color, 0.8);
  }
  ctx.restore();

  fill(ctx, blushPath(), theme.blush, 0.85);
  ctx.drawImage(art, 0, 0, HEAD_IMAGE.width, HEAD_IMAGE.height);

  for (const placement of heroPlacements(ranked)) {
    drawSpiral(ctx, placement.typeId, placement.shapes, placement);
  }
  ctx.restore();
}

export function text(ctx, value, x, y, { size = 32, weight = 500, color = theme.ink, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px ${DISPLAY}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

// Japanese has no spaces to break on, so lines break between characters — but not
// anywhere. 禁則処理: a line may not open with closing punctuation or a small kana, and
// may not end with an opening bracket.
const NO_LINE_START = '、。，．・：；！？」』）】〉》〕｝”’ゝゞヽヾーぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ％%';
const NO_LINE_END = '「『（【〈《〔｛“‘';
const LATIN = /[A-Za-z0-9.,'’\-–—/&]/;

// Latin runs stay whole; everything else breaks per character.
function clusters(value) {
  const out = [];
  let run = '';
  for (const char of value) {
    if (LATIN.test(char)) { run += char; continue; }
    if (run) { out.push(run); run = ''; }
    out.push(char);
  }
  if (run) out.push(run);
  return out;
}

export function wrapLines(ctx, value, maxWidth) {
  const out = [];
  for (const para of String(value).split('\n')) {
    if (!para) { out.push(''); continue; }
    let line = '';
    for (const cluster of clusters(para)) {
      const next = line + cluster;
      if (line && ctx.measureText(next).width > maxWidth) {
        // ぶら下げ: closing punctuation hangs past the measure rather than starting a line.
        if (NO_LINE_START.includes(cluster)) { out.push(next); line = ''; continue; }
        let carry = '';
        if (NO_LINE_END.includes(line[line.length - 1])) {
          carry = line[line.length - 1];
          line = line.slice(0, -1);
        }
        out.push(line);
        line = carry + cluster;
      } else {
        line = next;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

// Draws wrapped text into the box (x, y, width) and returns the y the next block may
// start at. `x` is always the box's left edge — the alignment anchor is derived from it,
// so a centred paragraph does not need the caller to pass a midpoint.
export function paragraph(ctx, value, x, y, {
  size = 24, weight = 500, color = theme.ink, align = 'left', width, lineHeight = 1.9,
} = {}) {
  ctx.font = `${weight} ${size}px ${DISPLAY}`;
  const anchor = align === 'center' ? x + width / 2 : align === 'right' ? x + width : x;
  const step = size * lineHeight;
  const rows = wrapLines(ctx, value, width);
  rows.forEach((line, i) => {
    if (line) text(ctx, line, anchor, y + step * i + size, { size, weight, color, align });
  });
  return y + step * rows.length;
}

export function roundRect(ctx, x, y, w, h, radius, { fill: fillColor, stroke, strokeWidth = 2, strokeAlpha = 1 } = {}) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  if (fillColor) { ctx.fillStyle = fillColor; ctx.fill(); }
  if (stroke) {
    ctx.globalAlpha = strokeAlpha;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
