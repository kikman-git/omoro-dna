import { h, lines } from '../lib/dom.js';
import { COPY } from '../copy.js';
import { brainHero, waveDivider } from '../illo/scenes.js';
import { TYPE_IDS } from '../data/types.js';

// A neutral, non-diagnostic brain: every ウズ the same weight. Showing a real
// distribution here would prime answers, and naming the types would let people
// aim for the one they want.
const IDLE_DISTRIBUTION = TYPE_IDS.map((typeId) => ({ typeId, percent: 14 }));

export function renderLanding({ hasProgress, onStart, onResume }) {
  const hero = brainHero(IDLE_DISTRIBUTION, { seed: 5 });
  hero.classList.add('hero-idle');

  return h('section', { class: 'screen screen--landing' }, [
    h('div', { class: 'landing-hero' }, [
      h('p', { class: 'brand-kicker' }, COPY.brandSub),
      h('h1', { class: 'brand-wordmark' }, COPY.brand),
      hero,
    ]),
    h('div', { class: 'landing-actions' }, [
      h('p', { class: 'landing-lede' }, lines(COPY.landing.lede)),
      h('p', { class: 'landing-meta' }, COPY.landing.meta),
      h('p', { class: 'landing-fresh' }, COPY.landing.freshDraw),
      hasProgress
        ? h('div', { class: 'button-stack' }, [
            h('button', { class: 'btn btn--primary', type: 'button', onclick: onResume }, COPY.landing.resume),
            h('button', { class: 'btn btn--quiet', type: 'button', onclick: onStart }, COPY.landing.restartFresh),
          ])
        : h('button', { class: 'btn btn--primary', type: 'button', onclick: onStart }, COPY.landing.start),
    ]),
    waveDivider(720),
    h('div', { class: 'landing-about' }, [
      h('h2', {}, COPY.landing.aboutTitle),
      ...COPY.landing.aboutBody.split('\n\n').map((para) => h('p', {}, lines(para))),
      h('p', { class: 'landing-disclaimer' }, COPY.landing.disclaimer),
    ]),
  ]);
}
