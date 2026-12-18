// Lo que los bloques necesitan debajo: curvas de movimiento, cámara, tipografías, logos e iconos, fondo y acabado.
// Para ponerlo con tu marca cambia aquí las tipografías y, en bloques.jsx, los colores de K.
import React from 'react';
import {Img, staticFile, interpolate, Easing, useCurrentFrame} from 'remotion';
import {loadFont as inter} from '@remotion/google-fonts/Inter';
import {loadFont as mono} from '@remotion/google-fonts/JetBrainsMono';
import {loadFont as pixel} from '@remotion/google-fonts/Silkscreen';
import {loadFont as grotesca} from '@remotion/google-fonts/SpaceGrotesk';
import {loadFont as titular} from '@remotion/google-fonts/Anton';

// Tipografías (todas de Google Fonts, de licencia abierta): texto, rótulos, números y el titular de las pantallas de título.
export const INTER = inter('normal', {weights: ['500', '600', '700'], subsets: ['latin']}).fontFamily;
export const MONO = mono('normal', {weights: ['500', '700'], subsets: ['latin']}).fontFamily;
export const PIXEL = pixel('normal', {weights: ['400'], subsets: ['latin']}).fontFamily;
export const GROTESCA = grotesca('normal', {weights: ['500'], subsets: ['latin']}).fontFamily;
export const TITULAR = titular('normal', {weights: ['400'], subsets: ['latin']}).fontFamily;

// Movimiento. Todo depende solo del cuadro f, a 30 cuadros por segundo.
export const EXPO = Easing.bezier(0.16, 1, 0.3, 1);
export const INOUT = Easing.bezier(0.65, 0, 0.35, 1);
export const prog = (f, desde, dur, ease = EXPO) =>
  interpolate(f, [desde, desde + dur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
export const mix = (a, b, p) => a + (b - a) * p;
// Un filtro, aunque sea blur(0px), cuesta en cada cuadro: las entradas devuelven 'none' en cuanto terminan.
export const borroso = (px) => (px > 0.05 ? `blur(${px}px)` : 'none');

// Pista de cámara: claves [[cuadro, {x, y, s, ...}], ...]; lo que no se indica se hereda de la clave anterior.
const REPOSO = {x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, foco: 0, p: 1200};
export const pista = (f, claves, ease = INOUT) => {
  const ll = [];
  claves.forEach(([c, v], i) => ll.push([c, {...(i ? ll[i - 1][1] : REPOSO), ...v}]));
  if (f <= ll[0][0]) return ll[0][1];
  const u = ll[ll.length - 1];
  if (f >= u[0]) return u[1];
  const i = ll.findIndex(([c], k) => f >= c && f <= ll[k + 1][0]), [ca, a] = ll[i], [cb, b] = ll[i + 1];
  const t = interpolate(f, [ca, cb], [0, 1], {easing: ease});
  return Object.fromEntries(Object.keys(b).map((k) => [k, mix(a[k], b[k], t)]));
};

// Logo o icono en SVG. Los logos van en public/logos/<n>.svg; los iconos, en negro, en public/iconos/<n>.svg
// (Icono los pinta en blanco). Pon ahí los tuyos: cualquier SVG sirve.
export const Logo = ({n, tam = 56, mono: esMono = false, carpeta = 'logos', style}) => (
  <Img src={staticFile(`${carpeta}/${n}.svg`)} style={{width: tam, height: tam, display: 'block', filter: esMono ? 'invert(1)' : 'none', ...style}} />
);
export const Icono = ({n, tam = 32, style}) => <Logo n={n} tam={tam} mono carpeta="iconos" style={style} />;

// Fondo: casi negro, con una retícula de puntos muy tenue.
export const Fondo = ({children, paso = 28}) => (
  <div style={{position: 'absolute', inset: 0, background: '#0a0a0d'}}>
    <div style={{position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)', backgroundSize: `${paso}px ${paso}px`}} />
    {children}
  </div>
);

// Acabado: viñeta y grano fino sobre todo el cuadro, para que gráficos y cámara parezcan una sola imagen.
export const Acabado = ({grano = 0.09, vineta = 0.5}) => {
  const f = useCurrentFrame();
  return (
    <>
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 52%, rgba(0,0,0,${vineta}) 100%)`}} />
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, opacity: grano, mixBlendMode: 'overlay'}}>
        <filter id="grano"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed={f % 97} /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="100%" height="100%" filter="url(#grano)" />
      </svg>
    </>
  );
};
