import { h, prefersReducedMotion } from '../lib/dom.js';
import { COPY } from '../copy.js';
import { scanScene } from '../illo/scenes.js';
import { TYPES } from '../data/types.js';

const DURATION_MS = 2500;

// 参考｜結果表示前のスキャン演出. B61 caps the wait and requires the still frame to
// carry the same meaning, so reduced motion gets the full illustration held static
// and a much shorter hold.
export function renderScan({ onDone }) {
  const still = prefersReducedMotion();
  const scene = scanScene({ animated: !still });

  const dots = h('div', { class: 'scan-dots' }, TYPES.map((type, i) =>
    h('span', {
      class: 'scan-dot',
      style: `--dot:${type.color};--dot-edge:${type.edge || 'transparent'};--i:${i}`,
      title: type.nameJa,
    })
  ));

  const skip = h('button', { class: 'btn btn--quiet scan-skip', type: 'button', onclick: finish }, COPY.scan.skip);

  const screen = h('section', { class: `screen screen--scan${still ? ' is-still' : ''}` }, [
    h('p', { class: 'scan-badge' }, COPY.scan.badge),
    h('h1', { class: 'scan-title' }, COPY.scan.title),
    h('p', { class: 'scan-subtitle' }, COPY.scan.subtitle),
    h('div', { class: 'scan-stage' }, scene),
    dots,
    h('p', { class: 'scan-footer' }, COPY.scan.footer),
    skip,
  ]);

  let done = false;
  function finish() {
    if (done) return;
    done = true;
    clearTimeout(timer);
    onDone();
  }

  const timer = setTimeout(finish, still ? 900 : DURATION_MS);
  screen.addEventListener('click', finish);

  return screen;
}
