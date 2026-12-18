#!/usr/bin/env python3
"""Ver un video con ffmpeg: planos, tiras de movimiento y rejilla de encuadre.

  ver.py <video> --modo referencia [--out DIR] [--max-planos 48] [--max-cortes 12]
  ver.py <video> --modo revision   [--out DIR] [--cada 1.0]

referencia: un cuadro asentado por plano (hojas clave-NN.jpg) y, por cada corte elegido,
10 cuadros seguidos alrededor del corte (hojas mov-NN.jpg) para leer cómo es la transición.
revision: un cuadro cada --cada segundos con rejilla al 10 % y la zona segura de 9:16,
para comprobar encuadre del sujeto, textos montados y huecos vacíos.
Todo queda en DIR junto con info.txt, que da el tiempo de cada cuadro de cada hoja.
"""
import argparse, json, os, shutil, subprocess, sys, tempfile


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def probe(video):
    r = run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-show_entries', 'format=duration', '-of', 'json', video])
    d = json.loads(r.stdout)
    s = d['streams'][0]
    n, den = s['r_frame_rate'].split('/')
    return {'w': s['width'], 'h': s['height'], 'fps': float(n) / float(den), 'dur': float(d['format']['duration'])}


def cortes(video, umbral=0.3):
    r = run(['ffmpeg', '-hide_banner', '-i', video, '-vf', f"select='gt(scene,{umbral})',showinfo", '-an', '-f', 'null', '-'])
    out = []
    for linea in r.stderr.splitlines():
        if 'pts_time:' in linea:
            out.append(float(linea.split('pts_time:')[1].split()[0]))
    return out


def cuadro(video, t, destino, filtro):
    run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{max(t, 0):.3f}', '-i', video, '-frames:v', '1', '-vf', filtro, destino])


def hoja(archivos, destino, cols):
    if not archivos:
        return
    tmp = os.path.dirname(archivos[0])
    lista = os.path.join(tmp, 'lista.txt')
    with open(lista, 'w') as fh:
        for a in archivos:
            fh.write(f"file '{a}'\nduration 1\n")
    filas = (len(archivos) + cols - 1) // cols
    run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-vf', f'tile={cols}x{filas}:padding=4:color=0x333333', '-frames:v', '1', '-q:v', '4', destino])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('video')
    ap.add_argument('--modo', choices=['referencia', 'revision'], default='referencia')
    ap.add_argument('--out')
    ap.add_argument('--cada', type=float, default=1.0)
    ap.add_argument('--max-planos', type=int, default=48)
    ap.add_argument('--max-cortes', type=int, default=12)
    ap.add_argument('--desde', type=float, default=None, help='analizar solo desde este segundo')
    ap.add_argument('--hasta', type=float, default=None, help='analizar solo hasta este segundo')
    a = ap.parse_args()
    v = os.path.abspath(a.video)
    sufijo = f'-{int(a.desde or 0)}a{int(a.hasta)}s' if a.hasta else ''
    out = os.path.abspath(a.out) if a.out else os.path.join(os.path.dirname(v), '_ver-' + os.path.splitext(os.path.basename(v))[0] + sufijo)
    os.makedirs(out, exist_ok=True)
    tramo = None
    if a.hasta:
        tramo = os.path.join(out, '_tramo.mp4')
        run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', str(a.desde or 0), '-to', str(a.hasta), '-i', v, '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', tramo])
        v = tramo
    p = probe(v)
    vertical = p['h'] > p['w']
    info = [f"video: {os.path.abspath(a.video)}" + (f" · tramo {a.desde or 0}-{a.hasta} s (los tiempos de abajo cuentan desde el inicio del tramo)" if tramo else ''), f"{p['w']}x{p['h']} · {p['fps']:.2f} fps · {p['dur']:.2f} s"]
    tmp = tempfile.mkdtemp(prefix='cuadros-', dir=out)
    try:
        if a.modo == 'revision':
            ancho = 300 if vertical else 480
            segura = ("drawbox=x=iw*0.055:y=ih*0.135:w=iw*0.855:h=ih*0.625:color=yellow@0.7:t=2," if vertical else '')
            filtro = f"{segura}drawgrid=w=iw/10:h=ih/10:t=1:color=white@0.22,scale={ancho}:-2"
            tiempos = [i * a.cada for i in range(int(p['dur'] / a.cada) + 1) if i * a.cada < p['dur']]
            por_hoja, cols = (12, 6) if vertical else (12, 4)
            for k in range(0, len(tiempos), por_hoja):
                grupo = tiempos[k:k + por_hoja]
                archivos = []
                for i, t in enumerate(grupo):
                    f = os.path.join(tmp, f'r{k + i:04d}.png')
                    cuadro(v, t, f, filtro)
                    archivos.append(f)
                nombre = f'revision-{k // por_hoja + 1:02d}.jpg'
                hoja(archivos, os.path.join(out, nombre), cols)
                info.append(f"{nombre}: " + ' '.join(f'{t:.1f}s' for t in grupo))
            info.append('Rejilla: líneas cada 10 %. Recuadro amarillo: zona segura de texto en 9:16 (5,5-91 % ancho, 13,5-76 % alto).')
        else:
            cs = cortes(v)
            bordes = [0.0] + cs + [p['dur']]
            planos = [(bordes[i], bordes[i + 1]) for i in range(len(bordes) - 1) if bordes[i + 1] - bordes[i] > 0.05]
            duraciones = [b - a_ for a_, b in planos]
            info.append(f"cortes: {len(cs)} · plano medio: {sum(duraciones) / len(duraciones):.2f} s · más corto: {min(duraciones):.2f} s · más largo: {max(duraciones):.2f} s")
            info.append('cortes en: ' + ' '.join(f'{c:.2f}' for c in cs))
            por10 = {}
            for c in cs:
                por10[int(c // 10)] = por10.get(int(c // 10), 0) + 1
            info.append('cortes por tramo de 10 s: ' + ' '.join(f"{k * 10}-{k * 10 + 10}s:{n}" for k, n in sorted(por10.items())))
            ancho = 240 if vertical else 400
            paso = max(1, len(planos) // a.max_planos + (1 if len(planos) % a.max_planos and len(planos) > a.max_planos else 0))
            elegidos = planos[::paso][:a.max_planos]
            por_hoja, cols = (12, 6) if vertical else (12, 4)
            for k in range(0, len(elegidos), por_hoja):
                grupo = elegidos[k:k + por_hoja]
                archivos = []
                for i, (ini, fin) in enumerate(grupo):
                    f = os.path.join(tmp, f'c{k + i:04d}.png')
                    cuadro(v, ini + (fin - ini) * 0.6, f, f'scale={ancho}:-2')
                    archivos.append(f)
                nombre = f'clave-{k // por_hoja + 1:02d}.jpg'
                hoja(archivos, os.path.join(out, nombre), cols)
                info.append(f"{nombre} (un cuadro por plano): " + ' '.join(f'{ini + (fin - ini) * 0.6:.1f}s' for ini, fin in grupo))
            # Tiras de movimiento: 10 cuadros seguidos alrededor de cada corte elegido.
            if cs:
                salto = max(1, len(cs) // a.max_cortes)
                tiras = cs[::salto][:a.max_cortes]
                anchot = 150 if vertical else 240
                por_hoja = 6
                for k in range(0, len(tiras), por_hoja):
                    grupo = tiras[k:k + por_hoja]
                    archivos = []
                    for i, c in enumerate(grupo):
                        f = os.path.join(tmp, f'm{k + i:04d}.png')
                        run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{max(c - 4 / p["fps"], 0):.3f}', '-i', v, '-frames:v', '1', '-vf', f'scale={anchot}:-2,tile=10x1', f])
                        archivos.append(f)
                    nombre = f'mov-{k // por_hoja + 1:02d}.jpg'
                    hoja(archivos, os.path.join(out, nombre), 1)
                    info.append(f"{nombre} (cada fila: 10 cuadros seguidos, el corte cae hacia el 5.º): " + ' '.join(f'{c:.2f}s' for c in grupo))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
        if tramo and os.path.exists(tramo):
            os.remove(tramo)
    with open(os.path.join(out, 'info.txt'), 'w') as fh:
        fh.write('\n'.join(info) + '\n')
    print('\n'.join(info))
    print('carpeta:', out)


if __name__ == '__main__':
    sys.exit(main())
