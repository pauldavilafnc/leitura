import { emParagrafos } from '../../servicos/recortar';
import { abrirZip, type Zip } from '../../servicos/zip';
import { totalDeLetras, type Andamento, type Indice, type ItemSumario, type LivroAberto, type Lugar, type Metadados } from '../tipos';
import { dividir, filtrarCss, letrasAte, limparNo, nLetras } from './limpar';

const xml = (s: string) => new DOMParser().parseFromString(s.replace(/^\uFEFF/, ''), 'application/xml');
const todos = (n: Document | Element, nome: string) => Array.from(n.getElementsByTagNameNS('*', nome));
const caminho = (base: string, rel: string) => { try { return decodeURIComponent(new URL(rel, 'http://x/' + base.split('/').map(encodeURIComponent).join('/')).pathname.slice(1)); } catch { return rel; } };
const semAncora = (h: string) => h.split('#')[0], ancoraDe = (h: string) => { try { return decodeURIComponent(h.split('#')[1] ?? ''); } catch { return h.split('#')[1] ?? ''; } };
const TIPOS: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };
export const respirar = () => new Promise<void>((r) => setTimeout(r));

interface Pacote { zip: Zip; opf: Document; base: string; itens: Map<string, { href: string; tipo: string; props: string }>; espinha: string[] }
async function abrirPacote(blob: Blob): Promise<Pacote> {
  const zip = await abrirZip(blob);
  if (!zip.tem('META-INF/container.xml')) throw new Error('Esse arquivo não é um EPUB válido.');
  if (zip.tem('META-INF/encryption.xml')) {
    const alg = todos(xml(await zip.texto('META-INF/encryption.xml')), 'EncryptionMethod').map((e) => e.getAttribute('Algorithm') ?? '');
    if (zip.tem('META-INF/rights.xml') || alg.some((a) => !/obfuscation|RC$/i.test(a))) throw new Error('Esse EPUB tem proteção contra cópia (DRM) e só abre no aplicativo da loja onde foi comprado.');
  }
  const base = todos(xml(await zip.texto('META-INF/container.xml')), 'rootfile')[0]?.getAttribute('full-path') ?? '';
  if (!zip.tem(base)) throw new Error('Esse EPUB está incompleto: falta o índice do livro.');
  const opf = xml(await zip.texto(base)), itens: Pacote['itens'] = new Map();
  for (const i of todos(opf, 'item')) itens.set(i.getAttribute('id') ?? '', { href: caminho(base, i.getAttribute('href') ?? ''), tipo: i.getAttribute('media-type') ?? '', props: i.getAttribute('properties') ?? '' });
  const espinha = todos(opf, 'itemref').map((r) => itens.get(r.getAttribute('idref') ?? '')?.href ?? '').filter((h) => h && zip.tem(h));
  if (!espinha.length) throw new Error('Esse EPUB não tem capítulos para ler.');
  return { zip, opf, base, itens, espinha };
}
async function capitulo(p: Pacote, href: string): Promise<{ partes: DocumentFragment[]; css: string[] }> {
  const bruto = await p.zip.texto(href);
  let d = new DOMParser().parseFromString(bruto, 'application/xhtml+xml');
  if (d.getElementsByTagName('parsererror').length) d = new DOMParser().parseFromString(bruto, 'text/html');
  const corpo = todos(d, 'body')[0] ?? d.documentElement;
  const css = todos(d, 'link').filter((l) => /stylesheet/i.test(l.getAttribute('rel') ?? '')).map((l) => caminho(href, l.getAttribute('href') ?? ''));
  const frag = limparNo(corpo, (r) => caminho(href, semAncora(r)) + (r.includes('#') ? '#' + r.split('#')[1] : ''));
  return { partes: dividir(frag), css: css.filter((c) => p.zip.tem(c)) };
}

export async function indexarEpub(blob: Blob, andamento?: Andamento): Promise<Indice> {
  const p = await abrirPacote(blob), secoes: Indice['secoes'] = [], bruto: { t: string; h: string; nivel: number }[] = [];
  // sumário: formato novo (nav) ou antigo (ncx)
  const nav = [...p.itens.values()].find((i) => /\bnav\b/.test(i.props)), ncx = p.itens.get(todos(p.opf, 'spine')[0]?.getAttribute('toc') ?? '') ?? [...p.itens.values()].find((i) => /ncx/.test(i.tipo));
  try {
    if (nav && p.zip.tem(nav.href)) {
      const d = xml(await p.zip.texto(nav.href)), n = todos(d, 'nav').find((x) => /toc/.test(x.getAttribute('epub:type') ?? x.getAttributeNS('http://www.idpf.org/2007/ops', 'type') ?? '')) ?? todos(d, 'nav')[0];
      const andar = (ol: Element, nivel: number) => { for (const li of Array.from(ol.children).filter((x) => x.localName === 'li')) { const a = Array.from(li.children).find((x) => x.localName === 'a' || x.localName === 'span'); if (a) bruto.push({ t: a.textContent ?? '', h: a.getAttribute('href') ? caminhoCom(nav.href, a.getAttribute('href')!) : '', nivel }); const sub = Array.from(li.children).find((x) => x.localName === 'ol'); if (sub) andar(sub, nivel + 1); } };
      const ol = n && todos(n, 'ol')[0]; if (ol) andar(ol, 0);
    }
    if (!bruto.length && ncx && p.zip.tem(ncx.href)) {
      const andar = (e: Element, nivel: number) => { for (const np of Array.from(e.children).filter((x) => x.localName === 'navPoint')) { bruto.push({ t: todos(np, 'text')[0]?.textContent ?? '', h: caminhoCom(ncx.href, todos(np, 'content')[0]?.getAttribute('src') ?? ''), nivel }); andar(np, nivel + 1); } };
      const m = todos(xml(await p.zip.texto(ncx.href)), 'navMap')[0]; if (m) andar(m, 0);
    }
  } catch (e) { console.warn('Sumário ilegível', e); }
  const querem = new Map<string, string[]>(), achados = new Map<string, Lugar>();
  for (const b of bruto) if (b.h.includes('#')) { const h = semAncora(b.h); querem.set(h, [...(querem.get(h) ?? []), ancoraDe(b.h)]); }
  for (let i = 0; i < p.espinha.length; i++) {
    andamento?.(i, p.espinha.length);
    const h = p.espinha[i]; let partes: DocumentFragment[] = [];
    try { ({ partes } = await capitulo(p, h)); } catch (e) { console.warn('Capítulo ilegível', h, e); }
    partes.forEach((f, parte) => {
      const s = secoes.length; if (!parte) achados.set(h, { s, c: 0 });
      for (const id of querem.get(h) ?? []) { const c = letrasAte(f, id); if (c !== null && !achados.has(h + '#' + id)) achados.set(h + '#' + id, { s, c }); }
      secoes.push({ h, parte, n: nLetras(f) });
    });
    if (i % 3 === 2) await respirar();
  }
  if (!secoes.some((s) => s.n)) { if (!secoes.length) throw new Error('Não consegui ler nenhum capítulo desse EPUB.'); }
  const sumario: ItemSumario[] = bruto.map((b) => ({ t: b.t.replace(/\s+/g, ' ').trim(), nivel: Math.min(3, b.nivel), l: achados.get(b.h) ?? achados.get(semAncora(b.h)) })).filter((x) => x.t && x.l).map(({ t, nivel, l }) => ({ t, nivel, ...l! }));
  return { secoes, sumario, total: totalDeLetras(secoes) };
}
const caminhoCom = (base: string, h: string) => caminho(base, semAncora(h)) + (h.includes('#') ? '#' + ancoraDe(h) : '');

export async function dadosEpub(blob: Blob): Promise<Metadados> {
  const p = await abrirPacote(blob), dc = (n: string) => (todos(p.opf, n).find((e) => e.namespaceURI?.includes('purl.org/dc'))?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const d = document.createElement('template'); d.innerHTML = dc('description');
  const ano = /\b(1[5-9]|20)\d\d\b/.exec(dc('date'));
  const metaCapa = todos(p.opf, 'meta').find((m) => m.getAttribute('name') === 'cover')?.getAttribute('content') ?? '';
  const item = [...p.itens.values()].find((i) => /cover-image/.test(i.props)) ?? p.itens.get(metaCapa) ?? [...p.itens].find(([id, i]) => /cover|capa/i.test(id + i.href) && /^image\/(jpe?g|png)/.test(i.tipo))?.[1];
  let capa: Blob | null = null;
  try {
    if (item && /^image\/(jpe?g|png)/.test(item.tipo)) capa = await p.zip.blob(item.href, item.tipo.replace('jpg', 'jpeg'));
    else { const img = (await capitulo(p, p.espinha[0])).partes[0]?.querySelector<HTMLImageElement>('img[data-arquivo]')?.dataset.arquivo; const t = TIPOS[img?.split('.').pop()?.toLowerCase() ?? '']; if (img && /jpeg|png/.test(t ?? '')) capa = await p.zip.blob(img, t); }
  } catch { capa = null; }
  const autores = todos(p.opf, 'creator').map((c) => c.textContent?.trim()).filter(Boolean).slice(0, 3).join(', ');
  return { titulo: dc('title'), autor: autores, descricao: (d.content.textContent ?? '').trim().slice(0, 4000), editora: dc('publisher'), genero: dc('subject').split(/[,;/]/)[0].trim().slice(0, 40), ano: ano ? Number(ano[0]) : null, capa };
}

export async function abrirEpub(blob: Blob, indice: Indice): Promise<LivroAberto> {
  const p = await abrirPacote(blob), folha = document.createElement('style'); document.head.append(folha);
  const estilos = new Map<string, number>(), cache = new Map<string, Promise<Awaited<ReturnType<typeof capitulo>>>>(), urls = new WeakMap<HTMLElement, string[]>(), vivas = new Set<string>();
  const cap = (h: string) => { let c = cache.get(h); if (!c) { c = capitulo(p, h); cache.set(h, c); if (cache.size > 4) cache.delete(cache.keys().next().value!); } return c; };
  const classe = async (css: string[]) => {
    const k = css.join('|'); let n = estilos.get(k);
    if (n === undefined) { n = estilos.size; estilos.set(k, n); let t = ''; for (const c of css) try { t += filtrarCss(await p.zip.texto(c), `.conteudo.e${n}`); } catch { /* folha de estilo ausente */ } folha.append(t); }
    return `e${n}`;
  };
  const eu: LivroAberto = {
    formato: 'epub', indice,
    async pintar(el, s) {
      const { h, parte } = indice.secoes[s], { partes, css } = await cap(h);
      el.className = `conteudo ${await classe(css)}`; el.replaceChildren(partes[parte]?.cloneNode(true) ?? '');
      const minhas: string[] = []; urls.set(el, minhas);
      await Promise.all(Array.from(el.querySelectorAll<HTMLImageElement>('img')).map(async (i) => {
        const a = i.dataset.arquivo?.split('#')[0];
        try {
          if (i.dataset.dados) i.src = i.dataset.dados;
          else if (a && p.zip.tem(a)) { const u = URL.createObjectURL(await p.zip.blob(a, TIPOS[a.split('.').pop()!.toLowerCase()] ?? '')); minhas.push(u); vivas.add(u); i.src = u; } else { i.remove(); return; }
          await Promise.race([i.decode(), new Promise((r) => setTimeout(r, 4000))]);
        } catch { i.replaceWith(Object.assign(document.createElement('span'), { className: 'sem-imagem' })); }
      }));
    },
    limpar(el) { urls.get(el)?.forEach((u) => { URL.revokeObjectURL(u); vivas.delete(u); }); el.replaceChildren(); },
    async texto(s) { const { h, parte } = indice.secoes[s]; return (await cap(h)).partes[parte]?.textContent ?? ''; },
    async corrido(s) { const { h, parte } = indice.secoes[s]; return emParagrafos((await cap(h)).partes[parte]); },
    async ancora(s, href) {
      const h = href.startsWith('#') ? indice.secoes[s].h : semAncora(href), id = ancoraDe(href);
      for (let k = 0; k < indice.secoes.length; k++) if (indice.secoes[k].h === h) { if (!id) return { s: k, c: 0 }; const c = letrasAte((await cap(h)).partes[indice.secoes[k].parte], id); if (c !== null) return { s: k, c }; }
      const k = indice.secoes.findIndex((x) => x.h === h); return k < 0 ? null : { s: k, c: 0 };
    },
    fechar() { folha.remove(); vivas.forEach((u) => URL.revokeObjectURL(u)); cache.clear(); },
  };
  return eu;
}
