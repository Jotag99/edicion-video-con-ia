# Instalar y estrenar el sistema

Esto lo lee el agente de la persona que acaba de descargar el sistema. Tiene tres partes: instalarlo, dejarlo a su nombre y acompañarla hasta su primer video terminado. La instalación no está hecha hasta que termina la parte 3: el objetivo es que la persona sepa usarlo, no que los archivos estén en su sitio.

## Cómo llevarlo

- **Habla en español y sin tecnicismos.** Quien te lee quizá nunca ha editado un video ni ha usado una terminal.
- **Una pregunta cada vez.** No pidas cuatro datos en un mensaje.
- **Antes de instalar o descargar algo,** di qué es, cuánto pesa y para qué sirve, y espera su sí. Nunca escribas su contraseña: si un instalador la pide, la escribe ella.
- **Comprueba cada paso** con su comando antes de darlo por hecho. Si algo falla, dilo tal cual, arréglalo y vuelve a comprobar. No sigas con un paso roto.
- **Lleva la cuenta en `instalacion.md`,** en la raíz de la carpeta. Créalo al empezar con la lista del final de este archivo y marca cada paso al terminarlo, con lo que comprobaste. Si la sesión se corta, al volver lee ese archivo y sigue desde el primer paso sin marcar.
- **Al terminar cada parte,** dile en dos líneas qué quedó hecho y qué viene ahora.
- Todo se instala en la carpeta donde se abrió esta sesión. No crees el proyecto en otra carpeta ni en una subcarpeta.

## Parte 1 · Instalación

### 1. Los archivos, en la raíz

En la raíz de esta carpeta tienen que estar `AGENTS.md`, `skills/`, `panel/`, `herramientas/`, `plantillas/` y `remotion/`. Si al descargar quedaron dentro de una subcarpeta, muévelos todos a la raíz, también los ocultos (`.git`, `.gitignore`), y borra la subcarpeta vacía.

```bash
ls AGENTS.md panel/servidor.py herramientas/largo/montaje.py remotion/package.json
```

Mira en qué sistema estás (`uname`). Está probado en macOS. En Windows o Linux dile que no está probado y que puede haber pasos que fallen: `herramientas/largo/render_bloque.sh` está escrito para `zsh`, y los programas se instalan de otra forma.

Lee ahora `AGENTS.md` entero: es lo que vas a seguir en adelante.

### 2. Los programas

Comprueba cuáles hay y enséñale una sola lista con lo que falta:

| Programa | Para qué | Se comprueba con |
|---|---|---|
| `python3` (3.9 o más) | El panel y los scripts | `python3 --version` |
| `ffmpeg` | Cortar, unir y medir el video | `ffmpeg -version` |
| `whisper-cli` | Transcribir la grabación en su computador | `which whisper-cli` |
| `node` (18 o más) y `npm` | Remotion, los gráficos | `node --version` |
| `yt-dlp` | Bajar los videos de referencia | `yt-dlp --version` |
| `git` | Recibir actualizaciones | `git --version` |

En macOS, lo que falte se instala con Homebrew, con su sí:

```bash
brew install ffmpeg whisper-cpp node yt-dlp
```

`whisper-cli` viene dentro de `whisper-cpp`. Si no tiene Homebrew, no lo instales tú: pide su contraseña. Dile que abra la app Terminal, pegue el comando de https://brew.sh y te avise cuando termine. `python3` y `git` llegan con las herramientas de Apple, que Homebrew instala solo.

### 3. El modelo de Whisper

Es el archivo con el que `whisper-cli` entiende la voz. Pesa 574 MB y va en `modelos/`. Con su sí:

```bash
mkdir -p modelos && curl -L --fail -o modelos/ggml-large-v3-turbo-q5_0.bin https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin
```

Comprueba que pesa más de 500 MB (`ls -la modelos/`). Si ya tiene ese modelo en otra carpeta, no lo descargues otra vez: enlázalo en `modelos/` con ese mismo nombre.

### 4. Las skills

```bash
python3 -I herramientas/enlazar_skills.py
```

Tiene que terminar en «13 skills enlazadas». Crea en `.claude/skills/` un enlace a cada skill, que es de donde las carga Claude Code la próxima vez que se abra. Mientras tanto, y con cualquier otro agente, se leen directamente: `skills/<nombre>/SKILL.md`.

### 5. Remotion

Son los gráficos del video. Entre los paquetes y el navegador que descarga la primera vez que renderiza, ocupa cerca de 1 GB dentro de `remotion/`. Con su sí:

```bash
(cd remotion && npm install)
```

Si `npm` avisa de que bloqueó los scripts de instalación de `esbuild`, no pasa nada: el render funciona igual. Compruébalo sacando el ejemplo a un archivo y midiéndolo: tiene que durar unos 23 segundos.

```bash
(cd remotion && npx remotion render src/ejemplo-largo/entrada-b1.jsx EjemploLargoB1 ../trabajo-temporal/prueba/ejemplo-largo.mp4)
```

```bash
ffprobe -v error -show_entries format=duration -of csv=p=0 trabajo-temporal/prueba/ejemplo-largo.mp4
```

Ese ejemplo lleva un clip de relleno donde irá su grabación. No hace falta enseñárselo: después de medirlo, borra `trabajo-temporal/prueba/`.

### 6. Los archivos de base

Crea los que falten. Si alguno ya existe, déjalo como está.

- `aprendizajes.md`, con el título `# Aprendizajes` y una línea: «Las reglas que salen de mis correcciones. El agente lo lee antes de cada tarea.»
- `maquina.config.json`, copia de `plantillas/maquina.config.json`.
- `marca/`, con `brand.json`, `logo-cream.png` y `logo-dark.png` copiados de `plantillas/`. Es la marca de Jotagrowth, de donde viene el sistema: el punto de partida. En la parte 2 decide si empieza con ella o pone la suya.
- `biblioteca/index.json`, con `{"formatos": {"largo": {"referencias": []}, "corto": {"referencias": []}}, "piezas": []}`. Es su catálogo de piezas y formatos: empieza vacío y se llena con cada video.
- `videos/INDICE.md`, con el título `# Videos` y esta tabla vacía: `| Carpeta | Qué es | Editó | Estado | Dónde está el final |`.
- `referencias/INDICE.md`, con el título `# Referencias` y esta tabla vacía: `| Carpeta | De quién es | Formato | Para qué |`.
- Las carpetas `trabajo-temporal/` y `entregas/`.

### 7. El panel de video

Antes de arrancarlo, mira si el puerto ya está ocupado:

```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:4747/api/inicio
```

Si contesta algo que no sea `000`, ahí hay otro programa (puede ser el panel de otro proyecto: no lo cierres). En ese caso arranca el tuyo con `--puerto 4750`, usa ese número en todos los enlaces y apúntalo en `aprendizajes.md` («El panel de este proyecto va en el puerto 4750»), porque `AGENTS.md` y las skills dicen 4747. Arráncalo en segundo plano y déjalo abierto, como dice «El panel de video» de `AGENTS.md`:

```bash
python3 -I panel/servidor.py
```

Repite el `curl`: ahora tiene que contestar `200`. Dale el enlace (http://localhost:4747) y explícale en tres frases qué es: la página donde va a ver cada paso de su video, dejar sus correcciones y dar cada paso por bueno; vive en su computador y no sube nada a ningún sitio. Si usa la app de Claude, dile que lo abra en Chrome o Safari: el navegador integrado de la app no saca sonido.

## Parte 2 · Dejarlo a su nombre

El sistema viene de Jotagrowth y por eso sus textos hablan de «Juan» y de «Jotagrowth». Pregúntale, de una en una:

1. Cómo se llama.
2. Cómo se llama su marca o su canal.
3. A quién le habla y de qué.
4. Si empieza con el aspecto con el que viene el sistema o pone ya el suyo. Viene con el de Jotagrowth: fondo negro, texto crema, un azul como único acento y su logo en el panel. Enséñaselo (el panel ya abierto y `marca/brand.json`) y recomiéndale empezar así: el primer video sale antes y la marca se cambia cuando quiera, con una frase. Si prefiere la suya ya, pregúntale colores, tipografía y logo.

Con eso:

1. **Cambia «Juan» por su nombre y «Jotagrowth» por su marca** en los textos que lee ella o que lees tú: `AGENTS.md`, cada `skills/*/SKILL.md`, `panel/LEEME.md` y todos los archivos de `panel/app/`, comentarios incluidos (ahí están el título de la página, el nombre de la marca en la portada y la primera línea de cada prompt que ella te va a pegar). Cuida la concordancia si su nombre pide otro género.
2. **No cambies nombres de archivos, de carpetas ni de skills.** `guion-jotagrowth` y `marca-jotagrowth` se siguen llamando así, también en el `name:` de su `SKILL.md`: las actualizaciones los buscan por ese nombre. Tampoco toques el código más allá de esos textos.
3. **Su público.** Llena `skills/guion-jotagrowth/references/avatar.md` con lo que te dijo.
4. **La marca.** Si empieza con la que viene, no toques `marca/` ni los colores: los gráficos y el panel ya salen así. Apunta en `aprendizajes.md` que el aspecto es el de partida y que se cambia cuando ella lo pida. Si pone la suya, ahora o más adelante («cambia la marca a la mía»), son tres sitios:
   - `marca/brand.json`, siguiendo la skill `marca-jotagrowth`. La lámina de muestra que pide esa skill hazla como una página HTML sencilla con sus colores y su tipografía, y ábresela; no gastes créditos en ella.
   - `marca/logo-cream.png`: su logo en versión clara, para fondo oscuro. Es el que enseña el panel arriba a la izquierda. Si no tiene logo, borra ese archivo y el panel enseña el nombre de la marca en texto.
   - `K.acento`, al principio de `remotion/src/sistema/bloques.jsx`: su color de acento, el que usan los gráficos de sus videos.
5. **Comprueba** que el panel sigue abriendo y que no rompiste nada:

```bash
for f in panel/app/*.js; do node --check "$f" || echo "ROTO: $f"; done
```

```bash
grep -rnE "\bJuan\b|Jotagrowth" AGENTS.md skills/*/SKILL.md panel/LEEME.md panel/app/
```

   El segundo no tiene que devolver nada (`jotagrowth` en minúsculas, el de los nombres de las skills, no cuenta y se queda).

6. **Guarda la adaptación** para que una actualización no la pise. Solo si la carpeta tiene `.git`:

```bash
git add -u && git -c user.name="<su nombre>" -c user.email="sin-correo@local" commit -m "Adaptado a <su nombre>"
```

   `git add -u` guarda solo los archivos del sistema que cambiaste. Sus videos, su marca y sus notas no entran: están en `.gitignore`.

## Parte 3 · Su primer video, de principio a fin

Dile para qué es: un video corto de práctica, para recorrer una vez los cuatro pasos del panel con algo suyo. Lo que importa aquí es el camino, no el resultado. Sigue la skill `edicion-largo` y «El panel de video» de `AGENTS.md`; lo de abajo es el orden y lo que le explicas en cada momento.

En cada paso: prepáralo, míralo tú antes, dale el enlace del paso, explícale qué hacer ahí y **espera**. No pases al siguiente sin su marca de listo en `videos/<video>/panel/notas.json` o su sí por chat.

### 1. Una referencia (recomendado)

Pídele el enlace de un video cuya edición le guste. Mídelo con `ver-video` en modo referencia, guárdalo en `referencias/<carpeta>/` con su fila en `referencias/INDICE.md` y cuéntale en cinco líneas qué vas a tomar de él. Se copia la forma de editar, nunca el contenido. Si no tiene ninguno a mano, sigue sin referencia y díselo: el siguiente video saldrá mejor con una.

### 2. La grabación

Pídele una grabación de uno a tres minutos hablando a cámara, en horizontal. Vale la del móvil o la de la cámara del computador. Si no tiene ninguna, proponle grabar esto ahora, sin guion: quién es, de qué va su canal y tres cosas que va a enseñar en él. Que no repita la toma entera si se equivoca: que repita la frase y siga. Quitar eso es justo lo que va a ver en el primer paso.

Crea la carpeta del video desde `plantillas/video/` (`videos/<fecha>-<tema>/`), copia la grabación a `grabacion/parte1.mp4` sin mover ni borrar el original, y añade su fila en `videos/INDICE.md`. Dos detalles:

- **El título.** Pregúntale cómo se llama el video y ponlo en la primera línea de `brief.md` (`# Su título`, en lugar de `# Brief`): es el que enseña el panel. No hace falta `guion.md`: en este video la transcripción hace de guion.
- **Un solo nombre corto.** Elige uno sin espacios ni tildes (por ejemplo `practica`) y ponlo en `NOMBRE` de `grabacion/cortes.py`. Es el nombre de `remotion/src/<NOMBRE>/`, de `remotion/public/media/<NOMBRE>/` y de la carpeta de trabajo `trabajo-temporal/<NOMBRE>/`. Donde la skill diga `<trabajo>`, es esa carpeta.

### 3. Recortes (paso 1 del panel)

`edicion-largo`, pasos 1 y 2, hasta `panel/preparar.py`. Dale el enlace `http://localhost:4747/#/v/<video>/recortes` y explícale:

- Está viendo su grabación ya cortada: lo que quitaste se salta solo. «Sin cortes» enseña la grabación entera.
- Puede cortar o recuperar arrastrando sobre la línea de tiempo o seleccionando palabras en el texto, y corregir una palabra mal transcrita con «Corregir».
- Lo que cambia ahí es una vista previa. Cuando termine, copia su prompt con el botón y te lo pega, o te dice «ya dejé mis notas». Si está conforme, pulsa «Dar los recortes por listos».

Cuéntale también las dudas de montaje que tuviste, cada una con su minuto. Aplica lo que te devuelva como dice la skill.

### 4. Storyboard (paso 2 del panel)

`edicion-largo`, paso 3: cada escena con su imagen, lo que dice y lo que se va a ver. En un video de práctica bastan de cuatro a ocho escenas. Como todavía no hay gráficos, la imagen de cada escena puede ser un cuadro de la grabación en ese momento; lo que se va a ver lo cuentas en `ve`, con palabras que ella entienda. Dale el enlace `…/storyboard` y explícale que es el momento barato de cambiar de idea: cada nota que deje ahí cambia el plan antes de editar. Con sus notas escribe `direccion.md`. En este video de práctica el storyboard del panel hace de resumen: no hace falta enseñarle además los tres cuadros clave que pide `direccion-edicion` ni pasar por `plan-edicion`.

### 5. Edición y refinamiento (paso 3 del panel)

`edicion-largo`, pasos 4 a 6. Un video de uno a tres minutos es un solo bloque. Lee `remotion/LEEME.md` y copia como base `Bloque1.jsx` y `entrada-b1.jsx` de `remotion/src/ejemplo-largo/` a `remotion/src/<NOMBRE>/`. Copia solo esos dos archivos: en esa carpeta ya está el `datos-b1.json` de su video, que dejó `montaje.py`, y no se pisa. En los dos cambia el nombre del componente, el de la duración (`DUR_…`), el `id` de la composición y la ruta del clip (`media/<NOMBRE>/b1.mp4`). Pon al menos dos gráficos sencillos, cada uno atado con `T('…')` a una frase que ella dice.

Renderiza con `render_bloque.sh`, revisa el render con `ver-video` en modo revisión (con `--out trabajo-temporal/<NOMBRE>/revision`, para no dejar hojas dentro de la carpeta del video) y corrige lo que encuentres antes de enseñarlo. Une el bloque como `render/completo-v1.mp4`.

Dale el enlace `…/revision` y explícale que puede parar el video donde algo no le guste y dejar una nota en ese segundo, con una captura de referencia si quiere. Sus notas te llegan como prompt: aplícalas, entrega `completo-v2.mp4` y contéstale cómo quedó cada una. Cuando ya no tenga nada que cambiar, pulsa «Aprobar como video final». Esta aprobación tiene que darla ella en el panel, con ese botón: `panel/limpiar.py` no limpia nada sin esa marca, y tú no la escribes. Si te dice por chat que ya está, pídele que pulse el botón.

Anota en `aprendizajes.md` cada corrección suya que valga para los próximos videos, con su frase.

### 6. Video final (paso 4 del panel)

La entrega, como dice «Cuando termina un video» de `AGENTS.md`: la copia en `entregas/Editados por <agente>/`, la fila de `videos/INDICE.md` al día y una línea en `aprendizajes.md`. Después enséñale la lista de `python3 -I panel/limpiar.py videos/<video>` y bórralo solo con su sí.

### 7. Cierre

Cuando el video esté entregado, dile en un mensaje corto:

- Dónde está su video terminado.
- Cómo empieza el siguiente: la portada del panel le da la frase para pegarte, con la ruta de su grabación.
- Que el siguiente puede ser uno de verdad, y que con una referencia sale mejor.
- Cómo se actualiza el sistema: «Actualiza el sistema de edición de video siguiendo ACTUALIZAR.md».
- Que cierre y vuelva a abrir Claude Code para que cargue las skills.
- Que el panel quedó abierto, y cómo abrirlo otro día: pidiéndotelo, o con `python3 -I panel/servidor.py` en una terminal.

Marca el último paso en `instalacion.md`.

## La lista

Copia esto a `instalacion.md` al empezar:

```markdown
# Instalación y primer video

Cada paso se marca al terminarlo, con lo que se comprobó. Los pasos están explicados en INSTALAR.md.

## Parte 1 · Instalación
- [ ] 1. Archivos en la raíz
- [ ] 2. Programas
- [ ] 3. Modelo de Whisper
- [ ] 4. Skills enlazadas
- [ ] 5. Remotion instalado y ejemplo renderizado
- [ ] 6. Archivos de base
- [ ] 7. Panel abierto

## Parte 2 · A su nombre
- [ ] Nombre, marca, público y aspecto
- [ ] Textos cambiados y comprobados
- [ ] Avatar, y la marca: la de partida o la suya
- [ ] Adaptación guardada

## Parte 3 · Primer video
- [ ] 1. Referencia (o seguir sin ella)
- [ ] 2. Grabación en su carpeta
- [ ] 3. Recortes aprobados
- [ ] 4. Storyboard aprobado
- [ ] 5. Video aprobado como final
- [ ] 6. Entrega y limpieza
- [ ] 7. Cierre
```
