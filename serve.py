#!/usr/bin/env python3
"""entrain dev server.

Serves the static page and exposes POST /api/frontend-log so the browser
can forward errors / warns / info to the terminal — visible alongside
backend logs. Auto-finds a free port in 7000–9999 starting at 8731.
"""

import http.server
import json
import os
import socket
import socketserver
import sys
from datetime import datetime


def find_free_port(start: int = 8731, end: int = 9999) -> int:
    for port in range(start, end + 1):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    raise RuntimeError(f"no free port in {start}-{end}")


COLORS = {
    "ERROR": "\033[31m",  # red
    "WARN":  "\033[33m",  # yellow
    "INFO":  "\033[36m",  # cyan
    "LOG":   "\033[37m",  # gray
}
RESET = "\033[0m"


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path == "/api/frontend-log":
            length = int(self.headers.get("Content-Length", 0) or 0)
            raw = self.rfile.read(length).decode("utf-8", errors="replace") if length else ""
            try:
                data = json.loads(raw) if raw else {}
            except json.JSONDecodeError:
                data = {"raw": raw}

            ts = datetime.now().strftime("%H:%M:%S.%f")[:-3]
            level = str(data.get("level", "log")).upper()
            color = COLORS.get(level, "")
            msg = data.get("message", "")
            stack = data.get("stack")
            context = data.get("context")

            sys.stderr.write(f"{color}[{ts}] [FE-{level}]{RESET} {msg}\n")
            if stack:
                sys.stderr.write(f"        ↳ {stack}\n")
            if context:
                sys.stderr.write(f"        ↳ ctx: {context}\n")
            sys.stderr.flush()

            self.send_response(204)
            self.end_headers()
            return

        self.send_response(404)
        self.send_header("Content-Type", "text/plain")
        self.end_headers()
        self.wfile.write(b"not found\n")

    def log_message(self, fmt: str, *args) -> None:
        # Suppress noisy default access log; rely on FE log channel
        return


class ThreadedServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main() -> None:
    port = int(os.environ.get("PORT") or find_free_port())
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    addr = ("127.0.0.1", port)
    server = ThreadedServer(addr, Handler)
    sys.stderr.write(f"→ http://localhost:{port}\n")
    sys.stderr.write(f"  click 'start camera' once the page loads\n")
    sys.stderr.write(f"  browser errors stream here as [FE-ERROR]/[FE-WARN]/[FE-INFO]\n\n")
    sys.stderr.flush()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        sys.stderr.write("\n→ shutting down\n")
        server.server_close()


if __name__ == "__main__":
    main()
