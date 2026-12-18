---
name: edicion-largo
description: Edita un video largo de YouTube (16:9) a partir de una grabación de Juan, de la grabación cruda al video completo entregado, con el estilo de su última revisión (lado a lado con cámara 3D). Cubre los recortes (última repetición, frases reformuladas, muletillas, cortes en silencio), el storyboard con sus notas, la edición por bloques en Remotion, el render, la unión, cómo aplicar sus correcciones y la limpieza final. Juan revisa cada paso en el panel de video (`panel/`). Úsalo cuando Juan pase una grabación larga, diga "edita este video de YouTube", "haz los recortes", "monta la grabación" o devuelva correcciones con minutos de un video ya entregado.
---

# Edición de un video largo

El estilo de base es lado a lado con cámara 3D: Juan a cuadro completo cuando habla solo y, cuando hay algo que enseñar, el gráfico a un lado y Juan en una tarjeta al otro, siempre con transición entre los dos encuadres. Antes de empezar lee `aprendizajes.md`.

El sistema de bloques del paso 4 está en `remotion/src/sistema/bloques.jsx`, con un bloque de ejemplo en horizontal y otro en vertical. Cómo se usa está en `remotion/LEEME.md`.

Todo lo pesado va fuera de la carpeta del video: carpeta de trabajo `trabajo-temporal/<video>/`, en la raíz del proyecto.

Juan revisa cada video en el **panel de video** (`python3 -I panel/servidor.py` y http://localhost:4747), en cuatro pasos: recortes, storyboard, refinamiento y video final. En cada paso deja notas, copia un solo prompt con todas ellas y, cuando está conforme, lo da por listo; esa marca queda en `<video>/panel/notas.json`, en `aprobado`. No pases al paso siguiente sin esa marca o sin su sí por chat. Cada vez que dejes algo en el panel, comprueba que está abierto y dale a Juan el enlace del paso (`http://localhost:4747/#/v/<video>/recortes`, `storyboard` o `revision`). El ciclo completo (abrirlo, enseñar, leer sus notas, aplicar, comprobar la marca) y las frases con las que Juan pide cada paso están en «El panel de video» de `AGENTS.md`; el detalle de cada pantalla, en `panel/LEEME.md`.

## 1 · Carpeta y recursos
`videos/<fecha>-<slug>/` con `guion.md`, `grabacion/parteN.mp4`, `recursos/` (capturas reales de cada página o herramienta que se nombre) y `direccion.md`.

## 2 · Recortes
```bash
python3 -I herramientas/largo/transcribir_tramos.py <video> <trabajo>
```
Lee todos los tramos en orden y escribe `grabacion/cortes.py` (copia `plantillas/cortes.py` y cambia los datos; cada nombre está explicado al principio de `herramientas/largo/montaje.py`). Qué se queda:
- **Repetida:** la última vez que lo dice.
- **Reformulada:** si repite la idea con otras palabras, la segunda. Compara cada tramo con el siguiente por sentido.
- **Arranque en falso y comentarios fuera de guion:** fuera.
- **Coletilla al final de una frase que no añade nada** («de verdad»): fuera.
- Si la última toma se enreda o pierde contenido, decide igual y apúntalo como duda para decírselo.

```bash
python3 -I herramientas/largo/montaje.py <video>
python3 -I herramientas/largo/muletillas.py <video>
```
- **Avisos de `montaje.py`:** un «corte en voz» se arregla moviendo el corte a un silencio (alargar hasta la pausa siguiente con `CABEZA`, o cortar antes con `COLA`); un «¿reformulada?» se lee y se decide. Lo que quede sin arreglar se le dice a Juan con su minuto.
- **Muletillas:** cada candidato se comprueba (qué palabra hay encima, cómo es la onda) y va a `QUITA` con sus segundos. Si cae encima de una palabra puede ser una sílaba suya.
- Una cola que termina donde acaba una frase va también en `COLA_FRASE`.
- Nunca se corta dentro de una palabra.

**Enséñale los recortes en el panel (paso 1)** antes de seguir:
```bash
python3 -I panel/preparar.py <video>
```
Ahí ve el video ya cortado (lo quitado se salta solo), con cada palabra y cada silencio marcados, y corta, recupera o deja notas: arrastrando sobre la línea de tiempo, en el texto o con un clic en un silencio. Lo que corta ahí es una vista previa: el archivo no cambia hasta que apliques su prompt. Un cambio «marcado sobre el video» se aplica con sus tiempos exactos; si no trae palabras, es un silencio. Un «CORREGIR EL TEXTO» no toca el corte: es la transcripción escrita bien, y cada sitio va en `TEXTO` de `cortes.py` como `(parte, desde, hasta, 'lo que decía', 'cómo se escribe')`, con los tiempos en segundos; de ahí pasa a `palabras.json` y a los `datos-bN.json`, que son el texto que sale en pantalla. Si el video ya tiene bloques hechos, comprueba después que cada frase que busca un bloque (`T('…')`) sigue existiendo. Sus correcciones llegan como prompt (también en `<video>/panel/prompt-recortes.md` y `panel/notas.json`), con tiempos de la grabación por parte. Aplícalas en `cortes.py`, pasa `montaje.py` y vuelve a preparar con `--aplicadas`.

## 3 · Storyboard y notas
El storyboard se revisa en el panel (paso 2): cada escena con su imagen, lo que dice, lo que se ve y un campo de nota. Las escenas salen de `ESCENAS` en `cortes.py`; `panel/preparar.py` deja una entrada por escena en `<video>/panel/storyboard.json` y tú rellenas `ve`, `encuadre` e `img` (un `remotion still` o un boceto en `panel/storyboard/sNN.jpg`). Las notas llegan como prompt (`panel/prompt-storyboard.md`). Se guardan tal cual en `storyboard/notas-juan.md` y se convierten en `direccion.md` (skill `direccion-edicion`): columna visual, sistema y una tabla por bloque con encuadre, qué se ve y qué nota atiende.

## 4 · Bloques en Remotion
- Parte el video en bloques de 1 a 4 minutos (`BLOQUES` en `cortes.py`); `montaje.py --video` deja un clip por bloque.
- Código en `remotion/src/<nombre>/`: un `BloqueN.jsx` y una `entrada-bN.jsx` por bloque. El sistema común (los dos encuadres, la transición entre ellos y `T('…')`, que da el momento en que se dice una frase) está en `remotion/src/sistema/bloques.jsx` (lee `remotion/LEEME.md` y copia como base `Bloque1.jsx` y `entrada-b1.jsx` de `src/ejemplo-largo/`, sin pisar el `datos-bN.json` que dejó `montaje.py`). Un video vertical (9:16) se edita igual, con `formato="corto"` en `Presentador`, `Panel`, `Escena` y `Frases` y la composición a 1080 × 1920: la pantalla se parte, gráfico arriba y toma abajo (base: `src/ejemplo-corto/`). `montaje.py` deja en `remotion/src/<nombre>/datos-bN.json` lo que necesita cada bloque: `dur` (segundos), `palabras` (`t`, `e` y `x`: inicio, fin y texto de cada palabra) y `escenas` (`t` y `d` de cada una). Con `--video`, el clip del bloque queda en `remotion/public/media/<nombre>/bN.mp4`.
- Cada bloque declara `MODOS` (cuándo está solo, lado a lado o en título), `LADO` (escenas del panel con su cámara), `FRASES` (frases clave cuando está solo) y `TICS` (un toque por pieza que entra).
- Todo va atado a frases con `T('…')`, nunca a un número de cuadro.
- Cada bloque empieza en el encuadre en que termina el anterior.
- Antes de inventar una escena, mira lo que ya tengas resuelto en `remotion/src/sistema/` y en `estilos/libreria.json`.

**Haz primero un bloque y enséñaselo.** Sus correcciones a ese bloque se aplican a todos los demás antes de hacerlos.

## 5 · Render y unión
```bash
herramientas/largo/render_bloque.sh src/<nombre>/entrada-bN.jsx <IdComposición> "<video>/render/bloqueN-v1.mp4"
```
La entrada se cuenta desde `remotion/`; la salida, desde donde llamas al script, y su carpeta se crea si no existe.
```bash
python3 -I herramientas/largo/unir.py "<video>/render" bloque1-v1.mp4 bloque2-v1.mp4 … --salida completo-v1.mp4
```
`npx remotion compositions src/<nombre>/entrada-bN.jsx` (sin `--log=error`) dice si alguna frase de `T()` ya no existe.

## 6 · Revisión antes de enseñar
1. `ver-video --modo revision` por bloque: encuadre de Juan, textos, huecos, restos.
2. Cuatro cuadros en cada empalme entre bloques: mismo encuadre a los dos lados, ningún cuadro negro.
3. Transcribe el archivo final en cada corte nuevo y compara con lo que debe decir.
4. Volumen del completo: −14 LUFS, pico por debajo de −1 dBTP; imagen y audio con la misma duración.
5. Di lo que no se comprobó. No se puede escuchar de oído: se mide.

Juan ve el completo en el panel (paso 3, Refinamiento), que toma solo el último `render/completo-vN.mp4`.

## 7 · Entrega
- Conserva `render/completo-vN.mp4` en la carpeta del proyecto.
- Copia el video a `entregas/Editados por <agente>/AAAA-MM-DD Título.mp4` (con el nombre de tu agente), verifica la copia y comparte esa ruta.
- Partes ligeras de 720p en `render/ligero/` para enviarlas, con las marcas de tiempo dentro de cada parte.
- Mensaje: qué se hizo, dudas de montaje con su minuto, qué es reconstruido o dato de ejemplo y qué no se comprobó.

## 8 · Correcciones de Juan
Llegan como minutos del video entregado: por chat, o desde el paso 3 del panel (`<video>/panel/prompt-revision.md`), con la frase que se dice en ese minuto y las referencias que adjuntó en `panel/refs/`. Abre cada referencia antes de tocar nada.
1. Busca cada minuto en `montaje.json` (pieza, parte y tramo) y cambia `cortes.py`.
2. `montaje.py <video> --video bX bY` solo para los bloques tocados. Compara los `datos-bN.json` de los bloques no tocados con los de antes: si solo cambian en milésimas, restáuralos.
3. Si una frase quitada sostenía un gráfico, cuelga esa entrada de la frase vecina y mira el tramo en hojas de cuadros.
4. Renderiza solo esos bloques, une todo como `completo-v(N+1).mp4` y repite la revisión en los puntos cambiados.
5. Contesta con una tabla: su marca · qué se quitó · cómo queda · en qué minuto está ahora. Añade lo que encontraste por tu cuenta.
6. Anota la corrección en `direccion.md` y, si enseña algo nuevo, en `aprendizajes.md`.

## 9 · Cierre y limpieza
Cuando Juan aprueba el video como final (botón del paso 3 del panel; el paso 4 enseña qué falta de la entrega y la limpieza):
1. Entrega y registro como en el paso 7 y en «Cuando termina un video» de `AGENTS.md`.
2. Añade a `estilos/libreria.json` lo nuevo que salió de este video (piezas, transiciones, formas de editar), se haya usado o no, con un clip corto en `estilos/clips/`. Así aparece en el paso 0 del panel para que opine.
3. `python3 -I panel/limpiar.py <video>` enseña qué pesado se borraría. Se lo enseñas a Juan y, con su sí, lo repites con `--borrar`. No toca la grabación original ni el render final.

## Reglas fijas
- Lado a lado cuando hay algo que enseñar; nada encima de Juan; siempre transición entre encuadres.
- Interfaces con su aspecto y sus logos reales; datos de ejemplo dichos como ejemplo.
- Efectos de sonido: whoosh 0,12 y tick 0,075 como máximo. Sin música salvo que la pida.
- Higgsfield se puede usar si hace falta generar algo: se cotiza antes.
