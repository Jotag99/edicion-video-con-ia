// Paso 2 · Storyboard: cómo se verá cada escena, lo que se dice y una nota por escena.
import { h, api, media, reloj, guardador, crecer, guia } from './nucleo.js';
import { cierre, aprobado } from './pasos.js';

export async function vistaStoryboard(ctx, d) {
  const escenas = d.storyboard.escenas, notas = d.notas; notas.storyboard = notas.storyboard || {}; notas.storyboard.notas = notas.storyboard.notas || {};
  const N = notas.storyboard.notas;
  const manda = () => api('/api/notas?v=' + encodeURIComponent(d.slug), { notas, prompts: { storyboard: prompt() } });
  const guarda = guardador(manda, ctx.estado); let fin = null;
  const guardar = () => { if (fin) fin.actualiza(); guarda(); };
  const num = e => e.id.replace(/^s0*/, '');
  const conNota = () => escenas.filter(e => (N[e.id] || '').trim());

  function prompt() {
    const cs = conNota(), gen = (notas.storyboard.general || '').trim(), ok = aprobado(d, 'storyboard');
    const sigue = 'Empieza a editar con la skill edicion-largo (paso 4): primero un bloque y me lo enseñas.';
    if (!cs.length && !gen) return ok ? `El storyboard de «${d.titulo}» (videos/${d.slug}) queda aprobado, sin notas. ${sigue}` : `Todavía no tengo notas en el storyboard de «${d.titulo}» (videos/${d.slug}).`;
    return [`Notas de Juan al storyboard de «${d.titulo}» (videos/${d.slug}): ${cs.length}.`,
      'Guárdalas tal cual en storyboard/notas-juan.md, conviértelas en direccion.md con la skill direccion-edicion y actualiza las escenas que cambien en el panel (panel/storyboard.json y sus imágenes) antes de editar.', '',
      ...cs.map(e => `- Escena ${num(e)} (${reloj(e.t)}): ${N[e.id].trim()}`), gen ? `\nEn general: ${gen}` : '',
      ok ? `\nCon estas notas aplicadas doy el storyboard por listo: no hace falta que lo revise otra vez. ${sigue}` : '', `\nTambién están en videos/${d.slug}/panel/notas.json.`].join('\n');
  }

  let velo = null;
  const cierra = () => { if (velo) { velo.remove(); velo = null; } };
  const amplia = src => { cierra(); velo = h('div', { class: 'velo', onclick: cierra }, h('img', { class: 'grande', src })); document.body.append(velo); };
  const tecla = ev => { if (ev.key === 'Escape') cierra(); };
  addEventListener('keydown', tecla);

  const resumen = h('span', { class: 'estado' }), filas = [];
  const cuenta = () => { const n = conNota().length; resumen.textContent = `${escenas.length} escenas · ${n === 0 ? 'sin notas todavía' : n === 1 ? '1 nota' : n + ' notas'}`; };
  let soloNotas = false;
  const aplicaFiltro = () => { for (const f of filas) f.el.hidden = soloNotas && !(N[f.e.id] || '').trim(); for (const b of bloques) b.el.hidden = !b.filas.some(f => !f.el.hidden); };

  function fila(e) {
    const src = e.img ? media(`videos/${d.slug}/panel/${e.img}`) : null;
    const ta = crecer(h('textarea', { placeholder: 'Qué cambiarías en esta escena (opcional)' })); ta.value = N[e.id] || '';
    const el = h('article', { class: 'vidrio fila' + (ta.value.trim() ? ' con-nota' : '') },
      h('div', { class: 'cuadro', onclick: () => src && amplia(src) }, src ? h('img', { src, loading: 'lazy', alt: 'Cómo se verá la escena ' + num(e), onload: ev => ev.target.parentElement.classList.toggle('vertical', ev.target.naturalHeight > ev.target.naturalWidth) }) : h('div', { class: 'sin' }, 'Sin imagen todavía'),
        e.encuadre ? h('span', { class: 'chip' }, e.encuadre) : null),
      h('div', { class: 'txt' }, h('div', { class: 'meta' }, h('span', { class: 'num' }, num(e).padStart(2, '0')), h('span', { class: 'mono', style: 'color:var(--crema-3)' }, `${reloj(e.t)} · ${Math.round(e.d)} s`)),
        h('div', {}, h('div', { class: 'et' }, 'Lo que se dice'), h('div', { class: 'dice' }, '«' + e.dice + '»')),
        e.ve ? h('div', {}, h('div', { class: 'et' }, 'Lo que se ve'), h('div', { class: 've' }, e.ve)) : null),
      h('div', { class: 'nota' }, h('div', { class: 'et' }, 'Tu nota'), ta));
    ta.addEventListener('input', () => { N[e.id] = ta.value; el.classList.toggle('con-nota', !!ta.value.trim()); cuenta(); guardar(); });
    const f = { e, el }; filas.push(f); return f;
  }
  const ids = [...new Set(escenas.map(e => e.bloque))];
  const bloques = ids.map((b, k) => {
    const es = escenas.filter(e => e.bloque === b), fs = es.map(fila), fin = es[es.length - 1].t + es[es.length - 1].d;
    return { filas: fs, el: h('section', {}, h('div', { class: 'bloque-cab' }, h('h2', {}, 'Bloque ' + (k + 1)), h('span', { class: 'mono', style: 'color:var(--crema-3)' }, `${reloj(es[0].t)} a ${reloj(fin)} · ${es.length} escenas`)), fs.map(f => f.el)) };
  });
  const seg = h('div', { class: 'seg' }, [[false, 'Todas'], [true, 'Solo con nota']].map(([v, t]) => h('button', { type: 'button', class: v === soloNotas ? 'on' : '', onclick: ev => {
    soloNotas = v; for (const b of seg.children) b.classList.toggle('on', b === ev.currentTarget); aplicaFiltro();
  } }, t)));
  const general = crecer(h('textarea', { rows: 1, placeholder: 'Una nota para todo el video (opcional)', style: 'max-width:560px' })); general.value = notas.storyboard.general || '';
  general.addEventListener('input', () => { notas.storyboard.general = general.value; guardar(); });

  fin = cierre(ctx, d, 'storyboard', { prompt, manda, horizontal: true, cuenta: () => conNota().length + (general.value.trim() ? 1 : 0) });
  ctx.vista.append(h('div', { class: 'ancho' },
    h('div', { class: 'cab-vista' }, h('div', { style: 'flex:1;min-width:300px' }, h('span', { class: 'mono' }, 'Paso 2 de 4'), h('h1', {}, 'Storyboard'),
      guia('storyboard', 'Cómo se revisa', h('p', {}, 'Cada fila es una escena: a la izquierda cómo se verá, en el centro lo que dices y lo que pasa en pantalla, y a la derecha tu nota. Si una escena está bien, déjala en blanco.'), true),
      h('div', { style: 'margin-top:14px' }, general))),
    h('div', { class: 'filtros suelta', style: '--i:1' }, seg, resumen),
    h('div', { style: '--i:2' }, bloques.map(b => b.el)),
    h('div', { class: 'muelle' }, h('div', { class: 'vidrio' }, fin.el))));
  cuenta(); ctx.estado('');
  return () => { cierra(); removeEventListener('keydown', tecla); };
}
