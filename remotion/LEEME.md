# Bloques de video con Remotion · horizontal y vertical

El sistema con el que se arma la parte gráfica de un video a partir de una grabación a cámara: la toma a cuadro completo con las frases clave escritas, y la misma toma encogiéndose para dejar sitio a un gráfico que se construye mientras se explica. Sirve para video largo (16:9) y para video corto (9:16).

Es código, no instrucciones: cada video lo importa. Viene con el aspecto de Jotagrowth como punto de partida (su azul de acento y su crema, con tipografías de Google Fonts) y le pones el tuyo cuando quieras.

## Qué trae

```
remotion/
├── LEEME.md                    Este archivo
├── package.json
├── src/
│   ├── sistema/bloques.jsx     El sistema: encuadres, transición entre ellos, cámara, frases, piezas y sonido
│   ├── sistema/apoyo.jsx       Tipografías, curvas de movimiento, logos e iconos, fondo y acabado
│   ├── ejemplo-largo/          Un bloque de 23 s en 16:9 para copiar
│   ├── ejemplo-corto/          Un bloque de 16 s en 9:16 para copiar
│   ├── ejemplo-titulo/         La pantalla de capítulo con tres tarjetas, 9 s en 16:9
│   └── index.jsx               Los tres ejemplos juntos, para verlos en el estudio
└── public/
    ├── media/ejemplo-*/b1.mp4  Un clip de relleno donde irá tu grabación
    ├── iconos/                 Cinco iconos de línea (SVG)
    └── sfx/                    whoosh.wav y tick.wav
```

## Instalación

La hace tu agente siguiendo `INSTALAR.md`. A mano son tres pasos:

1. Esta carpeta ya está en su sitio: `remotion/`, en la raíz de tu proyecto.
2. Instala las dependencias (unos 300 MB, hace falta Node.js):

```bash
cd remotion && npm install
```

3. Comprueba que funciona viendo los ejemplos:

```bash
npx remotion studio src/index.jsx
```

Para sacar un ejemplo a un archivo:

```bash
npx remotion render src/ejemplo-largo/entrada-b1.jsx EjemploLargoB1 out/ejemplo-largo.mp4
```

```bash
npx remotion render src/ejemplo-corto/entrada-b1.jsx EjemploCortoB1 out/ejemplo-corto.mp4
```

```bash
npx remotion render src/ejemplo-titulo/entrada.jsx EjemploTitulo out/ejemplo-titulo.mp4
```

`herramientas/largo/render_bloque.sh` hace lo mismo y además deja el audio a −14 LUFS.

## Cómo se arma un bloque

Un video se edita por bloques de uno a tres minutos. Cada bloque son tres archivos en `src/<nombre-del-video>/`:

| Archivo | Qué es | Quién lo escribe |
|---|---|---|
| `datos-bN.json` | Duración, cada palabra con su tiempo y dónde empieza cada escena | `herramientas/largo/montaje.py` |
| `BloqueN.jsx` | Lo que se ve: encuadres, frases y escenas | Tu agente, copiando un ejemplo |
| `entrada-bN.jsx` | La composición, con su tamaño | Tu agente, copiando un ejemplo |

Con `--video`, `montaje.py` deja además el clip del bloque en `public/media/<nombre-del-video>/bN.mp4`, que es lo que carga `Presentador`.

Lo que hay que entender de un `BloqueN.jsx`:

- **Los gráficos se atan a frases, no a números de cuadro.** `T('la toma se encoge')` da el cuadro en que se empieza a decir esa frase, y `E('s02')` el principio y el final de una escena. Si la frase no está en la transcripción, falla y lo dice: así un cambio de recortes no desincroniza nada en silencio.
- **`MODOS`** es la lista de cambios de encuadre: `solo` (la toma a cuadro completo) y `lado` (la toma junto al gráfico). La toma siempre se encoge o crece; no hay corte seco entre los dos.
- **`titulo`** es el tercer encuadre, solo en horizontal: la toma sigue a cuadro completo, desenfocada y oscura, y encima va `PantallaTitulo`, la pantalla de capítulo con tres tarjetas. Sirve para abrir con el mapa de lo que viene y para volver a él al empezar cada parte, con una tarjeta más encendida. `ejemplo-titulo/Titulo.jsx` es el ejemplo.
- **`Frases`** escribe las frases clave sobre la toma mientras se dicen, con lo importante en negrita (`*así*`).
- **`Panel` y `Escena`** son el escenario del gráfico: un lienzo con cámara propia. `cam` es la lista de posiciones de la cámara; se acerca a lo que se está explicando.
- **Piezas:** `Trazo` (una línea que se dibuja), `Punto`, `Etiqueta`, `Ficha`, `Palomita`, `Flecha`, `Cursor`, `Viaja`, `IconoOscuro`, y los estilos de texto `tx`, `rot` y `num`. `entra` hace aparecer una pieza y `caja` la coloca.
- **`Sfx`** pone un sonido en un cuadro. Bajito: el whoosh a 0,12 y el tick a 0,075 como mucho.

Para empezar un video, dile a tu agente: «Copia `Bloque1.jsx` y `entrada-b1.jsx` de `remotion/src/ejemplo-largo/` a `remotion/src/<mi-video>/`, sin pisar los `datos-bN.json` que ya haya ahí, y edita el bloque 1 con mi `direccion.md`».

## Video vertical

Lo mismo, con `formato="corto"` en `Presentador`, `Panel`, `Escena` y `Frases`, y la composición a 1080 × 1920. Cambia una cosa: en vez de lado a lado, la pantalla se parte, con el gráfico arriba y la toma abajo, tal cual, sin burbuja ni ventana pequeña. El lienzo del gráfico mide 960 × 700 (`PANEL_CORTO`) y queda dentro de la zona que las aplicaciones no tapan.

La grabación tiene que ser vertical: `montaje.py` no reencuadra. `PantallaTitulo` (la pantalla de capítulo con tres tarjetas) solo existe en horizontal.

`ejemplo-corto/Bloque1.jsx` es el bloque para copiar.

## Hacerlo tuyo

- **Color:** `K` al principio de `src/sistema/bloques.jsx`. `acento` es el único color de marca (viene el azul de Jotagrowth); úsalo poco.
- **Tipografías:** `src/sistema/apoyo.jsx`. Vienen cinco de Google Fonts; `TITULAR` es la de los títulos grandes. Para una tipografía propia, cárgala ahí con `@remotion/fonts` (se instala aparte) o con una regla `@font-face`.
- **Iconos y logos:** un SVG en negro en `public/iconos/` se usa con `<Icono n="nombre" />`, que lo pinta en blanco (`IconoOscuro` lo deja en negro, para fondos claros); un logo en `public/logos/`, con `<Logo n="nombre" />`. Las interfaces y los logos de otras empresas se enseñan como son, sin teñirlos.
- **El clip de relleno** se va solo: en cuanto pasas `montaje.py --video` de tu video, cada bloque carga tu grabación.

## Lo que no trae

- Las piezas hechas para un video concreto (un diagrama, una gráfica de facturación). Esas las construye tu agente para cada video y, si sirven para más de uno, las guarda en `src/sistema/`.
- Subtítulos palabra a palabra. `Frases` escribe solo las frases que elijas.
- Música. Los dos sonidos son un whoosh y un tick.

## Dos avisos

- Remotion es gratis para personas y equipos de hasta tres; a partir de cuatro empleados pide licencia de empresa. Míralo en remotion.dev antes de usarlo en una empresa.
- `bloques.jsx` se genera desde el sistema original. Una actualización del sistema puede cambiarlo. Tu color en `K` se conserva; lo demás que quieras añadir, mejor en un archivo tuyo de `src/sistema/` que lo importe.
