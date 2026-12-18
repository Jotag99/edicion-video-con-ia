// Entrada propia del bloque, para renderizarlo sin cargar los demás:
//   npx remotion render src/ejemplo-largo/entrada-b1.jsx EjemploLargoB1 out/ejemplo-largo-b1.mp4
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {EjemploLargoB1, DUR_EJEMPLO_LARGO_B1} from './Bloque1';

registerRoot(() => <Composition id="EjemploLargoB1" component={EjemploLargoB1} durationInFrames={DUR_EJEMPLO_LARGO_B1} fps={30} width={1920} height={1080} />);
