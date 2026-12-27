"""Serve a private copy of Studio and accept one paired local render at a time."""
import json
import re
import secrets
import subprocess
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from portrait import SIZE, preview
from render import generate, validate

HERE = Path(__file__).resolve().parent
WEB = HERE.parent / 'innerworlds-web'
HOST = '127.0.0.1'
PORT = 17861
LIVE = 'https://innerworlds-rust.vercel.app'
ENDPOINT = '/api/local-original'
FACE = '/api/local-face'
BINARY = 'application/octet-stream'
MIME = dict(html='text/html', css='text/css', js='text/javascript',
            webp='image/webp', svg='image/svg+xml')


class Studio(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def setup(self):
        super().setup()
        self.connection.settimeout(10)

    def reply(self, status, data=b'', mime='text/plain'):
        self.send_response(status)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; font-src data:; img-src 'self' data: blob:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'")
        if self.allowed() and self.headers.get('Origin') == LIVE:
            self.send_header('Access-Control-Allow-Origin', LIVE)
            self.send_header('Access-Control-Allow-Methods', 'POST')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type, X-IW-Pair')
            self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.end_headers()
        self.wfile.write(data)

    def allowed(self):
        return (self.headers.get('Host') == self.server.host and self.path in (ENDPOINT, FACE)
                and self.headers.get('Origin') in (LIVE, 'http://' + self.server.host))

    def do_OPTIONS(self):
        self.reply(204 if self.allowed() else 403)

    def do_GET(self):
        if self.headers.get('Host') != self.server.host:
            return self.reply(403)
        if self.path == '/api/local-session':
            if (self.headers.get('Sec-Fetch-Site') != 'same-origin' or
                    self.headers.get('X-IW-Session') != '1'):
                return self.reply(403)
            return self.reply(200, self.server.key.encode())
        name = urlsplit(self.path).path.removeprefix('/') or 'index.html'
        if not re.fullmatch(r'(art/)?[\w-]+\.(css|js|html|svg|webp)', name):
            return self.reply(404)
        path = WEB / name
        if not path.is_file() or path.is_symlink():
            return self.reply(404)
        self.reply(200, path.read_bytes(), MIME[path.suffix[1:]])

    def do_POST(self):
        if not self.allowed() or not secrets.compare_digest(
                self.headers.get('X-IW-Pair', '').encode(), self.server.key.encode()):
            return self.reply(403)
        if self.headers.get('Transfer-Encoding') or len(self.headers.get_all('Content-Length', [])) != 1:
            return self.reply(400)
        media = 'application/json' if self.path == ENDPOINT else BINARY
        if self.headers.get('Content-Type') != media:
            return self.reply(415)
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not (size == SIZE if self.path == FACE else 0 < size <= 8192):
                return self.reply(413)
            body = self.rfile.read(size)
            if len(body) != size:
                return self.reply(400)
            if self.path != FACE:
                job = json.loads(body)
                validate(job)
        except (ValueError, TypeError, RecursionError):
            return self.reply(400)
        if not self.server.busy.acquire(blocking=False):
            return self.reply(409)
        try:
            if self.path == FACE:
                image = preview(body)
            else:
                image = generate(job, quick=self.server.quick)
        except (ValueError, OSError, subprocess.SubprocessError):
            image = None
        finally:
            self.server.busy.release()
        if image is None:
            return self.reply(503)
        self.reply(200, image, BINARY if self.path == FACE else 'image/png')


def make_server(port=PORT, quick=False):
    server = ThreadingHTTPServer((HOST, port), Studio)
    server.quick = quick
    server.host = f'{HOST}:{server.server_port}'
    server.key = secrets.token_urlsafe(24)
    server.busy = threading.Lock()
    return server


if __name__ == '__main__':
    with make_server(quick='--quick' in sys.argv) as server:
        url = 'http://' + server.host + '/#original'
        print('INNERWORLDS · From words\n' + url, flush=True)
        if '--no-open' not in sys.argv:
            print('\nOptional pairing code for ' + LIVE + ' only\n' + server.key)
            print('\nLeave this window open. Press Control-C to stop.')
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
