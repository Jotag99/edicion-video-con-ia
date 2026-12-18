#!/usr/bin/env python3
"""Servidor del panel de video: una app local para revisar recortes, storyboard y render, y la librería de estilos.

  python3 -I panel/servidor.py [--puerto 4747]

Abre http://localhost:4747 en el navegador. Solo escucha en esta máquina y solo usa la biblioteca estándar de Python.
Lee y escribe dentro de la carpeta del proyecto (ver panel/LEEME.md):
  videos/<video>/panel/     recortes.json y storyboard.json (los prepara panel/preparar.py), notas.json,
                            prompt-<paso>.md y refs/ (lo que deja Juan desde el panel)
  estilos/libreria.json     la librería de estilos; estilos/opiniones.json, lo que Juan opina de cada uno
"""
import json, mimetypes, os, re, sys, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlparse

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(RAIZ, 'panel', 'app')
VIDEOS = os.path.join(RAIZ, 'videos')
PUERTO = int(sys.argv[sys.argv.index('--puerto') + 1]) if '--puerto' in sys.argv else 4747
MEDIA = ('videos', 'estilos', 'marca', 'remotion/out', 'biblioteca/logos', '_descartado')   # carpetas que el panel puede enseñar
REFS = {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.pdf', '.mp4', '.mov'}      # lo que se puede adjuntar a una nota
MAX_REF = 200 * 1024 * 1024

def lee(ruta, defecto=None):
    try:
        return json.load(open(ruta, encoding='utf-8'))
    except (OSError, ValueError):
        return defecto

def escribe(ruta, dato):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    tmp = ruta + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        if isinstance(dato, str): f.write(dato)
        else: json.dump(dato, f, ensure_ascii=False, indent=1)
    os.replace(tmp, ruta)

def titulo_de(carpeta):
    for f in ('brief.md', 'guion.md'):
        try:
            for linea in open(os.path.join(carpeta, f), encoding='utf-8'):
                if linea.startswith('# ') and linea.strip() != '# Brief': return linea[2:].strip()   # «# Brief» es el de la plantilla
        except OSError:
            pass
    return re.sub(r'^\d{4}-\d{2}-\d{2}-', '', os.path.basename(carpeta)).replace('-', ' ').capitalize()

def ultimo_render(carpeta):
    r = os.path.join(carpeta, 'render')
    vs = sorted((int(m[1]), f) for f in (os.listdir(r) if os.path.isdir(r) else []) for m in [re.fullmatch(r'completo-v(\d+)\.mp4', f)] if m)
    return (vs[-1][0], 'render/' + vs[-1][1]) if vs else (0, None)

def carpeta_video(slug):
    c = os.path.join(VIDEOS, slug or '')
    if not slug or '/' in slug or slug.startswith('.') or not os.path.isdir(c):
        return None
    return c

PASOS = ('recortes', 'storyboard', 'revision', 'final')   # 1 recortes, 2 storyboard, 3 refinamiento, 4 video final

def estado_pasos(c, notas=None, storyboard=None):
    """En qué va un video: por cada paso, si hay algo que revisar ('hay'), su estado y cuántas notas de Juan tiene.
    Estados: 'listo' (Juan lo dio por bueno, o ya se pasó a un paso posterior), 'ahora' (le toca revisarlo),
    'espera' (el agente todavía no lo preparó) y 'luego' (pasos que vienen después)."""
    p = os.path.join(c, 'panel'); v, render = ultimo_render(c)
    notas = notas if notas is not None else lee(os.path.join(p, 'notas.json'), {})
    sb = storyboard if storyboard is not None else (lee(os.path.join(p, 'storyboard.json')) or {})
    apr = notas.get('aprobado') or {}
    final = bool(render) and (apr.get('final') or {}).get('version') == v
    hay = {'recortes': os.path.exists(os.path.join(p, 'recortes.json')),
           'storyboard': any(e.get('img') or e.get('ve') for e in sb.get('escenas', [])),
           'revision': bool(render), 'final': final}
    listo = {'recortes': bool(apr.get('recortes')), 'storyboard': bool(apr.get('storyboard')), 'revision': final, 'final': final and bool(apr.get('limpieza'))}
    for i, k in enumerate(PASOS[:-1]):   # si ya hay algo en un paso posterior, los anteriores quedaron atrás
        if any(hay[x] or listo[x] for x in PASOS[i + 1:]): listo[k] = True
    r = notas.get('recortes') or {}; s = notas.get('storyboard') or {}; rv = notas.get('revision') or {}
    cuenta = {'recortes': len(r.get('cambios') or []) + bool((r.get('general') or '').strip()),
              'storyboard': sum(1 for t in (s.get('notas') or {}).values() if (t or '').strip()) + bool((s.get('general') or '').strip()),
              'revision': sum(1 for n in (rv.get('notas') or []) if n.get('version') == v) + bool((rv.get('general') or '').strip()), 'final': 0}
    va = next((k for k in PASOS if not listo[k]), None)
    pasos = [{'id': k, 'hay': hay[k], 'notas': cuenta[k],
              'estado': 'listo' if listo[k] else ('ahora' if hay[k] else 'espera') if k == va else 'luego'} for k in PASOS]
    return {'pasos': pasos, 'va': va, 'version': v, 'aprobado': apr}

def lista_videos():
    out = []
    for slug in sorted(os.listdir(VIDEOS) if os.path.isdir(VIDEOS) else [], reverse=True):
        c = carpeta_video(slug)
        if not c: continue
        e = estado_pasos(c)
        if any(x['hay'] for x in e['pasos']):
            out.append({'slug': slug, 'titulo': titulo_de(c), 'fecha': slug[:10], **e})
    return out

def copia_entregada(render):
    """La copia del render en entregas/Editados por <agente>/, buscada por tamaño como hace panel/limpiar.py."""
    base = os.path.join(RAIZ, 'entregas')
    try:
        peso = os.path.getsize(render)
        for d in sorted(os.listdir(base)):
            if d.startswith('Editados por') and os.path.isdir(os.path.join(base, d)):
                for f in sorted(os.listdir(os.path.join(base, d))):
                    if os.path.getsize(os.path.join(base, d, f)) == peso: return os.path.join(base, d, f)
    except OSError:
        pass
    return None

def referencias():
    """Los creadores de referencia, leídos de la tabla de referencias/INDICE.md."""
    out = []
    try:
        for linea in open(os.path.join(RAIZ, 'referencias', 'INDICE.md'), encoding='utf-8'):
            c = [x.strip() for x in linea.strip().strip('|').split('|')]
            if linea.startswith('| `') and len(c) >= 4:
                out.append({'carpeta': c[0].strip('`/'), 'quien': re.sub(r'\s*\(la carpeta.*?\)', '', c[1]), 'formato': c[2], 'para': c[3]})
    except OSError:
        pass
    return out

def resumen_estilos():
    lib = lee(os.path.join(RAIZ, 'estilos', 'libreria.json'), {}); op = lee(os.path.join(RAIZ, 'estilos', 'opiniones.json'), {})
    es = lib.get('estilos', []); gusta = [e for e in es if (op.get(e['id']) or {}).get('gusta') is True]
    muestras = list({e['id']: e for e in gusta + [e for e in es if e.get('estado') == 'vigente'] + es}.values())[:4]   # sin repetir, aunque haya menos de cuatro
    return {'total': len(es), 'gustan': len(gusta), 'no': sum(1 for o in op.values() if o.get('gusta') is False),
            'opinados': sum(1 for o in op.values() if o.get('gusta') is not None),
            'muestras': [{'id': e['id'], 'titulo': e.get('titulo', ''), 'clip': e.get('clip')} for e in muestras if e.get('clip')]}

def datos_video(slug):
    c = carpeta_video(slug); p = os.path.join(c, 'panel'); v, render = ultimo_render(c)
    rev = None
    if render:
        m = lee(os.path.join(c, 'grabacion', 'montaje.json'), {})
        rev = {'video': f'videos/{slug}/{render}', 'version': v, 'palabras': lee(os.path.join(c, 'grabacion', 'palabras.json'), []),
               'escenas': m.get('escenas', {}), 'bloques': m.get('bloques', [])}
    notas = lee(os.path.join(p, 'notas.json'), {}); sb = lee(os.path.join(p, 'storyboard.json'))
    e = estado_pasos(c, notas, sb or {}); apr = notas.get('aprobado') or {}; final = None
    if e['pasos'][3]['hay']:
        final = {**apr['final'], 'copia': copia_entregada(os.path.join(c, render)), 'limpieza': apr.get('limpieza')}
    return {'slug': slug, 'titulo': titulo_de(c), 'recortes': lee(os.path.join(p, 'recortes.json')),
            'storyboard': sb, 'revision': rev, 'final': final, 'notas': notas, 'pasos': e['pasos'], 'va': e['va']}

class Panel(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass

    def json(self, dato, codigo=200):
        cuerpo = json.dumps(dato, ensure_ascii=False).encode()
        self.send_response(codigo); self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(cuerpo))); self.send_header('Cache-Control', 'no-store'); self.end_headers()
        self.wfile.write(cuerpo)

    def archivo(self, ruta):
        """Sirve un archivo con soporte de rangos, para que el video se pueda adelantar sin bajarlo entero."""
        if not os.path.isfile(ruta):
            return self.json({'error': 'no existe'}, 404)
        total = os.path.getsize(ruta); ini, fin = 0, total - 1
        m = re.fullmatch(r'bytes=(\d*)-(\d*)', self.headers.get('Range', '') or '')
        if m and (m[1] or m[2]):
            if m[1]: ini = int(m[1]); fin = min(int(m[2]), fin) if m[2] else fin
            else: ini = max(0, total - int(m[2]))
            if ini > fin:
                self.send_response(416); self.send_header('Content-Range', f'bytes */{total}'); self.send_header('Content-Length', '0'); self.end_headers(); return
            self.send_response(206); self.send_header('Content-Range', f'bytes {ini}-{fin}/{total}')
        else:
            self.send_response(200)
        self.send_header('Content-Type', mimetypes.guess_type(ruta)[0] or 'application/octet-stream')
        self.send_header('Content-Length', str(fin - ini + 1)); self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Cache-Control', 'no-cache' if ruta.startswith(APP) else 'private, max-age=3600'); self.end_headers()
        if self.command == 'HEAD': return
        try:
            with open(ruta, 'rb') as f:
                f.seek(ini); falta = fin - ini + 1
                while falta > 0:
                    trozo = f.read(min(256 * 1024, falta))
                    if not trozo: break
                    self.wfile.write(trozo); falta -= len(trozo)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_HEAD(self): self.do_GET()

    def do_GET(self):
        u = urlparse(self.path); q = {k: v[0] for k, v in parse_qs(u.query).items()}; ruta = unquote(u.path)
        if ruta == '/api/inicio':
            return self.json({'videos': lista_videos(), 'estilos': resumen_estilos(), 'referencias': referencias()})
        if ruta == '/api/estilos':
            return self.json({'libreria': lee(os.path.join(RAIZ, 'estilos', 'libreria.json'), {'secciones': [], 'estilos': []}),
                              'opiniones': lee(os.path.join(RAIZ, 'estilos', 'opiniones.json'), {})})
        if ruta == '/api/pasos':
            return self.json(estado_pasos(carpeta_video(q.get('v')))) if carpeta_video(q.get('v')) else self.json({'error': 'no existe ese video'}, 404)
        if ruta == '/api/video':
            return self.json(datos_video(q.get('v'))) if carpeta_video(q.get('v')) else self.json({'error': 'no existe ese video'}, 404)
        if ruta.startswith('/media/'):
            rel = os.path.normpath(ruta[len('/media/'):])
            if rel.startswith(('..', '/')) or not any(rel == m or rel.startswith(m + '/') for m in MEDIA):
                return self.json({'error': 'fuera del panel'}, 403)
            return self.archivo(os.path.join(RAIZ, rel))
        rel = os.path.normpath(ruta.lstrip('/') or 'index.html')
        if rel.startswith(('..', '/')):
            return self.json({'error': 'no'}, 403)
        dest = os.path.join(APP, rel)
        return self.archivo(dest if os.path.isfile(dest) else os.path.join(APP, 'index.html'))

    def do_POST(self):
        # Solo la propia página del panel puede escribir: mismo origen y una cabecera que otra web no puede mandar sin permiso.
        origen = self.headers.get('Origin', '')
        if self.headers.get('X-Panel') != '1' or (origen and urlparse(origen).netloc != self.headers.get('Host')):
            return self.json({'error': 'no'}, 403)
        u = urlparse(self.path); q = {k: v[0] for k, v in parse_qs(u.query).items()}
        largo = int(self.headers.get('Content-Length') or 0)
        if largo > MAX_REF:
            return self.json({'error': 'archivo demasiado grande'}, 413)
        cuerpo = self.rfile.read(largo)
        if u.path == '/api/estilos':
            d = json.loads(cuerpo)
            escribe(os.path.join(RAIZ, 'estilos', 'opiniones.json'), d.get('opiniones', {}))
            if d.get('prompt') is not None: escribe(os.path.join(RAIZ, 'estilos', 'prompt-estilos.md'), d['prompt'])
            return self.json({'ok': True})
        c = carpeta_video(q.get('v'))
        if not c:
            return self.json({'error': 'no existe ese video'}, 404)
        p = os.path.join(c, 'panel')
        if u.path == '/api/notas':
            d = json.loads(cuerpo)
            escribe(os.path.join(p, 'notas.json'), d.get('notas', {}))
            for paso, texto in (d.get('prompts') or {}).items():
                if paso in ('recortes', 'storyboard', 'revision'): escribe(os.path.join(p, f'prompt-{paso}.md'), texto)
            return self.json({'ok': True})
        if u.path == '/api/ref':
            nombre = re.sub(r'[^A-Za-z0-9._-]', '-', os.path.basename(q.get('nombre', 'referencia.png')))[-60:]
            if os.path.splitext(nombre)[1].lower() not in REFS:
                return self.json({'error': 'solo imágenes, PDF o video'}, 415)
            nombre = time.strftime('%Y%m%d-%H%M%S-') + nombre
            os.makedirs(os.path.join(p, 'refs'), exist_ok=True)
            with open(os.path.join(p, 'refs', nombre), 'wb') as f: f.write(cuerpo)
            return self.json({'ruta': f"videos/{q['v']}/panel/refs/{nombre}"})
        self.json({'error': 'no existe'}, 404)

if __name__ == '__main__':
    mimetypes.add_type('font/ttf', '.ttf'); mimetypes.add_type('text/javascript', '.js')
    print(f'Panel de video en http://localhost:{PUERTO}  (Ctrl+C para cerrarlo)')
    try:
        ThreadingHTTPServer(('127.0.0.1', PUERTO), Panel).serve_forever()
    except KeyboardInterrupt:
        pass
