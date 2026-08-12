// 共有画像 (A39): title, 脳内ウズ, the top three DNA and all seven percentages, at
// 1080×1920. Every path here comes from the same generators the screen uses —
// Path2D accepts the SVG `d` strings verbatim.

import { theme } from '../lib/theme.js';
import { TYPE_BY_ID } from '../data/types.js';
import { COPY } from '../copy.js';
import { cardGroups } from '../lib/scoring.js';
import { heroPlacements, heroDecor, spiralPlacement } from '../illo/scenes.js';
import { HEAD_IMAGE, HEAD_PAD, blushPath } from '../illo/head.js';

const W = 1080;
const H = 1920;
const DISPLAY = 'Zen Maru Gothic, Hiragino Maru Gothic ProN, Hiragino Sans, sans-serif';

const fill = (ctx, d, color, alpha = 1) => {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill(new Path2D(d));
  ctx.globalAlpha = 1;
};

const strokePath = (ctx, d, color, width, alpha = 1) => {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(d));
  ctx.globalAlpha = 1;
};

function drawSpiral(ctx, typeId, shapes, { tx, ty, rotation, radius }) {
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

let headArt = null;
async function loadHeadArt() {
  if (!headArt) {
    headArt = new Image();
    headArt.src = HEAD_IMAGE.src;
    await headArt.decode();
  }
  return headArt;
}

const FRAME = {
  width: HEAD_IMAGE.width + HEAD_PAD.x * 2,
  height: HEAD_IMAGE.height + HEAD_PAD.y * 2,
};

function drawHead(ctx, ranked, art, { x, y, scale }) {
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

function text(ctx, value, x, y, { size = 32, weight = 500, color = theme.ink, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px ${DISPLAY}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

function drawLegend(ctx, ranked, top) {
  const columnWidth = (W - 120) / 7;
  ranked.forEach((entry, i) => {
    const type = TYPE_BY_ID[entry.typeId];
    const cx = 60 + columnWidth * (i + 0.5);
    const { shapes, center } = spiralPlacement(entry.typeId, 30, -0.2);
    ctx.save();
    ctx.translate(cx - center[0], top + 34 - center[1]);
    for (const shape of shapes) {
      fill(ctx, shape.d, type.color, shape.opacity ?? 1);
      if (type.edge) strokePath(ctx, shape.d, type.edge, 1.2);
    }
    ctx.restore();
    text(ctx, `${entry.percent}%`, cx, top + 106, { size: 30, weight: 800, align: 'center', color: type.ink });
    text(ctx, type.nameJa, cx, top + 142, { size: 19, weight: 500, align: 'center', color: theme.inkSoft });
  });
}

function drawCards(ctx, ranked, top) {
  const groups = cardGroups(ranked).map((group) => ({ group, entry: group.members[0] }));
  const gap = 24;
  const cardW = (W - 120 - gap * 2) / 3;
  const cardH = 300;

  groups.forEach(({ group, entry }, i) => {
    const type = TYPE_BY_ID[entry.typeId];
    const x = 60 + i * (cardW + gap);

    ctx.fillStyle = theme.paperRaised;
    ctx.beginPath();
    ctx.roundRect(x, top, cardW, cardH, 28);
    ctx.fill();
    ctx.strokeStyle = type.edge || type.color;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;

    text(ctx, group.label, x + cardW / 2, top + 46, { size: 22, weight: 800, align: 'center', color: type.ink });

    const { shapes, center } = spiralPlacement(entry.typeId, 52, -0.2);
    ctx.save();
    ctx.translate(x + cardW / 2 - center[0], top + 140 - center[1]);
    for (const shape of shapes) {
      fill(ctx, shape.d, type.color, shape.opacity ?? 1);
      if (type.edge) strokePath(ctx, shape.d, type.edge, 1.6);
    }
    ctx.restore();

    text(ctx, `${entry.percent}%`, x + cardW / 2, top + 232, { size: 46, weight: 800, align: 'center', color: type.ink });
    // Co-ranked types would otherwise vanish from the share image entirely.
    const label = group.members.length > 1
      ? `${type.nameJa} ほか${group.members.length - 1}`
      : type.nameJa;
    text(ctx, label, x + cardW / 2, top + 274, { size: 24, weight: 700, align: 'center', color: theme.ink });
  });
}

export async function renderShareImage(result) {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const art = await loadHeadArt();

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, 0, W, H);

  text(ctx, COPY.result.heroCaption, W / 2, 116, { size: 34, weight: 700, align: 'center', color: theme.inkSoft });
  text(ctx, COPY.brand, W / 2, 208, { size: 78, weight: 800, align: 'center' });
  text(ctx, 'あなたの頭の中、こんなウズが巻いています。', W / 2, 268, { size: 27, weight: 500, align: 'center', color: theme.inkSoft });

  const scale = 980 / FRAME.width;
  drawHead(ctx, result.ranked, art, { x: 50 + HEAD_PAD.x * scale, y: 316 + HEAD_PAD.y * scale, scale });

  drawLegend(ctx, result.ranked, 316 + FRAME.height * scale + 30);

  const cardsTop = 316 + FRAME.height * scale + 220;
  drawCards(ctx, result.ranked, cardsTop);

  text(ctx, `${COPY.result.total} 100%`, W / 2, H - 92, { size: 30, weight: 800, align: 'center', color: theme.inkSoft });

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
