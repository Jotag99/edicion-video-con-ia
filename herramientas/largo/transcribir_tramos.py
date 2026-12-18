#!/usr/bin/env python3
"""Parte una grabación por silencios y transcribe cada tramo por separado, para que las repeticiones queden a la vista.

  python3 -I herramientas/largo/transcribir_tramos.py <carpeta_del_video> <carpeta_de_trabajo> [--parte 1]

Lee <carpeta_del_video>/grabacion/parteN.mp4 y escribe grabacion/tramosN.json: una lista de tramos con
  i, ini, fin (segundos de la grabación), texto y words [{text, start, end}] con tiempos de la grabación.
Una transcripción de corrido esconde los arranques en falso; con un tramo por pausa, Whisper escribe cada intento.
En la carpeta de trabajo deja pN.wav (16 kHz mono, lo usa después montaje.py) y los wav de cada tramo en ch/.
"""
import json, os, re, subprocess, sys

MODELO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'modelos', 'ggml-large-v3-turbo-q5_0.bin')   # el modelo de Whisper; si el tuyo está en otro sitio, pon aquí su ruta
RUIDO, PAUSA, MARGEN = '-36dB', 0.4, 0.15   # un silencio es 0,4 s por debajo de -36 dB; cada tramo lleva 0,15 s de margen

args = sys.argv[1:]
if len(args) < 2:
    raise SystemExit(__doc__)
GRAB, TMP = os.path.join(os.path.abspath(args[0]), 'grabacion'), os.path.abspath(args[1])
partes = [args[args.index('--parte') + 1]] if '--parte' in args else sorted(re.findall(r'parte(\d+)\.mp4', ' '.join(os.listdir(GRAB))))
os.makedirs(os.path.join(TMP, 'ch'), exist_ok=True)

def corre(*a):
    return subprocess.run(a, check=True, capture_output=True, text=True)

for p in partes:
    wav = os.path.join(TMP, f'p{p}.wav')
    if not os.path.exists(wav):
        corre('ffmpeg', '-v', 'error', '-y', '-i', os.path.join(GRAB, f'parte{p}.mp4'), '-vn', '-ac', '1', '-ar', '16000', wav)
    dur = float(corre('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav).stdout)
    log = corre('ffmpeg', '-hide_banner', '-i', wav, '-af', f'silencedetect=noise={RUIDO}:d={PAUSA}', '-f', 'null', '-').stderr
    ini = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]; fin = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
    sil = list(zip(ini, fin + [dur] * (len(ini) - len(fin))))
    # Voz = lo que queda entre dos silencios (más el arranque y el final si no son silencio)
    bordes = [0.0] + [x for s in sil for x in s] + [dur]
    voz = [(bordes[k], bordes[k + 1]) for k in range(0, len(bordes), 2) if bordes[k + 1] - bordes[k] > 0.05]
    tramos = []
    for i, (a, b) in enumerate(voz):
        a, b = round(max(0, a - MARGEN), 3), round(min(dur, b + MARGEN), 3); w = os.path.join(TMP, 'ch', f'p{p}-{i:03d}.wav')
        corre('ffmpeg', '-v', 'error', '-y', '-ss', f'{a}', '-to', f'{b}', '-i', wav, w)
        tramos.append({'i': i, 'ini': a, 'fin': b, 'wav': w})
    # Whisper local, palabra a palabra y sin contexto del tramo anterior (-mc 0): cada tramo se oye solo.
    corre('whisper-cli', '-m', MODELO, '-l', 'es', '-mc', '0', '-ml', '1', '-sow', '-ojf', '-np', *[t['wav'] for t in tramos])
    for t in tramos:
        words = []
        for s in json.load(open(t['wav'] + '.json', encoding='utf-8'))['transcription']:
            x = s['text'].strip()
            if not x: continue
            a, b = t['ini'] + s['offsets']['from'] / 1000, t['ini'] + s['offsets']['to'] / 1000
            if words and (x[0] in ',.;:!?%)' or not any(c.isalnum() for c in x)):   # signos sueltos: se pegan a la palabra anterior
                words[-1]['text'] += x; words[-1]['end'] = round(b, 3)
            else:
                words.append({'text': x, 'start': round(a, 3), 'end': round(b, 3)})
        t['words'] = words; t['texto'] = ' '.join(w['text'] for w in words)
    json.dump(tramos, open(os.path.join(GRAB, f'tramos{p}.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print(f'parte {p}: {len(tramos)} tramos, {sum(len(t["words"]) for t in tramos)} palabras, {dur / 60:.1f} min')
    for t in tramos: print(f"  {t['i']:3d}  {t['ini']:8.2f}  {t['texto'][:110]}")
