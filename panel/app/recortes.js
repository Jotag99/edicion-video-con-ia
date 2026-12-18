// Paso 1 · Recortes: la grabación entera, lo que se queda y lo que se corta. Se corta en el texto o arrastrando sobre la línea.
import { guia, h, api, media, icono, boton, reloj, guardador, enCampo, crecer, corto, aVer, Reproductor, mandos, lineaTiempo } from './nucleo.js';
import { cierre, aprobado } from './pasos.js';

const une = rs => { rs.sort((a, b) => a[0] - b[0]); const o = []; for (const [a, b] of rs) { if (o.length && a <= o[o.length - 1][1] + 0.02) o[o.length - 1][1] = Math.max(o[o.length - 1][1], b); else o.push([a, b]); } return o; };
const quita = (rs, A, B) => rs.flatMap(([a, b]) => b <= A || a >= B ? [[a, b]] : [[a, A], [B, b]].filter(([x, y]) => y - x > 0.02));
const NOMBRE = { cortar: ['Cortar', 'ambar'], recuperar: ['Recuperar', 'azul'], nota: ['Nota', ''], texto: ['Texto corregido', 'verde'] };
const seg = s => s.toFixed(s < 10 ? 2 : 1).replace('.', ',') + ' s';
const UMBRAL = 8, MIN_SIL = 0.5, AIRE = 0.1;   // silencio: la onda por debajo de UMBRAL (de 99) durante MIN_SIL segundos. Sigue «dentro» si de él quedan MIN_SIL o más en el video; al cortarlo se deja AIRE a cada lado
const VISTAS = [60, 30, 15, 8, 4, 2], ALTO = 96;   // segundos que caben en la línea ampliada, y su alto

export async function vistaRecortes(ctx, d) {
  const R = d.recortes, notas = d.notas; notas.recortes = notas.recortes || {}; notas.recortes.cambios = notas.recortes.cambios || [];
  const cambios = notas.recortes.cambios;
  document.body.classList.add('fijo');
  const rep = new Reproductor(R.partes.map(p => ({ id: p.id, src: media(`videos/${d.slug}/${p.archivo}`), dur: p.dur })));
  const ini = Object.fromEntries(rep.partes.map(p => [p.id, p.ini]));
  const local = (T, p) => T - ini[p];
  const parteDe = T => rep.partes.find(p => T < p.ini + p.dur) || rep.partes[rep.partes.length - 1];
  const manda = () => api('/api/notas?v=' + encodeURIComponent(d.slug), { notas, prompts: { recortes: prompt() } });
  let fin = null, alGuardar = null;   // alGuardar: avisa junto a la nota que se estaba escribiendo de que ya quedó guardada
  const guarda = guardador(manda, (t, mal) => { ctx.estado(t, mal); if (alGuardar && !mal && t.startsWith('Guardado')) { alGuardar(); alGuardar = null; } });
  const guardada = () => h('span', { class: 'guardada' });
  const alEscribir = marca => { marca.replaceChildren(); alGuardar = () => marca.replaceChildren(icono('ok'), 'Nota guardada'); guardar(); };
  const guardar = () => { if (fin) fin.actualiza(); guarda(); };
  const CUADRO = 1 / (R.fps || 30), paso = R.paso || 0.1;
  const alCuadro = T => { const p = parteDe(T); return p.ini + Math.round((T - p.ini) / CUADRO) * CUADRO; };

  // Todas las palabras en un solo eje de tiempo. k: se quedaba en el montaje; e: se queda ahora, con los cambios de Juan.
  const W = [];
  R.tramos.forEach((t, tr) => t.w.forEach(w => W.push({ x: w[0], v: w[0], t: false, A: ini[t.p] + w[1], B: ini[t.p] + w[2], k: w[3], e: w[3], p: t.p, i: t.i, tr, nota: false, el: null })));
  const base = une(R.quedan.map(([p, a, b]) => [ini[p] + a, ini[p] + b]));
  // La onda en el mismo eje, y los silencios que salen de ella.
  const P = [], SIL = [];
  rep.partes.forEach((p, k) => {
    const pk = R.partes[k].picos, o = Math.round(p.ini / paso), min = Math.round(MIN_SIL / paso);
    pk.forEach((v, j) => { P[o + j] = v; });
    for (let i = 0; i < pk.length;) {
      if (pk[i] >= UMBRAL) { i++; continue; }
      let j = i; while (j < pk.length && pk[j] < UMBRAL) j++;
      if (j - i >= min) SIL.push({ A: p.ini + i * paso, B: Math.min(p.ini + p.dur, p.ini + j * paso), p: p.id, k: false, queda: 0, dentro: false, el: null });
      i = j;
    }
  });
  const pico = (A, B) => { let m = 0; for (let b = Math.floor(A / paso), z = Math.max(b + 1, Math.ceil(B / paso)); b < z; b++) if (P[b] > m) m = P[b]; return m; };
  const dentroDe = (rs, a, b) => rs.reduce((s, [x, y]) => s + Math.max(0, Math.min(y, b) - Math.max(x, a)), 0);
  for (const s of SIL) s.k = dentroDe(base, s.A, s.B) >= MIN_SIL - 0.03;

  let rangos = base, modo = 'montaje', sel = null, ancla = null, arrastra = false, flot = null, flotEn = null, ahora = null, ruedaEn = 0;
  let marca = null, asa = null, hecho = null;   // lo seleccionado sobre la línea { a, b }, el borde que se movió el último y el último cambio hecho
  let vista = 8, t0 = 0, Wt = 0, gesto = null;   // la línea ampliada enseña `vista` segundos desde t0
  // Un cambio va por palabras (g0..g1) o, si se marcó sobre la línea (c.T), por sus tiempos exactos.
  const cA = c => c.T ? ini[c.p] + c.a : W[c.g0].A, cB = c => c.T ? ini[c.p] + c.b : W[c.g1].B;
  const rango = c => c.T ? [cA(c), cB(c)] : c.tipo === 'recuperar' ? [W[c.g0].A - 0.1, W[c.g1].B + 0.15] : [W[c.g0].A - 0.03, W[c.g1].B + 0.03];
  const quedaEn = (a, b) => dentroDe(rangos, a, b);   // segundos de a–b que hoy entran en el video

  // Correcciones de texto: cambian cómo se escribe algo en la transcripción, no lo que se oye ni lo que se corta.
  const norma = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''), CAB = /^[¿¡«("']+/, COLA = /[.,;:!?…»)"']+$/;
  function veces(c) {   // su sitio y, con c.todas, cada otra vez que la transcripción dice lo mismo (con su mayúscula y su puntuación)
    const out = [{ c, g0: c.g0, g1: c.g1, nuevo: c.nuevo }], n = c.g1 - c.g0 + 1, clave = W.slice(c.g0, c.g1 + 1).map(w => norma(w.x));
    if (!c.todas || !clave.join('')) return out;
    const nucleo = c.nuevo.replace(CAB, '').replace(COLA, ''), minus = /^[a-zà-ÿ]/.test(W[c.g0].x.replace(CAB, ''));
    for (let g = 0; g + n <= W.length; g++) {
      if ((g <= c.g1 && g + n - 1 >= c.g0) || W[g].tr !== W[g + n - 1].tr || clave.some((k, j) => norma(W[g + j].x) !== k)) continue;
      const a = W[g].x, b = W[g + n - 1].x, may = minus && /^[A-ZÀ-Ý]/.test(a.replace(CAB, ''));
      out.push({ c, g0: g, g1: g + n - 1, nuevo: (a.match(CAB) || [''])[0] + (may ? nucleo[0].toUpperCase() + nucleo.slice(1) : nucleo) + (b.match(COLA) || [''])[0] });
      g += n - 1;
    }
    return out;
  }
  function textos() {   // todas las correcciones, sitio por sitio; si dos pisan las mismas palabras, manda la última
    let out = [];
    for (const c of cambios) if (c.tipo === 'texto') for (const v of veces(c)) { out = out.filter(o => o.g1 < v.g0 || o.g0 > v.g1); out.push(v); }
    return out;
  }
  function recalcula() {
    rangos = base.map(r => [...r]);
    for (const w of W) { w.e = w.k; w.nota = false; w.v = w.x; w.t = false; }
    for (const { g0, g1, nuevo } of textos()) {   // si hay tantas palabras nuevas como viejas, una por una; si no, todo en la primera
      const ts = nuevo.split(' '), uno = ts.length === g1 - g0 + 1;
      for (let g = g0; g <= g1; g++) { W[g].v = uno ? ts[g - g0] : g === g0 ? nuevo : ''; W[g].t = true; }
    }
    for (const c of cambios) {
      if (c.tipo === 'texto') continue;
      if (c.g0 >= 0) for (let g = c.g0; g <= c.g1; g++) { if (c.tipo === 'nota') W[g].nota = true; else W[g].e = c.tipo === 'recuperar' ? 1 : 0; }
      if (c.tipo === 'cortar') rangos = quita(rangos, ...rango(c)); else if (c.tipo === 'recuperar') rangos = une([...rangos, rango(c)]);
    }
    for (const s of SIL) { s.queda = quedaEn(s.A, s.B); s.dentro = s.queda >= MIN_SIL - 0.03; }
  }
  function salto(T) {   // null si T se queda; si está cortado, dónde empieza lo siguiente que se queda
    let a = 0, b = rangos.length - 1;
    while (a <= b) { const m = (a + b) >> 1; if (rangos[m][1] <= T) a = m + 1; else b = m - 1; }
    return a >= rangos.length ? Infinity : rangos[a][0] <= T ? null : rangos[a][0];
  }
  function corteEn(T) { let a = 0; for (const [x, y] of rangos) { if (T < x) return [a, x]; if (T < y) return null; a = y; } return [a, rep.total]; }   // el corte que contiene a T
  function antesDe([c0, c1]) { const r = rangos.find(r => Math.abs(r[1] - c0) < 0.03); return r ? Math.max(r[0], c0 - 1.5) : c1; }   // desde dónde reproducir para ver la unión
  // El video se ve siempre ya cortado: si al reproducir caes en algo cortado, arranca un poco antes para que veas cómo queda la unión.
  function irA(T, sonar = rep.suena) {
    if (sonar && modo === 'montaje') { const z = corteEn(T); if (z) T = antesDe(z); }
    rep.ir(T, sonar, false);
  }
  rep.filtro = T => modo === 'montaje' ? salto(T) : null;
  const tocar0 = rep.tocar.bind(rep);
  rep.tocar = () => { const z = modo === 'montaje' && corteEn(rep.t); if (z) rep.ir(antesDe(z), true, false); else tocar0(); };

  // ---------- reproductor ----------
  const sello = h('span', { class: 'chip ambar sello fuera' }, icono('tijera'), 'Esto está cortado');
  rep.el.append(sello);
  const segModo = h('div', { class: 'seg', title: 'Así queda: el video ya cortado. Sin cortes: la grabación entera.' }, [['montaje', 'Así queda'], ['todo', 'Sin cortes']].map(([id, t]) =>
    h('button', { type: 'button', class: id === modo ? 'on' : '', onclick: ev => { modo = id; for (const b of segModo.children) b.classList.toggle('on', b === ev.currentTarget); } }, t)));
  function cuadros(n) {   // con un borde de la selección recién movido, lo afina; si no, mueve el video
    if (marca && asa) {
      const p = parteDe(marca.a), t = alCuadro(marca[asa] + n * CUADRO);
      marca[asa] = asa === 'a' ? Math.max(p.ini, Math.min(marca.b - CUADRO, t)) : Math.min(p.ini + p.dur - 0.01, Math.max(marca.a + CUADRO, t)); marca.sil = null;
      rep.ir(marca[asa], false, false); pintaMarca(); return;
    }
    rep.ir(alCuadro(rep.t + n * CUADRO) + 0.0004, false, false);
  }
  function sostenido(b, f) {   // un toque, una vez; mantenerlo pulsado, sigue
    let t1, t2; const para = () => { clearTimeout(t1); clearInterval(t2); };
    b.addEventListener('pointerdown', ev => { if (ev.button) return; f(); t1 = setTimeout(() => { t2 = setInterval(f, 90); }, 380); });
    for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, para);
    b.addEventListener('click', ev => { if (!ev.detail) f(); });
    return b;
  }
  const porCuadro = h('div', { class: 'grupo', title: 'Moverte cuadro a cuadro. Mantén pulsado para seguir.' },
    sostenido(boton('', '', 'izq', null, 'Un cuadro atrás'), () => cuadros(-1)), h('span', {}, 'cuadro'), sostenido(boton('', '', 'der', null, 'Un cuadro adelante'), () => cuadros(1)));
  const escenario = h('section', { class: 'vidrio escenario' }, rep.el, mandos(rep, [segModo]));

  // ---------- la grabación entera, en pequeño ----------
  function pinta(c, Wd, H) {
    const tot = rep.total, mid = H / 2 + 4; let r = 0;
    c.fillStyle = 'rgba(235,230,211,.05)'; for (const [a, b] of rangos) c.fillRect(a / tot * Wd, 10, Math.max(1, (b - a) / tot * Wd), H - 10);
    const mios = cambios.filter(x => x.tipo !== 'nota').map(x => [...rango(x), x.tipo]);
    for (let x = 0; x < Wd; x++) {
      const T = (x + .5) / Wd * tot; while (r < rangos.length && rangos[r][1] < T) r++;
      const queda = r < rangos.length && rangos[r][0] <= T, mio = mios.find(m => m[1] >= x / Wd * tot && m[0] <= (x + 1) / Wd * tot);
      c.fillStyle = mio ? (mio[2] === 'cortar' ? '#f0a45a' : '#4d8fff') : queda ? 'rgba(235,230,211,.85)' : 'rgba(235,230,211,.2)';
      const hh = Math.max(1, pico(x / Wd * tot, (x + 1) / Wd * tot) / 99 * (H - 18)); c.fillRect(x, mid - hh / 2, 1, hh);
    }
    c.font = '10px JetBrains Mono, monospace'; c.textBaseline = 'top';
    rep.partes.forEach((p, k) => { const x = p.ini / tot * Wd; if (k) { c.fillStyle = 'rgba(77,143,255,.7)'; c.fillRect(x, 0, 1, H); } c.fillStyle = '#4d8fff'; c.fillText('PARTE ' + p.id, x + 5, 1); });
    c.fillStyle = '#f0a45a'; for (const a of R.avisos) { const x = (ini[a.p] + a.t) / tot * Wd; c.beginPath(); c.moveTo(x - 4, 10); c.lineTo(x + 4, 10); c.lineTo(x, 16); c.fill(); }
    for (const n of cambios.filter(x => x.tipo === 'nota')) { c.fillStyle = '#ebe6d3'; c.fillRect(cA(n) / tot * Wd - 1, H - 6, 3, 6); }
  }
  const lt = lineaTiempo(rep, pinta, 34, t => irA(t));
  const ventana = h('div', { class: 'ventana' }); lt.el.firstChild.append(ventana);   // el trozo que enseña la línea ampliada

  // ---------- la línea ampliada: aquí se selecciona y se corta ----------
  const lienzo = h('canvas'), cur = h('div', { class: 'cursor' });
  const selEl = h('div', { class: 'seleccion', hidden: true }, h('i', { class: 'asa', dataset: { asa: 'a' } }), h('i', { class: 'asa', dataset: { asa: 'b' } }));
  const tira = h('div', { class: 'tira', style: `height:${ALTO}px` }, lienzo, selEl, cur);
  const xDe = T => (T - t0) / vista * Wt;
  const tDe = ev => { const r = tira.getBoundingClientRect(); return t0 + Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * vista; };
  function pintaTira() {
    Wt = tira.clientWidth; if (!Wt) return;
    const dpr = Math.min(2, devicePixelRatio || 1), c = lienzo.getContext('2d'), H = ALTO, t1 = t0 + vista, pps = Wt / vista;
    if (lienzo.width !== Math.round(Wt * dpr)) { lienzo.width = Math.round(Wt * dpr); lienzo.height = H * dpr; lienzo.style.width = Wt + 'px'; lienzo.style.height = H + 'px'; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, Wt, H);
    const y0 = 24, y1 = H - 24, mid = (y0 + y1) / 2;   // arriba las palabras, en medio la onda, abajo los silencios
    // lo que se queda, con fondo claro; lo cortado, rayado
    c.fillStyle = 'rgba(235,230,211,.06)'; for (const [a, b] of rangos) if (b > t0 && a < t1) c.fillRect(xDe(a), 0, (b - a) * pps, H);
    c.save(); c.beginPath(); let t = 0;
    const hueco = (a, b) => { a = Math.max(a, t0); b = Math.min(b, t1); if (b - a > 0.001) c.rect(xDe(a), 0, (b - a) * pps, H); };
    for (const [a, b] of rangos) { hueco(t, a); t = b; } hueco(t, rep.total);
    c.clip(); c.strokeStyle = 'rgba(235,230,211,.09)'; c.lineWidth = 1; c.beginPath();
    for (let x = -H; x < Wt; x += 9) { c.moveTo(x, H); c.lineTo(x + H, 0); } c.stroke(); c.restore();
    // la onda
    const mios = cambios.filter(x => x.tipo !== 'nota').map(x => [...rango(x), x.tipo]); let r = 0;
    for (let x = 0; x < Wt; x += 3) {
      const A = t0 + x / pps, B = t0 + (x + 3) / pps, T = (A + B) / 2; if (A >= rep.total) break;
      while (r < rangos.length && rangos[r][1] < T) r++;
      const queda = r < rangos.length && rangos[r][0] <= T, mio = mios.find(m => T >= m[0] && T <= m[1]);
      c.fillStyle = mio ? (mio[2] === 'cortar' ? '#f0a45a' : '#4d8fff') : queda ? 'rgba(235,230,211,.9)' : 'rgba(235,230,211,.24)';
      const hh = Math.max(2, pico(A, B) / 99 * (y1 - y0)); c.fillRect(x, mid - hh / 2, 2, hh);
    }
    // un cuadro, una rayita (solo de cerca)
    if (pps * CUADRO >= 6) {
      c.fillStyle = 'rgba(235,230,211,.28)';
      for (const p of rep.partes) for (let k = Math.max(0, Math.ceil((t0 - p.ini) / CUADRO)), T; (T = p.ini + k * CUADRO) < Math.min(t1, p.ini + p.dur); k++) c.fillRect(xDe(T), y1 + 1, 1, 4);
    }
    // las palabras, cada una donde se dice
    if (pps >= 40) {
      c.font = '12.5px Inter, sans-serif'; c.textBaseline = 'middle';
      let a = 0, b = W.length; while (a < b) { const m = (a + b) >> 1; if (W[m].B < t0) a = m + 1; else b = m; }
      for (let k = a; k < W.length && W[k].A < t1; k++) {
        const w = W[k], x = xDe(w.A), an = (W[k + 1] && W[k + 1].p === w.p ? xDe(W[k + 1].A) : x + 160) - x - 5; if (an < 12) continue;
        let s = w.v; if (!s) continue; if (c.measureText(s).width > an) { while (s.length > 1 && c.measureText(s + '…').width > an) s = s.slice(0, -1); if (s.length < 3) continue; s += '…'; }
        c.fillStyle = w.e ? 'rgba(235,230,211,.92)' : 'rgba(235,230,211,.38)'; c.fillText(s, x + 2, 12);
      }
    }
    // los silencios
    c.font = '11.5px JetBrains Mono, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const s of SIL) {
      if (s.B < t0 || s.A > t1) continue; const xa = xDe(s.A), an = (s.B - s.A) * pps;
      c.fillStyle = s.dentro ? 'rgba(240,164,90,.2)' : 'rgba(235,230,211,.07)'; c.beginPath(); c.roundRect(xa + 1, H - 19, Math.max(2, an - 2), 16, 5); c.fill();
      c.fillStyle = s.dentro ? '#f0a45a' : 'rgba(235,230,211,.45)';
      const d = seg(s.dentro ? s.queda : s.B - s.A);
      if (an > 96) c.fillText('silencio ' + d, xa + an / 2, H - 10.5); else if (an > 44) c.fillText(d, xa + an / 2, H - 10.5);
    }
    c.textAlign = 'left';
    rep.partes.forEach((p, k) => { const x = xDe(p.ini); if (k && x > 0 && x < Wt) { c.fillStyle = 'rgba(77,143,255,.8)'; c.fillRect(x, 0, 1, H); } });
  }
  function colocaTira() {
    const x = xDe(rep.t); cur.style.transform = `translateX(${x}px)`; cur.hidden = x < 0 || x > Wt;
    selEl.hidden = !marca; if (marca) { selEl.style.left = xDe(marca.a) + 'px'; selEl.style.width = Math.max(2, (marca.b - marca.a) / vista * Wt) + 'px'; selEl.dataset.asa = asa || ''; }
    ventana.style.left = t0 / rep.total * 100 + '%'; ventana.style.width = vista / rep.total * 100 + '%';
  }
  function mueve(t) { t0 = Math.max(0, Math.min(rep.total - vista, t)); pintaTira(); colocaTira(); }
  function acerca(n, enT) {   // cambia cuántos segundos caben, dejando quieto el punto enT
    n = Math.max(1.5, Math.min(120, rep.total, n)); const f = (enT - t0) / vista; vista = n; escala.textContent = Math.round(vista) + ' s'; mueve(enT - f * vista);
  }
  function acercaPaso(sentido) {
    const k = VISTAS.reduce((m, v, j) => Math.abs(v - vista) < Math.abs(VISTAS[m] - vista) ? j : m, 0), n = VISTAS[Math.max(0, Math.min(VISTAS.length - 1, k + sentido))];
    acerca(n, marca ? (marca.a + marca.b) / 2 : rep.t >= t0 && rep.t <= t0 + vista ? rep.t : t0 + vista / 2);
  }
  tira.addEventListener('pointerdown', ev => {
    if (ev.button) return; tira.setPointerCapture(ev.pointerId); const lado = ev.target.dataset && ev.target.dataset.asa;
    gesto = lado && marca ? { tipo: 'asa', fijo: lado === 'a' ? marca.b : marca.a } : { tipo: 'quiza', x0: ev.clientX, y: ev.clientY - tira.getBoundingClientRect().top, T0: tDe(ev) };
  });
  tira.addEventListener('pointermove', ev => {
    if (!gesto) return;
    if (gesto.tipo === 'quiza') { if (Math.abs(ev.clientX - gesto.x0) < 5) return; gesto = { tipo: 'rango', fijo: alCuadro(gesto.T0) }; hecho = null; suelta(); }
    const p = parteDe(gesto.fijo), t = Math.max(p.ini, Math.min(p.ini + p.dur - 0.01, alCuadro(tDe(ev))));
    marca = { a: Math.min(gesto.fijo, t), b: Math.max(gesto.fijo, t) }; asa = t < gesto.fijo ? 'a' : 'b';
    rep.ir(t, false, false); pintaMarca();   // el video enseña el cuadro del borde que mueves
  });
  const finGesto = () => {
    if (!gesto) return; const g = gesto; gesto = null;
    if (g.tipo === 'quiza') {   // un clic: sobre un silencio lo selecciona; en otro sitio, lleva el video ahí
      const s = g.y > ALTO - 24 && SIL.find(s => g.T0 >= s.A && g.T0 <= s.B); if (s) return selSilencio(s);
      if (marca && (g.T0 < marca.a || g.T0 > marca.b)) sueltaMarca(); irA(g.T0); return;
    }
    if (marca && marca.b - marca.a < CUADRO * 0.9) sueltaMarca(); else pintaMarca();
  };
  tira.addEventListener('pointerup', finGesto); tira.addEventListener('pointercancel', finGesto);
  tira.addEventListener('wheel', ev => {
    ev.preventDefault();
    if (ev.ctrlKey) acerca(vista * (ev.deltaY > 0 ? 1.2 : 1 / 1.2), tDe(ev));   // pellizco en el trackpad
    else mueve(t0 + (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY) / Wt * vista);
  }, { passive: false });
  const mira = new ResizeObserver(() => { pintaTira(); colocaTira(); }); mira.observe(tira);

  // ---------- lo que se puede hacer con lo seleccionado ----------
  const info = h('div', { class: 'herr-info' }), escala = h('span', { title: 'Segundos que se ven en la línea' }, vista + ' s');
  const herr = h('div', { class: 'herr' }, info, h('div', { class: 'hueco' }), porCuadro,
    h('div', { class: 'grupo' }, boton('', '', 'menos', () => acercaPaso(-1), 'Alejar la línea'), escala, boton('', '', 'mas', () => acercaPaso(1), 'Acercar la línea')));
  function sueltaMarca() { marca = null; asa = null; pintaMarca(); }
  function pintaMarca() {
    colocaTira();
    if (marca) {
      const { a, b } = marca, queda = quedaEn(a, b), fuera = b - a - queda;   // Recuperar solo se ofrece si lo cortado es lo principal de la selección
      const corta = marca.sil ? marca.sil.dentro : queda > 0.02, recupera = marca.sil ? !marca.sil.dentro : fuera > 0.02 && (queda <= 0.02 || fuera >= queda);
      info.replaceChildren(...[h('span', { class: 'rango' }, h('b', {}, seg(marca.sil ? (corta ? marca.sil.queda : marca.sil.B - marca.sil.A) : b - a)), marca.sil ? (corta ? ' de silencio' : ' de silencio ya cortado') : ' seleccionados'),
        corta ? boton('ambar', 'Cortar', 'tijera', () => aplicaT('cortar'), 'Quitar esto del video') : null,
        recupera ? boton('azul', 'Recuperar', 'volver', () => aplicaT('recuperar'), 'Que esto vuelva a entrar en el video') : null,
        boton('', 'Oír', 'oir', () => rep.tramo(a, b), 'Oír solo lo seleccionado'),
        boton('solo', '', 'x', sueltaMarca, 'Quitar la selección')].filter(Boolean));
    } else if (hecho && cambios.includes(hecho)) {
      const c = hecho;
      info.replaceChildren(...[h('span', { class: 'chip verde' }, icono('ok'), c.tipo === 'cortar' ? 'Cortado' : c.tipo === 'recuperar' ? 'Recuperado' : c.tipo === 'texto' ? 'Texto corregido' : 'Nota guardada'),
        c.tipo === 'cortar' || c.tipo === 'recuperar' ? boton('', 'Ver cómo queda', 'play', () => verUnion(c), 'Reproduce desde un poco antes') : null,
        boton('', 'Deshacer', 'volver', () => { cambios.splice(cambios.indexOf(c), 1); hecho = null; cambia(); }, 'Quitar este cambio')].filter(Boolean));
    } else info.replaceChildren(h('span', { class: 'pista-txt' }, 'Arrastra sobre la línea para seleccionar lo que quieres cortar.'));
  }
  function verUnion(c) {
    const [a, b] = rango(c);
    if (c.tipo === 'cortar') { const z = corteEn((a + b) / 2) || [a, b]; rep.ir(antesDe(z), true, false); rep.hasta = Math.min(rep.total, z[1] + 1.6); }
    else { rep.ir(Math.max(0, a - 1.2), true, false); rep.hasta = Math.min(rep.total, b + 1.2); }
  }
  function aplicaT(tipo) {
    const { a: A, b: B } = marca, p = parteDe(A).id, gs = [];
    W.forEach((w, g) => { const m = (w.A + w.B) / 2; if (m >= A && m <= B) gs.push(g); });
    const tr = R.tramos.filter(t => t.p === p && ini[p] + t.b >= A && ini[p] + t.a <= B).map(t => t.i);
    const c = { id: Date.now().toString(36), tipo, T: true, g0: gs.length ? gs[0] : -1, g1: gs.length ? gs[gs.length - 1] : -1, p, a: +local(A, p).toFixed(3), b: +local(B, p).toFixed(3),
      i0: tr.length ? tr[0] : null, i1: tr.length ? tr[tr.length - 1] : null, texto: gs.map(g => W[g].v).filter(Boolean).join(' '), nota: '' };
    cambios.push(c); marca = null; asa = null; hecho = c; pestana = 'cambios'; cierraFlot(); cambia();
    if (tipo === 'cortar' && rep.t > A - 0.05 && rep.t < B + 0.05) rep.ir(antesDe(corteEn((A + B) / 2) || [A, B]), false, false);   // al darle a reproducir se ve la unión
  }
  function selSilencio(s) {
    let a = s.A, b = s.B;
    if (s.dentro) { const rs = rangos.filter(r => r[1] > s.A && r[0] < s.B); a = Math.max(a, rs[0][0]); b = Math.min(b, rs[rs.length - 1][1]); }
    marca = { a: alCuadro(a + AIRE), b: alCuadro(b - AIRE), sil: s }; asa = null; hecho = null;
    if (marca.b - marca.a > vista * 0.8) { vista = Math.min(120, (marca.b - marca.a) * 1.6); escala.textContent = Math.round(vista) + ' s'; }
    rep.ir(marca.a, false, false);
    mueve(marca.a < t0 + vista * 0.05 || marca.b > t0 + vista * 0.95 ? (marca.a + marca.b) / 2 - vista / 2 : t0); pintaMarca();
  }
  function sigSilencio() { const ds = SIL.filter(s => s.dentro), s = ds.find(s => s.A > rep.t + 0.05) || ds[0]; if (s) { suelta(); selSilencio(s); if (s.el) aVer(s.el, cuerpo); } }

  const datos = h('div', { class: 'datos' });
  function pintaDatos() {
    const queda = rangos.reduce((s, [a, b]) => s + b - a, 0), ns = SIL.filter(s => s.dentro).length;
    datos.replaceChildren(h('span', { class: 'dato' }, h('b', {}, reloj(queda)), 'se quedan'), h('span', { class: 'dato' }, h('b', {}, reloj(rep.total - queda)), 'cortados'),
      ns ? h('button', { class: 'dato enlace', type: 'button', title: 'Te lleva al siguiente silencio que sigue dentro del video', onclick: sigSilencio }, icono('mudo'), h('b', {}, String(ns)), ns === 1 ? 'silencio sigue dentro · verlo' : 'silencios siguen dentro · ver el siguiente')
        : h('span', { class: 'dato' }, icono('mudo'), 'no quedan silencios dentro'));
  }
  const franja = h('section', { class: 'vidrio franja' }, datos, lt.el, herr, tira);

  // ---------- palabras ----------
  const cuerpo = h('div', { class: 'cuerpo' }), tramosEl = [];
  let g = 0;
  R.tramos.forEach((t, tr) => {
    const p = h('p', {}), q = R.quitas.filter(x => x.p === t.p && x.i === t.i);
    t.w.forEach(w => {
      for (const m of q) if (!m.puesto && w[1] >= m.a) { m.puesto = true; p.append(h('span', { class: 'w mul', title: 'Muletilla quitada: clic para oírla', onclick: () => rep.tramo(ini[t.p] + m.a - 0.7, ini[t.p] + m.b + 0.5) }, 'eh'), ' '); }
      const s = h('span', { class: 'w', dataset: { g } }, w[0]); W[g].el = s; g++; p.append(s, ' ');
    });
    if (t.m) p.append(h('span', { class: 'motivo' }, t.m));
    const toma = h('button', { class: 'btn fino toma', type: 'button', onclick: () => tomaEntera(tr) });
    const primero = tr === 0 || R.tramos[tr - 1].p !== t.p;
    const el = h('div', { class: 'tramo' }, h('div', { class: 'margen' }, primero && R.partes.length > 1 ? h('span', { class: 'parte' }, 'Parte ' + t.p) : null,
      h('button', { class: 't', type: 'button', title: 'Ir a esta toma', onclick: () => irA(ini[t.p] + t.a) }, reloj(t.a)), toma), p);
    tramosEl.push({ el, toma, g0: g - t.w.length, g1: g - 1 }); cuerpo.append(el);
  });
  // cada silencio, en su sitio entre las palabras
  for (const s of SIL) {
    const mid = (s.A + s.B) / 2, k = W.findIndex(w => w.p === s.p && (w.A + w.B) / 2 > mid);
    const ult = k < 0 ? [...W].reverse().find(w => w.p === s.p) : null; if (k < 0 && !ult) continue;
    s.el = h('button', { class: 'sil', type: 'button', onclick: () => { selSilencio(s); abreFlotSil(s); } }, icono('mudo'), h('span', {}));
    if (k >= 0) W[k].el.before(s.el, ' '); else ult.el.after(' ', s.el);
  }
  function pintaPalabras() {
    for (const w of W) w.el.className = 'w' + (w.e ? (w.k ? '' : ' ur') : (w.k ? ' ux' : ' x')) + (w.nota ? ' un' : '') + (w.t ? ' ut' : '') + (w.v ? '' : ' vacia') + (w === ahora ? ' ya' : '');
    for (const w of W) if (w.el.textContent !== w.v) w.el.textContent = w.v;
    for (const s of SIL) if (s.el) {
      s.el.className = 'sil' + (s.dentro ? (s.k ? '' : ' ur') : (s.k ? ' ux' : ' x'));
      s.el.lastChild.textContent = seg(s.dentro ? s.queda : s.B - s.A);
      s.el.title = s.dentro ? `Quedan ${seg(s.queda)} de silencio dentro del video: clic para cortarlo.` : `Aquí había un silencio de ${seg(s.B - s.A)}. Ya está cortado.`;
    }
    for (const t of tramosEl) {
      let fuera = 0, tocado = false; for (let k = t.g0; k <= t.g1; k++) { if (!W[k].e) fuera++; if (W[k].e !== W[k].k || W[k].nota) tocado = true; }
      t.el.classList.toggle('limpio', !fuera && !tocado); t.toma.textContent = fuera === t.g1 - t.g0 + 1 ? 'Recuperar toma' : 'Cortar toma'; t.toma.hidden = t.g1 < t.g0;
    }
    pintaSel();
  }
  function pintaSel() {
    for (const e of cuerpo.querySelectorAll('.sel')) e.classList.remove('sel', 's0', 's1');
    if (!sel) return;
    for (let k = sel[0]; k <= sel[1]; k++) W[k].el.classList.add('sel'); W[sel[0]].el.classList.add('s0'); W[sel[1]].el.classList.add('s1');
  }
  function aLaVista(T) { const w = W.find(w => w.B >= T); if (w) aVer(w.el, cuerpo); }

  // ---------- selección en el texto y barra flotante ----------
  function cierraFlot() { if (flot) { flot.remove(); flot = null; } }
  function suelta() { sel = null; cierraFlot(); pintaSel(); }
  function coloca() {
    if (!flot) return;
    const r = flotEn.getBoundingClientRect(), c = cuerpo.getBoundingClientRect();
    if (r.bottom < c.top || r.top > c.bottom) { flot.style.visibility = 'hidden'; return; }
    flot.style.visibility = ''; const alto = flot.offsetHeight, y = r.top - alto - 8;
    flot.style.top = (y < 70 ? r.bottom + 8 : y) + 'px'; flot.style.left = Math.max(8, Math.min(innerWidth - flot.offsetWidth - 8, r.left - 6)) + 'px';
  }
  function abreFlot(en, ...hijos) { cierraFlot(); flotEn = en; flot = h('div', { class: 'flotante' }, hijos); document.body.append(flot); coloca(); }
  function abreFlotSel() {
    if (!sel) return;
    const ws = W.slice(sel[0], sel[1] + 1), a = ws[0], b = ws[ws.length - 1];
    abreFlot(a.el, h('span', { class: 't' }, ws.length > 1 ? ws.length + ' palabras' : 'Esta palabra'),
      ws.some(w => w.e) ? boton('', 'Cortar', 'tijera', () => { aplica('cortar'); suelta(); }, 'Quitar esto del video') : null,
      ws.some(w => !w.e) ? boton('', 'Recuperar', 'volver', () => { aplica('recuperar'); suelta(); }, 'Que esto vuelva a entrar en el video') : null,
      a.tr === b.tr ? boton('', 'Corregir', 'letra', () => {
        const antes = ws.map(w => w.v).filter(Boolean).join(' '), campo = h('input', { type: 'text', placeholder: 'Cómo se escribe' }); campo.value = antes;
        const ok = () => { const v = campo.value.trim().replace(/\s+/g, ' '); if (!v) return campo.focus(); if (v !== antes) corrige(v); suelta(); };
        campo.addEventListener('keydown', ev => { if (ev.key === 'Enter') ok(); });
        flot.replaceChildren(icono('letra'), campo, boton('primario', 'Guardar', 'ok', ok, 'Guarda cómo se escribe en «Tus cambios»')); coloca(); campo.focus(); campo.select();
      }, 'Escribir bien esto en la transcripción. No cambia lo que se oye') : null,
      boton('', 'Nota', 'nota', () => {
        const campo = h('input', { type: 'text', placeholder: 'Qué quieres que haga tu agente con esto' });
        const ok = () => { if (!campo.value.trim()) return campo.focus(); aplica('nota', campo.value.trim()); suelta(); };
        campo.addEventListener('keydown', ev => { if (ev.key === 'Enter') ok(); });
        flot.replaceChildren(icono('nota'), campo, boton('primario', 'Guardar', 'ok', ok, 'Guarda la nota en «Tus cambios»')); coloca(); campo.focus();
      }, 'Dejar una nota sobre esto'),
      boton('', 'Oír', 'oir', () => rep.tramo(a.A - 0.15, b.B + 0.25), 'Oír solo esto'));
  }
  function abreFlotSil(s) {
    abreFlot(s.el, h('span', { class: 't' }, s.dentro ? 'Silencio de ' + seg(s.queda) : 'Silencio ya cortado'),
      s.dentro ? boton('', 'Cortar', 'tijera', () => aplicaT('cortar'), 'Quitar este silencio del video') : boton('', 'Recuperar', 'volver', () => aplicaT('recuperar'), 'Que este silencio vuelva a entrar'),
      boton('', 'Oír', 'oir', () => rep.tramo(Math.max(0, s.A - 0.4), s.B + 0.4), 'Oír el silencio con lo de alrededor'));
  }
  function aplica(tipo, nota = '', r = sel) {
    const [g0, g1] = r, a = W[g0], b = W[g1];
    const k = tipo === 'nota' ? -1 : cambios.findIndex(c => !c.T && c.g0 === g0 && c.g1 === g1 && c.tipo !== 'nota' && c.tipo !== 'texto' && c.tipo !== tipo);
    if (k >= 0) { cambios.splice(k, 1); hecho = null; }   // lo contrario de un cambio propio sobre lo mismo es deshacerlo
    else { hecho = { id: Date.now().toString(36), tipo, g0, g1, p: a.p, a: +local(a.A, a.p).toFixed(2), b: +local(b.B, b.p).toFixed(2), i0: a.i, i1: b.i, texto: W.slice(g0, g1 + 1).map(w => w.v).filter(Boolean).join(' '), nota }; cambios.push(hecho); }
    marca = null; asa = null; pestana = 'cambios'; cambia();
  }
  function corrige(nuevo) {
    const [g0, g1] = sel, a = W[g0], b = W[g1];
    for (let k = cambios.length - 1; k >= 0; k--) { const c = cambios[k]; if (c.tipo === 'texto' && !c.todas && c.g0 <= g1 && c.g1 >= g0) cambios.splice(k, 1); }   // corregir otra vez lo mismo sustituye a lo anterior
    hecho = { id: Date.now().toString(36), tipo: 'texto', g0, g1, p: a.p, a: +local(a.A, a.p).toFixed(2), b: +local(b.B, b.p).toFixed(2), i0: a.i, i1: b.i, texto: W.slice(g0, g1 + 1).map(w => w.x).filter(Boolean).join(' '), nuevo, nota: '' };
    cambios.push(hecho); marca = null; asa = null; pestana = 'cambios'; cambia();
  }
  function tomaEntera(tr) { const t = tramosEl[tr]; let queda = false; for (let k = t.g0; k <= t.g1; k++) if (W[k].e) queda = true; aplica(queda ? 'cortar' : 'recuperar', '', [t.g0, t.g1]); }
  function cambia() { recalcula(); pintaPalabras(); lt.dibuja(); pintaTira(); pintaMarca(); pintaDatos(); pintaLista(); guardar(); }

  const gDe = ev => { const e = ev.target.closest && ev.target.closest('.w[data-g]'); return e ? +e.dataset.g : null; };
  cuerpo.addEventListener('pointerdown', ev => {
    const k = gDe(ev); if (k == null || ev.button) return;
    if (ev.shiftKey && sel) { sel = [Math.min(sel[0], k), Math.max(sel[1], k)]; entera(); pintaSel(); abreFlotSel(); return; }
    ancla = k; arrastra = true; sel = [k, k]; cierraFlot(); pintaSel();
  });
  cuerpo.addEventListener('pointerover', ev => { const k = gDe(ev); if (!arrastra || k == null || W[k].p !== W[ancla].p) return; sel = [Math.min(ancla, k), Math.max(ancla, k)]; pintaSel(); });
  const entera = () => { while (sel[1] + 1 < W.length && !W[sel[1] + 1].v && W[sel[1] + 1].tr === W[sel[1]].tr) sel[1]++; };   // las palabras que una corrección juntó van con la primera
  const alSoltar = () => { if (!arrastra) return; arrastra = false; if (marca) sueltaMarca(); entera(); pintaSel(); irA(W[sel[0]].A + 0.01); abreFlotSel(); };
  const alPulsarFuera = ev => { if (flot && !flot.contains(ev.target) && !(ev.target.closest && ev.target.closest('.w[data-g]'))) suelta(); };
  cuerpo.addEventListener('scroll', coloca); cuerpo.addEventListener('wheel', () => { ruedaEn = Date.now(); }, { passive: true });
  addEventListener('pointerup', alSoltar); addEventListener('pointerdown', alPulsarFuera);

  rep.escucha((T, suena) => {
    let a = 0, b = W.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (W[m].A <= T) a = m; else b = m - 1; }
    const w = W[a] && T >= W[a].A - 0.05 && T <= W[a].B + 0.3 ? W[a] : null;
    if (w !== ahora) {
      if (ahora) ahora.el.classList.remove('ya'); ahora = w;
      if (w) { w.el.classList.add('ya');
        if (suena && Date.now() - ruedaEn > 3500) { const r = w.el.getBoundingClientRect(), c = cuerpo.getBoundingClientRect(); if (r.top < c.top + 30 || r.bottom > c.bottom - 50) aVer(w.el, cuerpo); } }
    }
    sello.classList.toggle('fuera', salto(T) == null);
    // la línea ampliada sigue al video
    const x = (T - t0) / vista;
    if (!gesto && Wt && (x < 0 || x > 1 || (suena && x > 0.94))) mueve(T - vista * (suena ? 0.08 : 0.5)); else colocaTira();
  });

  const segVer = h('div', { class: 'seg' }, [['todo', 'Todo'], ['cortes', 'Solo los cortes']].map(([id, t]) => h('button', { type: 'button', class: id === 'todo' ? 'on' : '', onclick: ev => {
    for (const b of segVer.children) b.classList.toggle('on', b === ev.currentTarget); cuerpo.classList.toggle('solo-cortes', id === 'cortes');
  } }, t)));
  const letras = h('section', { class: 'vidrio letras' }, h('div', { class: 'cab' }, h('h2', {}, 'Lo que dices'), h('div', { class: 'hueco' }), segVer), cuerpo);

  // ---------- lateral: cambios y avisos ----------
  const lista = h('div', { class: 'lista' }); let pestana = 'cambios';
  const general = crecer(h('textarea', { rows: 1, placeholder: 'Una nota general para tu agente (opcional)' })); general.value = notas.recortes.general || '';
  const genOk = guardada(); general.addEventListener('input', () => { notas.recortes.general = general.value; alEscribir(genOk); });
  const segLat = h('div', { class: 'seg' });
  function pintaLista() {
    segLat.replaceChildren(...[['cambios', `Tus cambios · ${cambios.length}`], ['avisos', `Avisos · ${R.avisos.length}`]].map(([id, t]) => h('button', { type: 'button', class: id === pestana ? 'on' : '', onclick: () => { pestana = id; pintaLista(); } }, t)));
    if (pestana === 'avisos') {
      lista.replaceChildren(...(R.avisos.length ? R.avisos.map(a => h('div', { class: 'cambio' }, h('div', { class: 'arriba' }, h('span', { class: 'chip ambar' }, icono('alerta'), a.tipo), h('div', { class: 'hueco' }),
        h('button', { class: 't', type: 'button', onclick: () => { const T = ini[a.p] + a.t; rep.tramo(T - 1.5, T + 2.5); aLaVista(T); } }, `parte ${a.p} · ${reloj(a.t, true)}`)), h('q', {}, a.texto.replace(/[«»]/g, ''))))
        : [h('div', { class: 'guia' }, 'El montaje no dejó avisos: ningún corte cae dentro de la voz y no hay frases que parezcan repetidas.')]));
      return;
    }
    if (!cambios.length) {
      lista.replaceChildren(guia('recortes', 'Así se revisa', [
        h('ol', {}, h('li', {}, h('b', {}, 'Dale a reproducir.'), ' Ves el video ya cortado: lo que se quitó se salta solo.'),
          h('li', {}, h('b', {}, '¿Sobra algo?'), ' Arrastra sobre la línea, o selecciona las palabras en el texto, y pulsa Cortar.'),
          h('li', {}, h('b', {}, '¿Se cortó algo que querías?'), ' Selecciónalo (está tachado) y pulsa Recuperar.')),
        h('p', {}, 'Los silencios llevan este icono ', icono('mudo'), ': haz clic en uno para cortarlo.'),
        h('p', {}, '¿Una palabra está mal escrita? Selecciónala y pulsa Corregir: cambia el texto, no lo que se oye.'),
        h('p', {}, 'Tachado: ya está fuera. ', h('b', { class: 'c-ambar' }, 'Naranja'), ': lo cortas tú. ', h('b', { class: 'c-azul' }, 'Azul'), ': lo recuperas tú.'),
        h('p', {}, 'Aquí nada se borra de verdad. Tu agente aplica los cortes cuando le pegues el prompt.')]));
      return;
    }
    const otras = c => {   // la misma corrección en los demás sitios donde la transcripción dice lo mismo
      const n = veces({ ...c, todas: true }).length - 1; if (!n) return null;
      return c.todas ? h('div', { class: 'tambien' }, icono('ok'), h('span', {}, `Corregido también ${n === 1 ? 'la otra vez' : 'las otras ' + n + ' veces'} que aparece.`), boton('fino', 'Solo aquí', '', () => { delete c.todas; cambia(); }))
        : boton('fino tambien', n === 1 ? 'Corregir también la otra vez que aparece' : `Corregir también las otras ${n} veces que aparece`, 'letra', () => { c.todas = true; cambia(); }, 'Aplica la misma corrección en todo el video');
    };
    lista.replaceChildren(...[...cambios].sort((a, b) => cA(a) - cA(b)).map(c => {
      const ta = crecer(h('textarea', { rows: 1, placeholder: 'Nota para el agente (opcional)' })); ta.value = c.nota || '';
      const ok = guardada(); ta.addEventListener('input', () => { c.nota = ta.value; alEscribir(ok); });
      return h('div', { class: 'cambio' + (c === hecho ? ' nuevo' : '') }, h('div', { class: 'arriba' }, h('span', { class: 'chip ' + NOMBRE[c.tipo][1] }, NOMBRE[c.tipo][0]),
        h('button', { class: 't', type: 'button', title: 'Ir a este punto', onclick: () => { irA(cA(c)); aLaVista(cA(c)); } }, `parte ${c.p} · ${reloj(c.a, c.T ? 2 : true)}`), h('div', { class: 'hueco' }),
        boton('solo', '', 'x', () => { cambios.splice(cambios.indexOf(c), 1); cambia(); }, 'Deshacer este cambio')),
        c.tipo === 'texto' ? h('div', { class: 'escrito' }, h('s', {}, c.texto), icono('flecha'), h('b', {}, c.nuevo)) : c.texto ? h('q', {}, corto(c.texto, 26)) : h('span', { class: 'sin-voz' }, icono('mudo'), `Silencio de ${seg(c.b - c.a)}`),
        c.tipo === 'texto' ? otras(c) : null, ta, ok);
    }));
    const nuevo = lista.querySelector('.nuevo'); if (nuevo) nuevo.scrollIntoView({ block: 'nearest' });
  }
  const lateral = h('aside', { class: 'vidrio lateral' }, h('div', { class: 'cab' }, segLat), lista,
    h('div', { class: 'pie' }, h('div', { class: 'con-marca' }, general, genOk)));
  fin = cierre(ctx, d, 'recortes', { prompt, manda, cuenta: () => cambios.length + (general.value.trim() ? 1 : 0) });
  lateral.lastChild.append(fin.el);

  function prompt() {
    const cs = [...cambios].sort((a, b) => cA(a) - cA(b)), gen = (notas.recortes.general || '').trim(), ok = aprobado(d, 'recortes');
    const sigue = 'Sigue con el storyboard (paso 3 de la skill edicion-largo) y déjamelo en el panel de video.';
    if (!cs.length && !gen) return ok ? `Los recortes de «${d.titulo}» (videos/${d.slug}) quedan aprobados, sin cambios. ${sigue}` : `Todavía no tengo cambios en los recortes de «${d.titulo}» (videos/${d.slug}).`;
    const N = { cortar: 'CORTAR', recuperar: 'RECUPERAR (que vuelva a entrar)', nota: 'NOTA', texto: 'CORREGIR EL TEXTO' };
    const vivos = textos(), l2 = (T, p) => reloj(local(T, p), 2);
    const escrito = c => { const vs = vivos.filter(v => v.c === c), aqui = vs.find(v => v.g0 === c.g0), mas = vs.filter(v => v !== aqui);
      return `\n   «${c.texto}» se escribe «${c.nuevo}»` + (aqui ? '' : ' (aquí la sustituye otra corrección posterior)')
        + (mas.length ? '\n   También en:' + mas.map(v => `\n   - parte ${W[v.g0].p} · ${l2(W[v.g0].A, W[v.g0].p)} a ${l2(W[v.g1].B, W[v.g1].p)} · tramo ${W[v.g0].i} · «${W.slice(v.g0, v.g1 + 1).map(w => w.x).filter(Boolean).join(' ')}» se escribe «${v.nuevo}»`).join('') : ''); };
    return [`Correcciones de Juan a los recortes de «${d.titulo}» (videos/${d.slug}).`,
      'Aplícalas en grabacion/cortes.py con la skill edicion-largo (paso 2), vuelve a pasar montaje.py y panel/preparar.py con --aplicadas, y dime cómo quedó cada una. Los tiempos son de la grabación, por parte.',
      cs.some(c => c.tipo === 'texto') ? 'CORREGIR EL TEXTO cambia cómo se escribe algo en la transcripción (lo que sale en pantalla), no lo que se oye ni lo que se corta: cada sitio va en TEXTO de cortes.py como (parte, desde, hasta, lo que decía, cómo se escribe), con esos tiempos pasados a segundos.' : '', '',
      ...cs.map((c, k) => `${k + 1}. ${N[c.tipo]} · parte ${c.p} · ${reloj(c.a, c.T || c.tipo === 'texto' ? 2 : true)} a ${reloj(c.b, c.T || c.tipo === 'texto' ? 2 : true)}` + (c.i0 != null ? ` · tramo ${c.i0 === c.i1 ? c.i0 : c.i0 + ' a ' + c.i1}` : '')
        + (c.T ? ' · marcado sobre el video: respeta estos tiempos exactos' : '') + (c.tipo === 'texto' ? escrito(c) : c.texto ? `\n   «${corto(c.texto, 30)}»` : '\n   (sin palabras: silencio o respiración)') + (c.nota && c.nota.trim() ? `\n   Nota: ${c.nota.trim()}` : '')),
      gen ? `\nEn general: ${gen}` : '', ok ? `\nCon esto aplicado doy los recortes por listos: no hace falta que los revise otra vez. ${sigue}` : '', `\nTambién están en videos/${d.slug}/panel/notas.json.`].filter(x => x !== '').join('\n');
  }

  const tecla = ev => {
    if (ev.key === 'Escape') { if (marca && !enCampo(ev)) sueltaMarca(); return suelta(); }
    if (enCampo(ev) || ev.altKey) return;
    if (ev.metaKey || ev.ctrlKey) { if (ev.key.toLowerCase() === 'z' && cambios.length) { cambios.pop(); hecho = null; cambia(); ev.preventDefault(); } return; }
    if (ev.key === ' ') rep.alternar(); else if (ev.key === 'ArrowLeft') cuadros(ev.shiftKey ? -5 : -1); else if (ev.key === 'ArrowRight') cuadros(ev.shiftKey ? 5 : 1);
    else if ((ev.key === 'Backspace' || ev.key === 'Delete') && marca && quedaEn(marca.a, marca.b) > 0.02) aplicaT('cortar');
    else return;
    ev.preventDefault();
  };
  addEventListener('keydown', tecla);

  ctx.vista.append(h('div', { class: 'taller corte' }, escenario, letras, franja, lateral));
  recalcula(); pintaPalabras(); pintaDatos(); pintaLista(); pintaMarca(); ctx.estado('');
  return () => { rep.cerrar(); cierraFlot(); mira.disconnect(); removeEventListener('keydown', tecla); removeEventListener('pointerup', alSoltar); removeEventListener('pointerdown', alPulsarFuera); document.body.classList.remove('fijo'); };
}
