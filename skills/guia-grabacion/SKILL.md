---
name: guia-grabacion
description: Convierte el guion aprobado en teleprompter y lista de tomas para que Juan se grabe, recibe la grabación y la deja lista para editar; o, si Juan elige presentador IA, prepara ese camino. Úsalo en el paso 3 de maquina-contenidos.
---

# Guía de grabación

Lee `modo_presentador` en `maquina.config.json`: `grabacion_propia` (por defecto) o `presentador_ia`.

## Grabación propia (por defecto, no gasta créditos en tomas)
1. Escribe `grabacion.md` con:
   - **Teleprompter**: el texto de `guion.md` en frases cortas, una por línea, con pausas marcadas `/`.
   - **Lista de tomas**: cada take con su frase, encuadre (plano medio, cerrado), energía (1 a 5, según `style.md` si ya existe) y si va mirando a cámara.
   - **Encuadre según el layout** (ver `biblioteca/index.json`): para los layouts con ventana, burbuja, mitad inferior o podcast, graba en **horizontal 4K**, sentado al centro, de cintura para arriba, con la cabeza entera y aire encima; de ese material salen la ventana ancha y el primer plano vertical por recorte. Solo si todo el video va a cámara completa, graba en vertical 9:16.
   - **Chequeo técnico**: 1080p o más (4K si es horizontal), 30 fps, luz de frente, micrófono cerca, 2 s de silencio antes y después, repetir la frase completa si se equivoca (la máquina elige el mejor intento).
2. Pide a Juan que suba el video (uno o hasta 10 archivos). Para pasarlo a Higgsfield: `media_upload` → PUT del archivo → `media_confirm`. Si Juan lo adjunta en el chat sin `media_id`, súbelo tú igual.
3. Guarda los `media_id` en `estado.json`. El corte de las tomas lo hace Shorts Studio en modo grabación propia (paso 6 y 7).

## Presentador IA
1. Si Juan tiene un personaje entrenado (Soul ID) o fotos suyas, úsalas como referencia; si no, Shorts Studio elige uno.
2. Anota en `grabacion.md` el presentador, el lugar y la voz decididos.
3. Avisa que este modo cuesta mucho más (Shorts Studio: unos 360 créditos por minuto en Basic y 960 en High, según Higgsfield) y que pasa por el presupuesto.
