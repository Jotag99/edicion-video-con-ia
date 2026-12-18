// Paso 3 · Video final: el render completo, notas con su minuto y referencias adjuntas.
import { h, api, media, icono, boton, reloj, aviso, guardador, enCampo, crecer, corto, aVer, guia, cine, Reproductor, mandos, lineaTiempo } from './nucleo.js';
import { cierre, aprobado, promptEntrega } from './pasos.js';

export async function vistaRevision(ctx, d) {
  const V = d.revision, notas = d.notas; notas.revision = notas.revision || {}; notas.revision.notas = notas.revision.notas || []; notas.aprobado = notas.aprobado || {};
  const todas = notas.revision.notas, mias = () => todas.filter(n => n.version === V.version).sort((a, b) => a.t - b.t);
  document.body.classList.add('fijo');
  const src = media(V.video);
  const dur = await new Promise((ok, mal) => { const v = h('video', { preload: 'metadata', src }); v.onloadedmetadata = () => ok(v.duration); v.onerror = () => mal(new Error('No pude abrir ' + V.video)); });
  const rep = new Reproductor([{ src, dur }]);
  const P = V.palabras, manda = () => api('/api/notas?v=' + encodeURIComponent(d.slug), { notas, prompts: { revision: prompt() } });
  const guarda = guardador(manda, ctx.estado); let fin = null;
  const guardar = () => { if (fin) fin.actualiza(); guarda(); };
  const frase = t => P.filter(w => w.t >= t - 2.5 && w.t <= t + 3).map(w => w.x).join(' ');

  function prompt() {
    const ns = mias(), gen = (notas.revision.general || '').trim(), ok = aprobado(d, 'revision');
    if (ok && !ns.length && !gen) return promptEntrega(d);
    if (!ns.length && !gen) return `Vi «${d.titulo}», versión ${V.version}, y todavía no tengo notas.`;
    return [`Correcciones de Juan a «${d.titulo}», versión ${V.version} (${V.video}).`,
      `Aplícalas con la skill edicion-largo (paso 8) y entrégame la versión ${V.version + 1} con la tabla de qué cambió y en qué minuto queda. Los tiempos son de este video. Abre cada referencia antes de tocar nada.`, '',
      ...ns.map((n, k) => `${k + 1}. [${reloj(n.t, true)}] ${n.texto.trim() || '(sin texto: mira la referencia)'}` + (frase(n.t) ? `\n   Ahí se dice: «${corto(frase(n.t), 24)}»` : '') + ((n.refs || []).length ? '\n   Referencias: ' + n.refs.join(', ') : '')),
      gen ? `\nEn general: ${gen}` : '', ok ? '\nCon estas correcciones aplicadas lo doy por video final: después haz la entrega y enséñame la limpieza.' : '',
      `\nTambién están en videos/${d.slug}/panel/notas.json.`].join('\n');
  }

  // ---------- línea de tiempo: bloques, escenas y notas ----------
  function pinta(c, W, H) {
    const tot = rep.total; c.font = '10px JetBrains Mono, monospace'; c.textBaseline = 'top';
    const bl = V.bloques.length ? V.bloques : [{ id: '', t: 0, d: tot }];
    bl.forEach((b, k) => { const x = b.t / tot * W, w = b.d / tot * W; c.fillStyle = k % 2 ? 'rgba(235,230,211,.1)' : 'rgba(235,230,211,.055)'; c.fillRect(x, 14, w - 1, H - 14); c.fillStyle = 'rgba(235,230,211,.55)'; if (b.id) c.fillText('BLOQUE ' + (k + 1), x + 5, 1); });
    c.fillStyle = 'rgba(235,230,211,.22)'; for (const e of Object.values(V.escenas)) c.fillRect(e.t / tot * W, H - 12, 1, 12);
    for (const n of mias()) { const x = n.t / tot * W; c.fillStyle = '#4d8fff'; c.fillRect(x - 1, 14, 2, H - 14); c.beginPath(); c.arc(x, 20, 5, 0, 7); c.fill(); }
  }
  const lt = lineaTiempo(rep, pinta, 64);

  // ---------- notas ----------
  const lista = h('div', { class: 'lista' }), cuenta = h('h2', {});
  async function adjunta(n, archivos) {
    for (const f of archivos) {
      try { const r = await api(`/api/ref?v=${encodeURIComponent(d.slug)}&nombre=${encodeURIComponent(f.name || 'pegado.png')}`, f, f.type || 'application/octet-stream'); (n.refs = n.refs || []).push(r.ruta); }
      catch (e) { aviso('No pude adjuntar ' + (f.name || 'el archivo') + ': ' + e.message); }
    }
    pintaLista(n.id); guardar();
  }
  function tarjeta(n, enfoca) {
    const ta = crecer(h('textarea', { rows: 2, placeholder: 'Qué cambiarías aquí. Puedes pegar una captura.' })); ta.value = n.texto;
    ta.addEventListener('input', () => { n.texto = ta.value; guardar(); });
    ta.addEventListener('paste', ev => { const fs = [...ev.clipboardData.files]; if (fs.length) { ev.preventDefault(); adjunta(n, fs); } });
    const entrada = h('input', { type: 'file', accept: 'image/*,.pdf,video/mp4,video/quicktime', multiple: true, hidden: true, onchange: () => adjunta(n, [...entrada.files]) });
    const el = h('div', { class: 'cambio' }, h('div', { class: 'arriba' }, h('span', { class: 'chip azul' }, reloj(n.t, true)),
      h('button', { class: 't', type: 'button', onclick: () => rep.ir(Math.max(0, n.t - 1.5), true) }, 'ver este momento'), h('div', { class: 'hueco' }),
      boton('solo', '', 'x', () => { todas.splice(todas.indexOf(n), 1); pintaLista(); lt.dibuja(); guardar(); }, 'Borrar esta nota')),
      frase(n.t) ? h('q', {}, corto(frase(n.t), 18)) : null, ta,
      h('div', { class: 'refs' }, (n.refs || []).map(r => {
        const img = /\.(png|jpe?g|webp|gif)$/i.test(r);
        return h('div', { class: 'ref' + (img ? '' : ' doc'), title: r, onclick: () => img && amplia(media(r)) }, img ? h('img', { src: media(r) }) : r.split('.').pop().toUpperCase(),
          h('button', { type: 'button', title: 'Quitar', onclick: ev => { ev.stopPropagation(); n.refs.splice(n.refs.indexOf(r), 1); pintaLista(); guardar(); } }, icono('x')));
      }), boton('fino', 'Referencia', 'clip', () => entrada.click(), 'Adjuntar una imagen, un PDF o un video de referencia'), entrada));
    el.addEventListener('dragover', ev => { ev.preventDefault(); el.classList.add('suelta'); });
    el.addEventListener('dragleave', () => el.classList.remove('suelta'));
    el.addEventListener('drop', ev => { ev.preventDefault(); el.classList.remove('suelta'); adjunta(n, [...ev.dataTransfer.files]); });
    if (enfoca) requestAnimationFrame(() => { el.scrollIntoView({ block: 'nearest' }); ta.focus(); });
    return el;
  }
  function pintaLista(enfocaId) {
    const ns = mias(), viejas = todas.length - ns.length;
    cuenta.textContent = ns.length === 1 ? '1 nota' : ns.length + ' notas';
    lista.replaceChildren(...(ns.length ? ns.map(n => tarjeta(n, n.id === enfocaId)) : [guia('revision', 'Así se revisa', [
      h('p', {}, 'Mira el video y, cuando algo no te guste, pulsa ', h('b', {}, 'Nota aquí'), ' (o la tecla ', h('kbd', {}, 'N'), '): se pausa y la nota queda con su minuto.'),
      h('p', {}, 'A cada nota le puedes adjuntar una referencia: una captura pegada, una imagen arrastrada o un archivo.'),
      h('p', {}, h('kbd', {}, 'espacio'), ' reproducir · ', h('kbd', {}, '←'), ' ', h('kbd', {}, '→'), ' 3 segundos')])]),
      viejas ? h('div', { class: 'guia', style: 'color:var(--crema-3);font-size:12.5px' }, `${viejas} ${viejas === 1 ? 'nota' : 'notas'} de versiones anteriores siguen guardadas en notas.json.`) : '');
  }
  function nueva() {
    rep.pausa(); cine(false); const n = { id: Date.now().toString(36), t: +rep.t.toFixed(2), version: V.version, texto: '', refs: [] };
    todas.push(n); pintaLista(n.id); lt.dibuja(); guardar();
  }
  let velo = null;
  const cierra = () => { if (velo) { velo.remove(); velo = null; } };
  const amplia = s => { cierra(); velo = h('div', { class: 'velo', onclick: cierra }, h('img', { class: 'grande', src: s })); document.body.append(velo); };

  const general = crecer(h('textarea', { rows: 1, placeholder: 'Una nota para todo el video (opcional)' })); general.value = notas.revision.general || '';
  general.addEventListener('input', () => { notas.revision.general = general.value; guardar(); });
  const lateral = h('aside', { class: 'vidrio lateral' }, h('div', { class: 'cab' }, cuenta, h('div', { class: 'hueco' }), boton('azul fino', 'Nota aquí', 'mas', nueva, 'Deja una nota en este momento (N)')), lista,
    h('div', { class: 'pie' }, general));
  fin = cierre(ctx, d, 'revision', { prompt, manda, cuenta: () => mias().length + (general.value.trim() ? 1 : 0) });
  lateral.lastChild.append(fin.el);

  // ---------- palabras ----------
  const cuerpo = h('div', { class: 'cuerpo' }); let ahora = null, ruedaEn = 0;
  const es = Object.entries(V.escenas).sort((a, b) => a[1].t - b[1].t); let k = 0;
  const parrafos = (es.length ? es : [['', { t: 0, d: dur }]]).map(([id, e]) => {
    const p = h('p', {}); const fin = e.t + e.d - 0.05;
    while (k < P.length && P[k].t < fin) { const s = h('span', { class: 'w', dataset: { k } }, P[k].x); P[k].el = s; p.append(s, ' '); k++; }
    return h('div', { class: 'tramo' }, h('div', { class: 'margen' }, h('button', { class: 't', type: 'button', onclick: () => rep.ir(e.t, rep.suena) }, reloj(e.t)),
      id ? h('span', { class: 'mono', style: 'color:var(--crema-4);font-size:10.5px' }, 'escena ' + id.replace(/^s0*/, '')) : null), p);
  });
  cuerpo.append(...parrafos);
  cuerpo.addEventListener('click', ev => { const e = ev.target.closest('.w[data-k]'); if (e) rep.ir(P[+e.dataset.k].t, rep.suena); });
  cuerpo.addEventListener('wheel', () => { ruedaEn = Date.now(); }, { passive: true });
  rep.escucha((T, suena) => {
    if (!P.length) return;
    let a = 0, b = P.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (P[m].t <= T) a = m; else b = m - 1; }
    const w = T >= P[a].t - 0.05 && T <= P[a].e + 0.3 ? P[a] : null;
    if (w === ahora) return;
    if (ahora && ahora.el) ahora.el.classList.remove('ya'); ahora = w;
    if (w && w.el) { w.el.classList.add('ya');
      if (suena && Date.now() - ruedaEn > 3500) { const r = w.el.getBoundingClientRect(), c = cuerpo.getBoundingClientRect(); if (r.top < c.top + 30 || r.bottom > c.bottom - 50) aVer(w.el, cuerpo); } }
  });

  const tecla = ev => {
    if (ev.key === 'Escape') return cierra();
    if (enCampo(ev) || ev.metaKey || ev.ctrlKey) return;
    if (ev.key === ' ') rep.alternar(); else if (ev.key === 'ArrowLeft') rep.ir(rep.t - 3); else if (ev.key === 'ArrowRight') rep.ir(rep.t + 3);
    else if (ev.key === 'n' || ev.key === 'N') nueva(); else return;
    ev.preventDefault();
  };
  addEventListener('keydown', tecla);

  ctx.vista.append(h('div', { class: 'taller' },
    h('section', { class: 'vidrio escenario' }, rep.el, mandos(rep, [h('span', { class: 'chip' }, 'versión ' + V.version), boton('azul', 'Nota aquí', 'mas', nueva, 'Deja una nota en este momento (N)')])),
    lateral,
    h('section', { class: 'vidrio franja' }, h('div', { class: 'arriba' }, h('span', { class: 'dato' }, h('b', {}, reloj(dur)), 'de video'), h('span', { class: 'dato' }, h('b', {}, String(V.bloques.length)), 'bloques'),
      h('div', { class: 'hueco' }), h('div', { class: 'leyenda' }, h('span', {}, h('i', { style: 'background:#4d8fff;border-radius:50%' }), 'tus notas')), lt.zoom), lt.el),
    h('section', { class: 'vidrio letras' }, h('div', { class: 'cab' }, h('h2', {}, 'Lo que se dice'), h('span', { class: 'estado' }, 'Clic en una palabra para ir a ese momento.')), cuerpo)));
  pintaLista(); ctx.estado('');
  return () => { rep.cerrar(); cierra(); removeEventListener('keydown', tecla); document.body.classList.remove('fijo'); };
}
