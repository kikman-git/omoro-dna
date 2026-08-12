# OMORO DNA スキャン

A Japanese personality quiz built from `OMORO_DNA_7タイプ_35問_最終校正版.xlsx`. Fourteen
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

**Session.** Each run asks **two items per DNA** — one ウズウズする item drawn from that
type's four, plus that type's single ウズウズしない item — so 14 questions cover all seven
types and every type is measured the same way. Drawing two at random instead gave ~40% of
types a reverse item and ~60% none, so a type's score swung on the shuffle rather than on
the person. The running order is two passes over the shuffled types, so no two adjacent
questions share a DNA; the sheet's own order groups all five items of a type together with
the reverse item always third, which invites consistency bias and makes the mechanic visible.

**Scoring** (`js/lib/scoring.js`) keeps 採点ロジック's item rule — a ウズウズしない item scores
`6 − answer` — and keeps largest remainder so the seven percentages total exactly 100 (A12).
It departs from the sheet in two measured places.

*Item weighting.* Summed with equal weight, two items on a 1–5 scale give only **nine**
possible type scores (2–10) for seven types. By pigeonhole that made ties near-certain: 98%
of sessions contained one, and 7% put three or more types in first place — a result reading
「4タイプが20%」 is not a diagnosis. The two items are not interchangeable anyway (the
positive item states the preference; the negated one is the noisier check), so they are
weighted **10 : 7**. Since `10a + 7b` is distinct for every pair on 1–5, the same fourteen
answers now resolve to **25** levels:

| Rank-1 group | Equal weight | Weighted 10:7 |
| --- | --- | --- |
| one clear winner | 69.9% | **86.5%** |
| two tied | 23.2% | 12.6% |
| three tied | 5.3% | 0.89% |
| four tied | 1.2% | **0.01%** |

Two-way ties are left alone — B32 explicitly prefers co-ranks to a forced winner, and
「かなえる人 と そだてる人」 reads fine. Past two, the verdict says 「Nタイプが同率トップ」 and the
cards collapse into one panel rather than repeating メインDNA four times.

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
| two loves, fence-sat the reverse items | 32/31/12/12/5/5/3 |
| the same two loves, answered consistently | 32/32/12/12/5/5/2 |
| one clear love | 54/15/15/4/4/4/4 |
| one clear dislike, rest even | 17/16/16/16/16/16/3 |
| three-way top | 28/27/27/6/6/3/3 |
| the same answer to everything | 15/15/14/14/14/14/14 |

The first two rows matter: standardising makes the result robust to *how* someone treats the
reverse-worded items, which it was not before. The last row is intentional — identical
answers carry no signal, so the result stays flat rather than inventing a winner. Across
3000 random sessions the top type medians 41%.

Largest remainder still makes the seven displayed values total exactly 100 (A12), and ties
co-rank (standard competition ranking) per B32 rather than being broken.

**Result URL.** `/result/<type>/#<8-char token>`. The path selects a prerendered page
carrying that type's `og:image`; the hash packs which ウズウズする item each DNA drew and how
both items were answered (100 states per type) and never reaches a server. Storing the draw and raw
answers means a future scoring change re-scores links already shared.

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
