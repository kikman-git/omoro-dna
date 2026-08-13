// A whole session in eleven URL-safe characters. Each DNA contributes which of its five
// ウズウズする items was drawn and how that one, its オフの日 item and its ウズウズしない
// item were answered — C(5,1) × 5³ = 625 states per type, seven types. Storing the draw
// plus the raw answers rather than the finished scores means a future change to the
// scoring re-scores links that have already been shared.

import { TYPE_IDS } from '../data/types.js';
import {
  itemIndex,
  questionFor,
  questionById,
  WORK_ITEMS,
  WORK_PER_TYPE,
  OFFDAY_ITEM,
  REVERSE_ITEM,
  ITEMS_PER_TYPE,
} from '../data/questions.js';

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';

// Which ウズウズする items were drawn, as an index into the sorted combinations. Order of
// presentation is not stored: the result page re-scores rather than replays.
function combinations(n, k) {
  const out = [];
  (function walk(start, acc) {
    if (acc.length === k) return out.push(acc);
    for (let i = start; i < n; i++) walk(i + 1, [...acc, i]);
  })(0, []);
  return out;
}

const DRAWS = combinations(WORK_ITEMS.length, WORK_PER_TYPE);
const ANSWER_STATES = 5 ** ITEMS_PER_TYPE;
const STATES_PER_TYPE = BigInt(DRAWS.length * ANSWER_STATES);

const LENGTH = (() => {
  let remaining = STATES_PER_TYPE ** BigInt(TYPE_IDS.length) - 1n;
  let digits = 0;
  while (remaining > 0n) { remaining /= 64n; digits++; }
  return digits;
})();

export function encodeSession(answers) {
  const ids = Object.keys(answers).map(Number);

  let packed = 0n;
  for (let t = TYPE_IDS.length - 1; t >= 0; t--) {
    const drawn = ids.map(questionById).filter((item) => item && item.type === TYPE_IDS[t]);
    const work = drawn.filter((item) => WORK_ITEMS.includes(itemIndex(item.id))).sort((a, b) => a.id - b.id);
    const offday = drawn.find((item) => itemIndex(item.id) === OFFDAY_ITEM);
    const reverse = drawn.find((item) => itemIndex(item.id) === REVERSE_ITEM);
    if (work.length !== WORK_PER_TYPE || !offday || !reverse) {
      throw new Error(`type ${TYPE_IDS[t]} incomplete`);
    }

    const slots = work.map((item) => WORK_ITEMS.indexOf(itemIndex(item.id)));
    const draw = DRAWS.findIndex((combo) => combo.every((slot, i) => slot === slots[i]));
    const values = [...work.map((item) => answers[item.id]), answers[offday.id], answers[reverse.id]];
    if (draw < 0 || values.some((v) => !(v >= 1 && v <= 5))) {
      throw new Error(`type ${TYPE_IDS[t]} unanswered`);
    }

    const state = values.reduce((acc, v) => acc * 5 + (v - 1), draw);
    packed = packed * STATES_PER_TYPE + BigInt(state);
  }

  let out = '';
  while (packed > 0n) {
    out = ALPHABET[Number(packed % 64n)] + out;
    packed /= 64n;
  }
  return out.padStart(LENGTH, '0');
}

export function decodeSession(token) {
  if (typeof token !== 'string' || token.length !== LENGTH) return null;
  let packed = 0n;
  for (const char of token) {
    const digit = ALPHABET.indexOf(char);
    if (digit < 0) return null;
    packed = packed * 64n + BigInt(digit);
  }

  const answers = {};
  for (const type of TYPE_IDS) {
    const state = Number(packed % STATES_PER_TYPE);
    packed /= STATES_PER_TYPE;

    const combo = DRAWS[Math.floor(state / ANSWER_STATES)];
    if (!combo) return null;
    const questions = [
      ...combo.map((slot) => questionFor(type, WORK_ITEMS[slot])),
      questionFor(type, OFFDAY_ITEM),
      questionFor(type, REVERSE_ITEM),
    ];
    if (questions.some((question) => !question)) return null;

    let rest = state % ANSWER_STATES;
    for (let i = questions.length - 1; i >= 0; i--) {
      answers[questions[i].id] = (rest % 5) + 1;
      rest = Math.floor(rest / 5);
    }
  }
  // Anything left over encoded a value past the last valid session.
  return packed === 0n ? answers : null;
}
