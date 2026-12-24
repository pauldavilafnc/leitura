/** Silhuetas do Ravenhall, usadas no cenário, na introdução e no botão de tema. Caixa de 400 por 340. */
const torre = (x: number, l: number, topo: number, agulha: number) => { const c = l * .13, a = x + l / 2, d = (l + 2 * c) / 7; let am = ''; for (let i = 0; i < 4; i++) am += `v-5h${d.toFixed(1)}v5h${i < 3 ? d.toFixed(1) : 0}`; return `M${x} 340V${topo + 14}l${-c} -8v-1${am}v1l${-c} 8V340zM${x + l * .08} ${topo}L${a} ${topo - agulha}L${x + l * .92} ${topo}zM${a - .8} ${topo - agulha + 6}v-14h1.6v14z`; };
export const CASTELO = [torre(46, 40, 150, 92), torre(30, 16, 205, 46), torre(92, 15, 190, 44), torre(172, 52, 96, 96), torre(160, 14, 150, 40), torre(222, 14, 142, 42), torre(312, 36, 172, 88), torre(300, 13, 226, 34), torre(350, 13, 218, 36), torre(128, 20, 186, 48), torre(272, 18, 196, 50),
  'M78 340V226h52v-14l22-34 22 34v128zM226 340V214l26-44 26 44v126zM270 340V238h52v102zM0 340c40-22 70-30 110-32h190c44 4 72 12 100 32z'].join('');
const lanceta = (x: number, y: number, l: number, h: number) => `M${x} ${y + h}V${y + l}Q${x} ${y + l * .3} ${x + l / 2} ${y}Q${x + l} ${y + l * .3} ${x + l} ${y + l}V${y + h}z`;
export const JANELAS = [[62, 176, 7, 18], [62, 214, 7, 18], [186, 124, 7, 20], [203, 124, 7, 20], [194, 168, 8, 24], [326, 200, 7, 18], [326, 236, 7, 18], [147, 214, 9, 26], [247, 206, 10, 30], [100, 246, 6, 16], [112, 246, 6, 16], [288, 256, 6, 16], [192, 286, 16, 54]].map(([a, b, c, d]) => lanceta(a, b, c, d)).join('');
/** Morcego ou corvo distante, centrado na origem. */
export const VOO = 'M0 2C-2-1-5-2-8-1-11-4-15-4-19-1c4-.4 6 .6 7 3 3-1.500 6-1 8 1L0 7l4-4c2-2 5-2.500 8-1 1-2.400 3-3.400 7-3-4-3-8-3-11 0-3-1-6 0-8 3z';
/** Arco ogival: retângulo com ponta formada por dois arcos. */
export const ogiva = (x: number, y: number, l: number, h: number) => { const s = y + l * .866; return `M${x} ${y + h}V${s}A${l} ${l} 0 0 1 ${x + l / 2} ${y}A${l} ${l} 0 0 1 ${x + l} ${s}V${y + h}z`; };
