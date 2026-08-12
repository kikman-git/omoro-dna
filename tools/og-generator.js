// Renders the seven per-type link-preview images. Run once (and again only if the
// copy or palette changes) with tools/og-writer.py listening.

import { TYPES } from '../js/data/types.js';
import { COPY } from '../js/copy.js';
import { theme } from '../js/lib/theme.js';
import { spiralPlacement } from '../js/illo/scenes.js';

const W = 1200;
const H = 630;
const DISPLAY = 'Zen Maru Gothic, Hiragino Maru Gothic ProN, Hiragino Sans, sans-serif';
const WRITER = 'http://127.0.0.1:8788';

const log = document.getElementById('log');
const out = document.getElementById('out');
const say = (line) => { log.textContent += line + '\n'; };

function render(type) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, 0, W, H);

  const { shapes, center } = spiralPlacement(type.id, 190, -0.2);
  ctx.save();
  ctx.translate(250 - center[0], H / 2 - center[1]);
  for (const shape of shapes) {
    ctx.globalAlpha = shape.opacity ?? 1;
    ctx.fillStyle = type.color;
    ctx.fill(new Path2D(shape.d));
    ctx.globalAlpha = 1;
    if (type.edge) {
      ctx.strokeStyle = type.edge;
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.stroke(new Path2D(shape.d));
    }
  }
  ctx.restore();

  const text = (value, x, y, size, weight, color) => {
    ctx.font = `${weight} ${size}px ${DISPLAY}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.fillText(value, x, y);
  };

  text(COPY.brand, 520, 168, 54, 800, theme.ink);
  text(COPY.brandSub, 520, 216, 26, 500, theme.inkSoft);
  text(type.nameJa, 520, 330, 76, 800, type.ink);
  text(type.nameEn.toUpperCase(), 520, 376, 24, 700, theme.inkFaint);
  text(type.tagline, 520, 452, 30, 500, theme.ink);
  text(COPY.landing.meta, 520, 528, 24, 700, theme.inkSoft);

  return canvas;
}

if (document.fonts && document.fonts.ready) await document.fonts.ready;

for (const type of TYPES) {
  const canvas = render(type);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const img = document.createElement('img');
  img.src = URL.createObjectURL(blob);
  img.alt = `${type.nameJa} のOG画像`;
  out.appendChild(img);
  try {
    await fetch(`${WRITER}/${type.id}.png`, { method: 'PUT', body: blob });
    say(`og/${type.id}.png を保存しました (${(blob.size / 1024).toFixed(0)}KB)`);
  } catch {
    say(`og/${type.id}.png は保存できませんでした — tools/og-writer.py が起動していません`);
  }
}

// The site-level card names no single DNA — it shows all seven.
function renderSite() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, 0, W, H);

  const text = (value, y, size, weight, color) => {
    ctx.font = `${weight} ${size}px ${DISPLAY}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(value, W / 2, y);
  };

  text(COPY.brandSub, 132, 30, 700, theme.inkSoft);
  text(COPY.brand, 216, 76, 800, theme.ink);
  text('あなたが「おもろい」と感じる瞬間から、頭の中の7つのウズを読み取ります。', 282, 26, 500, theme.inkSoft);

  const step = 150;
  TYPES.forEach((type, i) => {
    const { shapes, center } = spiralPlacement(type.id, 52, -0.2);
    ctx.save();
    ctx.translate(W / 2 - step * 3 + step * i - center[0], 424 - center[1]);
    for (const shape of shapes) {
      ctx.globalAlpha = shape.opacity ?? 1;
      ctx.fillStyle = type.color;
      ctx.fill(new Path2D(shape.d));
      ctx.globalAlpha = 1;
      if (type.edge) {
        ctx.strokeStyle = type.edge;
        ctx.lineWidth = 2.4;
        ctx.lineJoin = 'round';
        ctx.stroke(new Path2D(shape.d));
      }
    }
    ctx.restore();
  });

  text(COPY.landing.meta, 552, 26, 700, theme.inkSoft);
  return canvas;
}

const site = renderSite();
out.prepend(Object.assign(document.createElement('img'), {
  src: URL.createObjectURL(await new Promise((r) => site.toBlob(r, 'image/png'))),
  alt: 'サイト全体のOG画像',
}));
try {
  const blob = await new Promise((r) => site.toBlob(r, 'image/png'));
  await fetch(`${WRITER}/omoro-dna.png`, { method: 'PUT', body: blob });
  say('og/omoro-dna.png を保存しました（トップページ用）');
} catch {
  say('og/omoro-dna.png は保存できませんでした');
}
