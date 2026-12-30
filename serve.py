"""Preview with the live site's security rules and redirects. python3 serve.py [--phone] [--host=ADDRESS] [port]"""
import http.server, os, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__))))
CSP = next(l.split(':', 1)[1].strip() for l in open('_headers') if 'Content-Security-Policy' in l).replace('; upgrade-insecure-requests', '')
RULES = {a: (b, int(c)) for a, b, c in (l.split() for l in open('_redirects') if l.strip())}
PORT = next((int(a) for a in sys.argv[1:] if a.isdigit()), 8791)
class S(http.server.ThreadingHTTPServer):
    request_queue_size = 128

class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def end_headers(self):
        self.send_header('Content-Security-Policy', CSP); self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def send_head(self):
        if any(p.startswith('.') for p in self.path.split('/')): return self.send_error(404)
        rule = RULES.get(self.path.split('?')[0])
        if rule:
            self.send_response(rule[1]); self.send_header('Location', rule[0]); self.send_header('Content-Length', '0'); self.end_headers(); return None
        return super().send_head()
    def send_error(self, code, *a, **k):
        if code != 404: return super().send_error(code, *a, **k)
        page = open('404.html', 'rb').read()
        self.send_response(404); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(page))); self.end_headers()
        if self.command != 'HEAD': self.wfile.write(page)
    def log_message(self, *a): pass
HOST = next((a[7:] for a in sys.argv if a.startswith('--host=')), '0.0.0.0' if '--phone' in sys.argv else '127.0.0.1')
S((HOST, PORT), H).serve_forever()
