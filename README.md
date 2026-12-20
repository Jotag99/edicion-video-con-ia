# Sistema de edición de video con tu agente de IA

Una carpeta que convierte a tu agente (Claude Code u otro que lea archivos y ejecute comandos) en tu editor de video. Primero le enseñas qué edición te gusta; después tú grabas y revisas, y él recorta, planea, edita y corrige. Trae un panel de video donde ves cada paso y dejas tus correcciones con el ratón, las instrucciones que sigue el agente y un sistema de gráficos hecho con Remotion.

Es el sistema con el que se editan los videos de Jotagrowth, tal cual. Arranca con su aspecto (sus colores y su logo) y le pones tu marca cuando quieras.

## Instalarlo

1. Crea una carpeta vacía para tus videos y abre Claude Code en ella.
2. Pega este prompt:

```text
Instala en esta carpeta el sistema de edición de video de https://github.com/Jotag99/edicion-video-con-ia. Descarga el repositorio directamente aquí, en la carpeta donde estamos, no en una subcarpeta. Después lee INSTALAR.md y síguelo de principio a fin: instala lo que falte, adáptalo a mí, arma mi estilo de edición con mis referencias y acompáñame hasta terminar mi primer video.
```

3. Contéstale lo que te pregunte. Va paso a paso y te pide permiso antes de instalar o descargar cualquier cosa.

Qué esperar:

- **La instalación** tarda entre 15 y 30 minutos, según tu conexión. Ocupa cerca de 1,5 GB en tu disco: el modelo que transcribe tu voz (574 MB) y Remotion con el navegador que usa para renderizar (cerca de 1 GB).
- **Después te hace cuatro preguntas** (tu nombre, tu marca, a quién le hablas y si empiezas con el aspecto de Jotagrowth o con el tuyo) y deja todo a tu nombre.
- **Antes de editar nada, arma tu estilo.** Te pide de dos a cuatro videos de otros creadores cuya edición te guste, mira cómo están editados y te prepara unos clips de prueba con tu marca. Tú votas en el panel cuáles te gustan, y de ahí sale el estilo de tus videos. Se hace una vez y lleva de 15 a 30 minutos; después lo amplías pasándole más referencias. Ten esos enlaces a mano.
- **Al final te acompaña en tu primer video,** uno corto de práctica, por los cuatro pasos del panel y con el estilo que aprobaste. Ten a mano una grabación de uno a tres minutos hablando a cámara, o grábala cuando te la pida.

Si cierras la sesión a medias, abre otra en la misma carpeta y dile «sigue con la instalación»: lleva la cuenta en un archivo y retoma donde iba.

## Qué necesitas

- Un Mac. Está probado en macOS; en Windows y Linux no está probado.
- Claude Code, u otro agente que trabaje dentro de una carpeta.
- Homebrew (https://brew.sh) para instalar los programas. Si no lo tienes, el agente te dice cómo instalarlo.

Lo que el agente instala con tu permiso:

| Programa | Para qué |
|---|---|
| `ffmpeg` | Cortar, unir y medir el video |
| `whisper-cpp` y su modelo | Transcribir lo que dices, en tu computador |
| `node` y Remotion | Los gráficos del video |
| `yt-dlp` | Bajar los videos que le des de referencia |

Todo corre en tu computador. El video largo no necesita ninguna cuenta de pago. Los videos cortos con b-roll generado usan Higgsfield, que es de pago: sin esa cuenta, esa parte no se usa.

## Cómo se trabaja

Abres el panel en tu navegador (http://localhost:4747). Lo primero, una sola vez, es tu **librería de estilos**: cada forma de editar con su clip, sacada de tus referencias y de lo que trae el sistema. Marcas lo que te gusta y lo que no, y tu agente edita solo con lo que aprobaste.

Después, cada video pasa por cuatro pasos:

1. **Recortes.** Ves tu grabación ya cortada: sin repeticiones, sin arranques en falso y sin muletillas. Cortas, recuperas o corriges con el ratón.
2. **Storyboard.** Cada escena con su imagen, lo que dices y lo que se va a ver. Anotas lo que cambiarías.
3. **Refinamiento.** Ves el video editado y dejas notas en el minuto exacto.
4. **Video final.** La entrega y la limpieza de lo que pesa.

En cada paso tus notas se juntan en un solo prompt: lo copias con un botón y se lo pegas a tu agente. Cuando estás conforme, das el paso por listo y él sigue con el siguiente.

## Ponerle tu marca

Viene con la de Jotagrowth para que tu primer video salga bien sin decidir nada. Cuando quieras la tuya, dile a tu agente:

```text
Cambia la marca del sistema a la mía, como dice la parte 2 de INSTALAR.md.
```

Te pregunta colores, tipografía y logo, y los pone en tu perfil de marca, en el panel y en los gráficos.

## Actualizarlo

Cuando haya una versión nueva, dile a tu agente:

```text
Actualiza el sistema de edición de video siguiendo ACTUALIZAR.md.
```

Tus videos, tu marca, tus notas y tus aprendizajes no se tocan: están fuera de lo que se actualiza. Qué cambió en cada versión está en `CAMBIOS.md`.

## Qué trae

```
AGENTS.md        Las instrucciones que lee tu agente antes de cada tarea
INSTALAR.md      La instalación, tu estilo y el primer video, paso a paso (lo sigue tu agente)
ACTUALIZAR.md    Cómo se trae una versión nueva sin perder lo tuyo
skills/          Los pasos de cada tarea: recortes, dirección, edición, revisión
panel/           El panel de video
herramientas/    Los scripts: transcribir, montar, quitar muletillas, renderizar, unir
plantillas/      Lo que se copia al empezar un video
remotion/        El sistema de gráficos, con un ejemplo horizontal y otro vertical
```

Las skills:

- `edicion-largo`: un video de YouTube (16:9), de la grabación al video entregado. Es el recorrido que usa el panel.
- `ver-video`: mira un video cuadro a cuadro, para estudiar cómo edita otro creador o revisar tu render antes de darlo por bueno.
- `direccion-edicion`: antes de editar, entiende lo que dices y escribe qué se ve en cada frase y por qué.
- `plan-edicion`, `copiar-estilo`, `marca-jotagrowth`: el plan con costos, el estilo de una referencia y tu perfil de marca.
- `maquina-contenidos` y las que llama (`investigar-nicho`, `guion-jotagrowth`, `guia-grabacion`, `borrador-rapido`, `render-final`, `publicar`): el recorrido de un video corto, de la idea a la publicación. Varias necesitan Higgsfield.

## Tres costumbres que ahorran disgustos

1. Cuando veas un video cuya edición te guste, pásale el enlace: tu librería de estilos crece con cada referencia.
2. Pide un tramo de prueba de 10 segundos antes del video entero.
3. Cuando algo no te guste, dilo con detalle y pide que quede en `aprendizajes.md`. Así no se repite.

## Avisos

- Remotion es gratis para personas y equipos de hasta tres. A partir de cuatro empleados pide licencia de empresa: míralo en remotion.dev.
- El navegador integrado de la app de Claude no saca sonido. Para oír tus videos, abre el panel en Chrome o Safari.
- Hoy el panel sirve entero para el video largo. Un corto solo entra por el paso 3, cuando ya tiene un video terminado que revisar.
