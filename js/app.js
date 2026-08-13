import { h, clear } from './lib/dom.js';
import { COPY } from './copy.js';
import { TYPE_IDS, TYPE_BY_ID } from './data/types.js';
import { TOTAL_QUESTIONS, drawSession } from './data/questions.js';
import { buildResult, isComplete } from './lib/scoring.js';
import { encodeSession, decodeSession } from './lib/encode.js';
import { renderLanding } from './screens/landing.js';
import { renderQuiz } from './screens/quiz.js';
import { renderScan } from './screens/scan.js';
import { renderResult } from './screens/result.js';
import { renderShareImage } from './share/canvas.js';
import { renderPoster, renderPosterImage } from './share/poster.js';
import { canvasToPdf } from './share/pdf.js';

const STORAGE_KEY = 'omoro-dna.progress.v1';
const root = document.getElementById('app');

// Routes are resolved against where this module actually lives, so the app works
// served from a domain root or from any subdirectory.
const BASE = new URL('../', import.meta.url).pathname;

const state = {
  picks: [],
  answers: {},
  index: 0,
};

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || typeof saved.answers !== 'object' || !Array.isArray(saved.picks)) return false;
    if (saved.picks.length !== TOTAL_QUESTIONS) return false;
    state.picks = saved.picks;
    state.answers = saved.answers;
    state.index = Number(saved.index) || 0;
    return Object.keys(state.answers).length > 0;
  } catch {
    return false;
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ picks: state.picks, answers: state.answers, index: state.index }));
  } catch {
    /* private mode — progress just won't survive a reload */
  }
}

function mount(node) {
  clear(root);
  root.appendChild(node);
  window.scrollTo(0, 0);
}

function resultUrl(result) {
  const main = result.ranked.find((entry) => entry.rank === 1);
  return `${BASE}result/${main.typeId}/#${encodeSession(state.answers)}`;
}

// A fresh draw each time — see drawSession. Persisted immediately so a reload
// mid-quiz resumes the same seven statements rather than reshuffling them.
function beginSession() {
  state.picks = drawSession();
  state.answers = {};
  state.index = 0;
  saveProgress();
  showQuiz();
}

function showLanding({ replace = false } = {}) {
  const hasProgress = Object.keys(state.answers).length > 0 && !isComplete(state.answers);
  if (location.pathname !== BASE || location.hash) {
    history[replace ? 'replaceState' : 'pushState']({ screen: 'landing' }, '', BASE);
  }
  mount(renderLanding({
    hasProgress,
    onStart: beginSession,
    onResume: showQuiz,
  }));
}

function showQuiz() {
  mount(renderQuiz({
    picks: state.picks,
    answers: state.answers,
    startIndex: Math.min(state.index, TOTAL_QUESTIONS - 1),
    onAnswer: (_id, _value, index) => {
      state.index = Math.min(index + 1, TOTAL_QUESTIONS - 1);
      saveProgress();
    },
    onComplete: () => {
      saveProgress();
      showScan();
    },
    onExit: () => showLanding(),
  }));
}

// TODO(infra): a completed session first exists in full here. Per-employee tracking would
// hook in at this point — identity (SSO or a 社員番号 field) plus a POST of
// encodeSession(state.answers), not the finished scores, so a scoring change can re-score
// history. Settle the privacy question before building it; see README §Handover.
function showScan() {
  mount(renderScan({ onDone: () => showResult(buildResult(state.answers), { push: true }) }));
}

function showResult(result, { push = false } = {}) {
  if (push) history.pushState({ screen: 'result' }, '', resultUrl(result));

  mount(renderResult({
    result,
    actions: shareActions(result),
    onRetake: beginSession,
  }));
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = h('a', { href: url, download: filename });
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoking in the same tick cancels the download in Safari.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// The result URL rather than location.href: on a co-ranked result the address bar may
// still be sitting on the landing path when the panel opens.
const shareUrl = (result) => new URL(resultUrl(result), location.origin).href;

function socialUrl(network, result, mainName) {
  const url = shareUrl(result);
  const text = COPY.result.shareText(mainName);
  if (network === 'x') return `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  if (network === 'line') return `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

function shareActions(result) {
  const main = TYPE_BY_ID[result.ranked.find((entry) => entry.rank === 1).typeId];
  const stem = `omoro-dna-${main.nameEn.toLowerCase()}`;

  const guard = async (status, pending, done, run) => {
    status.textContent = pending;
    try {
      await run();
      status.textContent = done;
    } catch (error) {
      status.textContent = error && error.name === 'AbortError' ? '' : COPY.share.failed;
    }
  };

  return {
    // Level 2 hands the PNG itself to LINE/X/Instagram; the card shape is the one that
    // reads in a feed, so the poster is not what goes here.
    shareImage: (status) => guard(status, COPY.share.preparingImage, '', async () => {
      const blob = await renderShareImage(result);
      const file = new File([blob], `${stem}.png`, { type: 'image/png' });
      await navigator.share({ files: [file], text: COPY.result.shareText(main.nameJa) });
    }),

    savePng: (status) => guard(status, COPY.share.preparingImage, COPY.share.savedImage, async () => {
      download(await renderPosterImage(result), `${stem}.png`);
    }),

    savePdf: (status) => guard(status, COPY.share.preparingPdf, COPY.share.savedPdf, async () => {
      const canvas = await renderPoster(result);
      const pdf = await canvasToPdf(canvas, { title: `OMORO DNA｜${main.nameJa}`, author: COPY.brand });
      download(pdf, `${stem}.pdf`);
    }),

    social: (network) => {
      window.open(socialUrl(network, result, main.nameJa), '_blank', 'noopener,noreferrer');
    },

    copyLink: async (status) => {
      try {
        await navigator.clipboard.writeText(shareUrl(result));
        status.textContent = COPY.result.copied;
      } catch {
        status.textContent = shareUrl(result);
      }
    },
  };
}

function showError() {
  mount(h('section', { class: 'screen screen--error' }, [
    h('p', { class: 'landing-lede' }, COPY.errors.badLink),
    h('button', { class: 'btn btn--primary', type: 'button', onclick: () => showLanding({ replace: true }) }, COPY.errors.toStart),
  ]));
}

// /result/<type>/#<token> — the path picks the prerendered page carrying that type's
// og:image, the hash carries the answers and never reaches a server.
function route() {
  const path = location.pathname.startsWith(BASE)
    ? location.pathname.slice(BASE.length)
    : location.pathname.replace(/^\//, '');
  const match = path.match(/^result\/([a-z]+)\/?$/);
  if (!match) {
    showLanding({ replace: true });
    return;
  }
  if (!TYPE_IDS.includes(match[1])) {
    showError();
    return;
  }
  const answers = decodeSession(location.hash.replace(/^#/, ''));
  if (!answers) {
    showError();
    return;
  }
  state.answers = answers;
  state.picks = Object.keys(answers).map(Number);
  state.index = TOTAL_QUESTIONS - 1;
  showResult(buildResult(answers));
}

window.addEventListener('popstate', route);

loadProgress();
route();
