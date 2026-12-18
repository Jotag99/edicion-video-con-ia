---
name: marca-jotagrowth
description: Crea y mantiene marca/brand.json, el manual de marca de Jotagrowth que leen todos los skills de la máquina de contenidos (colores, tipografías, logo, estilo de subtítulos, música, tono). Úsalo la primera vez que se arma la máquina, cuando Juan cambie su marca o en el paso 4 de maquina-contenidos para comprobar que está completo.
---

# Marca Jotagrowth

## Primera vez
1. Parte de `plantillas/brand.json` y guárdalo como `marca/brand.json`.
2. Llena los campos con una de estas fuentes, en este orden:
   - Un design system de Claude Design que Juan comparta (colores, tipografías, componentes).
   - El skill `brandkit` de Higgsfield si Juan lo tiene instalado.
   - Lo que Juan describa o muestre (su web, un post, su logo).
3. Muestra a Juan una muestra visual (una lámina con colores, tipografías y un subtítulo de ejemplo) y pide su sí antes de guardar.

## En cada video
- Comprueba que `marca/brand.json` no tenga campos `"PENDIENTE"`. Si los tiene, pregunta solo lo que falta.
- El logo y las fuentes van en `marca/`, junto a `brand.json`; súbelos a Higgsfield una vez y guarda sus `media_id` en el mismo archivo para no volver a subirlos.

## Reglas
- Solo Juan cambia la marca. Lo que veas en videos de referencia no la cambia.
