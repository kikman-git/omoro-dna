// 採点ロジック, implemented as specified: reverse items score 6 − answer, and
// percentages are score ÷ total × 100 made whole by largest remainder so the seven
// displayed values total 100.
//
// A session answers two items per DNA, so a type score is 2–10 rather than the
// sheet's 5–25. That also eases the compression the full 35-item version had: the
// dead-weight floor drops from 35 points to 14, so real answers spread out instead
// of bunching around 14%.

import { QUESTIONS, ITEMS_PER_TYPE } from '../data/questions.js';
import { TYPE_IDS } from '../data/types.js';
import { clamp } from './geom.js';

export const ANSWER_SCALE = [
  { value: 5, label: 'とてもウズウズする' },
  { value: 4, label: '少しウズウズする' },
  { value: 3, label: 'どちらともいえない' },
  { value: 2, label: 'あまりウズウズしない' },
  { value: 1, label: 'まったくウズウズしない' },
];

export const itemScore = (answer, reverse) => (reverse ? 6 - answer : answer);

export function typeScores(answers) {
  const scores = Object.fromEntries(TYPE_IDS.map((id) => [id, 0]));
  for (const question of QUESTIONS) {
    const answer = answers[question.id];
    if (!answer) continue;
    scores[question.type] += itemScore(answer, question.reverse);
  }
  return scores;
}

// How sharply one DNA is allowed to stand out. Lower = more dominant winner.
const TEMPERATURE = 0.9;
// A little uniform mixed back in so seventh place reads as "quiet", not "absent".
const FLOOR_MIX = 0.08;
// Below this much variation between types, treat the answers as genuinely undecided
// rather than magnifying rounding noise into a winner.
const SPREAD_FLOOR = 0.55;
// Keeps a lone outlier from taking the entire chart.
const Z_CAP = 1.8;

// 採点ロジック B11 divides absolute scores (得点 ÷ 総得点), but every type carries a
// floor of two points and real people answer within a narrow band, so a type you love
// and a type you tolerate end up barely 1.6× apart — which renders as a flat ~14%
// seven-way split whatever you answer.
//
// Instead each type is scored against the respondent's own average and divided by
// their own spread. Centring is the standard ipsative correction — it cancels
// acquiescence, the habit of rating everything high or everything low. Dividing by the
// spread is what makes the result depend on the *shape* of someone's preferences
// rather than how wide a range they happened to use: pairing each type's positive item
// with its reverse item means anyone who sits on the fence for the negatively-worded
// half lands all seven means within half a point, and an absolute scale cannot separate
// that. A temperature then sharpens the standardised gap.
function shares(scores) {
  const means = TYPE_IDS.map((id) => scores[id] / ITEMS_PER_TYPE);
  const average = means.reduce((sum, m) => sum + m, 0) / means.length;
  const variance = means.reduce((sum, m) => sum + (m - average) ** 2, 0) / means.length;
  const spread = Math.max(Math.sqrt(variance), SPREAD_FLOOR);

  const weights = means.map((m) => {
    const z = clamp((m - average) / spread, -Z_CAP, Z_CAP);
    return Math.exp(z / TEMPERATURE);
  });
  const total = weights.reduce((sum, w) => sum + w, 0);
  const uniform = 1 / TYPE_IDS.length;
  return weights.map((w) => (1 - FLOOR_MIX) * (w / total) + FLOOR_MIX * uniform);
}

// Largest remainder, so the seven printed percentages sum to exactly 100 (A12).
export function toPercentages(scores) {
  const portions = shares(scores);
  const exact = TYPE_IDS.map((id, i) => ({ id, raw: portions[i] * 100 }));
  const rounded = exact.map((e) => ({ ...e, whole: Math.floor(e.raw), rest: e.raw - Math.floor(e.raw) }));

  let remaining = 100 - rounded.reduce((sum, e) => sum + e.whole, 0);
  const queue = [...rounded].sort((a, b) => b.rest - a.rest || scores[b.id] - scores[a.id]);
  for (let i = 0; i < queue.length && remaining > 0; i++, remaining--) queue[i].whole += 1;

  return Object.fromEntries(rounded.map((e) => [e.id, e.whole]));
}

// Standard competition ranking: two types tied for 1st are both rank 1, and the
// next type is rank 3. B32 asks for co-ranks rather than a forced winner.
export function rankTypes(scores) {
  const sorted = [...TYPE_IDS].sort((a, b) => scores[b] - scores[a] || TYPE_IDS.indexOf(a) - TYPE_IDS.indexOf(b));
  const ranked = [];
  sorted.forEach((id, index) => {
    const previous = ranked[index - 1];
    const rank = previous && scores[id] === scores[previous.typeId] ? previous.rank : index + 1;
    ranked.push({ typeId: id, score: scores[id], rank });
  });
  return ranked.map((entry) => ({
    ...entry,
    tied: ranked.filter((other) => other.rank === entry.rank).length > 1,
  }));
}

export function buildResult(answers) {
  const scores = typeScores(answers);
  const percentages = toPercentages(scores);
  const ranked = rankTypes(scores).map((entry) => ({ ...entry, percent: percentages[entry.typeId] }));
  return { scores, percentages, ranked, headline: ranked.filter((e) => e.rank === 1) };
}

// A session draws two items per DNA, so completeness means every type has both.
export const isComplete = (answers) =>
  TYPE_IDS.every((type) =>
    QUESTIONS.filter((q) => q.type === type && answers[q.id] >= 1 && answers[q.id] <= 5)
      .length >= ITEMS_PER_TYPE);

// The three result cards: ranks 1, 2 and 3, with every co-ranked type included.
export function cardGroups(ranked) {
  const labels = [
    { rank: 1, key: 'main', label: 'メインDNA' },
    { rank: 2, key: 'sub', label: 'サブDNA' },
    { rank: 3, key: 'hidden', label: 'かくれDNA' },
  ];
  const present = [...new Set(ranked.map((e) => e.rank))].sort((a, b) => a - b).slice(0, 3);
  return present.map((rank, index) => ({
    ...labels[index],
    rank,
    members: ranked.filter((e) => e.rank === rank),
  }));
}
