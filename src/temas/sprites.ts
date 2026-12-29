import corpo from '../../public/mascote/corpo.webp';
import cabeca from '../../public/mascote/cabeca.webp';
import pupila0 from '../../public/mascote/pupila0.webp';
import pupila1 from '../../public/mascote/pupila1.webp';
import palpebras from '../../public/mascote/palpebras.webp';
/** Camadas do mascote, separadas da arte original. Posições em % da imagem inteira. */
export const CORVO = { corpo, cabeca, pupilas: [{ url: pupila0, x: 54.785, y: 18.229, l: 5.957, a: 3.06, eixo: 17.9 }, { url: pupila1, x: 75.098, y: 23.242, l: 4.59, a: 1.758, eixo: 1.9 }], palpebras: { url: palpebras, x: 47.266, y: 15.495, l: 36.719, a: 11.849 } };
import asa from '../../public/mascote/asa.webp';
import olhos from '../../public/mascote/olhos.webp';
/** Recortes da mesma arte (ferramentas/corvo-camadas.py): a asa da frente, que levanta, e o branco dos olhos, para o escuro. */
export const ASA = { url: asa, x: 15, y: 37.083, l: 36.562, a: 49.583 }, OLHOS = { url: olhos, ...{ x: CORVO.palpebras.x, y: CORVO.palpebras.y, l: CORVO.palpebras.l, a: CORVO.palpebras.a } };
