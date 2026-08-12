#!/usr/bin/env bash
# Re-subset Zen Maru Gothic after a copy change. Needs fonttools (pip install fonttools brotli)
# and the three upstream TTFs in tools/upstream/.
set -euo pipefail
cd "$(dirname "$0")/.."

python3 - <<'PY'
import io, re, glob
chars = set()
for path in glob.glob('js/**/*.js', recursive=True) + glob.glob('*.html') + glob.glob('result/*/index.html'):
    text = io.open(path, encoding='utf-8').read()
    for group in re.findall(r"'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"|`((?:[^`\\]|\\.)*)`", text):
        for piece in group:
            chars.update(piece)
chars.update("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz")
chars.update("・、。「」『』（）％！？…〜ー　:/.,%-—’‘“”＋")
chars.discard('\\'); chars.discard('\n')
io.open('assets/fonts/.subset-charset.txt', 'w', encoding='utf-8').write(''.join(sorted(chars)))
print(f'{len(chars)} glyphs')
PY

for w in 500 700 900; do
  pyftsubset "tools/upstream/ZenMaruGothic-${w}.ttf" \
    --text-file=assets/fonts/.subset-charset.txt \
    --flavor=woff2 --layout-features=kern,palt,liga --no-hinting --desubroutinize \
    --output-file="assets/fonts/ZenMaruGothic-${w}.subset.woff2"
done
ls -la assets/fonts/*.woff2
