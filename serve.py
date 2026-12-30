"""Preview with the live site's security rules. python3 serve.py [--phone]"""
import http.server, os, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__))))
CSP = next(l.split(':', 1)[1].strip() for l in open('_headers') if 'Content-Security-Policy' in l).replace('; upgrade-insecure-requests', '')
class S(http.server.ThreadingHTTPServer):
    request_queue_size = 128

class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def end_headers(self):
        self.send_header('Content-Security-Policy', CSP); self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def send_head(self):
        if any(p.startswith('.') for p in self.path.split('/')): return self.send_error(404)
        return super().send_head()
    def log_message(self, *a): pass
S(('0.0.0.0' if '--phone' in sys.argv else '127.0.0.1', 8791), H).serve_forever()
