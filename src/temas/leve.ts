/**
 * Desenho direto para o aplicativo Android.
 * Sombra desfocada e imagem em SVG fazem a placa gráfica parar no meio da tela, desenhar em outra área e voltar.
 * No WebView de aparelhos simples (visto no Moto G06), pedaços do que já estava pronto se perdem nessa volta
 * e aparecem como blocos coloridos. Aqui as sombras viram só as de contorno nítido, e a moldura vira imagem comum.
 */
const camadas = (v: string) => { const o: string[] = []; let n = 0, a = ''; for (const c of v) { if (c === '(') n++; if (c === ')') n--; if (c === ',' && !n) { o.push(a); a = ''; } else a += c; } return [...o, a]; };
/** Tira de uma lista de sombras as que têm desfoque: é o terceiro comprimento de cada uma. */
export function sombraNitida(v: string): string {
  const o = camadas(v).filter((c) => { let s = c, t = ''; while (s !== t) { t = s; s = s.replace(/\([^()]*\)/g, ''); } return !(parseFloat((s.match(/(?:^|\s)-?[\d.]+(?:px)?(?=\s|$)/g) ?? [])[2] ?? '0') > 0); });
  return o.length ? o.join(',').trim() : 'none';
}
let feito = false;
export function sombrasNitidas() {
  if (feito) return; feito = true;
  const ver = (rs: CSSRuleList) => { for (const r of Array.from(rs)) { const s = (r as CSSStyleRule).style as CSSStyleDeclaration | undefined; if (s) { for (const p of ['box-shadow', 'text-shadow']) { const v = s.getPropertyValue(p); if (v && v !== 'none') { const n = sombraNitida(v); if (n !== v) s.setProperty(p, n, s.getPropertyPriority(p)); } } if (s.getPropertyValue('filter').includes('drop-shadow')) s.setProperty('filter', 'none'); } if ((r as CSSGroupingRule).cssRules) ver((r as CSSGroupingRule).cssRules); } };
  for (const f of Array.from(document.styleSheets)) ver(f.cssRules);
}
/** Desenha a moldura uma vez e devolve como PNG, no dobro do tamanho. */
export async function molduraPronta(svg: string): Promise<string> {
  const i = new Image(); i.src = svg.slice(5, -2); await i.decode();
  const c = document.createElement('canvas'); c.width = c.height = 126; c.getContext('2d')!.drawImage(i, 0, 0, 126, 126); return `url("${c.toDataURL()}")`;
}
