/** Letras de 5 por 7 pontos, desenhadas aqui, só as que o título do jogo usa. */
const L: Record<string, string> = { A: '01110 10001 10001 11111 10001 10001 10001', N: '10001 11001 11001 10101 10011 10011 10001', O: '01110 10001 10001 10001 10001 10001 01110', I: '11111 00100 00100 00100 00100 00100 11111', T: '11111 00100 00100 00100 00100 00100 00100', E: '11111 10000 10000 11110 10000 10000 11111', D: '11110 10001 10001 10001 10001 10001 11110', S: '01111 10000 10000 01110 00001 00001 11110', R: '11110 10001 10001 11110 10100 10010 10001', Ç: '01111 10000 10000 10000 10000 10000 01111 00100 01100' };
export function escrever(g: CanvasRenderingContext2D, s: string, meio: number, y: number, k: number, cor: string, sombra: string) {
  let x = Math.round(meio - (s.length * 6 - 1) * k / 2); const ponto = (c: string, dx: number, dy: number, cor: string) => { g.fillStyle = cor; L[c].split(' ').forEach((l, b) => [...l].forEach((v, a) => { if (v === '1') g.fillRect(x + a * k + dx, y + b * k + dy, k, k); })); };
  for (const c of s) { if (L[c]) { ponto(c, k, k, sombra); ponto(c, 0, 0, cor); } x += 6 * k; }
}
