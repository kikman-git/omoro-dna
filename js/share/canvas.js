// 共有画像 (A39): title, 脳内ウズ, the top three DNA and all seven percentages, at
// 1080×1920. This is the shape that reads in a feed or a story — the whole result page
// is share/poster.js, which is for keeping rather than posting.

import { theme } from '../lib/theme.js';
import { TYPE_BY_ID } from '../data/types.js';
import { COPY } from '../copy.js';
import { cardGroups } from '../lib/scoring.js';
import { HEAD_PAD } from '../illo/head.js';
import { FRAME, drawMark, loadHeadArt, drawHead, text } from './draw.js';

const W = 1080;
const H = 1920;

function drawLegend(ctx, ranked, top) {
  const columnWidth = (W - 120) / 7;
  ranked.forEach((entry, i) => {
    const type = TYPE_BY_ID[entry.typeId];
    const cx = 60 + columnWidth * (i + 0.5);
    drawMark(ctx, entry.typeId, cx, top + 34, 30);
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

    drawMark(ctx, entry.typeId, x + cardW / 2, top + 140, 52);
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
