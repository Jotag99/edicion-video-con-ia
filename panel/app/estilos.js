// Paso 0 · Librería de estilos: cada forma de editar con su clip, me gusta / no me gusta y una nota.
import { h, api, media, icono, boton, inclinar, copiar, guardador, enCampo, crecer } from './nucleo.js';

export async function vistaEstilos(ctx) {
  const { libreria, opiniones: op } = await api('/api/estilos');
  const estilos = libreria.estilos, T = {};   // T[id] = lo que hay que repintar de su tarjeta
  const de = id => op[id] || (op[id] = { gusta: null, nota: '' });
  // Solo se guarda lo que tiene voto o nota.
  const guardar = guardador(() => api('/api/estilos', { opiniones: Object.fromEntries(Object.entries(op).filter(([, o]) => o.gusta != null || o.nota.trim())), prompt: prompt() }), ctx.estado);
  let filtro = 'todos', velo = null;

  function prompt() {
    const fila = e => `- ${e.id} · ${e.titulo}` + (de(e.id).nota.trim() ? ` — ${de(e.id).nota.trim()}` : '');
    const si = estilos.filter(e => de(e.id).gusta === true), no = estilos.filter(e => de(e.id).gusta === false);
    const nota = estilos.filter(e => de(e.id).gusta == null && de(e.id).nota.trim());
    if (!si.length && !no.length && !nota.length) return 'Todavía no he opinado sobre la librería de estilos.';
    return ['Opiniones de Juan sobre la librería de estilos (guardadas en estilos/opiniones.json).',
      'Aplícalas como dice panel/LEEME.md («La librería de estilos»): lo que le gusta queda aprobado en estilos/libreria.json y en biblioteca/index.json; lo que no le gusta se mueve a _descartado/<fecha>/ y no se vuelve a proponer; cada una se anota en aprendizajes.md con su frase. Las notas mandan sobre el voto.',
      si.length ? `\nME GUSTA (${si.length})\n` + si.map(fila).join('\n') : '', no.length ? `\nNO ME GUSTA (${no.length})\n` + no.map(fila).join('\n') : '',
      nota.length ? `\nSOLO NOTA (${nota.length})\n` + nota.map(fila).join('\n') : ''].filter(Boolean).join('\n');
  }

  function vota(e, valor) {
    const o = de(e.id); o.gusta = o.gusta === valor ? null : valor; o.fecha = new Date().toISOString().slice(0, 10);
    pinta(e); cuenta(); guardar();
  }
  function pinta(e) {
    const o = de(e.id), t = T[e.id];
    t.el.classList.toggle('gusta', o.gusta === true); t.el.classList.toggle('nogusta', o.gusta === false);
    t.si.classList.toggle('on', o.gusta === true); t.no.classList.toggle('on', o.gusta === false);
    if (t.nota.value !== o.nota && document.activeElement !== t.nota) t.nota.value = o.nota;
    t.el.hidden = !pasa(e);
  }
  const pasa = e => filtro === 'todos' || (filtro === 'falta' && de(e.id).gusta == null) || (filtro === 'si' && de(e.id).gusta === true) || (filtro === 'no' && de(e.id).gusta === false);
  const resumen = h('span', { class: 'estado' });
  function cuenta() {
    const si = estilos.filter(e => de(e.id).gusta === true).length, no = estilos.filter(e => de(e.id).gusta === false).length;
    resumen.textContent = `Me gusta: ${si} · No me gusta: ${no} · Sin opinar: ${estilos.length - si - no}`;
    for (const s of secciones) s.el.hidden = !estilos.some(e => e.seccion === s.id && pasa(e));
  }
  const botonesVoto = e => {
    const si = boton('si', 'Me gusta', 'si', () => vota(e, true)), no = boton('no', 'No me gusta', 'no', () => vota(e, false));
    return [h('div', { class: 'votos' }, si, no), si, no];
  };
  const campoNota = e => {
    const ta = h('textarea', { rows: 1, placeholder: 'Nota (opcional): qué cambiarías, dónde lo usarías…' }); ta.value = de(e.id).nota;
    ta.addEventListener('input', () => { de(e.id).nota = ta.value; if (T[e.id].nota !== ta) T[e.id].nota.value = ta.value; guardar(); });
    return crecer(ta);
  };

  // Los clips se cargan cuando la tarjeta se acerca a la pantalla y se reproducen al pasar el puntero.
  const ojo = new IntersectionObserver(es => { for (const x of es) if (x.isIntersecting) { x.target.src = x.target.dataset.src; ojo.unobserve(x.target); } }, { rootMargin: '300px' });
  function tarjeta(e) {
    const v = h('video', { muted: true, loop: true, playsinline: true, preload: 'metadata', dataset: { src: media(e.clip) + '#t=1.5' } }); v.muted = true; ojo.observe(v);
    const [votos, si, no] = botonesVoto(e), nota = campoNota(e);
    const el = inclinar(h('article', { class: 'vidrio estilo' },
      h('div', { class: 'clip', onclick: () => abre(e), onpointerenter: () => v.play().catch(() => {}), onpointerleave: () => v.pause() }, v,
        e.estado ? h('span', { class: 'chip ' + (e.estado === 'descartado' ? 'rojo' : 'azul') }, e.estado) : null),
      h('div', { class: 'cuerpo' },
        h('div', { class: 'tit' }, h('span', { class: 'cod' }, e.id), h('h3', {}, e.titulo)),
        h('div', { class: 'desc', title: e.descripcion }, e.descripcion),
        e.origen ? h('div', { class: 'origen' }, e.origen + (e.usado === false ? ' · sin usar todavía' : '')) : null,
        votos, nota)), 3);
    T[e.id] = { el, si, no, nota };
    return el;
  }

  // Revisión uno a uno: el clip en grande y las flechas para votar.
  function abre(e) {
    cierra();
    const lista = estilos.filter(pasa); let k = Math.max(0, lista.indexOf(e)); let marca = () => {};
    const caja = h('div', { class: 'vidrio foco', onclick: ev => ev.stopPropagation() });
    velo = h('div', { class: 'velo', onclick: cierra }, caja);
    function muestra() {
      const x = lista[k], o = de(x.id);
      const v = h('video', { src: media(x.clip), controls: true, loop: true, autoplay: true, playsinline: true });
      const [votos, si, no] = botonesVoto(x);
      marca = () => { si.classList.toggle('on', o.gusta === true); no.classList.toggle('on', o.gusta === false); };
      marca(); for (const b of [si, no]) b.addEventListener('click', () => { marca(); sigueSiVoto(); });
      caja.replaceChildren(h('div', { class: 'clip' }, v),
        h('div', { class: 'cuerpo' }, h('div', { class: 'cod' }, x.id), h('h3', {}, x.titulo), h('div', { class: 'desc' }, x.descripcion),
          x.origen ? h('div', { class: 'origen mono', style: 'color:var(--crema-3)' }, x.origen) : null, votos, campoNota(x),
          h('div', { class: 'teclas' }, h('span', {}, h('kbd', {}, '→'), ' me gusta'), h('span', {}, h('kbd', {}, '←'), ' no me gusta'), h('span', {}, h('kbd', {}, '↓'), ' siguiente'), h('span', {}, h('kbd', {}, '↑'), ' anterior')),
          h('div', { class: 'nav2' }, h('span', { class: 'mono', style: 'color:var(--crema-3)' }, `${k + 1} de ${lista.length}`), h('div', { class: 'hueco' }),
            boton('fino', 'Anterior', 'atras', () => mueve(-1)), boton('fino', 'Siguiente', 'flecha', () => mueve(1)), boton('solo', '', 'x', cierra, 'Cerrar (Esc)'))));
    }
    function sigueSiVoto() { if (de(lista[k].id).gusta != null) setTimeout(() => velo && mueve(1), 420); }
    function mueve(n) { if (k + n < 0) return; if (k + n >= lista.length) return cierra(); k += n; muestra(); }
    velo.tecla = ev => {
      if (ev.key === 'Escape') return cierra();
      if (enCampo(ev)) return;
      const x = lista[k];
      if (ev.key === 'ArrowRight') { if (de(x.id).gusta !== true) vota(x, true); marca(); sigueSiVoto(); }
      else if (ev.key === 'ArrowLeft') { if (de(x.id).gusta !== false) vota(x, false); marca(); sigueSiVoto(); }
      else if (ev.key === 'ArrowDown') mueve(1); else if (ev.key === 'ArrowUp') mueve(-1); else return;
      ev.preventDefault();
    };
    addEventListener('keydown', velo.tecla); document.body.append(velo); muestra();
  }
  function cierra() { if (!velo) return; removeEventListener('keydown', velo.tecla); velo.remove(); velo = null; for (const e of estilos) pinta(e); cuenta(); }

  const secciones = libreria.secciones.filter(s => estilos.some(e => e.seccion === s.id)).map(s => ({ ...s, el: h('section', { id: 'sec-' + s.id, style: 'scroll-margin-top:130px' },
    h('h2', { class: 'sec' }, s.titulo + (s.nota ? ' · ' + s.nota : '')), h('div', { class: 'rejilla' }, estilos.filter(e => e.seccion === s.id).map(tarjeta))) }));
  const seg = h('div', { class: 'seg' }, [['todos', 'Todos'], ['falta', 'Sin opinar'], ['si', 'Me gustan'], ['no', 'No me gustan']].map(([id, t]) => h('button', { type: 'button', class: id === filtro ? 'on' : '', onclick: ev => {
    filtro = id; for (const b of seg.children) b.classList.toggle('on', b === ev.currentTarget); for (const e of estilos) pinta(e); cuenta();
  } }, t)));
  const nav = h('nav', { class: 'nav' }, secciones.map(s => h('a', { href: '#sec-' + s.id, onclick: ev => { ev.preventDefault(); s.el.scrollIntoView({ behavior: 'smooth' }); } }, s.titulo)));
  const corre = lado => () => nav.scrollBy({ left: lado * nav.clientWidth * .7, behavior: 'smooth' });
  const bIzq = boton('solo', '', 'izq', corre(-1), 'Secciones anteriores'), bDer = boton('solo', '', 'der', corre(1), 'Más secciones');
  const flechas = () => { bIzq.hidden = nav.scrollLeft < 4; bDer.hidden = nav.scrollLeft + nav.clientWidth > nav.scrollWidth - 4; };
  nav.addEventListener('scroll', flechas); new ResizeObserver(flechas).observe(nav);
  ctx.acciones(boton('primario', 'Copiar prompt', 'copiar', () => copiar(prompt())));
  ctx.vista.append(h('div', { class: 'ancho' },
    h('div', { class: 'cab-vista' }, h('div', {}, h('div', { class: 'mono', style: 'color:var(--crema-3);text-transform:uppercase;letter-spacing:.14em' }, 'Paso 0 · se hace una vez y se va ampliando'),
      h('h1', { style: 'margin-top:12px' }, 'Librería de estilos'),
      h('p', {}, 'Cada forma de editar, pieza y transición que existe, con su clip. Pasa el puntero para verla moverse. Marca lo que te gusta y lo que no; cuando un video cree algo nuevo, aparecerá aquí para que lo apruebes.')),
      h('div', { class: 'hueco' }), boton('azul', 'Revisar uno a uno', 'play', () => abre(estilos.filter(pasa).find(e => de(e.id).gusta == null) || estilos.filter(pasa)[0]))),
    h('div', { class: 'filtros', style: '--i:1' }, seg, resumen, h('div', { class: 'nav-caja' }, bIzq, nav, bDer)),
    h('div', { style: '--i:2' }, secciones.map(s => s.el))));
  for (const e of estilos) pinta(e); cuenta();
  return () => { cierra(); ojo.disconnect(); };
}
