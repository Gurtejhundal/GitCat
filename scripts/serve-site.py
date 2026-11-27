"""Serve the website at its actual GitHub Pages subpath for local checks."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not urlsplit(self.path).path.startswith('/GitCat/'):
            self.send_error(404)
            return
        self.path = self.path[len('/GitCat'):]
        super().do_GET()


if __name__ == '__main__':
    root = Path(__file__).resolve().parent.parent / 'docs'
    ThreadingHTTPServer(('127.0.0.1', 8768), lambda *args, **kw: Handler(*args, directory=str(root), **kw)).serve_forever()
