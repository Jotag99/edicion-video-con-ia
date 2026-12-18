// Lo que comparten todas las vistas del panel: crear elementos, hablar con el servidor, copiar, reproductor y línea de tiempo.

export const $ = (s, r = document) => r.querySelector(s);

export function h(tag, attrs, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(e.dataset, v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const x of hijos.flat()) if (x != null && x !== false) e.append(x);
  return e;
}

export function reloj(t, decimas = false) {   // decimas: true = una cifra, 2 = centésimas (para ir al cuadro)
  const n = decimas === true ? 1 : +decimas || 0, f = 10 ** n;
  t = n ? Math.round(Math.max(0, t) * f) / f : Math.max(0, t); const m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + (n ? s.toFixed(n).padStart(n + 3, '0') : String(Math.floor(s)).padStart(2, '0'));
}

export const media = ruta => '/media/' + ruta.split('/').map(encodeURIComponent).join('/');

export async function api(ruta, cuerpo, tipo) {
  const r = await fetch(ruta, cuerpo === undefined ? {} : {
    method: 'POST', headers: { 'X-Panel': '1', 'Content-Type': tipo || 'application/json' },
    body: tipo ? cuerpo : JSON.stringify(cuerpo),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || 'No se pudo');
  return d;
}

let tToast = 0;
export function aviso(texto) {
  const t = $('#toast'); t.textContent = texto; t.classList.add('ver');
  clearTimeout(tToast); tToast = setTimeout(() => t.classList.remove('ver'), 2600);
}

export async function copiar(texto, dicho = 'Prompt copiado. Pégalo en tu agente.') {
  try { await navigator.clipboard.writeText(texto); }
  catch (e) {
    const ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = texto; document.body.append(ta); ta.select();
    document.execCommand('copy'); ta.remove();
  }
  aviso(dicho);
}

// Iconos de trazo (Lucide, licencia ISC), en el color del texto.
const TRAZOS = {
  play: '<path d="M6 4l14 8-14 8z" fill="currentColor" stroke="none"/>',
  pausa: '<path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor" stroke="none"/>',
  tijera: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/>',
  volver: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
  nota: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  copiar: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  clip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  si: '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>',
  no: '<path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/>',
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  atras: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  oir: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  ok: '<path d="M20 6 9 17l-5-5"/>',
  letra: '<path d="m6 16 6-12 6 12"/><path d="M8 12h8"/><path d="m16 20 2 2 4-4"/>',
  ojo: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  izq: '<path d="m15 18-6-6 6-6"/>', der: '<path d="m9 18 6-6-6-6"/>',
  mudo: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>', menos: '<path d="M5 12h14"/>',
  alerta: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4M12 17h.01"/>',
  agranda: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>', encoge: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
};
export const icono = n => h('span', { class: 'ico', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${TRAZOS[n]}</svg>` });

export function boton(clase, texto, ic, alClic, titulo) {
  return h('button', { class: 'btn ' + clase, type: 'button', onclick: alClic, title: titulo, 'aria-label': texto ? null : titulo }, ic && icono(ic), texto && h('span', {}, texto));
}

// Inclinación 3D suave que sigue al puntero, con un reflejo que se mueve por el vidrio.
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function inclinar(el, fuerza = 5) {
  if (quieto) return el;
  el.classList.add('tilt');
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', ((x - .5) * fuerza).toFixed(2) + 'deg'); el.style.setProperty('--rx', ((.5 - y) * fuerza).toFixed(2) + 'deg');
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
  });
  el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
  return el;
}

export const enCampo = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;

// La ayuda de cada paso: se pliega con un clic y se queda como la dejaste. `baja`: en una ventana baja empieza plegada.
export function guia(clave, titulo, hijos, baja = false) {
  const k = 'panel.guia.' + clave, v = localStorage.getItem(k);
  const d = h('details', { class: 'guia', open: v ? v === '1' : !(baja && innerHeight <= 820) }, h('summary', { onclick: () => localStorage.setItem(k, d.open ? '0' : '1') }, titulo), hijos);
  return d;
}

// Video agrandado: el reproductor a todo el ancho de la ventana y lo demás debajo.
let alCine = null;
export function cine(si) { document.body.classList.toggle('cine', si); if (alCine) alCine(); scrollTo(0, 0); }

export function crecer(ta) {   // un textarea que crece con lo que se escribe
  const f = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 2 + 'px'; };
  ta.addEventListener('input', f); requestAnimationFrame(f); return ta;
}

// ---------- Reproductor: una o varias partes en un solo eje de tiempo ----------
export class Reproductor {
  constructor(partes) {   // [{src, dur}]
    let ini = 0;
    this.partes = partes.map(p => { const o = { ...p, ini }; ini += p.dur; return o; });
    this.total = ini; this.act = 0; this.filtro = null; this.exento = null; this.hasta = null; this.vel = 1; this.oyentes = []; this.ultimo = -1;
    this.videos = this.partes.map((p, k) => {
      const v = h('video', { src: p.src, preload: k ? 'metadata' : 'auto', playsinline: true, class: k ? '' : 'activo' });
      v.addEventListener('ended', () => { if (k === this.act) { if (k + 1 < this.partes.length) this.ir(this.partes[k + 1].ini, true); else this.avisa(); } });
      v.addEventListener('play', () => this.avisa()); v.addEventListener('pause', () => this.avisa());
      return v;
    });
    this.el = h('div', { class: 'pantalla', onclick: () => this.alternar() }, this.videos);
    const paso = () => { this.tick(); this.raf = requestAnimationFrame(paso); }; this.raf = requestAnimationFrame(paso);
  }
  get v() { return this.videos[this.act]; }
  get t() { return this.partes[this.act].ini + this.v.currentTime; }
  get suena() { return !this.v.paused && !this.v.ended; }
  escucha(f) { this.oyentes.push(f); }
  avisa() { const t = this.t; for (const f of this.oyentes) f(t, this.suena); }
  ir(T, sonar = this.suena, libre = false) {
    T = Math.max(0, Math.min(this.total - 0.05, T)); this.hasta = null;
    let k = this.partes.findIndex(p => T < p.ini + p.dur); if (k < 0) k = this.partes.length - 1;
    if (k !== this.act) { this.v.pause(); this.v.classList.remove('activo'); this.act = k; this.v.classList.add('activo'); this.v.playbackRate = this.vel; }
    this.v.currentTime = T - this.partes[k].ini;
    const d = libre && this.filtro ? this.filtro(T) : null; this.exento = d != null ? d : null;   // oír algo cortado: no se salta hasta salir de ese corte
    if (sonar) this.v.play().catch(() => {}); else this.v.pause();
    this.avisa();
  }
  tocar() { this.v.play().catch(() => {}); }
  pausa() { this.v.pause(); }
  alternar() { this.suena ? this.pausa() : this.tocar(); }
  tramo(A, B) { this.ir(A, true, true); this.exento = Infinity; this.hasta = B; }
  velocidad(x) { this.vel = x; this.v.playbackRate = x; }
  tick() {
    const T = this.t;
    if (this.suena) {
      if (this.hasta != null && T >= this.hasta) { this.pausa(); this.hasta = null; this.exento = null; }
      else if (this.exento != null) { if (this.exento !== Infinity && T >= this.exento - 0.02) this.exento = null; }
      else if (this.filtro) {
        const d = this.filtro(T);
        if (d === Infinity) this.pausa(); else if (d != null && d > T + 0.02) { const fin = this.hasta; this.ir(d, true); this.hasta = fin; return; }   // el salto no cambia dónde hay que parar
      }
    }
    if (Math.abs(T - this.ultimo) > 0.01) { this.ultimo = T; this.avisa(); }
  }
  cerrar() { cancelAnimationFrame(this.raf); for (const v of this.videos) { v.pause(); v.removeAttribute('src'); v.load(); } }
}

// Mandos del reproductor: reproducir, tiempo y velocidad. `extra` son los botones propios de cada vista.
export function mandos(rep, extra = []) {
  const bPlay = boton('redondo', '', 'play', () => rep.alternar(), 'Reproducir o pausar (espacio)');
  const tiempo = h('div', { class: 'tiempo' }, h('b', {}, '0:00.00'), h('span', {}, ' / ' + reloj(rep.total)));
  const VEL = [1, 1.25, 1.5, 2]; let kv = 0;
  const bVel = h('button', { class: 'btn fino mono', type: 'button', title: 'Velocidad', onclick: () => { kv = (kv + 1) % VEL.length; rep.velocidad(VEL[kv]); bVel.textContent = VEL[kv] + '×'; } }, '1×');
  const bCine = boton('fino agranda', '', 'agranda', ev => { ev.stopPropagation(); cine(!document.body.classList.contains('cine')); });
  alCine = () => { const si = document.body.classList.contains('cine'); bCine.replaceChildren(icono(si ? 'encoge' : 'agranda')); bCine.classList.toggle('on', si);
    bCine.title = si ? 'Volver al tamaño normal' : 'Agrandar el video'; bCine.setAttribute('aria-label', bCine.title); };
  alCine(); rep.el.append(bCine);
  let sonaba = null;
  rep.escucha((t, suena) => {
    tiempo.firstChild.textContent = reloj(t, 2);
    if (suena !== sonaba) { sonaba = suena; bPlay.replaceChildren(icono(suena ? 'pausa' : 'play')); }
  });
  return h('div', { class: 'mandos' }, bPlay, tiempo, h('div', { class: 'hueco' }), extra, bVel);
}

// ---------- Línea de tiempo: cada vista pinta su fondo; aquí van el cursor, el zoom y el salto al hacer clic ----------
export function lineaTiempo(rep, pinta, alto = 76, ir = t => rep.ir(t, rep.suena, true)) {
  const lienzo = h('canvas'), cursor = h('div', { class: 'cursor' }), sombra = h('div', { class: 'cursor sombra' }, h('i', {}));
  const pista = h('div', { class: 'pista', style: `height:${alto}px` }, lienzo, sombra, cursor);
  const caja = h('div', { class: 'linea' }, pista);
  let zoom = 1, W = 0;
  function dibuja() {
    W = Math.round(caja.clientWidth * zoom); if (!W) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    pista.style.width = W + 'px'; lienzo.width = W * dpr; lienzo.height = alto * dpr; lienzo.style.width = W + 'px'; lienzo.style.height = alto + 'px';
    const c = lienzo.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, alto); pinta(c, W, alto);
    coloca(rep.t);
  }
  function coloca(t) {
    const x = t / rep.total * W; cursor.style.transform = `translateX(${x}px)`;
    if (zoom > 1 && rep.suena && (x < caja.scrollLeft + 40 || x > caja.scrollLeft + caja.clientWidth - 80)) caja.scrollLeft = x - 120;
  }
  const aT = e => Math.max(0, Math.min(1, (e.clientX - pista.getBoundingClientRect().left) / W)) * rep.total;
  let arrastra = false;
  pista.addEventListener('pointerdown', e => { arrastra = true; pista.setPointerCapture(e.pointerId); ir(aT(e)); });
  pista.addEventListener('pointermove', e => {
    const t = aT(e); sombra.style.transform = `translateX(${t / rep.total * W}px)`; sombra.firstChild.textContent = reloj(t, true);
    if (arrastra) ir(t);
  });
  pista.addEventListener('pointerup', () => { arrastra = false; });
  rep.escucha(coloca);
  new ResizeObserver(dibuja).observe(caja);
  const bZoom = h('div', { class: 'zoom' }, [1, 2, 4, 8].map(z => h('button', { type: 'button', class: z === 1 ? 'on' : '', onclick: e => {
    zoom = z; for (const b of bZoom.children) b.classList.toggle('on', b === e.currentTarget); dibuja(); caja.scrollLeft = rep.t / rep.total * W - caja.clientWidth / 2;
  } }, z + '×')));
  return { el: caja, zoom: bZoom, dibuja };
}

// Guardado con espera: junta los cambios de medio segundo y los manda de una vez.
export function guardador(manda, alEstado) {
  let t = 0, enCurso = false, otra = false;
  async function ya() {
    if (enCurso) { otra = true; return; }
    enCurso = true; alEstado('Guardando…');
    try { await manda(); alEstado('Guardado en la carpeta'); } catch (e) { alEstado('No se pudo guardar: ' + e.message, true); }
    enCurso = false; if (otra) { otra = false; ya(); }
  }
  return () => { clearTimeout(t); t = setTimeout(ya, 500); };
}

export function aVer(el, caja) {
  const r = el.getBoundingClientRect(), c = caja.getBoundingClientRect();
  el.scrollIntoView({ block: 'center', behavior: Math.abs(r.top - c.top) > c.height * 2.5 ? 'auto' : 'smooth' });
}

export const corto = (texto, n = 22) => { const p = texto.split(/\s+/); return p.length <= n ? texto : p.slice(0, n - 7).join(' ') + ' … ' + p.slice(-5).join(' '); };
