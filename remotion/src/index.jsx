// Todas las composiciones, para verlas en el estudio: npm run studio
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {EjemploLargoB1, DUR_EJEMPLO_LARGO_B1} from './ejemplo-largo/Bloque1';
import {EjemploCortoB1, DUR_EJEMPLO_CORTO_B1} from './ejemplo-corto/Bloque1';

registerRoot(() => (
  <>
    <Composition id="EjemploLargoB1" component={EjemploLargoB1} durationInFrames={DUR_EJEMPLO_LARGO_B1} fps={30} width={1920} height={1080} />
    <Composition id="EjemploCortoB1" component={EjemploCortoB1} durationInFrames={DUR_EJEMPLO_CORTO_B1} fps={30} width={1080} height={1920} />
  </>
));
