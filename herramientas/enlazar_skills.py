#!/usr/bin/env python3
"""Crea en .claude/skills/ un enlace a cada skill de skills/, para que Claude Code las cargue.

Uso: python3 -I herramientas/enlazar_skills.py

Las skills viven en skills/<nombre>/: una sola copia, para cualquier agente. Ejecútalo
al crear una skill nueva y al copiar la carpeta a otra máquina.
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SKILLS, ENLACES = RAIZ / 'skills', RAIZ / '.claude' / 'skills'
ENLACES.mkdir(parents=True, exist_ok=True)

for d in sorted(p for p in SKILLS.iterdir() if (p / 'SKILL.md').is_file()):
    e = ENLACES / d.name
    if not e.is_symlink() and not e.exists():
        e.symlink_to(Path('..') / '..' / 'skills' / d.name)
        print('enlazada:', d.name)

for e in sorted(ENLACES.iterdir()):
    if e.is_symlink() and not e.exists():
        print('enlace roto (su skill ya no está en skills/):', e.name)
    elif e.is_dir() and not e.is_symlink():
        print('carpeta real en .claude/skills/ (muévela a skills/ y vuelve a ejecutar):', e.name)
print(sum(1 for e in ENLACES.iterdir() if e.is_symlink() and e.exists()), 'skills enlazadas')
