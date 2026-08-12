"""Dev server. Identical to `python3 -m http.server` except it sends no-store, so
edited modules and CSS actually reload instead of being served from cache."""
import functools, http.server, sys


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        super().end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8787
print(f'serving http://localhost:{port}/ (no-store)')
http.server.ThreadingHTTPServer(('', port), Handler).serve_forever()
