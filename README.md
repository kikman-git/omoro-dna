# OMORO DNA スキャン

A Japanese personality quiz built from `OMORO_DNA_7タイプ_35問_最終校正版.xlsx`. Fourteen
questions read which of seven "ウズ" (whorls) are spinning in your head, and the result
screen draws them inside the original head illustration from the spec's rough.

Static site — no build step, no framework, no backend, no analytics.

## Running it

```sh
python3 -m http.server 8787
```

Then open <http://localhost:8787/>. ES modules need to be served over HTTP; opening
`index.html` from Finder will not work.

| Path | What it is |
| --- | --- |
| `/` | Landing → quiz → scan → result |
| `/style.html` | Illustration style guide: palette contrast, the seven ウズ in colour and greyscale, slot layout, hero at three answer distributions |
| `/tools/og-generator.html` | Regenerates the link-preview images (see below) |

## How it works

**Session.** Each run draws **two of the five items per DNA**, so 14 questions cover all
seven types. The running order is two passes over the shuffled types, which guarantees no
two adjacent questions share a DNA — the sheet's own order groups all five items of a type
together with the reverse-scored one always third, which invites consistency bias and makes
the scoring mechanic visible.

**Scoring** (`js/lib/scoring.js`) follows 採点ロジック: reverse items score `6 − answer`, each
type sums its drawn items, and percentages are `score ÷ total × 100` made whole by largest
remainder so the seven displayed values total exactly 100. Ties co-rank (standard
competition ranking) per B32 rather than being broken.

**Sizing.** Percentages compress toward 14.3% because every type carries a floor. At two
items per type the dead weight is 14 points rather than the full sheet's 35, so values
spread reasonably — but ウズ diameters still run on a stretched scale, which A19 explicitly
allows (`ウズの面積は厳密な比率表示を必須としない`). The printed numbers stay spec-exact.

**Result URL.** `/result/<type>/#<10-char token>`. The path selects a prerendered page
carrying that type's `og:image`; the hash packs which two items each DNA drew and how they
were answered (250 states per type) and never reaches a server. Storing the draw and raw
answers means a future scoring change re-scores links already shared.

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
2. Serve the folder from the **domain root** — internal links and asset paths are absolute.
3. Nothing else. There is no build, no environment config and no server.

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
