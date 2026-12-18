# Actualizar el sistema

Esto lo lee el agente cuando la persona pide traer la versión nueva. Lo suyo (sus videos, su marca, sus notas, sus aprendizajes) está fuera de git por `.gitignore` y no se toca. Lo que se actualiza son los archivos del sistema: `AGENTS.md`, `skills/`, `panel/`, `herramientas/`, `plantillas/` y `remotion/src/sistema/`.

## Lo que nunca se hace

`git reset --hard`, `git clean`, `git checkout -- .`, `git restore .` ni `git stash drop`. Borran trabajo de la persona. Tampoco se sube nada (`git push`).

## Pasos

1. **Guarda lo que haya cambiado ella.** Mira `git status --short`. Si hay archivos del sistema modificados sin guardar (su adaptación, o algo que cambió después), guárdalos:

```bash
git add -u && git -c user.name="<su nombre>" -c user.email="sin-correo@local" commit -m "Mis cambios antes de actualizar"
```

2. **Apunta en qué versión está:** la primera fecha de `CAMBIOS.md`.

3. **Trae la versión nueva:**

```bash
git -c user.name="<su nombre>" -c user.email="sin-correo@local" pull --no-rebase --no-edit origin main
```

4. **Si hay choques** (`git status` los lista como «both modified»), ábrelos uno a uno. Casi siempre son líneas donde la versión nueva cambió un texto que aquí ya estaba a su nombre. Se resuelven quedándose con el texto nuevo y con su nombre y su marca en vez de «Juan» y «Jotagrowth». No resuelvas un archivo entero a favor de un lado. Comprueba que no quedan marcas (`grep -rn "^<<<<<<<\|^>>>>>>>" AGENTS.md skills panel herramientas plantillas remotion/src`) y cierra:

```bash
git add -u && git -c user.name="<su nombre>" -c user.email="sin-correo@local" commit --no-edit
```

5. **Pon lo nuevo a su nombre.** Lo que llegó puede traer «Juan» o «Jotagrowth» en líneas nuevas. Repite la comprobación de la parte 2 de `INSTALAR.md`, cambia lo que salga y guárdalo con otro `git add -u` y `commit`.

6. **Comprueba que sigue funcionando:**

```bash
for f in panel/app/*.js; do node --check "$f" || echo "ROTO: $f"; done
```

```bash
python3 -I herramientas/enlazar_skills.py
```

   Si cambió `remotion/package.json`, `(cd remotion && npm install)`. Si cambió `panel/servidor.py`, el panel abierto sigue con la versión vieja: pregúntale antes de cerrarlo y volver a arrancarlo, porque puede estar usándolo. Lo demás del panel se ve con recargar la página.

7. **Cuéntale qué cambió.** Lee en `CAMBIOS.md` las versiones posteriores a la que tenía, haz lo que pidan en «Después de actualizar» y resúmeselo en pocas líneas: qué hay nuevo y si cambia algo de cómo trabaja.

## Si la carpeta no tiene `.git`

Pasa cuando el sistema se bajó como zip. No hay forma segura de mezclar: dilo. Descarga el repositorio a `trabajo-temporal/actualizacion/`, compara cada archivo del sistema con el suyo y copia los que cambiaron, volviendo a poner su nombre y su marca. No copies encima de `marca/`, `videos/`, `aprendizajes.md` ni `maquina.config.json`. Al terminar, borra `trabajo-temporal/actualizacion/`.
