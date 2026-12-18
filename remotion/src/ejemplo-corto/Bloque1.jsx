// Bloque de ejemplo en vertical (9:16, 1080 × 1920). Los mismos dos encuadres con formato="corto": la toma a cuadro
// completo, o la pantalla partida, con el gráfico arriba y la toma abajo, tal cual. Nunca en burbuja.
// La grabación tiene que ser vertical. El resto es igual que en horizontal: mismos datos, mismo cortes.py.
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import datos from './datos-b1.json';
import * as A from '../sistema/apoyo';
import {K, cronos, enLado, Presentador, Panel, Escena, Frases, Sfx, Icono, Palomita, tx, rot, caja, en, entra, tramos, lin} from '../sistema/bloques';

const {T, E, dur} = cronos(datos);
export const DUR_EJEMPLO_CORTO_B1 = dur;

const cParte = E('s02')[0], cSolo = E('s03')[0];
const MODOS = [[0, 'solo'], [cParte, 'lado'], [cSolo, 'solo']];
const FRASES = [['Lo mismo *en vertical*', {grande: true}], ['La toma ocupa *todo el cuadro*'], ['y las frases *van abajo*'], ['Y vuelve al *cuadro completo*']];

// La escena de arriba, sobre un lienzo de 960 × 700: un teléfono en pequeño que se parte igual que la pantalla.
const cues = (de) => ({arriba: T('arriba el gráfico') - de, abajo: T('abajo la toma') - de});
const Partida = ({l, de}) => {
  const c = cues(de), a = A.prog(l, c.arriba, 12), b = A.prog(l, c.abajo, 12);
  return (
    <>
      <div style={{...caja(80, 48, 340, 604, {borderRadius: 34, overflow: 'hidden'}), ...entra(l, 6, 14, 20)}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: 340, height: 302, opacity: A.mix(0.25, 1, a)}}>
          <div style={{...en(30, 28), ...rot(21)}}>Gráfico</div>
          {[110, 180, 140].map((h, i) => <div key={i} style={{position: 'absolute', left: 70 + i * 74, bottom: 40, width: 52, height: h, borderRadius: 8, background: i === 1 ? K.acento : K.blanco, transformOrigin: '50% 100%', transform: `scaleY(${A.prog(l, c.arriba + 2 + i * 3, 12)})`}} />)}
        </div>
        <div style={{position: 'absolute', left: 0, top: 302, width: 340, height: 2, background: K.linea}} />
        <div style={{position: 'absolute', left: 0, top: 304, width: 340, height: 300, opacity: A.mix(0.25, 1, b)}}>
          <div style={{...en(30, 24), ...rot(21)}}>Toma</div>
          <div style={{...en(110, 96), transform: `scale(${A.mix(0.9, 1, b)})`}}><Icono n="persona" tam={120} /></div>
        </div>
      </div>
      <div style={{...en(490, 130), ...tx(60, K.blanco, 600), lineHeight: 1.1, ...entra(l, 10, 14, 20)}}>La pantalla<br />se parte</div>
      {[['Arriba, el gráfico', a, c.arriba], ['Abajo, la toma', b, c.abajo]].map(([t, on, d], i) => (
        <div key={i} style={{...en(490, 330 + i * 84), display: 'flex', alignItems: 'center', gap: 18, ...entra(l, 18 + i * 4, 12, 12)}}>
          <Palomita tam={44} on={on} /><span style={tx(35, on > 0.5 ? K.blanco : K.gris, on > 0.5 ? 600 : 500)}>{t}</span>
        </div>
      ))}
    </>
  );
};
const cam = (n) => [[0, {x: 480, y: 350, s: 1}], [n, {x: 480, y: 344, s: 1.05}]];

export const EjemploCortoB1 = () => {
  const f = useCurrentFrame(), p = enLado(f, MODOS);
  return (
    <AbsoluteFill style={{background: K.fondo}}>
      <A.Fondo paso={36} />
      <Panel formato="corto"><Escena formato="corto" f={f} de={cParte} a={cSolo} cam={cam(cSolo - cParte)}>{(l) => <Partida l={l} de={cParte} />}</Escena></Panel>
      <Presentador formato="corto" f={f} src={staticFile('media/ejemplo-corto/b1.mp4')} modos={MODOS} />
      <div style={{opacity: 1 - p}}><Frases formato="corto" f={f} palabras={datos.palabras} lista={FRASES} /></div>
      <A.Acabado grano={0.05} vineta={0.22} />
      {[cParte, cSolo].map((c) => <Sfx key={c} en={c - 5} n="whoosh" vol={0.12} />)}
      {[T('arriba el gráfico'), T('abajo la toma')].map((c) => <Sfx key={c} en={c} n="tick" vol={0.075} />)}
      <AbsoluteFill style={{background: '#000', opacity: tramos(f, [dur - 14, dur - 1], [0, 1])}} />
    </AbsoluteFill>
  );
};
