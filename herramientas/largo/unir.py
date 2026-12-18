#!/usr/bin/env python3
"""Une los bloques renderizados en el video completo, sin volver a codificar la imagen.

  python3 -I herramientas/largo/unir.py <carpeta_render> bloque1-v3.mp4 bloque2-v1.mp4 ... --salida completo-v2.mp4

Los bloques y la salida son nombres dentro de <carpeta_render>. El audio de cada bloque se recorta o rellena a la
duración exacta de su imagen (cuadros / 30) para que no se desfase al sumar, se une en un solo wav, se le da un
fundido de salida de medio segundo y se codifica una sola vez.
Los temporales van a trabajo-temporal/union y se borran al terminar."""
import os, shutil, subprocess, sys

TMP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'trabajo-temporal', 'union')
FPS = 30


def corre(*a, **k):
    return subprocess.run(a, check=True, capture_output=True, text=True, **k)


def cuadros(p):
    o = corre('ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', p)
    return int(o.stdout.strip().strip(','))


def main():
    args = sys.argv[1:]
    if len(args) < 2:
        raise SystemExit(__doc__)
    salida = 'completo.mp4'
    if '--salida' in args:
        i = args.index('--salida'); salida = args[i + 1]; del args[i:i + 2]
    aqui = os.path.abspath(args.pop(0))
    os.makedirs(TMP, exist_ok=True)
    lista_v, lista_a, total = [], [], 0
    for k, nombre in enumerate(args):
        p = os.path.join(aqui, nombre)
        n = cuadros(p); d = n / FPS; total += n
        wav = os.path.join(TMP, f'a{k}.wav')
        corre('ffmpeg', '-v', 'error', '-y', '-i', p, '-vn', '-af', f'apad,atrim=0:{d:.6f}', '-ar', '48000', '-ac', '2', wav)
        lista_v.append(f"file '{p}'\nduration {d:.6f}"); lista_a.append(f"file '{wav}'")
        print(f'{nombre}: {n} cuadros, {d:.3f} s')
    for nombre, lista in (('v.txt', lista_v), ('a.txt', lista_a)):
        open(os.path.join(TMP, nombre), 'w').write('\n'.join(lista) + '\n')
    dur = total / FPS
    audio = os.path.join(TMP, 'audio.wav')
    corre('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', os.path.join(TMP, 'a.txt'), '-af', f'afade=t=out:st={dur - 0.5:.3f}:d=0.5', audio)
    dest = os.path.join(aqui, salida)
    corre('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', os.path.join(TMP, 'v.txt'), '-i', audio, '-map', '0:v:0', '-map', '1:a:0',
          '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', f'{dur:.6f}', '-movflags', '+faststart', dest)
    shutil.rmtree(TMP)
    m, s = divmod(dur, 60)
    print(f'{salida}: {total} cuadros, {int(m)} min {s:.1f} s')


if __name__ == '__main__':
    main()
