---
name: guion-jotagrowth
description: Escribe el guion de un video corto con la voz antigurú y basada en datos de Jotagrowth, pensado para el avatar del emprendedor que quiere crecer con IA, y lo parte en tomas listas para grabar o generar. Úsalo en el paso 2 de maquina-contenidos o cuando Juan pida un guion de Reel, TikTok o Short.
---

# Guion Jotagrowth

## Entrada
- La idea elegida en `investigacion.md` (o el tema de `brief.md`).
- `references/avatar.md`: el avatar y sus 5 pilares de contenido.
- `marca/brand.json` (tono, palabras que sí y que no).
- `aprendizajes.md`: hooks y temas que funcionaron.

## Cómo escribir
1. Si Juan tiene instalados `editor-guiones-video-corto` o `kallaway-video-format`, úsalos para la estructura y el hook; este skill pone la voz, el avatar y el formato de salida.
2. **Hook en los primeros 3 segundos**: un dato, una contradicción o un resultado concreto. Nada de "hola, hoy te voy a contar".
3. **Un solo mensaje** por video, ligado a un pilar del avatar y a una creencia que lo frena.
4. **Prueba**: un dato con fuente, un caso real o una demostración. Si usas un dato, anota la fuente al final; nunca lo inventes.
5. **Voz Jotagrowth**: directo, sin promesas mágicas, con números, tuteo en español neutro. Sin voseo.
6. **Cierre**: una idea para guardar o una llamada a la acción solo si Juan la pide.
7. Duración por defecto: 45 a 60 s (unas 130 a 160 palabras).
8. **Mostrar, no decir.** Para cada toma escribe en el apoyo visual qué se va a ver que la voz no dice: la cosa, la prueba o la acción (un chat que se abandona, una hoja que se escribe, el documento real con la frase marcada). Si el apoyo solo repite la frase en texto, cámbialo. Alterna tomas con gráfico (nombran el concepto) y tomas a primer plano (explican por qué importa).

## Salida: `guion.md`
```
# <título de trabajo>
Pilar: <pilar>  ·  Duración estimada: <s>  ·  Hook: <tipo>

## Texto completo
<solo lo que se dice>

## Tomas
take-01 | <frase exacta> | <encuadre y energía> | <apoyo visual sugerido>
take-02 | ...

## Fuentes
- <dato>: <enlace>
```
Cada toma dura de 4 a 10 s y es una frase completa. El texto de las tomas es idéntico al texto completo: los skills siguientes ubican cada efecto por esas frases exactas.

Termina pidiendo la **aprobación 1** de Juan. Aplica sus cambios y vuelve a mostrar solo lo que cambió.
