import type { Nota } from '../tipos/modelos';
/** Lugar da nota na lista. Quem nunca organizou vê a mais recente primeiro; depois de arrastar, vale a ordem escolhida e as novas entram no topo. */
export const lugar = (n: Nota) => n.ordem ?? n.atualizadoEm;
export const porLugar = (a: Nota, b: Nota) => Number(!!b.fixada) - Number(!!a.fixada) || lugar(b) - lugar(a);
/**
 * Recebe os ids da lista na ordem nova e devolve só as notas que precisam ser gravadas. Os lugares já ocupados são redistribuídos entre as mesmas notas,
 * então as que não estão na tela (filtro, arquivo) não saem do lugar. Todas ganham lugar fixo, para uma edição não desfazer a organização.
 */
export function reordenar(todas: Nota[], ids: string[]): Nota[] {
  const mapa = new Map(todas.map((n) => [n.id, n])), novo = new Map(todas.map((n) => [n.id, lugar(n)]));
  for (const fixada of [true, false]) { const g = ids.filter((id) => mapa.has(id) && !!mapa.get(id)!.fixada === fixada), v = g.map((id) => lugar(mapa.get(id)!)).sort((a, b) => b - a); v.forEach((x, i) => { if (i && x >= v[i - 1]) v[i] = v[i - 1] - 1; }); g.forEach((id, i) => novo.set(id, v[i])); }
  return todas.flatMap((n) => (n.ordem === novo.get(n.id) ? [] : [{ ...n, ordem: novo.get(n.id)! }]));
}
