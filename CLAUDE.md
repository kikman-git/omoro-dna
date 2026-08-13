# CLAUDE.md

Japanese personality quiz (OMORO DNA スキャン). Static site: no build step, no framework,
no dependencies, no backend, no analytics. Plain ES modules.

`README.md` explains how everything works and why. This file is the short list of things
that will bite you if you don't know them.

## Running it

```sh
python3 tools/serve.py     # http://localhost:8787/
```

ES modules need HTTP — opening `index.html` from Finder cannot work. `serve.py` sends
`no-store`, without which Chrome serves edited modules from cache.

There is no test runner and no linter. Verify by driving the app.

## The workbook is the source of truth

`OMORO_DNA_7タイプ_35問_最新版.xlsx` is the spec. Copy taken from it — question text, type
names, taglines, descriptions, 歴史上の人物, 仕事 — is verbatim. Don't rewrite it to read
better. `docs/採点ロジックの変更点.md` is the Japanese memo tracking where the implementation
deliberately departs from the 採点ロジック sheet.

The sheet is internally inconsistent in places (its 採点ロジック tab contradicts itself on
the reverse-scoring rule and the answer scale). Check a claim against the rest of the sheet
before implementing it.

## Things that break quietly

**Re-run `./tools/subset-fonts.sh` after any copy change.** The fonts are subset to the
glyphs the app can render — every non-ASCII character in `js/**/*.js` and the HTML. A glyph
you added but didn't subset falls back to a system font — one character in the middle of a
sentence in the wrong typeface. Nothing errors. Don't narrow the scan back to string
literals: regex quote-pairing breaks on an apostrophe in a comment, and it did (README §Type).

**Changing the session shape changes the URL token, which invalidates every shared link.**
`js/lib/encode.js` derives the token length from the state space — how many items are drawn
per DNA, from how large a pool, on what answer scale. Change any of those and previously
shared `/result/<type>/#<token>` links stop decoding. Sometimes worth it; never accidental.

**Question ids are the sheet's 質問No.** Ids 1–35 match `質問一覧` A列 and must stay put so
QA can cross-reference. Ids 36–49 are the later `タイプ定義` K/L items, which that sheet never
numbered. Item slots come from position within a type's block in `js/data/questions.js`, not
from arithmetic on the id — the blocks are no longer contiguous.

## Scoring

`js/lib/scoring.js` departs from the sheet in two measured, deliberate places: item
weighting (positive side 10 : reverse item 7) and percentages (standardised against the
respondent's own mean and spread, not `得点 ÷ 総得点`). Both are documented with the numbers
that justify them. **These are not bugs.** Restoring the sheet's formula produces a flat
~14–17% seven-way split for every respondent, which is what they were changed to fix.

Ties co-rank rather than being broken (B32). Percentages use largest remainder so the seven
displayed values total exactly 100 (A12).

## Illustration and canvas

The head is the original artwork from the spec's roughs, extracted by
`tools/extract-line-art.py` — not a redraw. The seven ウズ are parametric SVG in
`js/illo/spirals.js`.

Every shape is emitted as SVG path data so `new Path2D(d)` reuses the identical geometry in
the share canvases — one implementation, two outputs. Keep it that way rather than
hand-drawing a second version for canvas.

Canvas cannot read CSS custom properties, so neutrals come from `js/lib/theme.js`, which
resolves them once from `tokens.css`. Don't hardcode hexes in the renderers.

`js/share/draw.js` holds the primitives both renderers share (`canvas.js` is the 1080×1920
social card, `poster.js` the full-page export). Japanese text wrapping lives there and
applies 禁則処理 — a line never opens with 、。」 or a small kana.

## Design constraints from the spec

- **A35: never identify by colour alone.** Each DNA has its own drawn shape, readable in
  greyscale. Adding a colour-only distinction breaks this.
- **Answer buttons stay ink-toned**, never the DNA's colour — tinting one would tell the
  reader which type the question feeds.
- **Light theme only.** A dark inversion breaks the contrast tuning A40 depends on; the
  spec's palette barely clears 4.5:1 on cream as it is, hence the darkened `ink` variants.
- **B34: this does not classify people.** Copy should stay on the side of "here's what you
  find おもろい", not "here's what you are."

## Deploying

Any static host; the folder need not sit at a domain root (assets resolve relative to their
own location, routes against `import.meta.url`). `.vercelignore` keeps the workbook, tools
and docs out of the deploy — it globs `*.xlsx`, so a renamed workbook stays excluded.

See README §Open TODOs for the outstanding items.
