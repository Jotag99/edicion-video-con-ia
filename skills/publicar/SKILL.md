---
name: publicar
description: Prepara la publicación del video final (título, texto, hashtags, portada) y lo deja en TikTok como borrador con el formulario de Higgsfield para que Juan lo revise y confirme. Nunca publica sin su sí. Úsalo en el paso 8 de maquina-contenidos.
---

# Publicar

## Pasos
1. Escribe `publicacion.md`: título (máx. 150 caracteres), descripción, 3 a 5 hashtags del nicho, y el cuadro sugerido para la portada. Voz Jotagrowth, español neutro.
2. Muestra el texto a Juan: **aprobación 3**.
3. Con su sí, revisa la cuenta con `tiktok_accounts`. Si no hay cuenta conectada, dile que la conecte con `tiktok_connect` (lo hace él).
4. Llama a `tiktok_prepare_publish` con `mode` de `maquina.config.json` (por defecto `UPLOAD_TO_DRAFT`), `media_type: "VIDEO"`, el `video_url` del final en Higgsfield y el título. Llena privacidad, comentarios y si es contenido con IA **solo si Juan ya lo dijo**.
5. Juan revisa y envía el formulario él mismo. Tú no llamas a la publicación final.
6. Consulta el estado con `tiktok_publish_status` y anótalo en `publicacion.md`.

## Otras redes
Instagram, YouTube Shorts y otras: deja el video y el texto listos en `final/` y `publicacion.md` para que Juan los suba, o usa Submagic o Blotato si Juan los tiene conectados, siempre con su sí.

## Reglas
- Nunca uses `DIRECT_POST` sin que Juan lo pida en este chat.
- Nunca publiques sin la aprobación 3.
