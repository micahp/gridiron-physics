#!/usr/bin/env python3
"""Local server for the game pages (npm run serve).

Same as `python3 -m http.server 8080 --directory .`, but every response says
Cache-Control: no-store. Without it the browser keeps old copies of the
game's JavaScript modules after a git pull, and a plain reload can show code
that is no longer on the branch.
"""
import functools
import http.server
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class NoStore(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    handler = functools.partial(NoStore, directory=ROOT)
    with http.server.ThreadingHTTPServer(('', port), handler) as httpd:
        print(f'Serving {ROOT} on http://localhost:{port}/ (no-store)')
        httpd.serve_forever()


if __name__ == '__main__':
    main()
