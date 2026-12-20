// Ejemplo de la pantalla de capítulo (16:9, 1920 × 1080): la toma se desenfoca y se oscurece, entra el título con tres
// tarjetas, la cámara se acerca a la que toca, que se enciende, y la toma vuelve a cuadro completo.
// Sirve para abrir un video con el mapa de lo que viene y para volver a él al empezar cada parte, con una tarjeta más
// encendida cada vez. Solo existe en horizontal.
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import datos from './datos.json';
import * as A from '../sistema/apoyo';
import {K, cronos, enTitulo, Presentador, PantallaTitulo, Frases, Sfx, Icono, rot, en, tramos} from '../sistema/bloques';

// T('frase') = cuadro en el que se empieza a decir; E('s02') = [inicio, fin] de la escena.
const {T, E, dur} = cronos(datos);
export const DUR_EJEMPLO_TITULO = dur;

// 'titulo' es el tercer encuadre: quien habla sigue a cuadro completo, desenfocado y oscuro, y las tarjetas van encima.
const vuelve = E('s02')[0], enc1 = T('Primero') - 4;
const MODOS = [[0, 'solo'], [8, 'titulo'], [vuelve, 'solo']];
const FRASES = [['Vamos con *ella*']];

// La imagen de cada tarjeta: un dibujo de 500 × 300 hecho con piezas. Sale en gris hasta que su tarjeta se enciende.
const Mini = ({children}) => <div style={{position: 'absolute', inset: 0, background: '#0e1118'}}>{children}</div>;
const ImgGrabacion = () => (
  <Mini>
    <div style={{...en(100, 52), width: 300, height: 180, boxSizing: 'border-box', borderRadius: 18, border: '2px solid rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icono n="camara" tam={64} /></div>
    <div style={{...en(122, 72), width: 14, height: 14, borderRadius: '50%', background: K.rojo}} />
    <div style={{...en(146, 68), ...rot(17, K.blanco)}}>rec</div>
  </Mini>
);
const ImgCortes = () => (
  <Mini>
    {[[50, 150, K.acento], [226, 96, 'rgba(255,255,255,0.22)'], [348, 102, K.acento]].map(([x, w, c]) => <div key={x} style={{...en(x, 150), width: w, height: 50, borderRadius: 10, background: c}} />)}
    <div style={en(196, 76)}><Icono n="tijera" tam={46} /></div>
    <div style={{...en(210, 132), width: 2, height: 86, background: 'rgba(255,255,255,0.6)'}} />
  </Mini>
);
const ImgGraficos = () => (
  <Mini>
    {[70, 104, 92, 150, 196].map((h, i) => <div key={i} style={{...en(74 + i * 76, 244 - h), width: 48, height: h, borderRadius: 8, background: i === 4 ? K.acento : 'rgba(255,255,255,0.24)'}} />)}
    <div style={{...en(60, 246), width: 380, height: 2, background: 'rgba(255,255,255,0.4)'}} />
  </Mini>
);
// enc = cuadro en que la tarjeta se enciende. La que ya se explicó en un bloque anterior lleva -100; la que todavía no toca, 1e9.
const PASOS = [
  {rotulo: 'Paso', l1: 'Grabación', l2: 'tu toma, tal cual', imagen: ImgGrabacion, enc: enc1},
  {rotulo: 'Paso', l1: 'Cortes', l2: 'sin silencios ni errores', imagen: ImgCortes, enc: 1e9},
  {rotulo: 'Paso', l1: 'Gráficos', l2: 'lo que se ve en cada frase', imagen: ImgGraficos, enc: 1e9},
];
// La cámara: claves [[cuadro, {x, y, s, ry}]] sobre el lienzo de 1920 × 1080. Entra girada, se asienta y se acerca a la tarjeta que toca.
const CAM = [[1, {x: 960, y: 500, s: 0.92, ry: -13}], [32, {x: 960, y: 540, s: 1.0, ry: -3}], [enc1 + 16, {x: 430, y: 605, s: 1.5, ry: 5}], [vuelve + 4, {x: 410, y: 610, s: 1.62, ry: 6}]];

export const EjemploTitulo = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: K.fondo}}>
      <Presentador f={f} src={staticFile('media/ejemplo-largo/b1.mp4')} modos={MODOS} />
      <PantallaTitulo f={f} modos={MODOS} kicker="de la grabación al video" titulo="Los 3 pasos" items={PASOS} cam={CAM} entra={[10]} />
      <div style={{opacity: 1 - Math.min(1, enTitulo(f, MODOS) * 3)}}><Frases f={f} palabras={datos.palabras} lista={FRASES} /></div>
      <A.Acabado grano={0.05} vineta={0.22} />
      {MODOS.slice(1).map(([c]) => <Sfx key={c} en={c - 7} n="whoosh" vol={0.12} />)}
      <Sfx en={enc1} n="tick" vol={0.075} />
      <AbsoluteFill style={{background: '#000', opacity: tramos(f, [dur - 14, dur - 1], [0, 1])}} />
    </AbsoluteFill>
  );
};
