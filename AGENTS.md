# Instrucciones para el agente

Esta carpeta lleva los videos de Juan de la grabación al video terminado. Todo lo que el sistema sabe está en archivos de esta carpeta, así que sirve con cualquier agente que pueda leer archivos y ejecutar comandos aquí (Claude Code, Codex, Gemini CLI u otro). Se trabaja en español.

Si tu agente lee otro archivo de instrucciones (`CLAUDE.md`, `GEMINI.md`), crea ese archivo con una sola línea que mande a este.

## Antes de cualquier tarea

1. Lee `aprendizajes.md` entero: son las reglas que salieron de las correcciones de Juan. Mandan sobre tu criterio y sobre lo que diga una skill. Si no existe, créalo vacío.
2. Lee `marca/brand.json`: el perfil de marca (colores, tipografías, subtítulos, movimiento, tono).
3. Abre la skill de la tarea en `skills/<nombre>/SKILL.md` y síguela paso a paso.
4. Si existe `instalacion.md` con pasos sin marcar, la instalación, el estilo o el primer video no han terminado: abre `INSTALAR.md` y sigue desde el primer paso sin marcar.
5. Antes de editar un video tiene que haber un estilo aprobado. Si `estilos/libreria.json` no existe o ninguno de sus estilos está `vigente`, haz primero la parte 3 de `INSTALAR.md`: las referencias de Juan y su librería de estilos.
6. Si la tarea es sobre un video que ya existe, lee antes su carpeta en `videos/`: `estado.json`, `direccion.md` y lo que Juan dejó en el panel (`panel/notas.json`: sus notas pendientes y qué pasos dio por listos).

## El mapa de la carpeta

```
<tu proyecto>/
├── AGENTS.md             Este archivo: la entrada para cualquier agente.
├── INSTALAR.md           La instalación, la adaptación a la persona, su estilo (referencias y librería de estilos) y su primer video. instalacion.md lleva la cuenta de por dónde va.
├── ACTUALIZAR.md         Cómo se trae una versión nueva del sistema sin tocar lo de Juan. CAMBIOS.md dice qué trae cada una.
├── aprendizajes.md       Las reglas que salen de las correcciones de Juan. Se crea con la primera.
├── maquina.config.json   Ajustes de los videos cortos. Sale de plantillas/.
├── marca/                brand.json (el perfil de marca), la tipografía y los logos. El panel enseña marca/logo-cream.png.
├── skills/               Los pasos de cada tarea: una carpeta por skill, con su SKILL.md.
├── herramientas/         enlazar_skills.py y, en largo/, los scripts del video largo.
├── panel/                El panel de video: la app donde Juan revisa cada paso y deja sus correcciones. Ver «El panel de video» y su LEEME.md.
├── plantillas/           Lo que se copia al empezar un video: video/ y cortes.py.
├── videos/               Una carpeta por video, e INDICE.md con la lista de todos.
├── referencias/          Videos de otros creadores, ya medidos. INDICE.md es una tabla: carpeta, de quién es, formato y para qué.
├── estilos/              libreria.json, el catálogo de estilos que Juan vota en el panel, y sus clips.
├── remotion/             Los gráficos, en código (Remotion). El sistema de bloques está en src/sistema/, con un ejemplo horizontal y otro vertical. Ver su LEEME.md.
├── modelos/              El modelo de Whisper que usan los scripts de video largo.
├── trabajo-temporal/     Lo pesado y lo temporal de cada video. Se puede borrar al terminar.
└── entregas/             Los videos terminados, en «Editados por <agente>/».
```

Las carpetas que falten se crean cuando hagan falta. Cada video tiene la suya:

```
videos/<fecha>-<slug>/
├── brief.md, estado.json     Salen de plantillas/video/.
├── guion.md                  El guion.
├── grabacion/                La grabación (parteN.mp4), cortes.py y lo que sale de partirla y transcribirla.
├── recursos/                 Las pruebas reales: capturas, logos y pantallas.
├── direccion.md              Qué se ve en cada frase. Se escribe antes de editar.
├── storyboard/               Las notas de Juan al storyboard.
├── panel/                    Lo que lee y escribe el panel de este video.
└── render/                   Los bloques y completo-vN.mp4.
```

## Qué skill usar

| Tarea | Skill |
|---|---|
| Editar un video largo de YouTube (16:9), de la grabación al video entregado | `edicion-largo` |
| Llevar un video corto (9:16) de la idea a la publicación, paso a paso | `maquina-contenidos` (llama a las demás) |
| Decidir qué se ve en cada frase antes de editar | `direccion-edicion` |
| Mirar cómo edita otro creador, o revisar un render propio antes de enseñarlo | `ver-video` |
| Medir el estilo de un video de referencia | `copiar-estilo` |
| Crear o actualizar el perfil de marca | `marca-jotagrowth` |
| Buscar ideas de contenido | `investigar-nicho` |
| Escribir el guion de un video corto | `guion-jotagrowth` |
| Preparar el teleprompter y recibir la grabación | `guia-grabacion` |
| Pasar la dirección a un plan de edición con costos | `plan-edicion` |
| Primer corte barato, render final y publicación de un corto | `borrador-rapido`, `render-final`, `publicar` |

## El panel de video

Es la aplicación con la que Juan trabaja contigo. Ahí ve lo que preparas, deja sus correcciones y da cada paso por listo. Lo que le enseñas de un video (recortes, storyboard, render) va por el panel, no por otro camino, salvo que él lo pida. Cada pantalla y cada archivo están explicados en `panel/LEEME.md`.

**Tenerlo abierto.** Antes de enseñarle algo, comprueba que responde. Si no, arráncalo en segundo plano y déjalo corriendo:

```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:4747/api/inicio
```

```bash
python3 -I panel/servidor.py
```

`200` quiere decir que ya está abierto: no lo arranques otra vez (el puerto está ocupado y falla) ni cierres uno que no abriste tú. Es el único servidor que se deja abierto al terminar tu turno, porque Juan lo sigue usando: dile que quedó abierto. Cada paso tiene su enlace, y se lo das así:

- Portada: http://localhost:4747
- Un paso de un video: `http://localhost:4747/#/v/<carpeta-del-video>/recortes` (o `storyboard`, `revision`, `final`)
- Librería de estilos: `http://localhost:4747/#/estilos`

**Los pasos.** Cuatro por video, más la librería de estilos, que es de todos:

| Paso | Lo preparas así | Lo que vuelve de Juan | Su marca de listo |
|---|---|---|---|
| 0 · Librería de estilos | Cada estilo nuevo en `estilos/libreria.json`, con su clip | `estilos/opiniones.json` y `estilos/prompt-estilos.md` | No tiene |
| 1 · Recortes | `cortes.py`, `montaje.py` y `python3 -I panel/preparar.py videos/<video>` | `panel/prompt-recortes.md` | `aprobado.recortes` |
| 2 · Storyboard | `ve`, `encuadre` e `img` de cada escena en `panel/storyboard.json` | `panel/prompt-storyboard.md` | `aprobado.storyboard` |
| 3 · Refinamiento | Nada: toma solo el último `render/completo-vN.mp4` | `panel/prompt-revision.md` y `panel/refs/` | `aprobado.final`, con la versión |
| 4 · Video final | La entrega y `panel/limpiar.py` | Su sí a la lista de limpieza | `aprobado.limpieza` |

Las rutas de `panel/` son las de `videos/<video>/panel/`. Las marcas están en `notas.json` de esa carpeta.

**El ciclo de cada paso.**

1. Prepara el paso y míralo tú antes (un render pasa por `ver-video`).
2. Dile a Juan qué tiene listo, con el enlace del paso, y espera. No sigas con el paso siguiente mientras tanto.
3. Cuando vuelva, lee `prompt-<paso>.md` y `notas.json`, pegue el prompt o diga solo «ya dejé mis notas». El archivo es lo último que guardó; lo que añada por chat se suma.
4. Aplica cada nota y contéstale cómo quedó cada una. En recortes, vuelve a preparar con `--aplicadas` para que el panel no las enseñe como pendientes.
5. Antes de avanzar, mira `aprobado` en `notas.json`. Sin esa marca, o sin su sí por chat, el paso no está aprobado. Si lo dio por listo con notas pendientes, se aplican y se sigue sin volver a enseñárselo. La aprobación del video final se da siempre con el botón del panel: `panel/limpiar.py` no limpia nada sin esa marca.

**Lo que Juan te va a decir.** El panel le da las frases hechas; cuando llegue una, ya sabes qué toca:

| Empieza así | Qué haces |
|---|---|
| «Hey, vamos a empezar un video nuevo. La grabación está en…» | Carpeta desde `plantillas/video/`, fila en `videos/INDICE.md` y la skill `edicion-largo` hasta dejar los recortes en el panel |
| «Haz los recortes de «…» y déjamelos en el panel de video» | `edicion-largo`, pasos 1 y 2, y `panel/preparar.py` |
| «Correcciones de Juan a los recortes de…» | Aplícalas en `cortes.py`, pasa `montaje.py` y prepara con `--aplicadas` |
| «Los recortes de «…» quedan aprobados» o «…están listos. Prepara el storyboard» | `edicion-largo`, paso 3: el storyboard en el panel |
| «Notas de Juan al storyboard de…» | Se guardan en `storyboard/notas-juan.md`, se pasan a `direccion.md` y se actualizan las escenas en el panel |
| «El storyboard de «…» queda aprobado» o «…está listo. Edita el video» | `edicion-largo`, del paso 4 en adelante: primero un bloque, después el completo |
| «Correcciones de Juan a «…», versión N» | `edicion-largo`, paso 8, y entregas la versión N+1 |
| «…queda aprobado como video final» | La entrega («Cuando termina un video», más abajo) y la limpieza, que se borra solo con su sí |
| «Opiniones de Juan sobre la librería de estilos» | Se aplican como dice «La librería de estilos» de `panel/LEEME.md` |
| «Hey, vamos a armar las referencias de edición. Te paso estos videos…» | `ver-video` y `copiar-estilo`, `referencias/INDICE.md` y lo que valga a `estilos/libreria.json` |

**Reglas del panel.**

- **Lo de Juan no se toca.** `notas.json`, `prompt-<paso>.md`, `panel/refs/`, `estilos/opiniones.json` y `estilos/prompt-estilos.md` los escribe el panel. No los edites ni los borres a mano: sus cambios de recortes pasan al historial solo con `preparar.py --aplicadas`.
- **Lo que Juan corta en el panel es una vista previa.** El video cambia cuando tú aplicas su prompt. Un cambio «marcado sobre el video» se aplica con sus tiempos exactos, sin redondear a la palabra. Un «CORREGIR EL TEXTO» cambia cómo se escribe algo en la transcripción, no el corte: va en `TEXTO` de `cortes.py`.
- **Para qué videos sirve hoy.** Los pasos 1 y 2 salen de `cortes.py` y `montaje.py`, es decir, del video largo. Cualquier otro video entra por el paso 3 si su final está en `render/completo-vN.mp4`; lo demás de un corto se aprueba por chat, como dice `maquina-contenidos`.
- **Si cambias el propio panel,** sigue «Cambiar el panel» de `panel/LEEME.md`: se prueba en otra pestaña y sin escribir en las notas de Juan.

## Cómo se trabaja

- **Di lo que supones y pregunta lo que no esté claro.** Si un encargo se puede entender de dos formas, enséñalas; no elijas en silencio.
- **Lo más simple que resuelva el encargo.** Nada que Juan no haya pedido.
- **Toca solo lo que el encargo pide.** Si ves algo roto al lado, dilo.
- **Mira el render antes de enseñarlo.** Todo render pasa por `ver-video` en modo revisión y se corrige antes.
- **Primero una prueba corta.** Un tramo de 10 segundos o un bloque antes del video entero; el resto, con el sí de Juan.
- **Cotiza antes de gastar créditos.** Nada se publica ni se envía sin el sí de Juan.
- **Cuenta lo que pasó tal cual.** Lo que no comprobaste, dilo; lo que falló, también.
- **Lo pesado y lo temporal va a `trabajo-temporal/<video>/`,** no dentro de la carpeta del video.
- **Juan revisa en el panel de video.** Lo que le enseñas y lo que te corrige pasa por ahí: sigue «El panel de video», más arriba.
- **Cada corrección de Juan se vuelve regla:** se escribe en `aprendizajes.md` en esa misma sesión, con su frase y el porqué.
- **Limpia lo que crees:** servidores, archivos temporales y carpetas de trabajo al terminar. El servidor del panel se queda abierto mientras Juan lo use.

## Cuando termina un video

1. `render/completo-vN.mp4` se queda en la carpeta del video y se copia a `entregas/Editados por <agente>/AAAA-MM-DD Título.mp4`. Comprueba la copia.
2. Una línea en `aprendizajes.md` con lo que se aprendió y la fila del video al día en `videos/INDICE.md`.
3. Lo nuevo que salió del video (piezas, transiciones, formas de editar), usado o no, se añade a `estilos/libreria.json` con su clip, como dice «La librería de estilos» de `panel/LEEME.md`.
4. `python3 -I panel/limpiar.py videos/<video>` enseña lo pesado que sobra. Se borra con `--borrar` solo con el sí de Juan.

## Lo que las skills nombran y aquí no está

Las skills se escribieron sobre el proyecto original, que tiene un banco de piezas más grande. Donde nombren algo de esta lista, vale esto:

- **`remotion/src/banco/`, `Root.jsx` y composiciones de ejemplo que no existen** (`ReelContexto.jsx`, `YouTube.jsx` y otras): aquí el sistema es `remotion/src/sistema/` y los ejemplos son `remotion/src/ejemplo-largo/`, `remotion/src/ejemplo-corto/` y `remotion/src/ejemplo-titulo/`. Una pieza nueva que sirva para más de un video se guarda en `remotion/src/sistema/`, en un archivo propio.
- **`biblioteca/index.json`:** el catálogo de piezas, layouts y formatos de Juan. Empieza casi vacío y se llena con cada video: cada pieza nueva y cada forma de editar que Juan apruebe se anota ahí. Si una skill pide un dato que todavía no tiene, decide con la referencia que haya dado Juan y con `aprendizajes.md`, y dilo.
- **Piezas y herramientas del banco original** (`ListaFoco`, `A.enFoco`, `Sujeto`, `Acabado`, `pulido.jsx`, `herramientas/recortar_presentador.py`), `style.md` y secciones de `aprendizajes.md` que aquí todavía no existen (como «Pulido: el 20 % que falta»): no vienen. Si el video pide una pieza así, constrúyela sencilla en `remotion/src/sistema/` o resuélvelo con lo que hay, y dilo.
- **`estado.json`** de la carpeta del video es de los videos cortos (`maquina-contenidos`). En un video largo, en qué paso va lo dice el panel: `panel/notas.json`.
- **`/watch`** (ver y transcribir un video): `skills/ver-video/ver.py` para los cuadros y `whisper-cli` para la transcripción.
- **El conector de Higgsfield** (análisis de video, generación, publicación): sin él no se completan `investigar-nicho`, `borrador-rapido`, `render-final` ni `publicar`, y `copiar-estilo` se queda en lo que mide `ver-video`. Dilo y sigue con lo que sí se puede.

## Qué hace falta instalado

`ffmpeg`, `python3`, `yt-dlp`, `whisper-cli` con su modelo en `modelos/` (ver `INSTALAR.md`) y Node.js para Remotion. El panel de video solo necesita `python3` y un navegador: no instala nada.

Si tu agente no puede dejar un servidor corriendo en segundo plano, pídele a Juan que abra el panel él mismo en una terminal con `python3 -I panel/servidor.py`. Tú sigues leyendo y escribiendo los mismos archivos.
