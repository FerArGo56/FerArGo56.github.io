"""Servidor local para ver el bar y hornear la luz.
Uso:  python tools/servidor.py            -> http://localhost:8123
      http://localhost:8123/tools/hornear.html recalcula la luz y la guarda en bar/
Solo escucha en este equipo."""
import http.server, os, sys
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXTRA = os.environ.get('BAR_EXTRA', '')          # carpeta opcional para capturas de prueba
LUZ = {'lm.webp', 'lmdir.webp', 'lmfire.webp', 'vtx.png'}

class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.webp': 'image/webp'}
    def __init__(self, *a, **k): super().__init__(*a, directory=RAIZ, **k)
    def translate_path(self, p):
        if EXTRA and p.startswith(('/ref/', '/shots/')):
            q = os.path.normpath(os.path.join(EXTRA, p.split('?')[0].lstrip('/')))
            return q if q.startswith(os.path.normpath(EXTRA)) else RAIZ
        return super().translate_path(p)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        if self.path.startswith('/tools/'):          # el horno comparte memoria entre hilos
            self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
            self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        super().end_headers()
    def do_POST(self):
        origen = self.headers.get('Origin', '')
        n = os.path.basename(self.path); d = self.rfile.read(int(self.headers['Content-Length']))
        if origen not in ('http://localhost:8123', 'http://127.0.0.1:8123'): return self.send_error(403)
        if self.path.startswith('/bar/') and n in LUZ: f = os.path.join(RAIZ, 'bar', n)
        elif EXTRA and self.path.startswith('/shots/'): f = os.path.join(EXTRA, 'shots', n)
        else: return self.send_error(403)
        open(f, 'wb').write(d); self.send_response(204); self.end_headers()
    def log_message(self, *a): pass

print('http://localhost:8123'); sys.stdout.flush()
http.server.ThreadingHTTPServer(('127.0.0.1', 8123), H).serve_forever()
