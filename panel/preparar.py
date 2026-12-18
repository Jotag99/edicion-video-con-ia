#!/usr/bin/env python3
"""Prepara lo que enseña el panel de un video (ver panel/LEEME.md).

  python3 -I panel/preparar.py <carpeta_del_video> [--aplicadas]

Lee <carpeta_del_video>/grabacion/ (tramosN.json, cortes.py, montaje.json, palabras.json) y escribe en
<carpeta_del_video>/panel/:
  recortes.json     paso 1: cada tramo de la grabación con sus palabras, cuáles se quedan, la onda y los avisos
  storyboard.json   paso 2: una fila por escena con su tiempo y lo que se dice. Lo que ya tuviera escrito cada
                    escena (ve, img, encuadre) se conserva: se puede repetir después de cambiar cortes.py
Con --aplicadas, los cambios de recortes que Juan dejó en notas.json pasan a su historial: se usa al volver a preparar
después de aplicarlos en cortes.py, para que el panel no los enseñe como pendientes.
El paso 3 no necesita preparación: el panel busca solo render/completo-vN.mp4.
Antes hay que haber pasado montaje.py (este script lee su montaje.json).
"""
import array, json, os, re, runpy, shutil, subprocess, sys, unicodedata

def rango(*pares):
    out = []
    for a in pares:
        out += list(range(a[0], a[1] + 1)) if isinstance(a, tuple) else [a]
    return out

def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in s if unicodedata.category(c) != 'Mn'))

def titulo_de(carpeta):
    for f in ('brief.md', 'guion.md'):
        try:
            for linea in open(os.path.join(carpeta, f), encoding='utf-8'):
                if linea.startswith('# ') and linea.strip() != '# Brief':   # «# Brief» es el de la plantilla
                    return linea[2:].strip()
        except OSError:
            pass
    return re.sub(r'^\d{4}-\d{2}-\d{2}-', '', os.path.basename(carpeta)).replace('-', ' ').capitalize()

PASO = 0.02   # segundos por punto de la onda: fino, para ver y cortar los silencios sobre la línea

def picos(archivo, paso=PASO):
    """Onda de la voz: el máximo de cada tramo de `paso` segundos, de 0 a 99."""
    crudo = subprocess.run(['ffmpeg', '-v', 'error', '-i', archivo, '-vn', '-ac', '1', '-ar', '4000', '-f', 's16le', '-'],
                           check=True, capture_output=True).stdout
    a = array.array('h'); a.frombytes(crudo[:len(crudo) // 2 * 2]); n = int(4000 * paso)
    p = [max(abs(min(a[i:i + n])), max(a[i:i + n])) for i in range(0, len(a) - n, n)]
    tope = sorted(p)[int(len(p) * 0.995)] or 1
    return [min(99, round(99 * x / tope)) for x in p]

if __name__ == '__main__':
    args = sys.argv[1:]
    if not args or args[0].startswith('-'):
        raise SystemExit(__doc__)
    AQUI = os.path.abspath(args[0]); GRAB = os.path.join(AQUI, 'grabacion'); SAL = os.path.join(AQUI, 'panel')
    RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    C = runpy.run_path(os.path.join(GRAB, 'cortes.py'), init_globals={'rango': rango})
    FPS, QUITA, MOTIVOS, CORRIGE = C.get('FPS', 60), C.get('QUITA', {}), C.get('MOTIVOS', {}), C.get('CORRIGE', [])
    TEXTO = C.get('TEXTO', [])
    M = json.load(open(os.path.join(GRAB, 'montaje.json'), encoding='utf-8'))
    partes = sorted(re.findall(r'tramos(\d+)\.json', ' '.join(os.listdir(GRAB))))
    os.makedirs(SAL, exist_ok=True)

    def limpia(x):
        for a, b in CORRIGE: x = re.sub(a, b, x, flags=re.I)
        return x

    def escrito(p, ws):
        """El texto de cada palabra de un tramo, con CORRIGE y TEXTO (lo que Juan corrigió a mano) aplicados. No cambia cuántas
        palabras hay, porque sus notas las cuentan: si lo corregido no tiene las mismas, va entero en la primera y las demás quedan vacías."""
        xs = [limpia(w['text']) for w in ws]
        for c in TEXTO:   # (parte, desde, hasta, lo que decía, cómo se escribe); se busca igual que en montaje.py
            ks = [k for k, w in enumerate(ws) if c[0] == p and c[1] - 0.02 <= (w['start'] + w['end']) / 2 <= c[2] + 0.02]
            obj = [norm(x) for x in c[3].split()]
            k0 = next((k for k in ks if obj and k + len(obj) - 1 <= ks[-1] and [norm(limpia(w['text'])) for w in ws[k:k + len(obj)]] == obj), None)
            if k0 is not None: ks = list(range(k0, k0 + len(obj)))
            ts = c[4].split()
            for n, k in enumerate(ks):
                xs[k] = ts[n] if len(ts) == len(ks) else c[4] if n == 0 else ''
        return xs

    # ---------- paso 1 · recortes ----------
    por_tramo = {}
    for z in M['piezas']:
        por_tramo.setdefault((z['parte'], z['tramo']), []).append(z)
    tramos, info_partes = [], []
    for p in partes:
        video = os.path.join(GRAB, f'parte{p}.mp4')
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video],
                                   check=True, capture_output=True, text=True).stdout)
        info_partes.append({'id': p, 'archivo': f'grabacion/parte{p}.mp4', 'dur': round(dur, 3), 'picos': picos(video)})
        for t in json.load(open(os.path.join(GRAB, f'tramos{p}.json'), encoding='utf-8')):
            ws = t['words']; queda = [0] * len(ws); j = 0; textos = [norm(w['text']) for w in ws]
            for z in por_tramo.get((p, t['i']), []):
                obj = [norm(x) for x in z['texto'].split()]
                if not obj: continue
                k = next((k for k in range(j, len(ws) - len(obj) + 1) if textos[k:k + len(obj)] == obj), None)
                if k is None:   # no casa palabra por palabra: se decide por el tiempo de la pieza
                    for n, w in enumerate(ws):
                        if z['ka'] / FPS <= (w['start'] + w['end']) / 2 <= z['kb'] / FPS: queda[n] = 1
                else:
                    queda[k:k + len(obj)] = [1] * len(obj); j = k + len(obj)
            tramos.append({'p': p, 'i': t['i'], 'a': t['ini'], 'b': t['fin'], 'm': MOTIVOS.get((p, t['i']), ''),
                           'w': [[x, w['start'], w['end'], q] for x, w, q in zip(escrito(p, ws), ws, queda)]})
    # Avisos de montaje.py (cortes dentro de la voz y frases que parecen repetidas), con su segundo de la grabación.
    avisos = []
    def a_grabacion(t):
        z = next((z for z in reversed(M['piezas']) if z['en'] <= t + 1e-6), M['piezas'][0])
        return z['parte'], z['ka'] / FPS + (t - z['en'])
    tmp = os.path.join(C['TMP'], 'panel-avisos')
    try:
        sal = subprocess.run([sys.executable, '-I', os.path.join(RAIZ, 'herramientas', 'largo', 'montaje.py'), AQUI, '--en', tmp],
                             capture_output=True, text=True, check=True).stdout
        for l in sal.splitlines():
            m = re.match(r'\s+corte en voz\s+(\d+):([\d.]+)\s+(«.*»)\s+\((\w+) con voz; parte (\w+), ([\d.]+) s\)', l)
            if m:
                avisos.append({'tipo': 'Corte dentro de la voz', 'p': m[5], 't': float(m[6]), 'texto': m[3], 'en': int(m[1]) * 60 + float(m[2])})
            m = re.match(r'\s+¿reformulada\?\s+(\d+):([\d.]+)\s+(«.*»)', l)
            if m:
                en = int(m[1]) * 60 + float(m[2]); p, t = a_grabacion(en)
                avisos.append({'tipo': '¿Frase repetida?', 'p': p, 't': round(t, 2), 'texto': m[3], 'en': en})
    except (subprocess.CalledProcessError, OSError) as e:
        print('No pude sacar los avisos de montaje.py:', getattr(e, 'stderr', e))
    shutil.rmtree(tmp, ignore_errors=True)
    json.dump({'titulo': titulo_de(AQUI), 'fps': FPS, 'paso': PASO, 'total_montaje': M['total_s'], 'partes': info_partes, 'tramos': tramos,
               'quedan': [[z['parte'], round(z['ka'] / FPS, 3), round(z['kb'] / FPS, 3)] for z in M['piezas']],
               'quitas': [{'p': p, 'i': i, 'a': a, 'b': b} for (p, i), (a, b) in QUITA.items()], 'avisos': avisos},
              open(os.path.join(SAL, 'recortes.json'), 'w', encoding='utf-8'), ensure_ascii=False)

    # ---------- paso 2 · storyboard ----------
    f_sb = os.path.join(SAL, 'storyboard.json')
    antes = {e['id']: e for e in json.load(open(f_sb, encoding='utf-8'))['escenas']} if os.path.exists(f_sb) else {}
    palabras = json.load(open(os.path.join(GRAB, 'palabras.json'), encoding='utf-8'))
    escenas = []
    for sid, v in sorted(M['escenas'].items(), key=lambda kv: kv[1]['t']):
        b = next((b['id'] for b in reversed(M['bloques']) if b['t'] <= v['t'] + 1e-6), '')
        e = {'id': sid, 't': v['t'], 'd': v['d'], 'bloque': b,
             'dice': ' '.join(w['x'] for w in palabras if v['t'] - 0.05 <= w['t'] < v['t'] + v['d'] - 0.05)}
        e.update({k: antes[sid][k] for k in ('ve', 'img', 'encuadre') if sid in antes and antes[sid].get(k)})
        escenas.append(e)
    json.dump({'escenas': escenas}, open(f_sb, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    if '--aplicadas' in args:
        f_n = os.path.join(SAL, 'notas.json')
        if os.path.exists(f_n):
            n = json.load(open(f_n, encoding='utf-8')); r = n.get('recortes', {})
            if r.get('cambios') or r.get('general'):
                r.setdefault('historial', []).append({'aplicado': __import__('time').strftime('%Y-%m-%d'), 'cambios': r.get('cambios', []), 'general': r.get('general', '')})
                r['cambios'] = []; r['general'] = ''; n['recortes'] = r
                json.dump(n, open(f_n, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    cortadas = sum(1 for t in tramos for w in t['w'] if not w[3])
    print(f"panel listo en {SAL}: {len(tramos)} tramos, {sum(len(t['w']) for t in tramos)} palabras ({cortadas} cortadas), "
          f"{len(avisos)} avisos, {len(escenas)} escenas")
