---
name: borrador-rapido
description: Arma el primer corte barato del video en el sandbox de Higgsfield (Shorts Studio) con la grabación, imágenes fijas y marcadores en lugar del b-roll caro, y se lo muestra a Juan como cuadros y video de baja calidad antes de gastar en el final. Úsalo en el paso 6 de maquina-contenidos.
---

# Borrador rápido

El borrador no genera video caro. Sirve para que Juan vea ritmo, textos, subtítulos y orden antes de pagar.

## Con Remotion (por defecto cuando hay `direccion.md`)
Arma la composición en `remotion/src/<Video>.jsx` siguiendo `edit-plan.md`, con la grabación en `remotion/public/media/` y las piezas de `remotion/src/banco/`. El borrador son 6 a 8 cuadros (`npx remotion still ... --scale=0.4`) y un render a media resolución (`npx remotion render ... --scale=0.5`). Revísalo con `ver-video` antes de enseñarlo. Los pasos de abajo son la vía de Shorts Studio.

## Pasos
1. Carga `get_preset_instructions` con `{"preset":"/shorts"}` (y `media` con los `media_id` de la grabación). Anota su `run_id` en `estado.json` y úsalo en todo el proceso.
2. Pide explícitamente en ese flujo los puntos de control de Juan: **el borrador se revisa antes del render final**. Shorts Studio respeta los puntos de control que pide el usuario.
3. Sigue el flujo con estos ajustes:
   - **Grabación propia**: modo grabación propia; las tomas salen de la grabación y no cuestan créditos.
   - **Presentador IA**: en el borrador, las tomas son marcadores (`reels.py measure --draft --still ...`), sin generarlas todavía.
   - **B-roll**: imágenes fijas o capturas en su lugar; como mucho, `wan3_0` a 480p para probar un movimiento clave (7.5 créditos por 10 s), solo si está en `costo.md`.
4. Compón con el motor de Shorts Studio (`reels.py scaffold`) aplicando `style.md` y `marca/brand.json`.
5. Saca de 6 a 8 cuadros clave (`ffmpeg -ss <s> ...`) y un render corto en baja calidad si el motor lo permite.
6. Pasa el borrador por `ver-video` en modo revisión y corrige lo que encuentres. Guarda todo en `borrador/` y muestra a Juan: los cuadros, la duración, qué falta por generar y el costo que queda (`costo.md`).

## Crítica de fidelidad
Si el video tiene referencia (está en `direccion.md`), antes de pedir la aprobación haz la «Crítica de fidelidad» del skill `direccion-edicion`: compara el borrador con la referencia, escribe `fidelidad.md`, corrige las tres diferencias principales y enseña a Juan el resumen junto con el borrador.

## Aprobación 2
Pide a Juan su sí o sus cambios. Aplica los cambios en la composición y vuelve a mostrar solo lo que cambió. No pases a `render-final` sin su sí.
