# OMORO DNA スキャン

A Japanese personality quiz built from `OMORO_DNA_7タイプ_35問_最新版.xlsx`. Twenty-one
questions read which of seven "ウズ" (whorls) are spinning in your head, and the result
screen draws them inside the original head illustration from the spec's rough.

Static site — no build step, no framework, no backend, no analytics.

## Open TODOs

- **TODO (infra): per-employee result tracking.** Not possible as built — there is no
  backend and no identity, so the site cannot tell you who took the quiz or what anyone
  scored. Needs a login or a 社員番号 form, somewhere to POST the result, and a privacy
  decision made first. Scope and tradeoffs: [§Handover](#handover). Code hook:
  `showScan()` in `js/app.js`.
- **TODO (deploy): set the origin.** `index.html` and `result/*/index.html` still carry the
  placeholder `https://omoro-dna.example` in their `og:image`. See
  [§Before deploying](#before-deploying).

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

**Question bank.** 49 items, seven per DNA: five ウズウズする, one ウズウズしない, and one
オフの日 item that asks how the DNA shows up away from work. Ids 1–35 are the 質問一覧 sheet's
own 質問No.; the オフの日 items and the fifth ウズウズする item arrived later in タイプ定義 K/L,
which 質問一覧 does not number, so they take ids 36–49 rather than renumbering the sheet's 35.

**Session.** Each run asks **three items per DNA** — one ウズウズする item drawn from that
type's five, plus that type's オフの日 and ウズウズしない items, both fixed — so 21 questions
cover all seven types and every type is measured the same way. Drawing three at random
instead would give some types a reverse item and others none, so a type's score would swing
on the shuffle rather than on the person. The running order is three passes over the
shuffled types, so no two adjacent questions share a DNA; the sheet's own order groups all
of a type's items together with the reverse item always third, which invites consistency
bias and makes the mechanic visible.

Two positive items rather than one is what keeps the result off a flat ~20%; see *Item
weighting*. Making the second one the オフの日 item rather than a second drawn ウズウズする
item costs nothing in resolution — the scoring is unchanged — and means all seven オフの日
questions are asked every session instead of a type's surfacing in one run out of three. It
also measures each DNA both on and off duty, which is what the pair is for. Five distinct
draws remain per type.

**Scoring** (`js/lib/scoring.js`) keeps 採点ロジック's item rule — a ウズウズしない item scores
`6 − answer` — and keeps largest remainder so the seven percentages total exactly 100 (A12).
It departs from the sheet in two measured places.

*Item weighting.* A type's positive side is weighted **10** against its reverse item's **7**
— the positive items state the preference, the negated one is the check and the noisier of
the group. The two positive items — the drawn ウズウズする one and the オフの日 one — are
averaged, so a type scores `5(p₁ + p₂) + 7r`. That is integer arithmetic, and distinct for
all **45** answer combinations, because `gcd(5, 7) = 1` and neither term can stride far
enough to collide with the other.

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

Twenty-one is where the marginal return falls off. Measured on the 35-item bank, going to
28 or 35 questions kept trimming ties (12.0% then 8.9% three-way for the agreeable group)
and lifted retest agreement on the main DNA from 53% to 57% and 63%, but cost a third more
questions each time and, at 35, the randomised draw entirely. The 49-item bank removes that
last objection — 35 questions would now be five of a DNA's seven, so a draw survives — but
not the first: the length is the price, and the numbers above have not been re-measured
against the current composition. The agreeable case is the one still worth watching: roughly a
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

**Result URL.** `/result/<type>/#<11-char token>`. The path selects a prerendered page
carrying that type's `og:image`; the hash packs which ウズウズする item each DNA drew and how
all three of its items were answered — `C(5,1) × 5³` = 625 states per type — and never
reaches a server. Storing the draw and raw answers means a future scoring change re-scores
links already shared.

**Result screen.** The winning DNA is stated in words in a banner directly under the title,
above the fold — testers seeing only the illustration did not realise the analysis continued
below — followed by the brain, the seven-way summary, and a 「くわしく見る」 button that scrolls
to the three cards.

**Sharing and saving.** 「結果をシェアする」 opens a panel with two halves, because one image
cannot serve both jobs.

*Posting.* `js/share/canvas.js` renders the 1080×1920 card — title, brain, top three DNA,
all seven percentages (A39). Web Share API Level 2 hands that PNG straight to LINE/X/
Instagram, which is effectively mobile-only, so the button only appears where
`navigator.canShare({files})` says yes. Everywhere else the X / LINE / Facebook buttons
share the *result URL* instead, which already carries the per-type `og:image`.

*Keeping.* `js/share/poster.js` renders the whole result page as one tall image — verdict,
brain, seven-way summary, the three DNA cards with their 説明, 勝手にOMORO DNAスキャン！ and
the 内訳 — downloadable as PNG or as a one-page PDF. A feed-shaped card and a full-page
poster are different artefacts: 1080×5738 posted to X renders as an unreadable sliver, and
the card leaves out every word of the 説明.

The two renderers share `js/share/draw.js`, so a shape or a colour is defined once. Text
wrapping there is Japanese-aware — breaks fall between characters, with 禁則処理 so a line
never opens with 、。」 or a small kana.

`js/share/pdf.js` writes the PDF by hand rather than pulling in a library: the page is a
single `DCTDecode` image, so there is no text to lay out and no font to embed — which is
the part that would otherwise need a real toolchain, the copy being Japanese. Roughly 3s to
encode a 6MP canvas, so the panel disables itself while it works.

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

Zen Maru Gothic (SIL OFL), self-hosted and subset to the ~790 glyphs the app can render.
Everything it displays is known ahead of time, so three weights fit in ~380KB total.

```sh
./tools/subset-fonts.sh    # re-run after changing any copy
```

That comment is load-bearing, and the failure is quiet: a glyph missing from the subset
falls back to a system font, so one character in a sentence renders in the wrong typeface.
The script takes every non-ASCII character in `js/**/*.js` and the HTML, so new copy
anywhere in `js/` counts — including question text and canvas-only strings.

It used to pull only from string literals, which was more precise but silently wrong: the
quote-pairing regex mis-paired after any apostrophe in a comment, and a single `sheet's` at
the top of `copy.js` dropped that whole file from the charset. Reading every non-ASCII
character over-collects the Japanese sitting in comments — about 9% more glyphs — and has
no such failure mode.

## Link previews

Seven per-type cards plus a site card, at 1200×630:

```sh
python3 tools/og-writer.py        # in one terminal
# open http://localhost:8787/tools/og-generator.html
```

The generator writes straight into `og/`. Re-run only when the copy or palette changes.

## Before deploying

1. **Set the origin.** `og:image` must be an absolute URL. `index.html` and the seven
   `result/*/index.html` currently carry the placeholder `https://omoro-dna.example` —
   replace it in all eight. They are hand-maintained, not generated; nothing in `tools/`
   writes them, so there is no constant to edit in one place.
2. Any static host works, and the folder does **not** have to sit at a domain root —
   assets resolve relative to their own location and routes resolve against
   `import.meta.url`, so `example.com/` and `example.com/preview/omoro/` both work.
3. Nothing else. There is no build, no environment config and no server.

Opening `index.html` from Finder will **not** work: the browser refuses to fetch the
modules it imports over `file://`. It needs a host, or `tools/serve.py` — or the bundle
below, which sidesteps the problem by having nothing left to fetch.

## The offline bundle

```sh
python3 tools/bundle.py                       # → omoro-dna.bundle.html, ~0.8 MB
python3 tools/bundle.py --origin https://omoro.example
```

One self-contained HTML file that runs the whole quiz by double-click, for handing the
thing to someone who should not have to deploy it first. Modules go in as an import map
of `data:` URLs — real module semantics, not a concatenation that would break the first
time two files pick the same top-level name — and the CSS, the three subset fonts and
both head PNGs are inlined alongside.

It is a preview artifact, not a deployable: it is ignored by git and by `.vercelignore`,
and it is stale the moment the sources change. Deploy the real folder.

Two things differ inside it, both forced by `file://` being an opaque origin:

- **The address bar never changes.** `history.pushState` to a path throws there, so the
  bundle swallows it. Every screen still renders and progress still persists, but a
  reload returns you to the landing screen and result URLs cannot be opened directly.
- **Share links point at `--origin`, not at the file.** A `file:///Users/…` path means
  nothing to a recipient. The default is the same placeholder the `og:image` tags carry,
  so a copied link only resolves once that origin is serving the real site — the session
  hash in it is real either way.

Re-run it after any copy, style or scoring change, for the same reason as
`subset-fonts.sh`: nothing in the app notices that the bundle is out of date.

## Handover

**TODO (infra): per-employee results are not possible as built.** Nothing about a session
reaches a server. Answers live in the URL hash, progress lives in `localStorage`, and there
is no backend, no analytics and no identity — so today the site cannot tell you who took
the quiz, how many did, or what any individual scored.

If per-employee tracking is wanted, someone needs to add:

1. **Identity.** Either SSO/login, or a 社員番号 field before the quiz starts. A plain
   number field is far cheaper and needs no auth infrastructure, but it is self-asserted —
   anyone can type anyone's number, and nothing stops one person submitting twice. Which of
   those matters depends on whether the results are for the individual or for HR reporting.
2. **Somewhere to send it.** A POST on completion carrying the employee identifier and the
   result. Send the raw answers rather than the finished scores, for the same reason the URL
   token does: a future scoring change can then re-score history instead of invalidating it.
   `encodeSession(state.answers)` in `js/app.js` already produces that as 11 characters.
3. **A privacy decision, first.** This is personality data about named employees. Whether
   individuals see their own results only, whether HR sees them attributed or aggregated,
   how long rows are kept, and what the consent screen says are decisions to settle before
   any of the above is built — B34 is explicit that the diagnostic does not classify people,
   and storing it against a 社員番号 makes it much easier to use as though it does.

The hook is `showScan()` → `showResult()` in `js/app.js`, which is where a completed
session first exists in full.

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
js/data/                the 7 types and 49 questions, verbatim from the sheet
js/lib/                 scoring, URL encoding, path geometry, DOM/SVG helpers
js/illo/                spirals, head geometry, marks, composed scenes
js/screens/             landing, quiz, scan, result
js/share/canvas.js      1080×1920 share image
tools/                  line-art extraction, font subsetting, OG generation
```

## Note on the diagnostic

Per B34, this does not classify people. It exists so someone can notice what they find
「おもろい」 and talk about it.
