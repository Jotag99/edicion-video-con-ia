#!/usr/bin/env python3
"""Busca muletillas («eh», «em», «um», «ah», «mm») en lo que se queda del montaje. Juan las considera errores.

  python3 -I herramientas/largo/muletillas.py <carpeta_del_video>                               -> todo el montaje
  python3 -I herramientas/largo/muletillas.py <carpeta_del_video> --parte 2 --desde 385 --hasta 395   -> un trozo de la grabación
  ... --todo   -> enseña cada bloque y lo que se oyó, para afinar

Whisper no las escribe al transcribir una frase entera (ni con prompt). Lo que sí funciona: aislar cada bloque corto
de voz que queda entre dos silencios (0,15 a 0,8 s), transcribirlo solo y quedarse con los que se oyen como muletilla
y no coinciden con ninguna palabra de la transcripción en ese momento, y con los que no tienen ninguna palabra
transcrita encima (un «eh» de 0,4 s, aislado, Whisper lo oye unas veces «eh» y otras «y»).
Son candidatos: cada uno se comprueba en la onda y con las palabras de alrededor antes de cortar.
Cada hallazgo da el tiempo de la grabación: va a QUITA en cortes.py (o se corta la cola del tramo con COLA).
Límite: una muletilla pegada a una palabra, sin silencio a los lados, no se encuentra así.
"""
import array, json, os, re, runpy, subprocess, sys, unicodedata, wave

MODELO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'modelos', 'ggml-large-v3-turbo-q5_0.bin')   # el modelo de Whisper; si el tuyo está en otro sitio, pon aquí su ruta
MULETILLAS = {'eh', 'ehh', 'eeh', 'e', 'ee', 'eee', 'em', 'emm', 'ehm', 'um', 'umm', 'uh', 'uhh', 'mm', 'mmm', 'hm', 'hmm', 'ah', 'ahh', 'aa', 'aaa'}
UMBRAL, HUECO, MIN, MAX = 300 * 160, 4, 15, 80   # voz = más de 300 de media en 10 ms; huecos de 40 ms; bloques de 0,15 a 0,8 s

args = sys.argv[1:]
if not args or args[0].startswith('-'):
    raise SystemExit(__doc__)
GRAB = os.path.join(os.path.abspath(args[0]), 'grabacion')
C = runpy.run_path(os.path.join(GRAB, 'cortes.py'), init_globals={'rango': lambda *a: []})
TMP, FPS = C['TMP'], C.get('FPS', 60)
def opc(n, d=None): return args[args.index(n) + 1] if n in args else d

def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-z0-9 ]', '', ''.join(c for c in s if unicodedata.category(c) != 'Mn')).strip()

# Trozos de la grabación en los que se busca: (parte, desde, hasta, segundo del montaje en que empieza)
if '--desde' in args:
    trozos = [(opc('--parte', '1'), float(opc('--desde')), float(opc('--hasta')), None)]
else:
    trozos = [(z['parte'], z['ka'] / FPS, z['kb'] / FPS, z['en']) for z in json.load(open(os.path.join(GRAB, 'montaje.json'), encoding='utf-8'))['piezas']]

muestras, palabras = {}, {}
def parte(p):
    if p not in muestras:
        w = wave.open(os.path.join(TMP, f'p{p}.wav')); a = array.array('h'); a.frombytes(w.readframes(w.getnframes())); muestras[p] = a
        palabras[p] = [x for t in json.load(open(os.path.join(GRAB, f'tramos{p}.json'), encoding='utf-8')) for x in t['words']]
    return muestras[p]

sal = os.path.join(TMP, 'muletillas'); os.makedirs(sal, exist_ok=True)
bloques = []
for p, t0, t1, en in trozos:
    a = parte(p); e = [sum(abs(x) for x in a[i:i + 160]) for i in range(int(t0 * 100) * 160, int(t1 * 100) * 160, 160)]
    i, n = 0, len(e)
    while i < n:
        if e[i] > UMBRAL:
            j = i
            while j < n and e[j] > UMBRAL: j += 1
            antes = i == 0 or all(v <= UMBRAL for v in e[max(0, i - HUECO):i]); despues = j == n or all(v <= UMBRAL for v in e[j:j + HUECO])
            if MIN <= j - i <= MAX and antes and despues:
                bloques.append((p, t0 + i / 100, t0 + j / 100, None if en is None else en + i / 100))
            i = j
        else: i += 1
if not bloques:
    raise SystemExit('Ningún bloque corto de voz entre silencios.')
silencio = array.array('h', [0] * 6400)   # 0,4 s a cada lado para que Whisper lo oiga solo
for k, (p, a, b, en) in enumerate(bloques):
    w = wave.open(os.path.join(sal, f'{k:04d}.wav'), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)
    w.writeframes((silencio + muestras[p][int(a * 16000) - 320:int(b * 16000) + 320] + silencio).tobytes()); w.close()
for k in range(0, len(bloques), 200):   # por tandas, para no pasarse del largo de la línea de comandos
    subprocess.run(['whisper-cli', '-m', MODELO, '-l', 'es', '-mc', '0', '-np', '-oj'] + [os.path.join(sal, f'{i:04d}.wav') for i in range(k, min(k + 200, len(bloques)))], check=True, capture_output=True)
halla = []
for k, (p, a, b, en) in enumerate(bloques):
    oido = norm(' '.join(s['text'] for s in json.load(open(os.path.join(sal, f'{k:04d}.wav.json'), encoding='utf-8'))['transcription']))
    escrito = [norm(w['text']) for w in palabras[p] if w['end'] > a - 0.05 and w['start'] < b + 0.05]
    if '--todo' in args: print(f'    {a:8.2f}–{b:.2f}  oído «{oido}»  escrito ahí: {" ".join(escrito)}')
    if (oido in MULETILLAS and oido not in escrito) or not escrito:   # se oye como muletilla, o es voz que la transcripción no recoge
        cerca = ' '.join(w['text'] for w in palabras[p] if a - 2.5 < w['start'] < b + 2.5)
        halla.append((p, a, b, en, oido, cerca, ' '.join(escrito)))
for f in os.listdir(sal): os.remove(os.path.join(sal, f))
os.rmdir(sal)
print(f'{len(bloques)} bloques cortos de voz escuchados por separado · {len(halla)} muletillas')
for p, a, b, en, oido, cerca, escrito in halla:   # si cae encima de una palabra, puede ser una sílaba suya («ah» en «está»): mirar la onda antes de cortar
    print(f"  parte {p}  {a:8.2f}–{b:.2f} s" + ('' if en is None else f"  (montaje {int(en // 60)}:{en % 60:04.1f})") + f"  «{oido}»  encima de: {escrito or 'nada'}  …{cerca}…")
