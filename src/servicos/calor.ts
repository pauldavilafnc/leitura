/** De frio a quente: azul e verde-água abaixo da meta, amarelo com a meta batida, laranja e vermelho conforme chega perto do recorde da pessoa. */
export function calor(paginas: number, meta: number, recorde: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (paginas <= 0) return 0; if (paginas < meta) return paginas * 2 < meta ? 1 : 2;
  const f = Math.log(paginas / meta) / Math.log(Math.max(3, recorde / meta)); return f < .3 ? 3 : f < .75 ? 4 : 5;
}
