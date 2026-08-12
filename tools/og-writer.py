"""Tiny local endpoint that accepts the OG images the generator page renders.
Runs only while `tools/og-generator.html` is open; nothing in the app talks to it."""
import http.server, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))


class Writer(http.server.BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_PUT(self):
        name = os.path.basename(self.path)
        if not name.endswith('.png'):
            self.send_error(400)
            return
        body = self.rfile.read(int(self.headers['Content-Length']))
        os.makedirs(os.path.join(ROOT, 'og'), exist_ok=True)
        with open(os.path.join(ROOT, 'og', name), 'wb') as fh:
            fh.write(body)
        print('wrote og/%s (%d bytes)' % (name, len(body)), flush=True)
        self.send_response(201)
        self._cors()
        self.end_headers()

    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'PUT, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')

    def log_message(self, *args):
        pass


http.server.HTTPServer(('127.0.0.1', 8788), Writer).serve_forever()
