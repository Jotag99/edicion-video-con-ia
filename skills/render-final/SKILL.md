---
name: render-final
description: Con el borrador aprobado, genera el b-roll definitivo con los modelos de edit-plan.md, renderiza el video final a 1080p en Shorts Studio, lo revisa, lo pasa a 4K si se pide y le saca el puntaje del Virality Predictor. Úsalo en el paso 7 de maquina-contenidos.
---

# Render final

## Antes de gastar
- Comprueba en `estado.json` que la aprobación 2 existe.
- Vuelve a cotizar lo pendiente. Si supera lo aprobado en `costo.md` o el presupuesto, pide el sí de Juan.

## Con Remotion
Si el borrador se armó en Remotion, el final es `npx remotion render src/index.jsx <Video> out/<Video>.mp4` a resolución completa, con el b-roll definitivo ya en `remotion/public/media/`. Después siguen los pasos 4 a 8 de abajo (revisión, 4K, subida y puntaje).

## Pasos
1. Genera el b-roll pendiente en lotes (`generate_video_batch`, máximo 12 por llamada), con el `run_id` del borrador. Espera con `jobs_wait`; nunca reenvíes un trabajo que ya tiene `job_id`.
2. Si el presentador es IA, genera las tomas ahora, a la resolución del flujo.
3. Sigue los pasos 5 a 7 de Shorts Studio: `measure` sin `--draft`, música, recortes, `scaffold`, render en segundo plano y `reels.py check`. Arregla lo que `check` marque.
4. Revisa el render con el skill `ver-video` en modo revisión (encuadre del sujeto, textos, huecos, mostrar-no-decir) y corrige antes de enseñarlo. Si hay referencia de estilo, corre `reels.py compare`.
5. **4K solo si Juan lo pidió**: `upscale_video` con `provider: "bytedance"`, `resolution: "4k"` y el ancho y alto de origen.
6. Sube el final (`media_upload` → PUT → `media_confirm`) y registra con `register_result` como indica Shorts Studio.
7. **Virality Predictor**: `virality_predictor` con `action: "create"` y el video final. Cotízalo en una línea antes.
8. Guarda en `final/`: `final.mp4`, el `media_id`, el puntaje y el proyecto editable (`composition.zip`).

## Salida
Muestra a Juan el video, el puntaje con sus tres observaciones principales y los créditos gastados en total. Si el puntaje es bajo, propone un cambio concreto (por ejemplo, otro hook) antes de publicar.
