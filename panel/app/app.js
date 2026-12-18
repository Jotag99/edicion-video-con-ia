// Armazón del panel: barra de arriba con los cuatro pasos, rutas y portada. Cada paso vive en su archivo.
import { $, h, api, icono, inclinar, boton, copiar, media } from './nucleo.js';
import { PASOS, ESTADO, plural } from './pasos.js';
import { vistaEstilos } from './estilos.js';
import { vistaRecortes } from './recortes.js';
import { vistaStoryboard } from './storyboard.js';
import { vistaRevision } from './revision.js';
import { vistaFinal } from './final.js';

const VISTA = { recortes: vistaRecortes, storyboard: vistaStoryboard, revision: vistaRevision, final: vistaFinal };
// Qué decir cuando un paso todavía no tiene nada: [título, explicación, lo que se le pide al agente]
const FALTA = {
  recortes: ['Todavía no hay recortes que revisar', 'Los prepara tu agente a partir de la grabación. Pídeselo así:', t => `Haz los recortes de «${t}» y déjamelos en el panel de video.`],
  storyboard: ['Todavía no hay storyboard', 'Viene después de dar los recortes por listos: tu agente dibuja cada escena y la deja aquí. Pídeselo así:', t => `Los recortes de «${t}» están listos. Prepara el storyboard y déjamelo en el panel de video.`],
  revision: ['Todavía no hay un video para refinar', 'Aparece aquí solo en cuanto tu agente tenga el primer video completo. Pídeselo así:', t => `El storyboard de «${t}» está listo. Edita el video y avísame cuando esté el completo en el panel.`],
  final: ['Este paso se abre cuando apruebes el video', 'Ve a Refinamiento y pulsa «Aprobar como video final». Aquí verás la entrega y la limpieza.', null],
};
const NUEVO = 'Hey, vamos a empezar un video nuevo. La grabación está en [carpeta o archivo]. Usa la skill edicion-largo y, cuando tengas los recortes, déjamelos en el panel de video.';
const REFS = 'Hey, vamos a armar las referencias de edición. Te paso estos videos: [enlaces]. Mídelos, guárdalos en referencias/ y añade a la librería de estilos lo que valga la pena.';
let cerrar = null, turno = 0;

// Una frase lista para copiar y pegarle al agente.
const pide = texto => h('div', { class: 'pide' }, h('p', {}, texto), boton('', 'Copiar', 'copiar', () => copiar(texto, 'Copiado. Pégaselo a tu agente.')));

function barra({ titulo, slug, paso, pasos }) {
  const b = $('#barra'); const estado = h('span', { class: 'estado' }); const acciones = h('div', { style: 'display:flex;gap:8px' });
  const marca = h('a', { class: 'marca', href: '#/', title: 'Inicio' }, h('img', { src: '/media/marca/logo-cream.png', alt: 'Jotagrowth' }));
  const miga = h('div', { class: 'miga' }, titulo && [h('a', { href: '#/' }, icono('atras'), 'Inicio'), h('b', { title: titulo }, titulo)]);
  let nav = null;
  const pinta = ps => {
    for (const a of nav.querySelectorAll('a')) {
      const p = ps.find(x => x.id === a.dataset.id), P = PASOS.find(x => x.id === p.id);
      a.className = (p.id === paso ? 'on ' : '') + p.estado; a.title = `Paso ${P.n} de 4 · ${ESTADO[p.estado]}`;
      a.firstChild.replaceChildren(p.estado === 'listo' ? icono('ok') : String(P.n));
    }
  };
  if (slug) {
    const pil = h('span', { class: 'pildora' });
    nav = h('nav', { class: 'pasos', 'aria-label': 'Pasos del video' }, pil, PASOS.flatMap((P, k) => [k ? h('span', { class: 'sep' }) : null, h('a', { href: `#/v/${slug}/${P.id}`, dataset: { id: P.id } }, h('i', {}), h('span', {}, P.nombre))]));
    pinta(pasos);
    new ResizeObserver(() => { const a = nav.querySelector('a.on'); if (a) { pil.style.width = a.offsetWidth + 'px'; pil.style.transform = `translateX(${a.offsetLeft - 4}px)`; } }).observe(nav);
  }
  b.replaceChildren(marca, miga, nav || h('div', { class: 'hueco' }), h('div', { class: 'fin' }, estado, acciones));
  return {
    estado: (texto, mal) => { estado.textContent = texto; estado.classList.toggle('mal', !!mal); },
    acciones: (...bs) => acciones.replaceChildren(...bs),
    refresca: () => { if (slug) api('/api/pasos?v=' + encodeURIComponent(slug)).then(e => pinta(e.pasos)).catch(() => {}); },
  };
}

// En qué va un video, dicho en una frase: [color del chip, dónde está, qué falta]
function resumen(v) {
  const p = v.pasos.find(x => x.id === v.va);
  if (!p) return ['verde', 'Terminado', 'Entregado y con la limpieza hecha.'];
  const P = PASOS.find(x => x.id === p.id), donde = `Paso ${P.n} de 4 · ${P.nombre}`;
  if (p.id === 'final') return ['azul', donde, 'Ya lo aprobaste. Falta la entrega y la limpieza.'];
  if (p.estado === 'ahora') return ['azul', donde, p.notas ? `Te toca. Llevas ${plural(p.notas, 'nota', 'notas')}: cópiale el prompt a tu agente o dalo por listo.` : 'Te toca revisarlo.'];
  return ['', donde, 'Tu agente lo está preparando. Aparecerá aquí cuando esté.'];
}

async function portada(vista) {
  barra({});
  const d = await api('/api/inicio'), E = d.estilos, sinOpinar = E.total - E.opinados;
  const hayRefs = E.total > 0 || d.referencias.length > 0;
  const libreria = E.total ? inclinar(h('a', { class: 'vidrio tarjeta ref-lib', href: '#/estilos' },
    h('div', { class: 'minis' }, E.muestras.map(m => h('video', { src: media(m.clip) + '#t=1.5', muted: true, playsinline: true, preload: 'metadata', title: m.titulo }))),
    h('div', { class: 'ref-txt' }, h('div', { class: 'n' }, String(E.total)), h('div', {}, h('h3', {}, 'Librería de estilos'),
      h('p', {}, E.opinados ? `Te gustan ${E.gustan}, descartaste ${E.no} y te faltan ${sinOpinar} por opinar.` : 'Todas las formas de editar que ya existen, cada una con su clip. Todavía no has opinado de ninguna.'))),
    h('div', { class: 'avance' }, h('i', { style: `width:${E.total ? Math.round(E.opinados / E.total * 100) : 0}%` })),
    h('span', { class: 'btn ' + (E.opinados ? '' : 'primario') }, h('span', {}, E.opinados ? 'Seguir opinando' : 'Empezar: me gusta o no me gusta'), icono('flecha'))), 2.5) : null;
  const creadores = d.referencias.length ? h('div', { class: 'vidrio tarjeta ref-cre' },
    h('h3', {}, 'Creadores de referencia', h('span', { class: 'chip' }, String(d.referencias.length))),
    h('ul', {}, d.referencias.map(r => h('li', { title: r.para }, h('b', {}, r.quien), h('span', {}, r.para)))),
    h('small', {}, 'De cada uno se toma la forma de editar, nunca el contenido. Para sumar otro, pásale el enlace a tu agente.')) : null;

  const fila = v => {
    const [color, donde, falta] = resumen(v), p = v.pasos.find(x => x.id === v.va);
    const destino = p && p.hay ? p.id : [...v.pasos].reverse().find(x => x.hay).id, teToca = p && p.estado === 'ahora';
    return inclinar(h('a', { class: 'vidrio video-fila', href: `#/v/${v.slug}/${destino}` },
      h('div', { class: 'vf-info' }, h('span', { class: 'mono' }, v.fecha), h('h3', {}, v.titulo),
        h('div', { class: 'vf-estado' }, h('span', { class: 'chip ' + color }, donde), h('span', {}, falta))),
      h('ol', { class: 'ruta' }, v.pasos.map(x => { const P = PASOS.find(y => y.id === x.id);
        return h('li', { class: x.estado, title: ESTADO[x.estado] }, h('i', {}, x.estado === 'listo' ? icono('ok') : String(P.n)), h('span', {}, P.nombre)); })),
      h('span', { class: 'btn grande ' + (teToca ? 'primario' : '') }, h('span', {}, teToca ? 'Continuar' : 'Abrir'), icono('flecha'))), 1.6);
  };

  vista.append(h('div', { class: 'ancho' },
    h('section', { class: 'portada' },
      h('div', { class: 'sobre' }, 'Jotagrowth · Content Machine'),
      h('h1', {}, h('em', {}, 'De la grabación al video,'), 'Panel de video'),
      h('p', {}, 'Aquí revisas cada video paso a paso. Tú miras y anotas; tu agente edita.')),
    h('ol', { class: 'como', style: '--i:1' },
      h('li', {}, h('i', {}, '1'), h('div', {}, h('b', {}, 'Revisas'), 'Cada video pasa por cuatro pasos: recortes, storyboard, refinamiento y video final.')),
      h('li', {}, h('i', {}, '2'), h('div', {}, h('b', {}, 'Anotas'), 'Cortas, recuperas o escribes una nota justo donde algo no te convence.')),
      h('li', {}, h('i', {}, '3'), h('div', {}, h('b', {}, 'Copias un solo prompt'), 'Todas tus notas se juntan solas en un prompt, con sus tiempos. Se lo pegas a tu agente y él las aplica.'))),
    h('h2', { class: 'sec', style: '--i:2' }, 'Tus referencias', h('small', {}, 'se preparan una vez y se van ampliando')),
    hayRefs ? h('div', { class: 'refs-dos', style: '--i:3' }, libreria, creadores)
      : h('div', { class: 'vidrio empieza', style: '--i:3' }, h('h3', {}, 'Todavía no hay referencias'), h('p', {}, 'Comienza pidiéndoselo a Claude, o al agente que uses:'), pide(REFS)),
    h('h2', { class: 'sec', style: '--i:4' }, 'Tus videos', d.videos.length ? h('small', {}, plural(d.videos.length, 'video', 'videos')) : null),
    d.videos.length ? h('div', { class: 'videos', style: '--i:5' }, d.videos.map(fila)) : null,
    h('div', { class: 'vidrio empieza' + (d.videos.length ? ' chico' : ''), style: '--i:6' },
      h('h3', {}, d.videos.length ? 'Empezar otro video' : 'Todavía no hay videos'),
      h('p', {}, 'Comienza pidiéndoselo a Claude, o al agente que uses. Cuando tenga los recortes, el video aparece aquí.'), pide(NUEVO))));
}

async function video(vista, slug, paso) {
  const d = await api('/api/video?v=' + encodeURIComponent(slug));
  const hay = { recortes: !!d.recortes, storyboard: !!(d.storyboard && d.storyboard.escenas.length), revision: !!d.revision, final: !!d.final };
  const ctx = barra({ titulo: d.titulo, slug, paso, pasos: d.pasos });
  if (!hay[paso]) {
    const [t, p, frase] = FALTA[paso], P = PASOS.find(x => x.id === paso);
    vista.append(h('div', { class: 'vidrio empieza solo' }, h('span', { class: 'mono' }, `Paso ${P.n} de 4 · ${P.nombre}`), h('h3', {}, t), h('p', {}, p),
      frase ? pide(frase(d.titulo)) : h('a', { class: 'btn grande primario', href: `#/v/${slug}/revision` }, h('span', {}, 'Ir a Refinamiento'), icono('flecha'))));
    return null;
  }
  return VISTA[paso]({ ...ctx, vista }, d);
}

async function ruta() {
  const yo = ++turno;
  if (cerrar) { try { cerrar(); } catch (e) { console.error(e); } cerrar = null; }
  document.body.classList.remove('fijo', 'cine'); scrollTo(0, 0);
  const vista = h('div', { class: 'vista' }); $('#vista').replaceChildren(vista);
  const [a, slug, paso] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  try {
    let fin = null;
    if (a === 'estilos') fin = await vistaEstilos({ ...barra({ titulo: 'Librería de estilos' }), vista });
    else if (a === 'v' && slug) fin = await video(vista, slug, VISTA[paso] ? paso : 'recortes');
    else await portada(vista);
    if (yo === turno) { cerrar = fin; scrollTo(0, 0); } else if (fin) fin();
  } catch (e) {
    console.error(e);
    vista.replaceChildren(h('div', { class: 'vacio-caja' }, h('b', {}, 'No pude abrir esto'), e.message));
  }
}
history.scrollRestoration = 'manual';
addEventListener('hashchange', ruta);
ruta();
