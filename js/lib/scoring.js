// Scoring. Keeps 採点ロジック's item rule — a ウズウズしない item scores 6 − answer — and
// keeps largest remainder so the seven displayed percentages total exactly 100 (A12).
// Departs from it in two places, both deliberate and both measured:
//
//   1. A type's positive items are weighted 10 against its reverse item's 7 rather than
//      equally, for score resolution. See POSITIVE_WEIGHT.
//   2. Percentages are not 得点 ÷ 総得点 (B11). See shares().

import { QUESTIONS, ITEMS_PER_TYPE, POSITIVES_PER_TYPE } from '../data/questions.js';
import { TYPE_IDS } from '../data/types.js';
import { clamp } from './geom.js';

// Each step carries the plain 当てはまる wording too: read on its own, ウズウズする／しない
// looks like a different question rather than a degree of the same one.
export const ANSWER_SCALE = [
  { value: 5, label: 'とてもウズウズする', gloss: 'とても当てはまる' },
  { value: 4, label: '少しウズウズする', gloss: '少し当てはまる' },
  { value: 3, label: 'どちらともいえない' },
  { value: 2, label: 'あまりウズウズしない', gloss: 'あまり当てはまらない' },
  { value: 1, label: 'まったくウズウズしない', gloss: 'まったく当てはまらない' },
];

export const itemScore = (answer, reverse) => (reverse ? 6 - answer : answer);

// A type's positive and ウズウズしない items are not interchangeable, so the positive side
// as a whole is weighted 10 against the reverse item's 7 — the positive items state the
// preference directly, while the negatively worded one is the check and the noisier of
// the group.
//
// The split also buys resolution, which is what keeps results off a flat ~20%. The two
// positive items — one ウズウズする, one オフの日 — are averaged, so a type scores
// 5(p₁ + p₂) + 7r: integer arithmetic, and distinct for all 45 answer combinations
// because gcd(5, 7) = 1 and neither term can stride far enough to collide with the other.
// One positive item gave only 25 levels, and real answering clusters at the agreeable end
// of the scale, so types kept landing on identical scores — a third of sessions put three
// or more types in first place.
const POSITIVE_WEIGHT = 10;
const REVERSE_WEIGHT = 7;
const POSITIVE_SHARE = POSITIVE_WEIGHT / POSITIVES_PER_TYPE;
export const SCORE_UNIT = POSITIVE_WEIGHT + REVERSE_WEIGHT;

export function typeScores(answers) {
  const scores = Object.fromEntries(TYPE_IDS.map((id) => [id, 0]));
  for (const question of QUESTIONS) {
    const answer = answers[question.id];
    if (!answer) continue;
    const weight = question.reverse ? REVERSE_WEIGHT : POSITIVE_SHARE;
    scores[question.type] += itemScore(answer, question.reverse) * weight;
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
  const means = TYPE_IDS.map((id) => scores[id] / SCORE_UNIT);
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

// A session asks three items per DNA, so completeness means every type has all three.
export const isComplete = (answers) =>
  TYPE_IDS.every((type) =>
    QUESTIONS.filter((q) => q.type === type && answers[q.id] >= 1 && answers[q.id] <= 5)
      .length >= ITEMS_PER_TYPE);

// Past this many co-ranked types, listing them all reads as "no result" rather than a
// shared one, so the UI collapses them into a single card.
export const TIE_LIST_LIMIT = 2;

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
