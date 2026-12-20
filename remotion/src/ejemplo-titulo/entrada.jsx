// Entrada propia del ejemplo, para renderizarlo sin cargar los demás:
//   npx remotion render src/ejemplo-titulo/entrada.jsx EjemploTitulo out/ejemplo-titulo.mp4
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {EjemploTitulo, DUR_EJEMPLO_TITULO} from './Titulo';

registerRoot(() => <Composition id="EjemploTitulo" component={EjemploTitulo} durationInFrames={DUR_EJEMPLO_TITULO} fps={30} width={1920} height={1080} />);
