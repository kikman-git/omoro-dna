// A whole session in 10 URL-safe characters. Each DNA contributes which two of its
// five items were drawn (10 possible pairs) and how each was answered (5×5), so 250
// states per type across seven types. Storing the draw plus the raw answers rather
// than the finished scores means a future change to 採点ロジック re-scores links that
// have already been shared.

import { TYPE_IDS } from '../data/types.js';
import { itemIndex, typeIndex, questionFor, ITEMS_PER_TYPE } from '../data/questions.js';

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const LENGTH = 10;

const PAIRS = [];
for (let a = 0; a < 5; a++) {
  for (let b = a + 1; b < 5; b++) PAIRS.push([a, b]);
}
const STATES_PER_TYPE = BigInt(PAIRS.length * 25);

export function encodeSession(answers) {
  const ids = Object.keys(answers).map(Number).sort((a, b) => a - b);

  let packed = 0n;
  for (let t = TYPE_IDS.length - 1; t >= 0; t--) {
    const drawn = ids.filter((id) => typeIndex(id) === t);
    if (drawn.length !== ITEMS_PER_TYPE) throw new Error(`type ${TYPE_IDS[t]} incomplete`);

    const [low, high] = drawn.map(itemIndex);
    const pair = PAIRS.findIndex(([a, b]) => a === low && b === high);
    const [first, second] = drawn.map((id) => answers[id]);
    if (pair < 0 || !(first >= 1 && first <= 5) || !(second >= 1 && second <= 5)) {
      throw new Error(`type ${TYPE_IDS[t]} unanswered`);
    }
    packed = packed * STATES_PER_TYPE + BigInt(pair * 25 + (first - 1) * 5 + (second - 1));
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
    const pair = PAIRS[Math.floor(state / 25)];
    if (!pair) return null;
    const rest = state % 25;
    const low = questionFor(type, pair[0]);
    const high = questionFor(type, pair[1]);
    if (!low || !high) return null;
    answers[low.id] = Math.floor(rest / 5) + 1;
    answers[high.id] = (rest % 5) + 1;
  }
  return packed === 0n ? answers : null;
}
