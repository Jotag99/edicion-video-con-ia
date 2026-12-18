// Bloque de ejemplo en horizontal (16:9, 1920 × 1080). Enseña los dos encuadres y la transición entre ellos:
// la toma a cuadro completo con frases clave, y lado a lado con un gráfico a la izquierda.
// Para tu video: copia esta carpeta con el nombre de tu video (NOMBRE en cortes.py). montaje.py deja aquí
// datos-bN.json y, con --video, el clip de cada bloque en public/media/<NOMBRE>/bN.mp4.
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import datos from './datos-b1.json';
import * as A from '../sistema/apoyo';
import {K, cronos, enLado, Presentador, Panel, Escena, Frases, Sfx, Trazo, Icono, tx, rot, caja, en, entra, borde, tramos, lin} from '../sistema/bloques';

// T('frase') = cuadro en el que se empieza a decir; E('s02') = [inicio, fin] de la escena.
const {T, E, dur} = cronos(datos);
export const DUR_EJEMPLO_LARGO_B1 = dur;

// Cuándo cambia el encuadre. Entre uno y otro siempre hay transición: la toma se encoge o vuelve a crecer.
const cLado = E('s02')[0], cSolo = E('s03')[0];
const MODOS = [[0, 'solo'], [cLado, 'lado'], [cSolo, 'solo']];
// Frases clave a cuadro completo: literales de lo que se dice, con las palabras clave entre asteriscos.
const FRASES = [['Este es un *bloque de ejemplo*', {grande: true}], ['Aquí va *tu grabación* a cuadro completo'], ['con las *frases clave* escritas'], ['Y al terminar la toma *vuelve a crecer*']];

// La escena del lado izquierdo, sobre un lienzo de 1150 × 888. l = cuadros desde que entra la escena.
// Cada pieza entra cuando se dice su frase; lo que todavía falta se ve antes como hueco punteado.
const PASOS = [['camara', 'Grabación', 'tu toma, tal cual'], ['tijera', 'Cortes', 'sin silencios ni errores'], ['grafica', 'Gráficos', 'lo que se ve en cada frase']];
const cues = (de) => ({uno: T('Primero una pieza') - de, dos: T('después otra') - de, linea: T('y una línea') - de, cam: T('La cámara se acerca') - de, imp: T('lo importante') - de});
const Proceso = ({l, de}) => {
  const c = cues(de), llega = [c.uno, c.dos, c.cam - 2], foco = A.prog(l, c.imp, 12), sale = 1 - A.prog(l, c.cam - 10, 8, lin);   // el título se va cuando la cámara se acerca
  return (
    <>
      <div style={{opacity: sale}}>
        <div style={{...en(40, 150), ...rot(21), ...entra(l, 6, 12, 14)}}>De la grabación al video</div>
        <div style={{...en(40, 190), ...tx(68, K.blanco, 600), ...entra(l, 10, 14, 20)}}>Tres pasos</div>
        <div style={{...en(40, 630), ...tx(27, K.gris), ...entra(l, c.linea + 12, 12, 10)}}>Cada pieza entra cuando se dice su frase.</div>
      </div>
      {PASOS.map(([icono, titulo, sub], i) => {
        const p = A.prog(l, llega[i], 12), on = i === 2 ? foco : 0;
        return (
          <div key={i} style={{...caja(40 + i * 375, 330, 320, 250, {background: p > 0.5 ? K.tarjeta : 'transparent', border: p > 0.5 ? borde(on) : '2px dashed rgba(255,255,255,0.42)'}), ...entra(l, 22 + i * 5, 12, 14)}}>
            <div style={{position: 'absolute', inset: 0, opacity: p, transform: `translateY(${(1 - p) * 12}px)`}}>
              <div style={en(32, 34)}><Icono n={icono} tam={54} /></div>
              <div style={{...en(32, 118), ...tx(40, K.blanco, 600)}}>{titulo}</div>
              <div style={{...en(32, 178), ...tx(21, K.gris)}}>{sub}</div>
            </div>
          </div>
        );
      })}
      <Trazo d="M360 455 H415" l={l} desde={c.linea} dur={10} color={K.blanco} />
      <Trazo d="M735 455 H790" l={l} desde={c.linea + 6} dur={10} color={K.blanco} />
    </>
  );
};
// La cámara: claves [[cuadro, {x, y, s}]] sobre el lienzo. Deriva despacio y se acerca a lo importante.
const cam = (de, n) => { const c = cues(de); return [[0, {x: 575, y: 444, s: 1}], [c.cam - 8, {x: 575, y: 440, s: 1.03}], [c.cam + 16, {x: 850, y: 450, s: 1.24}], [n, {x: 856, y: 452, s: 1.28}]]; };
// Un toque muy bajo en cada pieza que entra y un soplo en cada cambio de encuadre.
const TICS = [T('primero una pieza'), T('después otra'), T('y una línea'), T('La cámara se acerca') - 2];

export const EjemploLargoB1 = () => {
  const f = useCurrentFrame(), p = enLado(f, MODOS);
  return (
    <AbsoluteFill style={{background: K.fondo}}>
      <A.Fondo paso={36} />
      <Panel><Escena f={f} de={cLado} a={cSolo} cam={cam(cLado, cSolo - cLado)}>{(l) => <Proceso l={l} de={cLado} />}</Escena></Panel>
      <Presentador f={f} src={staticFile('media/ejemplo-largo/b1.mp4')} modos={MODOS} />
      <div style={{opacity: 1 - p}}><Frases f={f} palabras={datos.palabras} lista={FRASES} /></div>
      <A.Acabado grano={0.05} vineta={0.22} />
      {[cLado, cSolo].map((c) => <Sfx key={c} en={c - 5} n="whoosh" vol={0.12} />)}
      {TICS.map((c) => <Sfx key={c} en={c} n="tick" vol={0.075} />)}
      <AbsoluteFill style={{background: '#000', opacity: tramos(f, [dur - 14, dur - 1], [0, 1])}} />
    </AbsoluteFill>
  );
};
