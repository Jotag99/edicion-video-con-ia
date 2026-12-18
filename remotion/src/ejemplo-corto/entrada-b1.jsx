// Entrada propia del bloque, para renderizarlo sin cargar los demás:
//   npx remotion render src/ejemplo-corto/entrada-b1.jsx EjemploCortoB1 out/ejemplo-corto-b1.mp4
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {EjemploCortoB1, DUR_EJEMPLO_CORTO_B1} from './Bloque1';

registerRoot(() => <Composition id="EjemploCortoB1" component={EjemploCortoB1} durationInFrames={DUR_EJEMPLO_CORTO_B1} fps={30} width={1080} height={1920} />);
