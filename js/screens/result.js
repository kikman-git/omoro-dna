import { h, lines, prefersReducedMotion } from '../lib/dom.js';
import { COPY } from '../copy.js';
import { TYPE_BY_ID } from '../data/types.js';
import { cardGroups, TIE_LIST_LIMIT } from '../lib/scoring.js';
import { brainHero, spiralMark, emblem, waveDivider } from '../illo/scenes.js';
import { EMBLEMS, RANK_BADGES } from '../illo/marks.js';
import { svgRoot, path as svgPath, strokeAttrs } from '../lib/svg.js';

// True brand colour, with a darker ring only where the hue can't hold an edge on
// cream — so つなぐ人 still reads as yellow rather than olive.
const swatch = (type) =>
  h('i', { class: 'dot', style: `--dot:${type.color};--dot-edge:${type.edge || 'transparent'}` });

// Drawn rather than typed: the ⌄ character isn't in the subset font.
const chevron = () =>
  svgRoot({ viewBox: '0 0 12 12', className: 'legend__chevron', width: 12, height: 12 },
    [svgPath('M2.5,4.5 L6,8 L9.5,4.5', strokeAttrs('currentColor', 1.8))]);

// Testers did not realise the analysis continued below the fold, so the answer is
// stated in words at the very top rather than left implicit in the illustration.
function verdict(mainEntries) {
  return mainEntries.length > 1 ? tiedVerdict(mainEntries) : soloVerdict(mainEntries[0]);
}

function soloVerdict(entry) {
  const type = TYPE_BY_ID[entry.typeId];
  return h('div', {
    class: 'verdict',
    style: `--tone:${type.color};--tone-ink:${type.ink}`,
  }, [
    h('span', { class: 'verdict__kind' }, [
      emblem(RANK_BADGES.main, { size: 20, color: type.ink }),
      h('span', {}, COPY.result.cards.main),
    ]),
    h('p', { class: 'verdict__lead' }, COPY.result.verdictLead),
    h('p', { class: 'verdict__name' }, h('strong', {}, type.nameJa)),
    h('p', { class: 'verdict__pct' }, [
      h('strong', {}, String(entry.percent)),
      h('span', {}, '%'),
    ]),
    h('p', { class: 'verdict__tagline' }, type.tagline),
  ]);
}

// Co-ranked mains used to run together as one phrase under a single percentage, which
// read as one compound type scoring that much. Each gets its own row — own ウズ, own
// number — and the pair's total is stated rather than left to be guessed at. The block
// itself stays neutral: tinting it with the first type's colour would rank the tie.
function tiedVerdict(mainEntries) {
  const combined = mainEntries.reduce((total, entry) => total + entry.percent, 0);
  return h('div', { class: 'verdict verdict--tied' }, [
    h('span', { class: 'verdict__kind' }, [
      emblem(RANK_BADGES.main, { size: 20 }),
      h('span', {}, COPY.result.cards.main),
      h('span', { class: 'verdict__badge' }, COPY.result.tiedBadge),
    ]),
    h('p', { class: 'verdict__lead' }, COPY.result.verdictLead),
    h('ul', { class: 'verdict__list' }, mainEntries.map((entry) => {
      const type = TYPE_BY_ID[entry.typeId];
      return h('li', {
        class: 'verdict__row',
        style: `--tone:${type.color};--tone-ink:${type.ink}`,
      }, [
        h('span', { class: 'verdict__row-mark' }, spiralMark(type.id, { size: 44, title: `${type.nameJa}のウズ` })),
        h('span', { class: 'verdict__row-name' }, type.nameJa),
        h('span', { class: 'verdict__row-pct' }, [
          h('strong', {}, String(entry.percent)),
          h('span', {}, '%'),
        ]),
      ]);
    })),
    h('p', { class: 'verdict__combined' }, COPY.result.verdictCombined(mainEntries.length, combined)),
  ]);
}

function scrollCue(targetId) {
  return h('button', {
    class: 'scroll-cue',
    type: 'button',
    onclick: () => {
      const target = document.getElementById(targetId);
      if (target) target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    },
  }, [
    h('span', {}, COPY.result.scrollCue),
    svgRoot({ viewBox: '0 0 16 16', className: 'scroll-cue__arrow', width: 16, height: 16 },
      [svgPath('M3,6 L8,11 L13,6', strokeAttrs('currentColor', 2))]),
  ]);
}

// A wide tie would otherwise render five or more identical cards under one heading.
// Past four co-ranked types the group collapses to a single card that names them all.
function combinedCard(group) {
  return h('article', { class: 'card card--combined' }, [
    h('header', { class: 'card__head' }, [
      h('span', { class: 'card__kind' }, group.label),
      h('span', { class: 'card__tied' }, COPY.result.tiedBadge),
    ]),
    h('p', { class: 'card__combined-note' }, COPY.result.tiedMany(group.members.length, group.rank)),
    h('ul', { class: 'card__combined-list' }, group.members.map((entry) => {
      const type = TYPE_BY_ID[entry.typeId];
      return h('li', { style: `--tone:${type.color};--tone-ink:${type.ink}` }, [
        h('span', { class: 'card__combined-mark' }, spiralMark(type.id, { size: 30 })),
        h('strong', {}, type.nameJa),
        h('span', { class: 'card__combined-pct' }, `${entry.percent}%`),
      ]);
    })),
  ]);
}

function resultCard(group) {
  if (group.members.length > TIE_LIST_LIMIT) return h('div', { class: 'cards-row' }, [combinedCard(group)]);
  return h('div', { class: 'cards-row' }, group.members.map((entry) => {
    const type = TYPE_BY_ID[entry.typeId];
    return h('article', {
      class: 'card',
      style: `--tone:${type.color};--tone-ink:${type.ink}`,
    }, [
      h('header', { class: 'card__head' }, [
        h('span', { class: 'card__badge' }, emblem(RANK_BADGES[group.key], { size: 22, color: type.ink })),
        h('span', { class: 'card__kind' }, group.label),
        entry.tied ? h('span', { class: 'card__tied' }, COPY.result.tiedBadge) : null,
      ]),
      h('div', { class: 'card__mark' }, spiralMark(type.id, { size: 116, title: `${type.nameJa}のウズ` })),
      h('p', { class: 'card__percent' }, [
        h('strong', {}, String(entry.percent)),
        h('span', {}, '%'),
      ]),
      h('h3', { class: 'card__name' }, [
        h('span', { class: 'card__name-ja' }, type.nameJa),
        h('span', { class: 'card__name-en' }, type.nameEn),
      ]),
      h('p', { class: 'card__tagline' }, type.tagline),
      h('p', { class: 'card__body' }, lines(type.description)),
      group.key === 'hidden'
        ? h('div', { class: 'card__note' }, [
            h('h4', { class: 'card__note-title' }, COPY.result.hiddenNoteTitle),
            h('p', {}, COPY.result.hiddenNote),
          ])
        : null,
    ]);
  }));
}

function scanBlock(mainEntries) {
  return h('section', { class: 'omoro-scan' }, [
    h('h2', { class: 'section-title' }, COPY.result.scanTitle),
    ...mainEntries.map((entry) => {
      const type = TYPE_BY_ID[entry.typeId];
      return h('div', { class: 'omoro-scan__body', style: `--tone:${type.color};--tone-ink:${type.ink}` }, [
        h('div', { class: 'omoro-scan__item' }, [
          h('h3', {}, [
            emblem(EMBLEMS[type.id], { size: 18, color: type.ink }),
            h('span', {}, COPY.result.figureHeading),
          ]),
          h('p', {}, type.figure),
        ]),
        h('div', { class: 'omoro-scan__item' }, [
          h('h3', {}, [
            emblem(EMBLEMS[type.id], { size: 18, color: type.ink }),
            h('span', {}, COPY.result.jobsHeading),
          ]),
          h('p', {}, type.jobs),
        ]),
      ]);
    }),
    h('p', { class: 'omoro-scan__note' }, COPY.result.scanNote),
  ]);
}

// Ranks 4–7 are legend-only at rest, exactly as A35 requires; the full 説明 is one
// tap away so the writing for the other five types is still reachable.
function legend(ranked) {
  const rows = ranked.map((entry) => {
    const type = TYPE_BY_ID[entry.typeId];
    const body = h('div', { class: 'legend__body', hidden: true }, [
      h('p', { class: 'legend__tagline' }, type.tagline),
      h('p', {}, lines(type.description)),
    ]);
    const button = h('button', {
      class: 'legend__row',
      type: 'button',
      'aria-expanded': 'false',
      style: `--tone:${type.color};--tone-edge:${type.edge || type.color};--tone-ink:${type.ink}`,
      onclick: () => {
        const open = body.hidden;
        body.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
      },
    }, [
      h('span', { class: 'legend__mark' }, spiralMark(type.id, { size: 34 })),
      h('span', { class: 'legend__name' }, [
        h('strong', {}, type.nameJa),
        h('span', { class: 'legend__en' }, type.nameEn),
      ]),
      h('span', { class: 'legend__rank' }, `${entry.rank}位`),
      h('span', { class: 'legend__percent' }, `${entry.percent}%`),
      chevron(),
    ]);
    return h('li', { class: 'legend__item' }, [button, body]);
  });

  return h('section', { class: 'legend' }, [
    h('h2', { class: 'section-title' }, COPY.result.legendTitle),
    h('p', { class: 'section-hint' }, COPY.result.legendHint),
    h('ul', { class: 'legend__list' }, rows),
    h('p', { class: 'legend__total' }, [
      h('span', {}, COPY.result.total),
      h('strong', {}, '100'),
      h('span', {}, '%'),
    ]),
  ]);
}

// Web Share Level 2 is the only route that hands an actual file to LINE/X/Instagram,
// and it is effectively mobile-only — so the network buttons below it share the result
// URL instead, which carries the per-type og:image and works everywhere.
function canShareFiles() {
  if (!navigator.canShare || !navigator.share) return false;
  try {
    return navigator.canShare({ files: [new File([new Blob()], 'x.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

function sharePanel({ actions, status }) {
  const networks = [
    { key: 'x', label: COPY.share.x },
    { key: 'line', label: COPY.share.line },
    { key: 'facebook', label: COPY.share.facebook },
  ];
  const buttons = [];

  // Rendering the poster takes a couple of seconds, and the only feedback is a line of
  // status text — without this, an impatient second click starts a second render.
  let busy = false;
  const run = (action) => async () => {
    if (busy) return;
    busy = true;
    buttons.forEach((button) => { button.disabled = true; });
    try {
      await action(status);
    } finally {
      busy = false;
      buttons.forEach((button) => { button.disabled = false; });
    }
  };

  const button = (attrs, label) => {
    const node = h('button', attrs, label);
    buttons.push(node);
    return node;
  };

  const shareFiles = canShareFiles();

  return h('div', { class: 'share-panel', id: 'share-panel', hidden: true }, [
    h('div', { class: 'share-panel__group' }, [
      h('h3', { class: 'share-panel__heading' }, COPY.share.snsHeading),
      shareFiles
        ? button({ class: 'btn btn--primary', type: 'button', onclick: run(actions.shareImage) }, COPY.share.shareImage)
        : null,
      shareFiles ? h('p', { class: 'share-panel__hint' }, COPY.share.shareImageHint) : null,
      h('div', { class: 'share-networks' }, networks.map((network) =>
        button({
          class: `share-network share-network--${network.key}`,
          type: 'button',
          onclick: () => actions.social(network.key),
        }, network.label)
      )),
      button({ class: 'btn btn--ghost', type: 'button', onclick: run(actions.copyLink) }, COPY.result.copyLink),
    ]),
    h('div', { class: 'share-panel__group' }, [
      h('h3', { class: 'share-panel__heading' }, COPY.share.saveHeading),
      h('p', { class: 'share-panel__hint' }, COPY.share.saveHint),
      h('div', { class: 'share-saves' }, [
        button({ class: 'btn btn--ghost', type: 'button', onclick: run(actions.savePng) }, COPY.share.savePng),
        button({ class: 'btn btn--ghost', type: 'button', onclick: run(actions.savePdf) }, COPY.share.savePdf),
      ]),
    ]),
    status,
  ]);
}

export function renderResult({ result, actions, onRetake }) {
  const groups = cardGroups(result.ranked);
  const mainTypes = result.ranked.filter((e) => e.rank === 1);

  const status = h('p', { class: 'share-status', role: 'status' });
  const panel = sharePanel({ actions, status });
  const shareToggle = h('button', {
    class: 'btn btn--primary',
    type: 'button',
    'aria-expanded': 'false',
    'aria-controls': 'share-panel',
    onclick: () => {
      const open = panel.hidden;
      panel.hidden = !open;
      shareToggle.setAttribute('aria-expanded', String(open));
      shareToggle.textContent = open ? COPY.share.close : COPY.result.share;
      if (open) panel.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
    },
  }, COPY.result.share);

  return h('section', { class: 'screen screen--result' }, [
    h('header', { class: 'result-head' }, [
      h('p', { class: 'brand-kicker' }, COPY.result.heroCaption),
      h('h1', { class: 'result-title' }, lines(COPY.result.title)),
    ]),
    verdict(mainTypes),
    h('div', { class: 'result-hero' }, brainHero(result.ranked, { seed: 11 })),
    h('div', { class: 'summary-strip' }, [
      ...result.ranked.map((entry) => {
        const type = TYPE_BY_ID[entry.typeId];
        return h('span', { class: 'summary-chip' }, [
          swatch(type),
          h('span', { class: 'summary-chip__name' }, type.nameJa),
          h('span', { class: 'summary-chip__pct' }, `${entry.percent}%`),
        ]);
      }),
    ]),
    scrollCue('dna-cards'),
    h('div', { class: 'cards', id: 'dna-cards' }, groups.map(resultCard)),
    scanBlock(mainTypes),
    waveDivider(720),
    legend(result.ranked),
    h('div', { class: 'result-actions' }, [
      shareToggle,
      panel,
      h('button', { class: 'btn btn--quiet', type: 'button', onclick: onRetake }, COPY.result.retake),
    ]),
    h('p', { class: 'landing-disclaimer' }, COPY.landing.disclaimer),
  ]);
}
