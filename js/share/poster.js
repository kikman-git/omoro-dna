// The full result page as one tall image: verdict, 脳内ウズ, the seven-way summary, the
// three DNA cards with their 説明, 勝手にOMORO DNAスキャン！ and the 内訳. This is the page
// as it sits at rest — the legend accordions are collapsed on screen, so they are
// collapsed here too.
//
// Height is not known until the text has been wrapped, so `compose` runs twice: once
// against a 1×1 context purely to measure, then again on a canvas cut to that height.
// Drawing into the throwaway context is harmless and keeps one copy of the layout.

import { theme } from '../lib/theme.js';
import { TYPE_BY_ID } from '../data/types.js';
import { COPY } from '../copy.js';
import { cardGroups, TIE_LIST_LIMIT } from '../lib/scoring.js';
import { HEAD_PAD } from '../illo/head.js';
import { EMBLEMS, RANK_BADGES } from '../illo/marks.js';
import {
  DISPLAY, FRAME, drawMark, drawEmblem, loadHeadArt, drawHead,
  text, paragraph, wrapLines, roundRect,
} from './draw.js';

const W = 1080;
const MARGIN = 72;
const CONTENT = W - MARGIN * 2;

function sectionTitle(ctx, value, y) {
  text(ctx, value, W / 2, y + 30, { size: 30, weight: 800, align: 'center' });
  const rule = 54;
  ctx.strokeStyle = theme.hairline;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - rule, y + 54);
  ctx.lineTo(W / 2 + rule, y + 54);
  ctx.stroke();
  return y + 78;
}

function verdict(ctx, mainEntries, y) {
  if (mainEntries.length > 1) return tiedVerdict(ctx, mainEntries, y);

  const entry = mainEntries[0];
  const primary = TYPE_BY_ID[entry.typeId];
  const height = 300;
  roundRect(ctx, MARGIN, y, CONTENT, height, 32, {
    fill: theme.paperRaised, stroke: primary.color, strokeWidth: 3, strokeAlpha: 0.5,
  });

  drawEmblem(ctx, RANK_BADGES.main, { x: W / 2 - 74, y: y + 34, size: 24, color: primary.ink, weight: 2 });
  text(ctx, COPY.result.cards.main, W / 2 + 14, y + 54, { size: 22, weight: 800, align: 'center', color: primary.ink });
  text(ctx, COPY.result.verdictLead, W / 2, y + 108, { size: 24, weight: 500, align: 'center', color: theme.inkSoft });
  text(ctx, primary.nameJa, W / 2, y + 172, { size: 52, weight: 800, align: 'center' });
  text(ctx, `${entry.percent}%`, W / 2, y + 232, { size: 40, weight: 800, align: 'center', color: primary.ink });
  text(ctx, primary.tagline, W / 2, y + 278, { size: 23, weight: 500, align: 'center', color: theme.inkSoft });
  return y + height;
}

// Mirrors the screen: a row per co-ranked type rather than the names run together under
// one number, which read as a single type scoring that much.
function tiedVerdict(ctx, mainEntries, y) {
  const ROW = 96;
  const top = y + 150;
  const height = top - y + ROW * mainEntries.length + 78;

  roundRect(ctx, MARGIN, y, CONTENT, height, 32, {
    fill: theme.paperRaised, stroke: theme.hairline, strokeWidth: 3,
  });

  drawEmblem(ctx, RANK_BADGES.main, { x: W / 2 - 88, y: y + 34, size: 24, color: theme.ink, weight: 2 });
  text(ctx, COPY.result.cards.main, W / 2, y + 54, { size: 22, weight: 800, align: 'center' });
  text(ctx, COPY.result.tiedBadge, W / 2 + 96, y + 54, { size: 20, weight: 800, align: 'center', color: theme.inkSoft });
  text(ctx, COPY.result.verdictLead, W / 2, y + 112, { size: 24, weight: 500, align: 'center', color: theme.inkSoft });

  mainEntries.forEach((entry, i) => {
    const type = TYPE_BY_ID[entry.typeId];
    const rowY = top + ROW * i;
    roundRect(ctx, MARGIN + 28, rowY, CONTENT - 56, ROW - 14, 20, {
      fill: theme.paperRaised, stroke: type.edge || type.color, strokeWidth: 2, strokeAlpha: 0.5,
    });
    drawMark(ctx, entry.typeId, MARGIN + 76, rowY + (ROW - 14) / 2, 26);
    text(ctx, type.nameJa, MARGIN + 124, rowY + 52, { size: 34, weight: 800 });
    text(ctx, `${entry.percent}%`, W - MARGIN - 56, rowY + 52, { size: 34, weight: 800, align: 'right', color: type.ink });
  });

  const combined = mainEntries.reduce((total, entry) => total + entry.percent, 0);
  text(ctx, COPY.result.verdictCombined(mainEntries.length, combined), W / 2, y + height - 30,
    { size: 22, weight: 700, align: 'center', color: theme.inkSoft });
  return y + height;
}

function summaryStrip(ctx, ranked, y) {
  const column = CONTENT / 7;
  ranked.forEach((entry, i) => {
    const type = TYPE_BY_ID[entry.typeId];
    const cx = MARGIN + column * (i + 0.5);
    drawMark(ctx, entry.typeId, cx, y + 34, 30);
    text(ctx, `${entry.percent}%`, cx, y + 108, { size: 30, weight: 800, align: 'center', color: type.ink });
    text(ctx, type.nameJa, cx, y + 144, { size: 19, weight: 500, align: 'center', color: theme.inkSoft });
  });
  return y + 168;
}

function dnaCard(ctx, group, entry, y) {
  const type = TYPE_BY_ID[entry.typeId];
  const pad = 40;
  const bodyWidth = CONTENT - pad * 2;

  ctx.font = `500 22px ${DISPLAY}`;
  const bodyRows = wrapLines(ctx, type.description, bodyWidth).length;
  let noteHeight = 0;
  if (group.key === 'hidden') {
    ctx.font = `500 20px ${DISPLAY}`;
    noteHeight = 50 + wrapLines(ctx, COPY.result.hiddenNote, bodyWidth).length * 20 * 1.9;
  }
  const height = 244 + bodyRows * 22 * 1.95 + noteHeight + pad;

  roundRect(ctx, MARGIN, y, CONTENT, height, 30, {
    fill: theme.paperRaised, stroke: type.edge || type.color, strokeWidth: 2.5, strokeAlpha: 0.5,
  });

  drawEmblem(ctx, RANK_BADGES[group.key], { x: MARGIN + pad, y: y + pad - 4, size: 26, color: type.ink, weight: 2 });
  text(ctx, group.label, MARGIN + pad + 38, y + pad + 18, { size: 23, weight: 800, color: type.ink });
  if (entry.tied) {
    text(ctx, COPY.result.tiedBadge, MARGIN + CONTENT - pad, y + pad + 18, { size: 20, weight: 700, align: 'right', color: theme.inkFaint });
  }

  drawMark(ctx, entry.typeId, MARGIN + pad + 58, y + 150, 56);
  text(ctx, `${entry.percent}%`, MARGIN + CONTENT - pad, y + 132, { size: 54, weight: 800, align: 'right', color: type.ink });
  text(ctx, type.nameJa, MARGIN + pad + 134, y + 140, { size: 34, weight: 800 });
  text(ctx, type.nameEn.toUpperCase(), MARGIN + pad + 134, y + 174, { size: 17, weight: 500, color: theme.inkFaint });
  text(ctx, type.tagline, MARGIN + pad, y + 232, { size: 23, weight: 700, color: type.ink });

  let cursor = paragraph(ctx, type.description, MARGIN + pad, y + 254, {
    size: 22, weight: 500, color: theme.inkSoft, width: bodyWidth, lineHeight: 1.95,
  });
  if (group.key === 'hidden') {
    text(ctx, COPY.result.hiddenNoteTitle, MARGIN + pad, cursor + 38, { size: 20, weight: 800, color: type.ink });
    cursor = paragraph(ctx, COPY.result.hiddenNote, MARGIN + pad, cursor + 50, {
      size: 20, weight: 500, color: theme.inkFaint, width: bodyWidth, lineHeight: 1.9,
    });
  }
  return y + height;
}

function combinedCard(ctx, group, y) {
  const pad = 40;
  const height = 150 + group.members.length * 52 + pad;
  roundRect(ctx, MARGIN, y, CONTENT, height, 30, {
    fill: theme.paperRaised, stroke: theme.hairline, strokeWidth: 2.5,
  });
  text(ctx, group.label, MARGIN + pad, y + pad + 18, { size: 23, weight: 800, color: theme.inkSoft });
  paragraph(ctx, COPY.result.tiedMany(group.members.length, group.rank), MARGIN + pad, y + pad + 40, {
    size: 20, weight: 500, color: theme.inkFaint, width: CONTENT - pad * 2, lineHeight: 1.85,
  });
  group.members.forEach((entry, i) => {
    const type = TYPE_BY_ID[entry.typeId];
    const rowY = y + 150 + i * 52;
    drawMark(ctx, entry.typeId, MARGIN + pad + 18, rowY, 16);
    text(ctx, type.nameJa, MARGIN + pad + 52, rowY + 9, { size: 24, weight: 700 });
    text(ctx, `${entry.percent}%`, MARGIN + CONTENT - pad, rowY + 9, { size: 24, weight: 800, align: 'right', color: type.ink });
  });
  return y + height;
}

function scanBlock(ctx, mainEntries, y) {
  let cursor = sectionTitle(ctx, COPY.result.scanTitle, y);
  for (const entry of mainEntries) {
    const type = TYPE_BY_ID[entry.typeId];
    for (const [heading, body] of [
      [COPY.result.figureHeading, type.figure],
      [COPY.result.jobsHeading, type.jobs],
    ]) {
      drawEmblem(ctx, EMBLEMS[type.id], { x: MARGIN, y: cursor + 4, size: 22, color: type.ink, weight: 1.8 });
      text(ctx, heading, MARGIN + 34, cursor + 22, { size: 22, weight: 800, color: type.ink });
      cursor = paragraph(ctx, body, MARGIN, cursor + 44, {
        size: 22, weight: 500, color: theme.inkSoft, width: CONTENT, lineHeight: 1.95,
      }) + 26;
    }
  }
  return paragraph(ctx, COPY.result.scanNote, MARGIN, cursor, {
    size: 19, weight: 500, color: theme.inkFaint, width: CONTENT, lineHeight: 1.85,
  });
}

function legend(ctx, ranked, y) {
  let cursor = sectionTitle(ctx, COPY.result.legendTitle, y) + 8;
  for (const entry of ranked) {
    const type = TYPE_BY_ID[entry.typeId];
    roundRect(ctx, MARGIN, cursor, CONTENT, 68, 18, { fill: theme.paperRaised, stroke: theme.hairline, strokeWidth: 1.5 });
    drawMark(ctx, entry.typeId, MARGIN + 42, cursor + 34, 18);
    text(ctx, type.nameJa, MARGIN + 82, cursor + 34, { size: 23, weight: 800 });
    text(ctx, type.nameEn.toUpperCase(), MARGIN + 82, cursor + 56, { size: 14, weight: 500, color: theme.inkFaint });
    text(ctx, `${entry.rank}位`, MARGIN + CONTENT - 130, cursor + 43, { size: 19, weight: 700, align: 'right', color: theme.inkFaint });
    text(ctx, `${entry.percent}%`, MARGIN + CONTENT - 24, cursor + 43, { size: 27, weight: 800, align: 'right', color: type.ink });
    cursor += 78;
  }
  text(ctx, `${COPY.result.total} 100%`, W / 2, cursor + 34, { size: 26, weight: 800, align: 'center', color: theme.inkSoft });
  return cursor + 52;
}

function compose(ctx, result, art) {
  const mainTypes = result.ranked.filter((e) => e.rank === 1);

  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, 0, W, 20000);

  text(ctx, COPY.result.heroCaption, W / 2, 104, { size: 30, weight: 700, align: 'center', color: theme.inkSoft });
  text(ctx, COPY.brand, W / 2, 190, { size: 72, weight: 800, align: 'center' });
  let y = paragraph(ctx, COPY.result.title.replace('\n', ''), MARGIN, 216, {
    size: 26, weight: 500, color: theme.inkSoft, width: CONTENT, align: 'center', lineHeight: 1.7,
  });

  y = verdict(ctx, mainTypes, y + 40);

  const frameWidth = 900;
  const scale = frameWidth / FRAME.width;
  const frameTop = y + 40;
  drawHead(ctx, result.ranked, art, {
    x: (W - frameWidth) / 2 + HEAD_PAD.x * scale,
    y: frameTop + HEAD_PAD.y * scale,
    scale,
  });
  y = frameTop + FRAME.height * scale;

  y = summaryStrip(ctx, result.ranked, y + 12);

  for (const group of cardGroups(result.ranked)) {
    if (group.members.length > TIE_LIST_LIMIT) {
      y = combinedCard(ctx, group, y + 28);
    } else {
      for (const entry of group.members) y = dnaCard(ctx, group, entry, y + 28);
    }
  }

  y = scanBlock(ctx, mainTypes, y + 56);
  y = legend(ctx, result.ranked, y + 48);

  y = paragraph(ctx, COPY.landing.disclaimer, MARGIN, y + 20, {
    size: 18, weight: 500, color: theme.inkFaint, width: CONTENT, lineHeight: 1.85,
  });
  // Where the poster came from, so a saved copy can still be traced back to the quiz.
  const host = typeof location === 'undefined' ? '' : location.host;
  text(ctx, host, W / 2, y + 52, { size: 20, weight: 700, align: 'center', color: theme.inkSoft });

  return Math.ceil(y + 92);
}

// Renders the poster and hands back the canvas, so the PNG and the PDF are the same
// pixels rather than two renders that could drift.
export async function renderPoster(result) {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const art = await loadHeadArt();

  const measure = document.createElement('canvas').getContext('2d');
  const height = compose(measure, result, art);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = height;
  compose(canvas.getContext('2d'), result, art);
  return canvas;
}

export async function renderPosterImage(result) {
  const canvas = await renderPoster(result);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
