/**
 * O conteúdo do livro nunca entra direto na tela. Cada elemento é recriado a partir de uma lista
 * permitida: scripts, formulários, estilos e endereços externos ficam de fora.
 */
const DEIXA = new Set('p div span h1 h2 h3 h4 h5 h6 em i strong b u s small sub sup br hr blockquote q cite ul ol li dl dt dd table thead tbody tfoot tr td th caption a img figure figcaption pre code section article aside header footer abbr ruby rt rp del ins mark address center'.split(' '));
const TIRA = new Set('script style head title iframe object embed form input button select textarea audio video source track noscript template link meta base canvas'.split(' '));
const TROCA: Record<string, string> = { center: 'div', header: 'div', footer: 'div', article: 'section', aside: 'section', address: 'div' };

export function limparNo(origem: Node, resolver: (caminho: string) => string): DocumentFragment {
  const saida = document.createDocumentFragment();
  const andar = (n: Node, pai: Node) => {
    if (n.nodeType === 3 || n.nodeType === 4) { pai.appendChild(document.createTextNode((n.nodeValue ?? '').replace(/[\t\r\n ]+/g, ' '))); return; }
    if (n.nodeType !== 1) return;
    const e = n as Element, tag = e.localName.toLowerCase();
    if (TIRA.has(tag)) return;
    if (tag === 'image' || tag === 'img') {
      const src = e.getAttribute('src') ?? e.getAttribute('href') ?? e.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ?? '';
      if (!src || /^(https?:|\/\/)/i.test(src)) return;
      const img = document.createElement('img'); img.alt = e.getAttribute('alt') ?? '';
      if (/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(src)) img.dataset.dados = src; else img.dataset.arquivo = resolver(src);
      copiar(e, img); pai.appendChild(img); return;
    }
    let alvo = pai;
    if (DEIXA.has(tag)) {
      const novo = document.createElement(TROCA[tag] ?? tag);
      copiar(e, novo);
      // recuo de parágrafo do MOBI antigo
      if (tag === 'p') { const w = /^([\d.]+)(em|pt)$/.exec(e.getAttribute('width') ?? ''), n = w ? Number(w[1]) / (w[2] === 'pt' ? 12 : 1) : 0; if (n > 0 && n < 5) novo.style.textIndent = `${n}em`; }
      if (tag === 'a') { const h = e.getAttribute('href'); if (h) { if (/^(https?|mailto):/i.test(h)) novo.dataset.fora = h; else if (!/^[a-z]+:/i.test(h)) novo.dataset.href = h.startsWith('#') ? h : resolver(h); } const nome = e.getAttribute('name'); if (nome && !novo.dataset.id) novo.dataset.id = nome; }
      for (const k of ['colspan', 'rowspan']) { const v = Number(e.getAttribute(k)); if (v > 1 && v < 100) novo.setAttribute(k, String(v)); }
      pai.appendChild(novo); alvo = novo;
    } else if (tag === 'font' && Number(e.getAttribute('size')) > 4) { alvo = document.createElement('span'); (alvo as HTMLElement).style.fontSize = ['1.2em', '1.4em', '1.6em'][Math.min(7, Number(e.getAttribute('size'))) - 5]; pai.appendChild(alvo);
    } else if (e.id) { const m = document.createElement('span'); m.dataset.id = e.id; pai.appendChild(m); }
    for (let f = n.firstChild; f; f = f.nextSibling) andar(f, alvo);
  };
  const copiar = (de: Element, para: HTMLElement) => {
    if (de.id) para.dataset.id = de.id;
    const c = de.getAttribute('class'); if (c) para.className = c.split(/\s+/).filter(Boolean).map((x) => 'l-' + x).join(' ');
    const dir = de.getAttribute('dir'); if (dir === 'rtl' || dir === 'ltr') para.dir = dir;
    const est = de.getAttribute('style'); if (est) { const f = filtrarTexto(est); if (f) para.setAttribute('style', f); }
    const al = de.getAttribute('align'); if (de.localName === 'center' || al === 'center' || al === 'right') para.style.textAlign = al === 'right' ? 'right' : 'center';
  };
  for (let f = origem.firstChild; f; f = f.nextSibling) andar(f, saida);
  return saida;
}

/* Do estilo do livro só fica o que tem significado (itálico, centralizado, recuos). O resto é escolha de quem lê. */
const FICA = new Set(['font-style', 'font-weight', 'font-variant', 'font-variant-caps', 'text-transform', 'text-decoration', 'text-decoration-line', 'text-indent', 'vertical-align', 'list-style-type', 'white-space', 'display', 'margin-left', 'margin-right', 'margin-top', 'margin-bottom', 'font-size', 'text-align', 'letter-spacing', 'break-before', 'page-break-before']);
function filtrar(d: CSSStyleDeclaration): string {
  let s = '';
  for (let i = 0; i < d.length; i++) {
    const k = d[i], v = d.getPropertyValue(k).trim();
    if (!FICA.has(k) || !v || /url|expression|var\(/i.test(v)) continue;
    if (k === 'text-align' && !/^(center|right|end)$/.test(v)) continue;
    if (k === 'display' && !/^(none|block|inline|inline-block)$/.test(v)) continue;
    if (k === 'white-space' && !/^pre/.test(v)) continue;
    if (k === 'font-size') { const m = /^([\d.]+)(em|rem|%)$/.exec(v); if (!m) continue; const n = Number(m[1]) / (m[2] === '%' ? 100 : 1); if (n < .6 || n > 2.4 || (n > .93 && n < 1.07)) continue; s += `font-size:${n}em;`; continue; }
    if (/^(margin|text-indent|letter)/.test(k)) { const m = /^(-?[\d.]+)(em|rem|px|pt|%)$/.exec(v); if (!m) { if (v === '0px' || v === '0') s += `${k}:0;`; continue; } const n = Number(m[1]) / (m[2] === 'px' ? 16 : m[2] === 'pt' ? 12 : m[2] === '%' ? 20 : 1); if (Math.abs(n) > 6) continue; if (/top|bottom/.test(k) && n < 1.2) continue; s += `${k}:${n}em;`; continue; }
    s += `${k}:${v};`;
  }
  return s;
}
const filtrarTexto = (css: string) => { const e = document.createElement('i'); e.style.cssText = css; return filtrar(e.style); };
export function filtrarCss(css: string, escopo: string): string {
  let folha: CSSStyleSheet;
  try { folha = new CSSStyleSheet(); folha.replaceSync(css.replace(/@import[^;]+;/gi, '')); } catch { return ''; }
  let s = '';
  for (const r of Array.from(folha.cssRules)) {
    if (!(r instanceof CSSStyleRule)) continue;
    const corpo = filtrar(r.style); if (!corpo) continue;
    const sel = r.selectorText.split(',').map((x) => x.trim()).filter((x) => x && !/::|\b(html|body)\b|^\*$|#/.test(x)).map((x) => x.replace(/\.([\w-])/g, '.l-$1')).join(',');
    if (sel) s += `${escopo} :is(${sel}){${corpo}}\n`;
  }
  return s;
}
export const nLetras = (n: Node) => n.textContent?.length ?? 0;

/** Corta capítulos enormes em blocos, sempre entre parágrafos, para o celular não travar ao montar a página. */
export function dividir(raiz: DocumentFragment, limite = 36_000): DocumentFragment[] {
  if (nLetras(raiz) <= limite) return [raiz];
  const partes: DocumentFragment[] = [];
  const nova = () => { const f = document.createDocumentFragment(); partes.push(f); return { alvo: f as Node, n: 0 }; };
  let atual = nova();
  const por = (pai: Node, cascas: Element[]) => {
    for (const f of Array.from(pai.childNodes)) {
      const n = nLetras(f);
      if (n > limite && f.nodeType === 1 && f.childNodes.length > 1) {
        const casca = (f as Element).cloneNode(false) as Element, guarda = atual.alvo; guarda.appendChild(casca); atual.alvo = casca; por(f, [...cascas, f as Element]);
        // volta um nível, na parte que estiver aberta agora
        atual.alvo = atual.alvo.parentNode ?? partes[partes.length - 1]; continue;
      }
      if (atual.n && atual.n + n > limite) { atual = nova(); for (const c of cascas) { const k = c.cloneNode(false) as HTMLElement; delete k.dataset.id; atual.alvo.appendChild(k); atual.alvo = k; } }
      atual.alvo.appendChild(f); atual.n += n;
    }
  };
  por(raiz, []);
  return partes.filter((p) => p.childNodes.length);
}
/** Quantas letras vêm antes do elemento marcado com aquele identificador. */
export function letrasAte(raiz: Node, id: string): number | null {
  let n = 0;
  for (const w = document.createTreeWalker(raiz, 5); w.nextNode();) { const x = w.currentNode; if (x.nodeType === 3) n += x.nodeValue!.length; else if ((x as HTMLElement).dataset?.id === id) return n; }
  return null;
}
