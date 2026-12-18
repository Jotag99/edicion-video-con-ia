#!/usr/bin/env python3
"""Limpieza final de un video: borra lo pesado que ya no hace falta cuando Juan lo aprobó como final.

  python3 -I panel/limpiar.py <carpeta_del_video>            -> enseña qué se borraría y cuánto pesa. No borra nada.
  python3 -I panel/limpiar.py <carpeta_del_video> --borrar   -> lo borra. Solo con el sí de Juan a la lista anterior.

Solo actúa si se cumplen las dos cosas:
  1. Juan aprobó el video como final en el panel (queda en <video>/panel/notas.json, «aprobado.final»).
  2. El render aprobado, render/completo-vN.mp4, existe y hay una copia del mismo tamaño en
     entregas/Editados por <agente>/.

Qué borra (todo se puede volver a generar desde la grabación, cortes.py y el código de remotion/src/<video>/):
  - la carpeta de trabajo del video en trabajo-temporal/ (TMP de grabacion/cortes.py)
  - los clips por bloque de remotion/public/media/<NOMBRE>/
  - render/bloque*.mp4, los completo-vK.mp4 de versiones anteriores y sus copias de render/ligero/
Qué no toca: la grabación original (Grabaciones/Crudas), el render final y sus copias ligeras, guion, dirección,
cortes.py, transcripciones, storyboard, notas y referencias de Juan.
"""
import json, os, re, runpy, shutil, sys, time

TRABAJO = os.path.join(os.path.dirname(os.path.dirname(os.path.realpath(__file__))), 'trabajo-temporal') + os.sep
ENTREGAS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'entregas')

def pesa(ruta):
    if os.path.islink(ruta) or os.path.isfile(ruta):
        return os.lstat(ruta).st_size
    return sum(os.lstat(os.path.join(d, f)).st_size for d, _, fs in os.walk(ruta) for f in fs)

def legible(n):
    for u in ('B', 'KB', 'MB', 'GB'):
        if n < 1024 or u == 'GB': return f'{n:.0f} {u}' if u in ('B', 'KB') else f'{n:.1f} {u}'
        n /= 1024

if __name__ == '__main__':
    args = sys.argv[1:]
    if not args or args[0].startswith('-'):
        raise SystemExit(__doc__)
    AQUI = os.path.abspath(args[0]); RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    f_notas = os.path.join(AQUI, 'panel', 'notas.json')
    notas = json.load(open(f_notas, encoding='utf-8')) if os.path.exists(f_notas) else {}
    final = (notas.get('aprobado') or {}).get('final')
    if not final:
        raise SystemExit('Juan todavía no aprobó este video como final en el panel (paso 3 · Refinamiento, «Aprobar como final»). No se limpia nada.')
    render = os.path.join(AQUI, 'render'); aprobado = os.path.join(render, f"completo-v{final['version']}.mp4")
    if not os.path.isfile(aprobado):
        raise SystemExit(f'No encuentro el render aprobado: {aprobado}. No se limpia nada.')
    copias = [os.path.join(d, f) for d, _, fs in os.walk(ENTREGAS) if os.path.basename(d).startswith('Editados por') for f in fs
              if os.path.getsize(os.path.join(d, f)) == os.path.getsize(aprobado)]
    if not copias:
        raise SystemExit(f'No hay copia del render aprobado en {ENTREGAS}/Editados por <agente>/. Haz primero la entrega. No se limpia nada.')

    fuera = []   # (ruta, por qué)
    f_cortes = os.path.join(AQUI, 'grabacion', 'cortes.py')
    if os.path.exists(f_cortes):
        C = runpy.run_path(f_cortes, init_globals={'rango': lambda *a: []})
        tmp = os.path.realpath(C.get('TMP', ''))
        if tmp.startswith(TRABAJO) and len(tmp) > len(TRABAJO) + 3 and os.path.isdir(tmp):
            fuera.append((tmp, 'carpeta de trabajo: audio, segmentos y pruebas'))
        media = os.path.join(RAIZ, 'remotion', 'public', 'media', C.get('NOMBRE', ''))
        if C.get('NOMBRE') and re.fullmatch(r'[\w-]+', C['NOMBRE']) and os.path.isdir(media):
            fuera.append((media, 'la grabación cortada por bloques para Remotion'))
    for f in sorted(os.listdir(render)):
        m = re.fullmatch(r'completo-v(\d+)\.mp4', f)
        if re.fullmatch(r'bloque.*\.mp4', f): fuera.append((os.path.join(render, f), 'render de un bloque, ya unido en el completo'))
        elif m and int(m[1]) != final['version']: fuera.append((os.path.join(render, f), 'versión anterior del video'))
    ligero = os.path.join(render, 'ligero')
    for f in sorted(os.listdir(ligero)) if os.path.isdir(ligero) else []:
        m = re.match(r'completo-v(\d+)', f)
        if m and int(m[1]) != final['version']: fuera.append((os.path.join(ligero, f), 'copia ligera de una versión anterior'))

    total = sum(pesa(r) for r, _ in fuera)
    print(f"Video aprobado como final: versión {final['version']} ({final.get('fecha', '')}). Copia de entrega: {copias[0]}")
    print('Se queda: ' + aprobado)
    if not fuera:
        if '--borrar' in args and not notas['aprobado'].get('limpieza'):
            notas['aprobado']['limpieza'] = {'fecha': time.strftime('%Y-%m-%d'), 'liberado': '0 B'}
            json.dump(notas, open(f_notas, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        raise SystemExit('No hay nada pesado que borrar.')
    print(('Borrando' if '--borrar' in args else 'Se borraría') + f' ({legible(total)} en total):')
    for r, porque in fuera:
        print(f'  {legible(pesa(r)):>9}  {r}   · {porque}')
    if '--borrar' not in args:
        raise SystemExit('\nNo se borró nada. Con el sí de Juan a esta lista, repite el comando con --borrar.')
    for r, _ in fuera:
        if os.path.islink(r) or os.path.isfile(r): os.remove(r)
        else: shutil.rmtree(r)
    notas['aprobado']['limpieza'] = {'fecha': time.strftime('%Y-%m-%d'), 'liberado': legible(total)}
    json.dump(notas, open(f_notas, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'Listo: {legible(total)} liberados.')
