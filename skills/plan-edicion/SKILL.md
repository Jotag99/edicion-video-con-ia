---
name: plan-edicion
description: Convierte la dirección de edición (direccion.md), el guion, el estilo y la marca en edit-plan.md, decide qué apoyos visuales se generan y con qué modelo de video según calidad y costo, y cotiza todo antes de gastar. Úsalo en el paso 5 de maquina-contenidos.
---

# Plan de edición

## Entrada
`direccion.md` (lo escribe `direccion-edicion`; sin él no se planea: llama antes a ese skill), `guion.md`, `style.md`, `marca/brand.json`, `maquina.config.json`, y la grabación en `estado.json`.

`biblioteca/index.json`: el banco propio de animaciones, transiciones, piezas, layouts, logos e iconos (el código está en `remotion/src/banco/`). El mapa de frases de `direccion.md` manda: para cada fila elige de aquí la pieza, la transición y el layout que cumplen lo que el mapa pide, y si ninguna sirve, apunta la pieza nueva que hay que construir. No se añade nada que no esté en el mapa. Nombra las herramientas con su logo real de `biblioteca/logos/`.

## Pasos
1. Carga `get_preset_instructions` con `{"preset":"/shorts/references/motion"}` para el formato de diseño de movimiento.
2. Escribe `edit-plan.md`: por cada toma, qué se ve (presentador, recorte, b-roll, captura, gráfico, texto en pantalla), cada efecto atado a una frase exacta del guion con líneas `Beat:` y `Cue:`, y `Captions:` según el estilo.
3. Para cada apoyo visual decide la fuente, de la más barata a la más cara:
   1. Captura real (página, dato, herramienta) o imagen fija: casi gratis.
   2. Video generado con el modelo de la tabla de abajo.
4. Cotiza cada generación con `estimate_video_cost` / `estimate_image_cost` y escribe `costo.md` (lista y total). Si el total supera `presupuesto_creditos_por_video`, recorta (menos tomas, más cortas, imágenes en vez de video) o pide el sí de Juan.

## Qué modelo usar (cotizado el 1 dic 2026, 10 s en 9:16)

| Caso | Modelo (`model`) | Créditos |
|---|---|---|
| B-roll a partir de una imagen | `magi_2` (1080p, más lento) | 25 |
| B-roll solo con texto | `wan3_0` a 1080p | 30 |
| Prueba de movimiento barata | `wan3_0` a 480p | 7.5 |
| Acción rápida, efectos, actuación | `seedance_2_5` a 1080p | 160 |
| Mismo personaje o marca en varias tomas con muchas referencias | `seedance_2_5` con `mode: "omni_reference"` | 160 |
| Toma estrella en 4K nativo | `kling4_0` 4K (90) o `seedance_2_5` 4K (280) | 90 a 280 |
| Pasar a 4K el resto | `upscale_video` con ByteDance | 8 |
| Texto en pantalla | ningún modelo: va en la composición | 0 |

Antes de usar un modelo por primera vez, carga su esquema con `models_explore` (`action: "get"`). Los precios cambian: cotiza siempre, no uses esta tabla como precio.

## Principios de edición
- **Mostrar, no decir:** cada toma enseña algo que se entiende con el sonido apagado; el texto en pantalla no repite la voz.
- **Objetos que permanecen:** prefiere que una misma cosa cambie de estado o viaje a cortar a un gráfico nuevo.
- **Ritmo:** algo nuevo cada 2 o 3 segundos dentro del cuadro; entradas de 5 a 8 cuadros; cortes secos entre gráfico y primer plano.
- **Primer cuadro:** el gancho ya está en pantalla en el cuadro 0.
- **Foco y limpieza:** una sola cosa importante por cuadro, nítida; lo demás atenuado o desenfocado. Nada decorativo que flote o se monte sobre otra cosa: si va detrás, se ve lejos y fuera de foco; si no significa nada en esa frase, no va.
- **Pulido:** aplica la lista «Pulido: el 20 % que falta» de `aprendizajes.md` y las piezas de `remotion/src/banco/pulido.jsx` (sombra del sujeto, salidas, viñeta y grano).
- Lee `aprendizajes.md` antes de planear.

## Salida
`edit-plan.md` y `costo.md`. No genera nada. La composición se arma después en Remotion (`remotion/src/<Video>.jsx` con las piezas de `remotion/src/banco/`).
