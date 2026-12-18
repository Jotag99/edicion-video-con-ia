// Paso 4 · Video final: el video aprobado, su entrega y la limpieza de lo pesado.
import { h, media, icono, boton, copiar } from './nucleo.js';
import { promptEntrega, verPrompt } from './pasos.js';

export async function vistaFinal(ctx, d) {
  const F = d.final, V = d.revision, todo = !!(F.copia && F.limpieza);
  const paso = (ok, titulo, detalle) => h('li', { class: ok ? 'listo' : '' }, h('i', {}, ok ? icono('ok') : ''), h('div', {}, h('b', {}, titulo), h('span', {}, detalle)));
  ctx.vista.append(h('div', { class: 'ancho' },
    h('div', { class: 'cab-vista' }, h('div', {}, h('span', { class: 'mono' }, 'Paso 4 de 4'), h('h1', {}, 'Video final'),
      h('p', {}, todo ? 'Este video está terminado: aprobado, entregado y sin archivos pesados de sobra.' : F.copia ? 'Ya aprobaste este video y está entregado. Solo falta limpiar lo pesado.' : 'Ya aprobaste este video. Solo falta que tu agente lo entregue y limpie lo pesado.'))),
    h('div', { class: 'final', style: '--i:1' },
      h('div', { class: 'vidrio final-video' }, h('video', { src: media(V.video), controls: true, playsinline: true, preload: 'metadata' })),
      h('aside', { class: 'vidrio final-lista' },
        h('ol', { class: 'hitos' },
          paso(true, 'Aprobado como final', `Versión ${F.version} · ${F.fecha || ''}`),
          paso(!!F.copia, 'Entregado', F.copia ? F.copia.slice(F.copia.indexOf('/entregas/') + 1) : 'Falta la copia en entregas/Editados por tu agente.'),
          paso(!!F.limpieza, 'Limpieza hecha', F.limpieza ? `${F.limpieza.fecha} · ${F.limpieza.liberado} liberados` : 'Falta borrar lo pesado. Tu agente te enseña la lista antes de borrar nada.')),
        todo ? h('span', { class: 'chip verde' }, icono('ok'), 'Todo listo') : [
          h('p', { class: 'final-nota' }, 'Pégale este prompt a tu agente: termina la entrega y te enseña qué va a limpiar antes de borrar nada.'),
          boton('grande primario', 'Copiar prompt de entrega', 'copiar', () => copiar(promptEntrega(d))),
          boton('', 'Ver el prompt', 'ojo', () => verPrompt(promptEntrega(d)))],
        h('a', { class: 'btn', href: `#/v/${d.slug}/revision` }, icono('atras'), h('span', {}, 'Volver a Refinamiento'))))));
  ctx.estado('');
  return null;
}
