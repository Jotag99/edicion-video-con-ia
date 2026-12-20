# Panel de video

La mini app donde Juan revisa cada paso de un video y deja sus correcciones. Es una sola app para todos los videos: lee lo que hay en `videos/` y en `estilos/`, y guarda lo que Juan marca dentro de esas mismas carpetas. Funciona con cualquier agente: solo hace falta `python3` y un navegador.

## Abrirlo

```bash
python3 -I panel/servidor.py
```

Después se abre http://localhost:4747 en el navegador. Se cierra con Ctrl+C. Solo escucha en esta máquina y no instala nada. Otro puerto: `--puerto 4750`.

Para saber si ya está abierto (responde `200`) antes de arrancarlo otra vez:

```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:4747/api/inicio
```

El mismo `/api/inicio`, sin las opciones de `curl`, devuelve en qué paso va cada video. Qué hace el agente con el panel en cada momento está en «El panel de video» de `AGENTS.md`.

El navegador integrado de la app de Claude no saca el sonido de los videos (comprobado el 2026-12-18: el video se reproduce, pero la app no envía audio al Mac). Para oír los recortes o el render, el panel se abre en el navegador de siempre (Chrome, Safari): `open http://localhost:4747`. Las notas son las mismas en los dos, porque se guardan en la carpeta del video.

## Los pasos

| Paso | Qué hace Juan | Qué prepara el agente | Dónde queda lo de Juan |
|---|---|---|---|
| 0 · Librería de estilos (una vez, se va ampliando) | Me gusta / no me gusta y una nota por estilo. «Revisar uno a uno» con las flechas | Añade a `estilos/libreria.json` cada estilo o pieza nueva, con su clip | `estilos/opiniones.json` y `estilos/prompt-estilos.md` |
| 1 · Recortes | Ve el video ya cortado (lo quitado se salta solo), con cada palabra y cada silencio a la vista; corta arrastrando sobre la línea de tiempo o en el texto, recupera o deja notas | `python3 -I panel/preparar.py videos/<video>` después de `montaje.py` | `videos/<video>/panel/notas.json` y `prompt-recortes.md` |
| 2 · Storyboard | Ve cada escena (imagen, lo que dice, lo que se ve) y escribe una nota | Una imagen por escena y los textos en `panel/storyboard.json` | `notas.json` y `prompt-storyboard.md` |
| 3 · Refinamiento | Ve el render, deja notas con su minuto, adjunta referencias y, cuando ya no hay nada que cambiar, lo aprueba como video final | Nada: toma solo el último `render/completo-vN.mp4` | `notas.json`, `prompt-revision.md` y `panel/refs/` |
| 4 · Video final | Ve el video aprobado y qué falta: entrega y limpieza. Copia el prompt de entrega | La entrega y `limpiar.py` | `aprobado` en `notas.json` |

Son cuatro pasos por video (el 0 es de todos los videos). La portada enseña las referencias (la librería de estilos y los creadores de `referencias/INDICE.md`) y, debajo, cada video con sus cuatro pasos y en cuál va. Si no hay videos o referencias, enseña la frase con la que se le pide al agente que empiece.

**El prompt.** En cada paso, el bloque «Tu prompt» cuenta las notas que lleva Juan y deja ver («Ver») y copiar el texto que se va armando con todas ellas. Es el mismo que queda guardado en `prompt-<paso>.md`. Juan lo pega al agente, o le dice «lee mis notas del panel» y el agente abre ese archivo. Todo se guarda solo mientras escribe.

**Dar un paso por listo.** Debajo del prompt está el botón «Dar … por listo» (en Refinamiento, «Aprobar como video final»). Marca el paso en verde en la barra de arriba y en la portada, copia el prompt y enseña el botón para seguir con el paso siguiente. Queda en `notas.json`:

```json
"aprobado": { "recortes": {"fecha": "2026-12-16"}, "storyboard": {"fecha": "…"}, "final": {"version": 2, "fecha": "…"}, "limpieza": {"fecha": "…", "liberado": "4.6 GB"} }
```

Si Juan da un paso por listo con notas pendientes, el prompt lo dice: se aplican y se sigue con el paso siguiente sin volver a enseñárselo. Antes de avanzar de paso, el agente mira `aprobado`: sin esa marca (o sin su sí por chat), el paso no está aprobado.

Cómo decide el panel en qué va un video: un paso está **listo** si Juan lo marcó o si un paso posterior ya tiene material; **te toca** si tiene material y no está marcado; **lo prepara el agente** si es el siguiente y todavía no hay nada.

## Lo que hace el agente en cada paso

**Paso 1.** Después de escribir `grabacion/cortes.py` y pasar `montaje.py` y `muletillas.py`:

```bash
python3 -I panel/preparar.py videos/<video>
```

Escribe `panel/recortes.json` (cada palabra con su tiempo y si se queda, los rangos, la onda del audio con un punto cada `paso` segundos, 0,02 por defecto, y los avisos de `montaje.py`) y `panel/storyboard.json` (una entrada por escena de `ESCENAS`, con lo que se dice). Si `cortes.py` tiene un diccionario `MOTIVOS = {(parte, tramo): 'por qué se quitó'}`, el motivo aparece junto al tramo.

Cuando Juan devuelve correcciones: se aplican en `cortes.py`, se pasa `montaje.py` y se vuelve a preparar con `--aplicadas`, que mueve sus cambios al historial de `notas.json` para que el panel no los enseñe como pendientes:

```bash
python3 -I panel/preparar.py videos/<video> --aplicadas
```

Los tiempos del prompt de recortes son de la grabación, por parte (`parte 2 · 13:10.0 a 13:10.6`).

**Lo que ve Juan en Recortes.** El video se reproduce siempre ya cortado («Así queda»): lo quitado se salta solo, y si le da a reproducir encima de un corte, arranca un segundo y medio antes para que vea la unión. «Sin cortes» enseña la grabación entera. Un corte hecho en el panel se ve al instante en esa reproducción, pero el archivo de video no cambia hasta que el agente aplica el prompt.

Debajo hay dos líneas de tiempo: una fina con la grabación entera, para saltar, y una ampliada (unos segundos, con la onda, las palabras y los silencios) donde se corta. Juan corta de tres formas, todas con el ratón. **Sobre la línea ampliada:** arrastra para seleccionar, ajusta los bordes arrastrándolos o con los botones de cuadro, y pulsa Cortar o Recuperar. **En el texto:** selecciona palabras y elige Cortar, Recuperar, Corregir o Nota (la corrección y la nota se confirman con el botón Guardar). **Un silencio:** clic en su marca, en el texto o en la línea, y Cortar. Después de cada cambio aparecen «Cortado», «Ver cómo queda» y «Deshacer», y el cambio entra en «Tus cambios».

**Silencios.** El panel los saca de la onda: tramos con la voz por debajo de 8 sobre 99 durante medio segundo o más (`UMBRAL` y `MIN_SIL` en `app/recortes.js`). Cada uno lleva su marca en el texto, entre las palabras donde cae. Si de él queda medio segundo o más dentro del video, la marca va en ámbar con lo que queda; si el montaje ya lo recortó, va tachada con lo que duraba. Al cortar uno se deja una décima de aire a cada lado.

No hay atajos que aprender: todo tiene botón. Siguen funcionando la barra espaciadora (reproducir), las flechas (un cuadro), Suprimir (cortar lo seleccionado) y Cmd+Z (deshacer el último cambio), pero no se enseñan.

Un cambio marcado sobre la línea lleva `"T": true` en `notas.json` y en el prompt dice «marcado sobre el video: respeta estos tiempos exactos», con centésimas: se aplica en `cortes.py` con esos tiempos, no redondeando a la palabra. Si no tiene palabras dentro, es un silencio o una respiración.

**Corregir cómo se escribe.** Whisper a veces oye mal una palabra («ChatDPT» por «ChatGPT») y ese texto es el que luego sale en pantalla. Juan selecciona la palabra, o varias seguidas de la misma toma, pulsa Corregir y escribe cómo va. Cambia lo que se lee, no lo que se oye ni lo que se corta. El texto queda corregido al instante en el panel, subrayado en verde, y la tarjeta de «Tus cambios» ofrece aplicar lo mismo las demás veces que la transcripción dice igual (respeta la mayúscula inicial y la puntuación de cada sitio). En `notas.json` es un cambio con `"tipo": "texto"`, lo que decía en `texto`, lo nuevo en `nuevo` y `"todas": true` si va en todo el video. En el prompt sale como «CORREGIR EL TEXTO», con cada sitio y sus tiempos en centésimas.

El agente lo aplica en `TEXTO` de `cortes.py`, una entrada por sitio: `(parte, desde, hasta, 'lo que decía', 'cómo se escribe')`, con los tiempos en segundos de la grabación. `montaje.py` lo lleva a `palabras.json` y a los `datos-bN.json` (si cambia el número de palabras, las nuevas se reparten en ese rato) y `preparar.py` al texto del panel. Corregir otra vez el mismo sitio sustituye su entrada, no añade otra. Para una palabra que Whisper falla siempre igual sigue valiendo `CORRIGE`, que la cambia en todo el video.

**Paso 2.** Por cada escena de `panel/storyboard.json` se rellena a mano o con un script:

- `ve`: qué pasa en pantalla, en una o dos frases.
- `encuadre`: «A cámara», «Lado a lado», «Gráfico completo», «Título»…
- `img`: ruta de la imagen dentro de `panel/`, por ejemplo `storyboard/s07.jpg`. Es cómo se verá la escena: un `npx remotion still` de la composición, o un boceto si todavía no hay código. Unos 960 px de ancho bastan (540 en un video vertical: el panel enseña el cuadro entero, en un recuadro de 9:16).

`preparar.py` conserva `ve`, `encuadre` e `img` cuando se vuelve a pasar. Las notas de Juan se guardan tal cual en `storyboard/notas-juan.md` y se convierten en `direccion.md`, como dice la skill `edicion-largo`.

**Paso 3 · Refinamiento.** No hay que preparar nada. Las notas llevan el minuto del video entregado, la frase que se dice ahí y la ruta de cada referencia adjunta (`videos/<video>/panel/refs/…`): se abren antes de tocar nada. Al entregar la versión siguiente, el panel enseña esa y guarda las notas de la anterior en `notas.json` con su número de versión.

## Limpieza final

Cuando Juan pulsa **Aprobar como video final** en el paso 3, se abre el paso 4 y el prompt pide la entrega y la limpieza:

```bash
python3 -I panel/limpiar.py videos/<video>
```

Así solo enseña qué borraría y cuánto pesa. Con el sí de Juan a esa lista se repite con `--borrar`. Solo actúa si el video está aprobado en el panel y su copia ya está en `entregas/Editados por <agente>/`.

- **Borra:** la carpeta de trabajo del video en `trabajo-temporal/`, los clips por bloque de `remotion/public/media/<nombre>/`, los `render/bloque*.mp4` y las versiones anteriores del completo.
- **No toca:** la grabación original, el render final, el guion, la dirección, `cortes.py`, las transcripciones, el storyboard, las notas ni las referencias.

Todo lo que borra se puede volver a generar desde la grabación y el código. Al borrar, `limpiar.py` anota `aprobado.limpieza` y el paso 4 queda completo.

## La librería de estilos (paso 0)

`estilos/libreria.json` es el catálogo: `secciones` y `estilos`. Cada estilo:

```json
{ "id": "L-B", "seccion": "L", "titulo": "Lado a lado con cámara", "descripcion": "…",
  "clip": "estilos/galeria/project/media/L-B.mp4", "formato": "16:9",
  "origen": "galería de estilos (2026-12)", "estado": "vigente" }
```

Al terminar un video se añade aquí todo lo nuevo que salió de él, se haya usado o no: pieza, transición, layout o forma de editar. El clip (5 a 10 segundos; con 720p basta) va en `estilos/clips/<id>.mp4`. En su segundo 1,5 ya tiene que verse lo que enseña, porque ese es el cuadro de su tarjeta. Si se rehace, se guarda con otro nombre (`<id>-v2.mp4`) y se cambia `clip`: el navegador guarda una hora el que ya enseñó. En la entrada, `origen` dice de qué video salió y `usado: false` marca lo que se construyó y se quedó fuera. Juan lo verá en el panel como «sin opinar».

Lo que Juan vota llega en `estilos/prompt-estilos.md`: lo que le gusta se anota como aprobado en `biblioteca/index.json` y `aprendizajes.md`; lo que no, se mueve a `_descartado/<fecha>/` y se marca `"estado": "descartado"` en la librería, con `clip` apuntando a su sitio nuevo: el panel lo sigue enseñando desde ahí, con la etiqueta «descartado».

## En una pantalla pequeña

El panel se usa también en una laptop pequeña (probado a 1366×650, 1280×600 y 1024×640). Lo que cambia ahí:

- **Ventana baja (820 px de alto o menos).** Recortes y Refinamiento dejan de ajustarse al alto de la ventana: el video conserva un alto mínimo, la página baja y la columna de la derecha (tus cambios o tus notas, el prompt y el botón de dar por listo) se queda fija a la vista. En el Storyboard la barra de filtros deja de quedarse pegada y el muelle de abajo ocupa una sola línea.
- **Agrandar el video.** El botón de la esquina del video lo pone a todo el ancho de la ventana y manda lo demás debajo; el mismo botón lo devuelve. En Refinamiento, «Nota aquí» lo devuelve solo para que la nota quede a la vista.
- **La ayuda se pliega.** «Así se revisa» (Recortes y Refinamiento) y «Cómo se revisa» (Storyboard) se pliegan con un clic y se quedan como Juan las dejó (`localStorage` del navegador, claves `panel.guia.*`). En una ventana baja, la del Storyboard empieza plegada.
- **Barra de arriba.** Por debajo de 1080 px de ancho los pasos se quedan en círculos, menos el paso en el que estás, que conserva su nombre.
- **Librería de estilos.** Las secciones van en la misma fila que los filtros, con flechas a los lados cuando no caben todas.

## Cambiar el panel

- La app es `app/` (HTML, CSS y módulos de JavaScript, sin compilar): un cambio ahí se ve al recargar la página. Solo hay que reiniciar el servidor si cambia `servidor.py`.
- Juan suele tener el panel abierto con notas a medias. Prueba en otra pestaña y sin escribir en sus archivos: o con un video de prueba, o cortando los `POST` de esa pestaña para que no lleguen al servidor. No recargues ni navegues la suya.
- Comprueba la sintaxis con `node --check` antes de mirar el navegador, y mira la pantalla a su tamaño real, en estrecho (menos de 1240 y de 1080 px) y en una ventana baja (1366×650 y 1280×600). Las reglas de ventana baja están al final de `app/estilo.css`.
- Es una herramienta para quien nunca ha editado un video: todo con ratón y con botón, cada cambio confirmado a la vista, y antes de añadir un control se quita otro.
- Si cambia un paso, una pantalla o un archivo que el panel lee o escribe, se pone al día este LEEME y, si cambia lo que hace el agente, «El panel de video» de `AGENTS.md` y la skill del paso.

## Archivos

| Archivo | Qué es |
|---|---|
| `servidor.py` | Sirve la app, los videos (con salto a cualquier minuto) y guarda notas y referencias. Sin dependencias |
| `preparar.py` | Convierte los datos de los recortes en lo que lee el panel |
| `limpiar.py` | La limpieza final |
| `app/` | La app: `index.html`, `estilo.css`, `nucleo.js` (reproductor, línea de tiempo, utilidades), `pasos.js` (los cuatro pasos, el bloque del prompt y el botón de listo) y una vista por paso |

El panel no crea archivos pesados: reproduce la grabación y el render desde donde ya están. Lo único que escribe son las notas, los prompts y las referencias que Juan adjunta.
