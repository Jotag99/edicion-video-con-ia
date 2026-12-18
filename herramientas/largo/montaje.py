#!/usr/bin/env python3
"""Montaje de una grabación larga de Juan: qué tramos se quedan, dónde se corta y cuánto dura cada pausa.

  python3 -I herramientas/largo/montaje.py <carpeta_del_video>                 -> montaje.json, palabras.json y datos de cada bloque
  python3 -I herramientas/largo/montaje.py <carpeta_del_video> --video         -> además corta la grabación: un clip por bloque
  python3 -I herramientas/largo/montaje.py <carpeta_del_video> --video b3 b5   -> solo esos bloques
  ... --en <carpeta>   -> escribe los json ahí y no toca nada del proyecto (para probar una decisión)

Lee de <carpeta_del_video>/grabacion/:
  parteN.mp4      la grabación
  tramosN.json    la grabación partida por silencios, cada tramo transcrito por separado (transcribir_tramos.py)
  cortes.py       las decisiones de este video (ver abajo)
Escribe grabacion/montaje.json y palabras.json, remotion/src/<NOMBRE>/datos-bN.json y, con --video,
remotion/public/media/<NOMBRE>/bN.mp4. Al final imprime los avisos (cortes dentro de la voz y frases que parecen
repetidas); se revisan todos antes de editar.

cortes.py define (rango((0, 4), 6) da [0, 1, 2, 3, 4, 6]):
  NOMBRE      carpeta del video en remotion/src y remotion/public/media
  TMP         carpeta de trabajo, fuera de la carpeta del video (wav de cada parte y segmentos)
  FPS         cuadros por segundo de la grabación
  GANANCIA    {'1': 1.8} si una parte quedó más baja que las demás (dB); puede faltar
  QUEDAN      {'1': [tramos], '2': [...]}: lo que no está aquí se corta
  COLA        {(parte, tramo): 'palabras'}: el tramo se queda hasta justo antes de esas palabras (última aparición)
  COLA_FRASE  {(parte, tramo)}: colas que acaban donde acaba una frase (pausa de punto, no de corte a media frase)
  CABEZA      {(parte, tramo): 'palabras'}: el tramo empieza en esas palabras
  QUITA       {(parte, tramo): (desde, hasta)}: muletilla que se quita por tiempo de la grabación, en segundos
  DENTRO      {(parte, tramo): ('desde estas', 'hasta antes de estas')}: trozo de en medio que se quita
  ESCENAS     [('s01', parte, tramo[, 'primeras palabras'])]: dónde empieza cada escena del storyboard
  BLOQUES     [('b1', 's01'), ...]: en qué escena empieza cada bloque de edición
  CORRIGE     [(regex, 'texto')]: lo que Whisper oye mal, corregido para los textos en pantalla
  TEXTO       [(parte, desde, hasta, 'lo que decía', 'cómo se escribe')]: la transcripción corregida a mano en un sitio: lo que
              decía entre esos segundos de la grabación pasa a escribirse así (lo que Juan corrige en el panel). No cambia el corte
"""
import array, json, os, re, runpy, subprocess, sys, unicodedata, wave

def rango(*pares):
    out = []
    for a in pares:
        out += list(range(a[0], a[1] + 1)) if isinstance(a, tuple) else [a]
    return out

args = sys.argv[1:]
if not args or args[0].startswith('-'):
    raise SystemExit(__doc__)
AQUI = os.path.join(os.path.abspath(args[0]), 'grabacion')
EN = os.path.abspath(args[args.index('--en') + 1]) if '--en' in args else None
C = runpy.run_path(os.path.join(AQUI, 'cortes.py'), init_globals={'rango': rango})
QUEDAN, COLA, ESCENAS, BLOQUES = C['QUEDAN'], C.get('COLA', {}), C['ESCENAS'], C['BLOQUES']
COLA_FRASE, CABEZA, QUITA, DENTRO = C.get('COLA_FRASE', set()), C.get('CABEZA', {}), C.get('QUITA', {}), C.get('DENTRO', {})
CORRIGE, FPS, TMP, NOMBRE, GANANCIA = C.get('CORRIGE', []), C.get('FPS', 60), C['TMP'], C['NOMBRE'], C.get('GANANCIA', {})
TEXTO = C.get('TEXTO', [])
PARTES = sorted(QUEDAN)
TR = {p: json.load(open(os.path.join(AQUI, f'tramos{p}.json'), encoding='utf-8')) for p in PARTES}
REMO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'remotion')
DATOS = EN or os.path.join(REMO, 'src', NOMBRE)

def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-z0-9 ]', '', ''.join(c for c in s if unicodedata.category(c) != 'Mn')).strip()

def busca(words, frase, ultima=True):
    obj = norm(frase).split(); ws = [norm(w['text']) for w in words]
    hits = [i for i in range(len(ws) - len(obj) + 1) if ws[i:i + len(obj)] == obj]
    if not hits:
        raise SystemExit(f'No encuentro «{frase}» en: ' + ' '.join(w['text'] for w in words))
    return hits[-1] if ultima else hits[0]

# Energía de la voz cada 10 ms (wav a 16 kHz mono), para llevar los cortes a mitad de frase al hueco más callado.
_E = {}
def energia(p):
    if p not in _E:
        f = os.path.join(TMP, f'p{p}.wav')
        if not os.path.exists(f):
            os.makedirs(TMP, exist_ok=True)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(AQUI, f'parte{p}.mp4'), '-vn', '-ac', '1', '-ar', '16000', f], check=True)
        w = wave.open(f); a = array.array('h'); a.frombytes(w.readframes(w.getnframes()))
        _E[p] = [sum(abs(x) for x in a[i:i + 160]) for i in range(0, len(a) - 160, 160)]
    return _E[p]
def hueco(p, t, antes=0.30, despues=0.12):
    e = energia(p); a, b = max(0, int((t - antes) * 100)), int((t + despues) * 100)
    k = min(range(a, b), key=lambda i: sum(e[i:i + 6]))
    return (k + 3) / 100

# 1) Piezas que se quedan: (parte, tramo, desde, hasta) en segundos de la grabación
piezas = []
for p in PARTES:
    for i in QUEDAN[p]:
        c = TR[p][i]; ini, fin, words, corta = c['ini'], c['fin'], c['words'], False
        if (p, i) in COLA:
            k = busca(words, COLA[(p, i)]); fin = hueco(p, words[k]['start']); words = words[:k]; corta = (p, i) not in COLA_FRASE
            if not corta: words[-1] = dict(words[-1], text=words[-1]['text'].rstrip(',') + ('' if words[-1]['text'].endswith('.') else '.'))
        cabeza = (p, i) in CABEZA
        if cabeza:
            k = busca(words, CABEZA[(p, i)], False); ini = hueco(p, words[k]['start'], 0.06, 0.06); words = words[k:]
        trozos = [(ini, fin, words, cabeza, corta)]
        if (p, i) in QUITA:
            t0, t1 = QUITA[(p, i)]
            trozos = [(ini, t0, [w for w in words if w['start'] < t0 - 0.1], cabeza, True), (t1, fin, [dict(w, start=max(w['start'], t1)) for w in words if w['start'] >= t0 - 0.1], True, corta)]
        if (p, i) in DENTRO:
            ka, kb = busca(words, DENTRO[(p, i)][0]), busca(words, DENTRO[(p, i)][1])
            trozos = [(ini, hueco(p, words[ka]['start']), words[:ka], False, True), (hueco(p, words[kb]['start'], 0.2, 0.1), fin, words[kb:], True, corta)]
        for a, b, ws, seca_ini, seca_fin in trozos:
            piezas.append({'parte': p, 'tramo': i, 'ini': a, 'fin': b, 'words': ws, 'seca_ini': seca_ini, 'seca_fin': seca_fin})
# Silencios: cada pieza se ajusta a donde empieza y acaba la voz de verdad (la grabación tiene puerta de ruido,
# el silencio es cero) y entre dos piezas queda una pausa corta: 0,30 s tras punto, 0,24 s en otro caso,
# 0,14 s en los cortes a mitad de frase. Las pausas largas dentro de una pieza se dejan en 0,36 s.
UMBRAL = 30 * 160
def voz(p, t0, t1):
    e = energia(p); i0, i1 = int(t0 * 100), min(int(t1 * 100), len(e) - 2)
    on = next((i for i in range(i0, i1) if e[i] > UMBRAL and e[i + 1] > UMBRAL), i0)
    off = next((i for i in range(i1, on, -1) if e[i] > UMBRAL and e[i - 1] > UMBRAL), i1)
    return on / 100, (off + 1) / 100
def reparte(P): pre = max(0.07, 0.4 * P); return pre, P - pre
partidas = []
for z in piezas:
    z['on'], z['off'] = voz(z['parte'], z['ini'], z['fin'])
    e = energia(z['parte']); i, fin, act = int(z['on'] * 100), int(z['off'] * 100), z
    while i < fin:
        if e[i] <= UMBRAL:
            j = i
            while j < fin and e[j] <= UMBRAL: j += 1
            if j - i >= 48:   # pausa interna larga: se parte la pieza y se queda en 0,36 s
                pre, post = reparte(0.36); m = (i + j) / 200
                izq = dict(act, off=i / 100, fin=i / 100, seca_fin=False, b=i / 100 + post, words=[w for w in act['words'] if w['start'] < m], interna_fin=True)
                act = dict(act, on=j / 100, ini=j / 100, seca_ini=False, a=j / 100 - pre, words=[w for w in act['words'] if w['start'] >= m], interna_ini=True)
                partidas.append(izq)
            i = j
        else: i += 1
    partidas.append(act)
piezas = partidas
for k, z in enumerate(piezas):
    tr = TR[z['parte']]; i = z['tramo']; ant = piezas[k - 1] if k else None
    if not ant: z['a'] = max(0, z['on'] - 0.15)
    elif z.get('interna_ini'): pass
    elif ant['seca_fin']: ant['b'] = ant['fin']; z['a'] = z['ini'] if z['seca_ini'] else max(z['on'] - 0.14, tr[i - 1]['fin'] if i else 0)
    elif z['seca_ini']: z['a'] = z['ini']; ant['b'] = ant['off'] + 0.14
    else:
        texto = ant['words'][-1]['text'] if ant['words'] else ''
        P = 0.30 if texto[-1:] in '.?!' else 0.24
        vecino = ant['parte'] == z['parte'] and ant['tramo'] == i - 1
        if vecino: P = min(P, max(0.04, z['on'] - ant['off']))
        pre, post = reparte(P); ant['b'] = ant['off'] + post; z['a'] = z['on'] - pre
        if not vecino:
            if i: z['a'] = max(z['a'], tr[i - 1]['fin'] + 0.01)
            if ant['tramo'] + 1 < len(TR[ant['parte']]): ant['b'] = min(ant['b'], TR[ant['parte']][ant['tramo'] + 1]['ini'] - 0.01)
piezas[-1]['b'] = piezas[-1]['off'] + 0.5
if (piezas[-1]['parte'], piezas[-1]['tramo']) in COLA: piezas[-1]['b'] = min(piezas[-1]['b'], piezas[-1]['fin'])   # si el final del video lleva COLA, no se pasa del corte
# Una cola cortada al final de una frase no puede pasarse del corte (después viene lo que se quitó):
# la pausa que le falte se le da a la pieza siguiente, por delante.
for k, z in enumerate(piezas[:-1]):
    if (z['parte'], z['tramo']) in COLA_FRASE and not z.get('interna_fin') and z['b'] > z['fin']:
        sig = piezas[k + 1]; tr = TR[sig['parte']]; i = sig['tramo']
        sig['a'] = max(sig['a'] - (z['b'] - z['fin']), tr[i - 1]['fin'] + 0.01 if i else 0); z['b'] = z['fin']
def numera():
    n = 0
    for z in piezas: z['en'] = n / FPS; n += z['kb'] - z['ka']
    return n
for z in piezas: z['ka'], z['kb'] = round(z['a'] * FPS), round(z['b'] * FPS)
numera()

# 2) Escenas, bloques y palabras con el tiempo que tienen ya dentro del montaje
def en_montaje(z, src): return z['en'] + (src - z['ka'] / FPS)
def donde(p, i, marca=None):
    zs = [z for z in piezas if z['parte'] == p and z['tramo'] == i]
    if not marca: return zs[0]['en'], zs[0]
    for z in zs:
        try: return en_montaje(z, z['words'][busca(z['words'], marca, False)]['start'] - 0.08), z
        except SystemExit: pass
    raise SystemExit('No encuentro ' + marca)
# Cada bloque empieza justo en su escena y en un cuadro par (a 30 fps los bloques se unen sin saltos):
# si la escena cae a mitad de una pieza, la pieza se parte ahí.
for bid, sid in BLOQUES[1:] + [(None, None)]:
    if sid:
        e = next(e for e in ESCENAS if e[0] == sid); t, z = donde(e[1], e[2], e[3] if len(e) > 3 else None)
        j = piezas.index(z); k = round((t - z['en']) * FPS)
    else: j, k = len(piezas), 0   # el final del video
    if k < 12: k = 0
    if (round((piezas[j]['en'] if j < len(piezas) else numera() / FPS) * FPS) + k) % 2:
        if k: k += 1
        else: piezas[j - 1]['kb'] -= 1
    if k:
        z = piezas[j]; c = (z['ka'] + k) / FPS
        piezas[j:j + 1] = [dict(z, kb=z['ka'] + k, words=[w for w in z['words'] if w['start'] < c]), dict(z, ka=z['ka'] + k, words=[w for w in z['words'] if w['start'] >= c])]
    numera()
total = numera() / FPS
ini_esc = [(e[0],) + donde(e[1], e[2], e[3] if len(e) > 3 else None) for e in ESCENAS]
esc = {sid: {'t': round(t, 3), 'd': round((ini_esc[k + 1][1] if k + 1 < len(ini_esc) else total) - t, 3)} for k, (sid, t, z) in enumerate(ini_esc)}
def limpia(x):
    for a, b in CORRIGE: x = re.sub(a, b, x, flags=re.I)
    return x
def sitio(c, ws):
    """Qué palabras de ws corrige c = (parte, desde, hasta, lo que decía, cómo se escribe): las que caen en ese rato y, entre
    ellas, las que dicen eso (Whisper deja a veces varias palabras en el mismo instante, y el tiempo solo no las distingue)."""
    ks = [k for k, w in enumerate(ws) if c[1] - 0.02 <= (w['start'] + w['end']) / 2 <= c[2] + 0.02]
    obj = [norm(x) for x in c[3].split()]
    for k in ks:
        if obj and k + len(obj) - 1 <= ks[-1] and [norm(limpia(w['text'])) for w in ws[k:k + len(obj)]] == obj: return list(range(k, k + len(obj)))
    return ks
def escrito(parte, ws):
    """Las palabras de una pieza como (inicio, fin, texto), con TEXTO aplicado. Si lo corregido tiene tantas palabras como lo
    que se oyó, cada una conserva su tiempo; si no, se reparten por igual en ese rato."""
    xs, fuera = [[(w['start'], w['end'], limpia(w['text']))] for w in ws], set()
    for c in TEXTO:
        ks = sitio(c, ws) if c[0] == parte else []
        if not ks: continue
        ts, a, b = c[4].split(), ws[ks[0]]['start'], ws[ks[-1]]['end']
        if len(ts) == len(ks):
            for k, t in zip(ks, ts): xs[k] = [(ws[k]['start'], ws[k]['end'], t)]
            fuera.difference_update(ks)
        else:
            xs[ks[0]] = [(a + (b - a) * n / len(ts), a + (b - a) * (n + 1) / len(ts), t) for n, t in enumerate(ts)]; fuera.update(ks[1:])
    return [x for k, g in enumerate(xs) if k not in fuera for x in g]
palabras = [{'t': round(en_montaje(z, a), 3), 'e': round(en_montaje(z, b), 3), 'x': x} for z in piezas for a, b, x in escrito(z['parte'], z['words'])]
bloques = []
for k, (bid, sid) in enumerate(BLOQUES):
    a = esc[sid]['t']; b = esc[BLOQUES[k + 1][1]]['t'] if k + 1 < len(BLOQUES) else total
    bloques.append({'id': bid, 't': a, 'd': round(b - a, 3), 'piezas': [j for j, z in enumerate(piezas) if round(a * FPS) <= round(z['en'] * FPS) < round(b * FPS)]})
os.makedirs(DATOS, exist_ok=True)
json.dump({'total_s': round(total, 2), 'piezas': [{k: z[k] for k in ('parte', 'tramo', 'ka', 'kb', 'en')} | {'texto': ' '.join(w['text'] for w in z['words'])} for z in piezas], 'escenas': esc, 'bloques': bloques},
          open(os.path.join(EN or AQUI, 'montaje.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(palabras, open(os.path.join(EN or AQUI, 'palabras.json'), 'w', encoding='utf-8'), ensure_ascii=False)
for b in bloques:   # datos de cada bloque para Remotion, con tiempos desde el inicio del bloque
    fin = b['t'] + b['d']
    json.dump({'dur': b['d'], 'escenas': {s: {'t': round(v['t'] - b['t'], 3), 'd': v['d']} for s, v in esc.items() if b['t'] - 1e-6 <= v['t'] < fin - 1e-6},
               'palabras': [{'t': round(w['t'] - b['t'], 3), 'e': round(w['e'] - b['t'], 3), 'x': w['x']} for w in palabras if b['t'] <= w['t'] < fin]},
              open(os.path.join(DATOS, f"datos-{b['id']}.json"), 'w', encoding='utf-8'), ensure_ascii=False)
print(f'{len(piezas)} piezas · montaje {total / 60:.2f} min · ' + ' '.join(f"{b['id']} {b['d']:.0f}s" for b in bloques))

# 3) Avisos: lo que Juan marcó como error en la revisión del 2026-12-12 y la transcripción no enseña sola.
def reloj(t): return f'{int(t // 60)}:{t % 60:04.1f}'
avisos = []
# a) Corte dentro de la voz: en los 30 ms de cada lado de un corte tiene que haber silencio. El nivel (150 de media)
#    está calibrado con ese video: en la v1 marcaba cuatro cortes y tres eran los que Juan señaló.
VOZ = 150 * 160
for z, s in zip(piezas, piezas[1:]):
    if z['parte'] == s['parte'] and z['kb'] == s['ka']: continue   # la misma pieza partida en un cambio de bloque: no hay corte
    ez, es = energia(z['parte']), energia(s['parte']); i, j = int(z['kb'] / FPS * 100), int(s['ka'] / FPS * 100)
    antes, despues = max(ez[max(0, i - 3):i] or [0]), max(es[j:j + 3] or [0])
    if antes > VOZ or despues > VOZ:
        avisos.append(f"corte en voz   {reloj(s['en'])}  «…{' '.join(w['text'] for w in z['words'][-4:])} | {' '.join(w['text'] for w in s['words'][:4])}…»  ({'sale' if antes > VOZ else 'entra'} con voz; parte {s['parte']}, {s['ka'] / FPS:.2f} s)")
# b) Frase que parece dicha dos veces: dos trozos seguidos que empiezan igual o comparten casi todas sus palabras.
VACIAS = set('y o de la el los las que a en un una es se lo tu te con por para del al su no si mas como le ya'.split())
unidades = [(z['en'], s.strip()) for z in piezas for s in re.split(r'(?<=[.?!])\s+', ' '.join(w['text'] for w in z['words'])) if s.strip()]
for (ta, a), (tb, b) in zip(unidades, unidades[1:]):
    na, nb = norm(a).split(), norm(b).split()
    if not na or not nb: continue
    ca, cb = set(na) - VACIAS, set(nb) - VACIAS
    igual = na[0] == nb[0] and min(len(na), len(nb)) <= 12 and na[0] not in ('y', 'pero', 'entonces', 'o')
    if igual or (min(len(ca), len(cb)) >= 3 and len(ca & cb) / min(len(ca), len(cb)) >= 0.6):
        avisos.append(f'¿reformulada?  {reloj(ta)}  «{a[:70]}» → «{b[:70]}»')
print(f'{len(avisos)} avisos para revisar' + (':' if avisos else ''))
for a in avisos: print('  ' + a)

# 4) Cortar de verdad
if '--video' in args and not EN:
    solo = [a for a in args if re.fullmatch(r'b\d+', a)]
    seg = os.path.join(TMP, 'seg'); os.makedirs(seg, exist_ok=True); os.makedirs(os.path.join(REMO, 'public', 'media', NOMBRE), exist_ok=True)
    pcm = {}
    def audio(p):
        if p not in pcm:
            f = os.path.join(TMP, f'p{p}-48.wav')
            if not os.path.exists(f):
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(AQUI, f'parte{p}.mp4'), '-vn', '-ac', '2', '-ar', '48000'] + (['-af', f'volume={GANANCIA[p]}dB'] if p in GANANCIA else []) + [f], check=True)
            w = wave.open(f); a = array.array('h'); a.frombytes(w.readframes(w.getnframes())); pcm[p] = a
        return pcm[p]
    mpc = 48000 // FPS   # muestras por cuadro
    def trozo_audio(z):
        a = audio(z['parte']); s0, s1 = z['ka'] * mpc * 2, z['kb'] * mpc * 2; x = a[s0:s1]; nf = 384   # 8 ms de fundido en cada borde
        for i in range(nf):
            g = i / nf
            for c in (0, 1):
                x[i * 2 + c] = int(x[i * 2 + c] * g); x[len(x) - 1 - (i * 2 + c)] = int(x[len(x) - 1 - (i * 2 + c)] * g)
        return x
    for b in bloques:
        if solo and b['id'] not in solo: continue
        lista = os.path.join(seg, b['id'] + '.txt'); out = array.array('h')
        with open(lista, 'w') as fl:
            for j in b['piezas']:
                z = piezas[j]; f = os.path.join(seg, f'{j:03d}.mp4'); fl.write(f"file '{f}'\n"); out.extend(trozo_audio(z))
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f"{z['ka'] / FPS - 0.004:.4f}", '-i', os.path.join(AQUI, f"parte{z['parte']}.mp4"), '-frames:v', str(z['kb'] - z['ka']), '-an',
                                '-r', str(FPS), '-c:v', 'h264_videotoolbox', '-b:v', '14M', '-g', '30', '-pix_fmt', 'yuv420p', f], check=True)
        wv = os.path.join(seg, b['id'] + '.wav'); w = wave.open(wv, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes(out.tobytes()); w.close()
        dest = os.path.join(REMO, 'public', 'media', NOMBRE, b['id'] + '.mp4')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-i', wv, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', dest], check=True)
        print(b['id'], 'listo', f"{len(out) / 96000:.2f}s de audio", f"{b['d']:.2f}s previstos")
