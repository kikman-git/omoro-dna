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

function showScan() {
  mount(renderScan({ onDone: () => showResult(buildResult(state.answers), { push: true }) }));
}

function showResult(result, { push = false } = {}) {
  if (push) history.pushState({ screen: 'result' }, '', resultUrl(result));

  mount(renderResult({
    result,
    onShare: (status) => shareResult(result, status),
    onCopyLink: async (status) => {
      try {
        await navigator.clipboard.writeText(location.href);
        status.textContent = COPY.result.copied;
      } catch {
        status.textContent = location.href;
      }
    },
    onRetake: beginSession,
  }));
}

async function shareResult(result, status) {
  const main = TYPE_BY_ID[result.ranked.find((entry) => entry.rank === 1).typeId];
  status.textContent = COPY.result.sharePreparing;
  try {
    const blob = await renderShareImage(result);
    const file = new File([blob], 'omoro-dna.png', { type: 'image/png' });
    const payload = { files: [file], text: COPY.result.shareText(main.nameJa) };

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share(payload);
      status.textContent = '';
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = h('a', { href: url, download: 'omoro-dna.png' });
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    status.textContent = COPY.result.shareSaved;
  } catch (error) {
    if (error && error.name === 'AbortError') {
      status.textContent = '';
      return;
    }
    status.textContent = COPY.errors.badLink;
  }
}

function showError() {
  mount(h('section', { class: 'screen screen--error' }, [
    h('p', { class: 'landing-lede' }, COPY.errors.badLink),
    h('button', { class: 'btn btn--primary', type: 'button', onclick: () => showLanding({ replace: true }) }, COPY.errors.toStart),
  ]));
}

// /result/<type>/#<12-char token> — the path picks the prerendered page carrying
// that type's og:image, the hash carries the answers and never reaches a server.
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
