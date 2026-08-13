# OMORO DNA スキャン

A Japanese personality quiz built from `OMORO_DNA_7タイプ_35問_最終校正版.xlsx`. Twenty-one
questions read which of seven "ウズ" (whorls) are spinning in your head, and the result
screen draws them inside the original head illustration from the spec's rough.

Static site — no build step, no framework, no backend, no analytics.

## Running it

```sh
python3 tools/serve.py
```

Then open <http://localhost:8787/>. ES modules need to be served over HTTP; opening
`index.html` from Finder will not work. `tools/serve.py` is `http.server` plus
`Cache-Control: no-store`, without which Chrome keeps serving edited modules from cache.

| Path | What it is |
| --- | --- |
| `/` | Landing → quiz → scan → result |
| `/style.html` | Illustration style guide: palette contrast, the seven ウズ in colour and greyscale, slot layout, hero at three answer distributions |
| `/tools/og-generator.html` | Regenerates the link-preview images (see below) |

日本語版の仕様差分メモ: [`docs/採点ロジックの変更点.md`](docs/採点ロジックの変更点.md)

## How it works

**Session.** Each run asks **three items per DNA** — two ウズウズする items drawn from that
type's four, plus that type's single ウズウズしない item — so 21 questions cover all seven
types and every type is measured the same way. Drawing three at random instead would give
some types a reverse item and others none, so a type's score would swing on the shuffle
rather than on the person. The running order is three passes over the shuffled types, so no
two adjacent questions share a DNA; the sheet's own order groups all five items of a type
together with the reverse item always third, which invites consistency bias and makes the
mechanic visible.

Two positive items rather than one is what keeps the result off a flat ~20%; see *Item
weighting*. Four would use the entire positive pool and leave nothing to draw, so every
session would ask the identical 35 questions. Two leaves six distinct draws per type.

**Scoring** (`js/lib/scoring.js`) keeps 採点ロジック's item rule — a ウズウズしない item scores
`6 − answer` — and keeps largest remainder so the seven percentages total exactly 100 (A12).
It departs from the sheet in two measured places.

*Item weighting.* A type's positive side is weighted **10** against its reverse item's **7**
— the positive items state the preference, the negated one is the check and the noisier of
the group. The two positive items are averaged, so a type scores `5(p₁ + p₂) + 7r`. That is
integer arithmetic, and distinct for all **45** answer combinations, because `gcd(5, 7) = 1`
and neither term can stride far enough to collide with the other.

Resolution is the whole point. Ties are not cosmetic here: co-ranked types split the
display evenly, so five types on an identical score renders as 「19%」 five times over, which
is what a flat result actually is. One positive item per type gave only 25 reachable scores,
and the failure mode is worse than uniform-random testing suggests — every item is
flattering, so real answering clusters at 4–5 and truncates against the ceiling, landing
types on identical scores far more often than chance would:

| Rank-1 group | 14 questions | 21 questions |
| --- | --- | --- |
| *uniform random answers* | | |
| any tie for first | 13.5% | **7.9%** |
| three or more tied | 0.9% | **0.6%** |
| *simulated respondents, typical* | | |
| any tie for first | 41.0% | **28.6%** |
| three or more tied | 11.8% | **6.4%** |
| *simulated respondents, agreeable (uses only 4–5)* | | |
| any tie for first | 65.4% | **52.6%** |
| three or more tied | 32.8% | **22.7%** |

Two-way ties are left alone — B32 explicitly prefers co-ranks to a forced winner, and
「かなえる人 と そだてる人」 reads fine. Past two, the verdict says 「Nタイプが同率トップ」 and the
cards collapse into one panel rather than repeating メインDNA four times.

Twenty-one is where the marginal return falls off. Going to 28 or 35 keeps trimming ties
(12.0% then 8.9% three-way for the agreeable group) and lifts retest agreement on the main
DNA from 53% to 57% and 63%, but costs a third more questions each time and, at 35, the
randomised draw entirely. The agreeable case is the one still worth watching: roughly a
quarter of those sessions land the top type at 25% or below. Lowering `SPREAD_FLOOR` and
`TEMPERATURE` would move that number, but only by restating the same ranking more
confidently — the ranking itself would be no more reliable.

*Percentages.* Also **deliberately departs from B11**.

B11 specifies `得点 ÷ 総得点 × 100`. That divides absolute scores, and every type carries a
floor of two points while real people answer within a narrow band, so a type you love and a
type you merely tolerate land barely 1.6× apart. Spread over seven types, every result came
out a flat ~14–17% split no matter how differently you answered.

Instead each type is scored against **the respondent's own average, divided by their own
spread**. Centring is the standard ipsative correction — it cancels acquiescence, the habit
of rating everything high or everything low. Dividing by the spread is what makes the result
depend on the *shape* of someone's preferences rather than the range they happened to use:
because each type pairs a positive item with its reverse item, anyone who sits on the fence
for the negatively-worded half lands all seven means within half a point, and no absolute
scale can separate that. A temperature then sharpens the standardised gap, with a little
uniform mixed back so last place reads as quiet rather than absent.

`TEMPERATURE`, `FLOOR_MIX`, `SPREAD_FLOOR` and `Z_CAP` at the top of the file are the knobs —
lower temperature means a more dominant winner.

| You answered | Result |
| --- | --- |
| two loves, fence-sat the reverse items | 38/38/5/5/5/5/4 |
| the same two loves, answered consistently | 39/39/5/5/4/4/4 |
| one clear love | 62/7/7/6/6/6/6 |
| one clear dislike, rest even | 17/16/16/16/16/16/3 |
| three-way top | 28/28/28/4/4/4/4 |
| the same answer to everything | 15/15/14/14/14/14/14 |

The first two rows matter: standardising makes the result robust to *how* someone treats the
reverse-worded items, which it was not before. The last row is intentional — identical
answers carry no signal, so the result stays flat rather than inventing a winner. Across
30,000 random sessions the top type medians 40%; against simulated respondents it medians
36%, or 31% for the agreeable group.

Largest remainder still makes the seven displayed values total exactly 100 (A12), and ties
co-rank (standard competition ranking) per B32 rather than being broken.

**Result URL.** `/result/<type>/#<12-char token>`. The path selects a prerendered page
carrying that type's `og:image`; the hash packs which two ウズウズする items each DNA drew and
how all three items were answered — `C(4,2) × 5³` = 750 states per type — and never reaches a
server. Storing the draw and raw answers means a future scoring change re-scores links
already shared.

**Result screen.** The winning DNA is stated in words in a banner directly under the title,
above the fold — testers seeing only the illustration did not realise the analysis continued
below — followed by the brain, the seven-way summary, and a 「くわしく見る」 button that scrolls
to the three cards.

**Share image.** `js/share/canvas.js` renders 1080×1920 containing the title, the brain, the
top three DNA and all seven percentages (A39). Web Share API Level 2 hands the PNG to
LINE/X on mobile; desktop downloads it.

## Illustration

The head is the **original artwork from the spec's roughs**, not a redraw.
`tools/extract-line-art.py` isolates the line work by thresholding on darkness and dropping
saturated pixels — the outline is near-black and unsaturated while every ウズ is either
saturated or mid-grey — producing `assets/head.png` and `assets/head-scan.png` with
transparent interiors that live ウズ are placed into.

The seven ウズ are parametric SVG (`js/illo/spirals.js`). Each type has its own drawn
character, not just its own hue, so the set stays readable in greyscale and for colour-blind
viewers — which is what A35 (`色だけで識別させない`) asks for:

| DNA | Shape |
| --- | --- |
| かなえる人 | groove widens the further out it travels |
| そだてる人 | even, full-bodied coil with a faint sway |
| うごかす人 | comet — heavy body, tail to a point, speed streaks |
| つなぐ人 | two arms winding out of one centre |
| 整理する人 | many turns, exactly even spacing, constant width |
| みつける人 | solid centre breaking into a trail of dots |
| えがく人 | one brush stroke that breathes and lifts off |

Every shape is emitted as SVG path data so `new Path2D(d)` reuses the identical geometry in
the share canvas — one implementation, two outputs.

### Colour

Six of the spec's seven colours are the Okabe–Ito colour-universal palette; `#7A7A7A` for
整理する人 is the one substitution. On the cream ground only Visionary's blue clears 4.5:1 for
body text, so every type also carries a darkened `ink` for text and hairlines. つなぐ人's
`#F0E442` has just **1.2:1** against cream and disappears as a *shape*, so it keeps the brand
yellow and gains a `#9C8700` edge. `/style.html` §1 and §4 show the measurements.

Light theme only — a dark inversion would break the contrast tuning A40 depends on.

## Type

Zen Maru Gothic (SIL OFL), self-hosted and subset to the ~650 glyphs the app can render.
Everything it displays is known ahead of time, so three weights fit in ~300KB total.

```sh
./tools/subset-fonts.sh    # re-run after changing any copy
```

## Link previews

Seven per-type cards plus a site card, at 1200×630:

```sh
python3 tools/og-writer.py        # in one terminal
# open http://localhost:8787/tools/og-generator.html
```

The generator writes straight into `og/`. Re-run only when the copy or palette changes.

## Before deploying

1. **Set the origin.** `og:image` must be an absolute URL. `result/*/index.html` currently
   carries the placeholder `https://omoro-dna.example` — replace it (the generator in
   `tools/` that produced those files has the constant near the top).
2. Any static host works, and the folder does **not** have to sit at a domain root —
   assets resolve relative to their own location and routes resolve against
   `import.meta.url`, so `example.com/` and `example.com/preview/omoro/` both work.
3. Nothing else. There is no build, no environment config and no server.

Opening `index.html` from Finder will **not** work and cannot be made to: browsers block
`<script type="module">` on the `file://` origin. It needs a host, or `tools/serve.py`.

## Layout

```
index.html              landing / quiz / scan / result (single page)
style.html              illustration style guide
result/<type>/          7 prerendered pages, each carrying its own og:image
og/                     generated link-preview images
assets/head*.png        line art extracted from the spec roughs
assets/fonts/           subset Zen Maru Gothic
css/tokens.css          palette, type, spacing, font-face
css/app.css             app styles
js/data/                the 7 types and 35 questions, verbatim from the sheet
js/lib/                 scoring, URL encoding, path geometry, DOM/SVG helpers
js/illo/                spirals, head geometry, marks, composed scenes
js/screens/             landing, quiz, scan, result
js/share/canvas.js      1080×1920 share image
tools/                  line-art extraction, font subsetting, OG generation
```

## Note on the diagnostic

Per B34, this does not classify people. It exists so someone can notice what they find
「おもろい」 and talk about it.
