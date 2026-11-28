#!/usr/bin/env python3
"""
Lightweight static HTTP server for Classic DOOM One-Level Browser Demo.
Binds 0.0.0.0:8080 for Arena live preview compatibility.
"""
import functools
import http.server
import os
import socketserver
import sys

WEB_DIR = "/home/user/doom-demo/web"
PORT = int(os.environ.get("PORT", "8080"))


class DoomHTTPHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".wasm": "application/wasm",
        ".wad": "application/octet-stream",
        ".pk3": "application/octet-stream",
        ".gz": "application/octet-stream",
        ".cfg": "text/plain; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".html": "text/html; charset=utf-8",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()

    def log_message(self, format, *args):
        sys.stdout.write("[HTTP] " + (format % args) + "\n")
        sys.stdout.flush()


class ReusableTCPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True


def main():
    handler = functools.partial(DoomHTTPHandler, directory=WEB_DIR)
    with ReusableTCPServer(("0.0.0.0", PORT), handler) as httpd:
        print(f"Serving Classic DOOM Demo at http://0.0.0.0:{PORT}/ from {WEB_DIR}", flush=True)
        httpd.serve_forever()


if __name__ == "__main__":
    main()
