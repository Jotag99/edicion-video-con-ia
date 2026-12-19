// Sistema de bloques de video con Remotion (30 fps), en horizontal (16:9) y en vertical (9:16, con formato="corto").
// Dos encuadres y siempre una transición entre ellos: la toma a cuadro completo (con un zoom muy lento y frases clave
// escritas) o junto a un gráfico: lado a lado en horizontal (gráfico a la izquierda dentro de un escenario con cámara,
// la toma en tarjeta a la derecha) y pantalla partida en vertical (gráfico arriba, toma abajo).
// La misma toma se encoge y vuelve a crecer: nunca hay corte seco entre encuadres.
// Ejemplos para copiar: src/ejemplo-largo/Bloque1.jsx y src/ejemplo-corto/Bloque1.jsx. Los colores, en K.
// Tu color de marca va en K.acento. Lo demás, mejor en un archivo tuyo de esta carpeta: una actualización puede cambiar este.
import React, {useMemo} from 'react';
import {Audio, OffthreadVideo, Sequence, staticFile, interpolate} from 'remotion';
import * as A from './apoyo';
import {pista, INTER, MONO, PIXEL, GROTESCA, TITULAR, Logo, Icono} from './apoyo';

export {INTER, MONO, PIXEL, Logo, Icono, pista};
export const FPS = 30;
export const K = {fondo: '#0a0a0d', tarjeta: '#111116', linea: 'rgba(255,255,255,0.14)', gris: 'rgba(255,255,255,0.56)', tenue: 'rgba(255,255,255,0.26)', blanco: '#fff', acento: '#4d8fff', rojo: '#ff5a52', crema: '#f2f0ea'};
const ACENTO_RGB = [1, 3, 5].map((i) => parseInt(K.acento.slice(i, i + 2), 16)).join(',');
export const PANEL = {x: 96, y: 96, w: 1150, h: 888};
const TARJETA = {x: 1318, y: 96, w: 506, h: 888, r: 30};
// Formato vertical (9:16, 1080 × 1920), con formato="corto" en Presentador, Panel, Escena y Frases. Los dos encuadres son
// los mismos, pero el «lado a lado» es una pantalla partida: el gráfico arriba y la toma abajo, tal cual. Nunca en burbuja.
export const PANEL_CORTO = {x: 60, y: 200, w: 960, h: 700};
const BORDES_LARGO = 'linear-gradient(90deg, transparent 10px, #000 90px, #000 1215px, transparent 1296px), linear-gradient(180deg, transparent 6px, #000 84px, #000 996px, transparent 1074px)';
const BORDES_CORTO = 'linear-gradient(90deg, transparent 0px, #000 56px, #000 1024px, transparent 1080px), linear-gradient(180deg, transparent 110px, #000 194px, #000 900px, transparent 954px)';
const GEO = {
  largo: {W: 1920, H: 1080, panel: PANEL, tarjeta: TARJETA, zona: [1310, 1080], bordes: BORDES_LARGO, origen: '54% 34%', pos: (p) => `${A.mix(50, 55, p)}% 50%`, frases: {left: 210, right: 210, bottom: 104}, px: [56, 70]},
  corto: {W: 1080, H: 1920, panel: PANEL_CORTO, tarjeta: {x: 0, y: 960, w: 1080, h: 960, r: 0}, zona: [1080, 960], bordes: BORDES_CORTO, origen: '50% 36%', pos: (p) => `50% ${A.mix(50, 30, p)}%`, frases: {left: 90, right: 130, bottom: 520}, px: [60, 76]},
};

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '').trim();
// Tiempos del bloque: T('frase') = cuadro en el que quien habla empieza a decirla; E('s05') = [inicio, fin] de la escena.
export const cronos = (datos) => {
  const ws = datos.palabras.map((w) => norm(w.x));
  const T = (frase, n = 0) => {
    const o = norm(frase).split(' '); let k = -1;
    for (let i = 0; i <= ws.length - o.length; i++) if (o.every((x, j) => ws[i + j] === x) && ++k === n) return Math.round(datos.palabras[i].t * FPS);
    throw new Error('No encuentro en la transcripción: ' + frase);
  };
  const E = (id) => [Math.round(datos.escenas[id].t * FPS), Math.round((datos.escenas[id].t + datos.escenas[id].d) * FPS)];
  return {T, E, dur: Math.round(datos.dur * FPS)};
};

// Cuánto está quien habla en tarjeta (0 = cuadro completo, 1 = lado a lado). modos: [[cuadro, 'solo' | 'lado'], ...]
export const enLado = (f, modos, dur = 18) => {
  let v = modos[0][1] === 'lado' ? 1 : 0;
  for (let i = 1; i < modos.length; i++) v = A.mix(v, modos[i][1] === 'lado' ? 1 : 0, A.prog(f, modos[i][0] - 7, dur, A.INOUT));
  return v;
};

// Pantalla de título (modo 'titulo'): quien habla sigue a cuadro completo pero desenfocado y oscuro, como fondo con textura.
export const enTitulo = (f, modos, dur = 18) => {
  let v = modos[0][1] === 'titulo' ? 1 : 0;
  for (let i = 1; i < modos.length; i++) v = A.mix(v, modos[i][1] === 'titulo' ? 1 : 0, A.prog(f, modos[i][0] - 7, dur, A.INOUT));
  return v;
};

// capa(f) se dibuja encima de la toma y se mueve con su zoom: los títulos del gancho, a los lados de quien habla.
export const Presentador = ({f, src, modos, capa, formato = 'largo'}) => {
  const G = GEO[formato], p = enLado(f, modos), velo = enTitulo(f, modos), t = G.tarjeta;
  // A cuadro completo: un acercamiento muy lento que arranca en cada tramo y se va frenando, con un vaivén mínimo.
  let ini = 0; for (const [c, m] of modos) if (m === 'solo' && f >= c - 7) ini = c - 7;
  const seg = Math.max(0, f - ini) / FPS, solo = 1 + 0.075 * (1 - Math.exp(-seg / 8)) + 0.004 * Math.sin(seg / 4);
  const lleno = {position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'};
  const zoom = A.mix(solo, 1.0 + 0.012 * (1 - Math.cos((f / (FPS * 23)) * Math.PI * 2)), p);
  return (
    <div style={{position: 'absolute', left: t.x * p, top: t.y * p, width: A.mix(G.W, t.w, p), height: A.mix(G.H, t.h, p), borderRadius: t.r * p, overflow: 'hidden', background: '#000',
      boxShadow: `0 30px 80px rgba(0,0,0,${0.55 * p}), 0 0 0 ${1.5 * p}px rgba(255,255,255,0.2)`}}>
      <div style={{position: 'absolute', inset: 0, transformOrigin: G.origen, transform: `scale(${zoom * (1 + 0.1 * velo)})`, filter: velo > 0.004 ? `blur(${velo * 30}px) brightness(${1 - 0.58 * velo}) saturate(${1 - 0.3 * velo})` : 'none'}}>
        <OffthreadVideo src={src} style={{...lleno, objectPosition: G.pos(p)}} />
        {capa ? capa(f) : null}
      </div>
    </div>
  );
};

// Escenario del lado izquierdo. Cada escena entra desde el fondo, la cámara deriva despacio mientras dura y sale
// atravesándola. cam: claves [[cuadro local, {x, y, s}]] o una función (l) => ({x, y, s}) sobre un lienzo de 1150 × 888
// (en vertical, de 960 × 700: la mitad de arriba, por debajo de lo que tapa la aplicación).
export const Panel = ({children, formato = 'largo'}) => {
  const G = GEO[formato], P = G.panel;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: G.zona[0], height: G.zona[1], maskImage: G.bordes, WebkitMaskImage: G.bordes, maskComposite: 'intersect', WebkitMaskComposite: 'source-in'}}>
      <div style={{position: 'absolute', left: P.x, top: P.y, width: P.w, height: P.h, perspective: 1700}}>{children}</div>
    </div>
  );
};
export const Escena = ({f, de, a, cam, deriva = 1, formato = 'largo', children}) => {
  if (f < de - 1 || f > a + 6) return null;
  const P = GEO[formato].panel;
  const l = f - de, n = a - de, ent = A.prog(l, 0, 22), sal = A.prog(l, n - 7, 13, A.INOUT), q = Math.min(1, l / n);
  const claves = typeof cam === 'function' ? null : (cam || [[0, {x: P.w / 2, y: P.h / 2, s: 1}]]).reduce((o, [k, v]) => [...o, [o.length ? Math.max(k, o[o.length - 1][0] + 1) : k, v]], []);
  const c = claves ? pista(l, claves) : cam(l);
  const ry = (-4 + 8 * q) * deriva + (1 - ent) * 14, rx = (1.8 - 3 * q) * deriva;
  return (
    <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', opacity: Math.min(A.prog(l, 0, 8, lin), 1 - sal), filter: A.borroso((1 - ent) * 9 + sal * 8),
      transform: `translateZ(${(1 - ent) * -520 + sal * 380}px) rotateX(${rx}deg) rotateY(${ry}deg)`}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: P.w, height: P.h, transformStyle: 'preserve-3d', transformOrigin: '0 0', transform: `translate(${P.w / 2}px, ${P.h / 2}px) scale(${c.s}) translate(${-c.x}px, ${-c.y}px)`}}>{children(l, n)}</div>
    </div>
  );
};

// Pantalla de título con tres tarjetas en 3D («Los 3 errores», «Paso 1/2/3»). Va encima de quien habla desenfocado. Solo en 16:9.
// items: [{rotulo, l1, l2, imagen: (color) => nodo, enc: cuadro en que se enciende, color}]; cam: claves [[cuadro, {x, y, s, ry}]]
// sobre un lienzo de 1920 × 1080 (tarjetas centradas en x = 370, 960 y 1550; y = 610).
export const TARJ_X = [370, 960, 1550];
export const PantallaTitulo = ({f, modos, kicker, titulo, items, cam, entra: desde = []}) => {
  const v = enTitulo(f, modos);
  if (v <= 0.002) return null;
  const sale = enTitulo(f + 1, modos) < v, c = pista(f, cam);
  return (
    <div style={{position: 'absolute', inset: 0, perspective: 1500, opacity: Math.min(1, v * 1.4), filter: A.borroso((1 - v) * 14)}}>
      <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translateZ(${(1 - v) * (sale ? 520 : -640)}px) rotateY(${c.ry}deg) rotateX(${2.2 - c.ry * 0.12}deg)`}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transformStyle: 'preserve-3d', transformOrigin: '0 0', transform: `translate(960px, 540px) scale(${c.s}) translate(${-c.x}px, ${-c.y}px)`}}>
          <div style={{position: 'absolute', left: 0, right: 0, top: 58, textAlign: 'center', ...rot(24, K.gris), letterSpacing: '0.32em', opacity: A.prog(f, (desde[0] || 0) - 4, 8, lin)}}>{kicker}</div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 123, textAlign: 'center', fontFamily: TITULAR, fontWeight: 400, fontSize: 150, lineHeight: 1, letterSpacing: '-0.014em', textTransform: 'uppercase', color: '#f6efcf', textShadow: '0 0 2px #f6efcf, 0 0 22px #f6efcf88, 0 10px 30px rgba(0,0,0,0.5)', ...entra(f, desde[0] || 0, 12, 30)}}>{titulo}</div>
          {items.map((it, i) => {
            const d = desde[i + 1] === undefined ? (desde[0] || 0) + 6 + i * 5 : desde[i + 1], p = A.prog(f, d, 16), on = A.prog(f, it.enc, 14), col = it.color || K.acento;
            return (
              <div key={i} style={{position: 'absolute', left: TARJ_X[i] - 250, top: 330, width: 500, height: 560, transformStyle: 'preserve-3d', opacity: A.prog(f, d, 7, lin),
                transform: `translateZ(${(1 - p) * -700 + on * 46 + (i === 1 ? 0 : -60)}px) translateY(${(1 - p) * 60}px) rotateY(${(i - 1) * -19 * (1 - on * 0.6)}deg)`, filter: A.borroso((1 - p) * 10)}}>
                <div style={{position: 'absolute', inset: 0, borderRadius: 30, overflow: 'hidden', background: 'rgba(14,14,20,0.82)', border: `1.5px solid rgba(255,255,255,${0.26 + on * 0.3})`, boxShadow: `0 40px 90px rgba(0,0,0,0.6), 0 0 ${70 * on}px ${col}55`}}>
                  <div style={{position: 'absolute', left: 0, top: 0, width: 500, height: 300, overflow: 'hidden', filter: `grayscale(${1 - on}) brightness(${A.mix(0.8, 1, on)}) blur(${A.mix(3, 1.2, on)}px)`}}>{it.imagen()}</div>
                  <div style={{position: 'absolute', left: 0, top: 170, width: 500, height: 132, background: 'linear-gradient(180deg, rgba(14,14,20,0) 0%, rgba(14,14,20,0.96) 100%)'}} />
                  <div style={{position: 'absolute', left: 34, top: 322, display: 'flex', alignItems: 'flex-end', gap: 16}}>
                    <span style={num(96, on > 0.5 ? col : 'rgba(255,255,255,0.78)')}>{i + 1}</span><span style={{...rot(21, on > 0.5 ? '#fff' : K.gris), marginBottom: 14}}>{it.rotulo}</span>
                  </div>
                  <div style={{position: 'absolute', left: 36, top: 438, ...tx(37, '#fff', 600), lineHeight: 1.18, opacity: on, transform: `translateY(${(1 - on) * 12}px)`}}>{it.l1}<br />{it.l2}</div>
                  <div style={{position: 'absolute', left: 36, top: 450, opacity: (1 - on) * 0.9}}>{[300, 210].map((w) => <div key={w} style={{width: w, height: 16, borderRadius: 8, background: 'rgba(255,255,255,0.2)', marginBottom: 20}} />)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Piezas mínimas: texto, tarjeta de línea fina, entrada, línea que se dibuja.
export const tx = (px, color = K.blanco, peso = 500) => ({fontFamily: peso > 500 ? INTER : GROTESCA, fontWeight: peso, fontSize: px, lineHeight: 1.15, letterSpacing: '-0.01em', color, whiteSpace: 'nowrap'});
export const rot = (px = 17, color = K.gris) => ({fontFamily: MONO, fontWeight: 500, fontSize: px, letterSpacing: '0.1em', textTransform: 'uppercase', color, whiteSpace: 'nowrap'});
export const num = (px, color = K.blanco) => ({fontFamily: PIXEL, fontSize: px, lineHeight: 1, color, whiteSpace: 'nowrap'});
export const caja = (x, y, w, h, o = {}) => ({position: 'absolute', left: x, top: y, width: w, height: h, boxSizing: 'border-box', borderRadius: 20, background: K.tarjeta, border: `1.5px solid ${K.linea}`, ...o});
export const en = (x, y, o = {}) => ({position: 'absolute', left: x, top: y, ...o});
export const entra = (l, desde, dur = 13, dy = 20) => {
  const p = A.prog(l, desde, dur);
  return {opacity: A.prog(l, desde, 6, lin), transform: `translateY(${(1 - p) * dy}px) scale(${A.mix(0.955, 1, p)})`, filter: A.borroso((1 - p) * 6)};
};
export const Trazo = ({d, l, desde, dur = 16, color = K.acento, ancho = 3, punteado, w = PANEL.w, h = PANEL.h, style}) => (
  <svg width={w} height={h} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', ...style}}>
    {punteado ? <path d={d} fill="none" stroke={color} strokeWidth={ancho} strokeDasharray="7 9" strokeLinecap="round" opacity={A.prog(l, desde, dur, lin)} />
      : <path d={d} fill="none" stroke={color} strokeWidth={ancho} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - A.prog(l, desde, dur, A.INOUT)} />}
  </svg>
);
export const Punto = ({x, y, r = 7, color = K.acento, o = 1}) => <div style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: color, opacity: o, boxShadow: `0 0 ${r * 2}px ${color}`}} />;
export const Etiqueta = ({children, color = K.acento, px = 22, style}) => <span style={{...tx(px, color, 600), padding: '6px 14px', borderRadius: 999, border: `1.5px solid ${color}`, background: 'rgba(10,10,13,0.6)', ...style}}>{children}</span>;
export const borde = (on) => `1.5px solid rgba(${on > 0 ? ACENTO_RGB : '255,255,255'},${0.14 + on * 0.86})`;

// Logo sobre ficha clara (los logos de un color vienen oscuros).
export const Ficha = ({n, tam = 56, style}) => <div style={{width: tam, height: tam, borderRadius: tam * 0.24, background: K.crema, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', ...style}}><Logo n={n} tam={tam * 0.62} /></div>;

// Frases clave cuando quien habla está solo a cuadro: blancas, sin caja, las palabras clave en negrita (entre asteriscos).
// Cada frase es literal de lo que dice; sus palabras aparecen con la voz y la frase se queda hasta que termina.
export const Frases = ({f, palabras, lista, formato = 'largo'}) => {
  const fr = useMemo(() => {
    const ws = palabras.map((w) => norm(w.x)); let desde = 0;
    const out = lista.map(([texto, o = {}]) => {
      const toks = texto.split('*').flatMap((t, i) => t.trim().split(/\s+/).filter(Boolean).map((x) => ({x, clave: i % 2 === 1})));
      const obj = toks.map((t) => norm(t.x)); let i = desde;
      while (i <= ws.length - obj.length && !obj.every((x, j) => ws[i + j] === x)) i++;
      if (i > ws.length - obj.length) throw new Error('Frase que no está en la transcripción: ' + texto);
      desde = i + obj.length;
      return {toks: toks.map((t, j) => ({...t, c: Math.round(palabras[i + j].t * FPS) - 1})), ini: Math.round(palabras[i].t * FPS) - 2, fin: Math.round(palabras[i + obj.length - 1].e * FPS) + 20, ...o};
    });
    out.forEach((x, k) => { if (out[k + 1] && out[k + 1].ini < x.fin + 4) x.fin = out[k + 1].ini; });
    return out;
  }, [palabras, lista]);
  const t = fr.find((x) => f >= x.ini && f < x.fin);
  if (!t) return null;
  const G = GEO[formato], px = t.grande ? G.px[1] : G.px[0];
  return (
    <div style={{position: 'absolute', ...G.frases, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: px * 0.27, rowGap: 6, fontFamily: INTER, fontSize: px, lineHeight: 1.16, letterSpacing: '-0.015em',
      textShadow: '0 3px 26px rgba(0,0,0,0.85), 0 1px 4px rgba(0,0,0,0.8)', opacity: 1 - A.prog(f, t.fin - 5, 5, lin)}}>
      {t.toks.map((w, i) => { const p = A.prog(f, w.c, 7); return <span key={i} style={{display: 'inline-block', fontWeight: w.clave ? 700 : 500, color: w.clave ? '#fff' : 'rgba(255,255,255,0.88)', opacity: A.prog(f, w.c, 4, lin), transform: `translateY(${(1 - p) * 14}px)`, filter: A.borroso((1 - p) * 5)}}>{w.x}</span>; })}
    </div>
  );
};

// Efecto de sonido muy bajo, para que la transición se sienta sin distraer.
export const Sfx = ({en: desde, n = 'whoosh', vol = 0.12}) => <Sequence from={Math.max(0, desde)} durationInFrames={30} layout="none"><Audio src={staticFile(`sfx/${n}.wav`)} volume={vol} /></Sequence>;

// ---------- Piezas pequeñas que se repitieron entre bloques ----------
export const lin = (t) => t;
export const tramos = (l, xs, ys) => interpolate(l, xs, ys, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
// Icono de Lucide en negro, para superficies claras (interfaces reales de fondo blanco).
export const IconoOscuro = ({n, tam = 24, style}) => <Logo n={n} tam={tam} carpeta="iconos" style={style} />;
// El puntero que guía un tutorial paso a paso: clic = 0..1 dibuja la onda del clic.
export const Cursor = ({x, y, clic = -1}) => (
  <div style={{position: 'absolute', left: x, top: y}}>
    <div style={{position: 'absolute', left: -26, top: -26, width: 52, height: 52, borderRadius: '50%', border: '3px solid #fff', boxSizing: 'border-box', opacity: clic >= 0 && clic < 1 ? 1 - clic : 0, transform: `scale(${0.35 + Math.max(0, clic) * 0.9})`}} />
    <svg width={34} height={40} viewBox="0 0 17 20" style={{position: 'absolute', left: -3, top: -2, filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.55))'}}><path d="M1 1 L1 16 L5 12.5 L8 19 L10.5 18 L7.6 11.6 L13 11.6 Z" fill="#fff" stroke="#111" strokeWidth="1.2" strokeLinejoin="round" /></svg>
  </div>
);
// Flecha que se dibuja: d es el trazo; (x, y, ang) la punta.
export const Flecha = ({d, x, y, ang = 0, l, desde, dur: dd = 12, color = K.acento}) => (
  <>
    <Trazo d={d} l={l} desde={desde} dur={dd} color={color} ancho={4} />
    <svg width={10} height={10} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: A.prog(l, desde + dd - 3, 4, lin)}}><polygon points="0,-10 17,0 0,10" fill={color} transform={`translate(${x} ${y}) rotate(${ang})`} /></svg>
  </>
);
// Dos puntos de luz que recorren en bucle el tramo de a = [x, y] a b = [x, y]: algo fluye entre dos piezas.
export const Viaja = ({a, b, l, desde = 0, hasta = 1e9, per = 36, r = 6}) => (l < desde || l > hasta ? null : [0, 0.5].map((k) => { const u = ((l - desde) / per + k) % 1; return <Punto key={k} x={A.mix(a[0], b[0], u)} y={A.mix(a[1], b[1], u)} r={r} o={Math.min(1, u * 5, (1 - u) * 5)} />; }));
export const Palomita = ({tam = 40, on = 1}) => <div style={{width: tam, height: tam, borderRadius: '50%', boxSizing: 'border-box', border: `2px solid ${on > 0.5 ? K.acento : K.tenue}`, background: on > 0.5 ? K.acento : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none'}}>{on > 0.5 ? <Icono n="check" tam={tam * 0.6} /> : null}</div>;
// Texto que se escribe con la voz (un prompt en una interfaz real): segs = [[texto, cuadro en que empieza a decirlo, cuadro en que termina]].
export const escribe = (segs, l) => segs.map(([t, a, b]) => t.slice(0, Math.max(0, Math.round(t.length * Math.min(1, (l - a) / Math.max(1, b - a)))))).join('');
