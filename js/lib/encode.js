// A whole session in 8 URL-safe characters. Each DNA contributes which of its four
// ウズウズする items was drawn and how both that item and its ウズウズしない counterpart
// were answered — 4 × 5 × 5 = 100 states per type, seven types. Storing the draw plus
// the raw answers rather than the finished scores means a future change to the scoring
// re-scores links that have already been shared.

import { TYPE_IDS } from '../data/types.js';
import {
  itemIndex,
  typeIndex,
  questionFor,
  questionById,
  POSITIVE_ITEMS,
  REVERSE_ITEM,
} from '../data/questions.js';

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const LENGTH = 8;
const STATES_PER_TYPE = BigInt(POSITIVE_ITEMS.length * 25);

export function encodeSession(answers) {
  const ids = Object.keys(answers).map(Number);

  let packed = 0n;
  for (let t = TYPE_IDS.length - 1; t >= 0; t--) {
    const drawn = ids.filter((id) => typeIndex(id) === t).map(questionById);
    const positive = drawn.find((item) => item && !item.reverse);
    const reverse = drawn.find((item) => item && item.reverse);
    if (!positive || !reverse) throw new Error(`type ${TYPE_IDS[t]} incomplete`);

    const slot = POSITIVE_ITEMS.indexOf(itemIndex(positive.id));
    const up = answers[positive.id];
    const down = answers[reverse.id];
    if (slot < 0 || !(up >= 1 && up <= 5) || !(down >= 1 && down <= 5)) {
      throw new Error(`type ${TYPE_IDS[t]} unanswered`);
    }
    packed = packed * STATES_PER_TYPE + BigInt(slot * 25 + (up - 1) * 5 + (down - 1));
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
    const positive = questionFor(type, POSITIVE_ITEMS[Math.floor(state / 25)]);
    const reverse = questionFor(type, REVERSE_ITEM);
    if (!positive || !reverse) return null;
    const rest = state % 25;
    answers[positive.id] = Math.floor(rest / 5) + 1;
    answers[reverse.id] = (rest % 5) + 1;
  }
  return packed === 0n ? answers : null;
}
