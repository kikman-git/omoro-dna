#!/usr/bin/env python3
"""Build a single self-contained HTML file that runs the whole app offline.

    python3 tools/bundle.py [--origin https://omoro-dna.example] [-o omoro-dna.bundle.html]

Everything the app fetches over HTTP — modules, CSS, fonts, the head artwork — is
inlined, so the result opens by double-click from Finder. That is the only reason this
exists; the deployed site should always be served as the real folder.

Two things behave differently in the bundle, both forced by the file:// origin:

  * history.pushState to a path throws SecurityError on an opaque origin, so the shim
    below swallows it. The address bar never reflects the current screen. Progress
    still persists (localStorage works on file://) and every screen still renders.
  * A file:// path is meaningless to anyone else, so share links are built against
    --origin instead. Until the real domain is set they point at the same placeholder
    the og:image tags use, and the hash they carry is a real, decodable session.

Why an import map of data: URLs rather than concatenating the modules: concatenation
would have to resolve name collisions across 18 files by hand and silently breaks the
first time two modules pick the same top-level name. The import map keeps real module
semantics, so the bundled code is the same code.
"""

import argparse
import base64
import io
import json
import mimetypes
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENTRY = 'js/app.js'
DEFAULT_ORIGIN = 'https://omoro-dna.example'

# Rewritten so the bundle resolves them itself. Each must match exactly once; a
# refactor that changes the line should fail the build rather than ship a bundle whose
# share links point at file:///Users/…
PATCHES = {
    'js/app.js': [
        ("const BASE = new URL('../', import.meta.url).pathname;",
         "const BASE = '/';  // bundle: no directory to resolve against"),
        ('const shareUrl = (result) => new URL(resultUrl(result), location.origin).href;',
         'const shareUrl = (result) => new URL(resultUrl(result), __BUNDLE_ORIGIN__).href;'),
    ],
    'js/illo/head.js': [
        ("const asset = (name) => new URL(`../../assets/${name}`, import.meta.url).href;",
         # Parenthesised: an arrow body starting with { parses as a block, not an object.
         'const asset = (name) => (__BUNDLE_ASSETS__)[name];'),
    ],
}

IMPORT_RE = re.compile(r"""(?P<pre>\bfrom\s*|\bimport\s*)(?P<q>['"])(?P<spec>\.{1,2}/[^'"]+)(?P=q)""")


def read(path):
    with io.open(os.path.join(ROOT, path), encoding='utf-8') as fh:
        return fh.read()


def data_uri(path, mime=None):
    with open(os.path.join(ROOT, path), 'rb') as fh:
        blob = fh.read()
    mime = mime or mimetypes.guess_type(path)[0] or 'application/octet-stream'
    return 'data:%s;base64,%s' % (mime, base64.b64encode(blob).decode())


def apply_patches(path, src):
    for old, new in PATCHES.get(path, []):
        if src.count(old) != 1:
            sys.exit('bundle.py: expected exactly one occurrence in %s of:\n  %s\n'
                     'The source changed — update PATCHES in tools/bundle.py.' % (path, old))
        src = src.replace(old, new)
    return src


def collect(entry):
    """Walk the import graph from entry, returning {path: patched source}."""
    modules, queue = {}, [entry]
    while queue:
        path = queue.pop()
        if path in modules:
            continue
        src = apply_patches(path, read(path))
        modules[path] = src
        base = os.path.dirname(path)
        for m in IMPORT_RE.finditer(src):
            dep = os.path.normpath(os.path.join(base, m.group('spec')))
            if not os.path.exists(os.path.join(ROOT, dep)):
                sys.exit('bundle.py: %s imports %s, which does not exist' % (path, m.group('spec')))
            queue.append(dep)
    return modules


def rewrite_imports(path, src):
    """Relative specifiers cannot resolve inside a data: URL module, so every import
    becomes a bare specifier the import map answers."""
    base = os.path.dirname(path)

    def sub(m):
        dep = os.path.normpath(os.path.join(base, m.group('spec')))
        return '%s%s%s%s' % (m.group('pre'), m.group('q'), 'omoro:' + dep, m.group('q'))

    return IMPORT_RE.sub(sub, src)


def build(origin):
    modules = collect(ENTRY)

    assets = {name: data_uri('assets/' + name) for name in ('head.png', 'head-scan.png')}
    subs = {
        '__BUNDLE_ORIGIN__': json.dumps(origin),
        '__BUNDLE_ASSETS__': json.dumps(assets),
    }

    def expand(src):
        for key, value in subs.items():
            src = src.replace(key, value)
        return src

    # The entry stays an inline module: import.meta.url has to stay hierarchical, and on
    # a data: URL it is not.
    import_map = {}
    for path, src in modules.items():
        if path == ENTRY:
            continue
        js = expand(rewrite_imports(path, src))
        import_map['omoro:' + path] = 'data:text/javascript;base64,' + \
            base64.b64encode(js.encode('utf-8')).decode()

    entry_js = expand(rewrite_imports(ENTRY, modules[ENTRY]))

    css = '\n'.join(read('css/' + name) for name in ('tokens.css', 'app.css'))
    for weight in (500, 700, 900):
        css = css.replace("url('../assets/fonts/ZenMaruGothic-%d.subset.woff2')" % weight,
                          'url(%s)' % data_uri('assets/fonts/ZenMaruGothic-%d.subset.woff2' % weight,
                                               'font/woff2'))
    if '../assets/fonts/' in css:
        sys.exit('bundle.py: a font url() was not inlined — check css/tokens.css')

    head = read('index.html')
    title = re.search(r'<title>(.*?)</title>', head, re.S).group(1)
    description = re.search(r'<meta name="description" content="(.*?)">', head, re.S).group(1)

    return TEMPLATE % {
        'title': title,
        'description': description,
        'css': css,
        'import_map': json.dumps({'imports': import_map}, ensure_ascii=False),
        'entry': entry_js,
        'origin': origin,
    }


TEMPLATE = """<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>%(title)s</title>
<meta name="description" content="%(description)s">
<meta name="theme-color" content="#FAF6EC">
<!-- Built by tools/bundle.py. Do not edit: regenerate from the real sources.
     Offline preview only — share links resolve against %(origin)s, which must be
     serving the real site before any link copied from here will open. -->
<style>
%(css)s
</style>
<script>
// file:// is an opaque origin, where pushState to a path throws. Routing is cosmetic
// here — every screen is reached in-memory — so drop the navigation and keep the app.
(function () {
  if (location.protocol !== 'file:') return;
  for (const name of ['pushState', 'replaceState']) {
    const original = history[name].bind(history);
    history[name] = function (state, title, url) {
      try { return original(state, title, url); } catch (e) { /* opaque origin */ }
    };
  }
})();
</script>
<script type="importmap">
%(import_map)s
</script>
</head>
<body>
<main id="app"></main>
<script type="module">
%(entry)s
</script>
</body>
</html>
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--origin', default=DEFAULT_ORIGIN,
                    help='origin share links are built against (default: %(default)s)')
    ap.add_argument('-o', '--output', default='omoro-dna.bundle.html')
    args = ap.parse_args()

    html = build(args.origin.rstrip('/'))
    out = os.path.join(ROOT, args.output)
    with io.open(out, 'w', encoding='utf-8') as fh:
        fh.write(html)
    print('%s  %.1f MB' % (args.output, os.path.getsize(out) / 1e6))


if __name__ == '__main__':
    main()
