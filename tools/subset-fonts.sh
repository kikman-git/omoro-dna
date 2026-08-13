#!/usr/bin/env bash
# Re-subset Zen Maru Gothic after a copy change. Needs fonttools (pip install fonttools brotli)
# and the three upstream TTFs in tools/upstream/.
set -euo pipefail
cd "$(dirname "$0")/.."

python3 - <<'PY'
# Every non-ASCII character in the sources, not just the ones inside string literals.
# Pairing quotes with a regex silently mis-pairs after any apostrophe in a comment, and
# one "sheet's" dropped all of copy.js from the charset without erroring. Over-collecting
# a few glyphs from comments costs ~9% and cannot fail that way.
import io, glob
chars = set()
for path in glob.glob('js/**/*.js', recursive=True) + glob.glob('*.html') + glob.glob('result/*/index.html'):
    chars.update(c for c in io.open(path, encoding='utf-8').read() if ord(c) > 127)
chars.update("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz")
chars.update(" ・、。「」『』（）％！？…〜ー　:/.,%-—’‘“”＋")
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
