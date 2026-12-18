// Lo común a los cuatro pasos de un video: sus nombres, el bloque «Tu prompt» y el botón de dar un paso por listo.
import { h, icono, boton, copiar } from './nucleo.js';

export const PASOS = [
  { id: 'recortes', n: 1, nombre: 'Recortes', dar: 'Dar los recortes por listos', hecho: 'Recortes listos' },
  { id: 'storyboard', n: 2, nombre: 'Storyboard', dar: 'Dar el storyboard por listo', hecho: 'Storyboard listo' },
  { id: 'revision', n: 3, nombre: 'Refinamiento', dar: 'Aprobar como video final', hecho: 'Aprobado como final' },
  { id: 'final', n: 4, nombre: 'Video final' },
];
export const ESTADO = { listo: 'Listo', ahora: 'Te toca revisarlo', espera: 'Tu agente lo está preparando', luego: 'Todavía no toca' };
export const plural = (n, uno, varios) => n === 1 ? `1 ${uno}` : `${n} ${varios}`;

// ¿Juan dio este paso por listo? El refinamiento se aprueba por versión del video.
export function aprobado(d, paso) {
  const a = d.notas.aprobado || {};
  return paso === 'revision' ? !!(a.final && d.revision && a.final.version === d.revision.version) : !!a[paso];
}

export function promptEntrega(d) {
  const V = d.revision;
  return [`«${d.titulo}», versión ${V.version}, queda aprobado como video final (${V.video}).`,
    'Haz la entrega como dice AGENTS.md: copia a la carpeta de entregas, registro en aprendizajes.md y fila en videos/INDICE.md. Lo nuevo que salió de este video (piezas, transiciones, formas de editar), usado o no, añádelo a estilos/libreria.json con su clip.',
    `Después enséñame qué borraría la limpieza con: python3 -I panel/limpiar.py videos/${d.slug}   y bórralo solo cuando te diga que sí.`].join('\n');
}

// El prompt completo, para leerlo antes de copiarlo.
export function verPrompt(texto) {
  const cierra = () => { velo.remove(); removeEventListener('keydown', tecla); };
  const tecla = ev => { if (ev.key === 'Escape') cierra(); };
  const velo = h('div', { class: 'velo', onclick: ev => { if (ev.target === velo) cierra(); } },
    h('div', { class: 'vidrio hoja' },
      h('div', { class: 'hoja-cab' }, h('div', {}, h('h2', {}, 'Tu prompt'), h('p', {}, 'Se escribe solo con todo lo que anotaste en este paso. Pégaselo a tu agente y él lo aplica.')), boton('solo', '', 'x', cierra, 'Cerrar')),
      h('pre', {}, texto),
      h('div', { class: 'hoja-pie' }, boton('primario grande', 'Copiar prompt', 'copiar', () => { copiar(texto); cierra(); }))));
  document.body.append(velo); addEventListener('keydown', tecla);
}

// El cierre de cada paso: cuántas notas llevas, el prompt que se va armando y el botón de darlo por listo.
// prompt(): el texto de ahora. cuenta(): cuántas notas hay. manda(): guarda ya (devuelve una promesa).
export function cierre(ctx, d, paso, { prompt, cuenta, manda, horizontal = false }) {
  const P = PASOS.find(p => p.id === paso), sig = PASOS[PASOS.indexOf(P) + 1];
  const chip = h('span', { class: 'chip' }), txt = h('p', {});
  const bVer = boton('fino', 'Ver', 'ojo', () => verPrompt(prompt()), 'Leer el prompt completo');
  const bCopiar = boton('grande', 'Copiar prompt', 'copiar', () => copiar(prompt()));
  const bListo = h('button', { class: 'btn grande', type: 'button', onclick: alterna }, icono('ok'), h('span', {}));
  const bSig = h('a', { class: 'btn grande sig', href: `#/v/${d.slug}/${sig.id}` }, h('span', {}, `Seguir con ${sig.nombre}`), icono('flecha'));
  async function alterna() {
    const a = d.notas.aprobado = d.notas.aprobado || {}, clave = paso === 'revision' ? 'final' : paso, hoy = new Date().toISOString().slice(0, 10);
    if (aprobado(d, paso)) delete a[clave];
    else a[clave] = paso === 'revision' ? { version: d.revision.version, fecha: hoy } : { fecha: hoy };
    actualiza();
    try { await manda(); ctx.estado('Guardado en la carpeta'); } catch (e) { ctx.estado('No se pudo guardar: ' + e.message, true); }
    ctx.refresca();
    if (aprobado(d, paso)) copiar(prompt(), `${P.hecho}. Prompt copiado: pégaselo a tu agente para seguir.`);
  }
  function actualiza() {
    const n = cuenta(), ok = aprobado(d, paso);
    chip.textContent = n ? plural(n, 'nota', 'notas') : 'sin notas'; chip.className = 'chip' + (n ? ' azul' : '');
    txt.textContent = n ? 'Tus notas ya están dentro, con sus tiempos. Cópialo y pégaselo a tu agente.' : 'Cada nota que dejes se suma aquí sola. Si no tienes ninguna, da el paso por listo.';
    bCopiar.className = 'btn grande' + (n && !ok ? ' primario' : '');
    bListo.className = 'btn grande listo' + (ok ? ' hecho' : n ? '' : ' primario');
    bListo.lastChild.textContent = ok ? P.hecho : P.dar; bListo.title = ok ? 'Clic para deshacerlo' : '';
    bSig.hidden = !ok;
  }
  const el = h('div', { class: 'cierre' + (horizontal ? ' horizontal' : '') },
    h('div', { class: 'cierre-prompt' }, h('div', { class: 'cierre-cab' }, h('b', {}, 'Tu prompt'), chip, h('div', { class: 'hueco' }), bVer), txt, bCopiar),
    h('div', { class: 'cierre-listo' }, bListo, bSig));
  actualiza();
  return { el, actualiza };
}
