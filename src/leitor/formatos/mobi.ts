import { criarZip } from '../../servicos/zip';
/**
 * MOBI e AZW3 → EPUB, no próprio aparelho. Lê o contêiner PalmDB, descompacta o texto e refaz
 * capítulos, sumário, imagens e ligações. O resultado entra no leitor de EPUB, sem outro motor.
 * Texto e marcação são tratados como bytes (uma letra = um byte) porque os endereços do formato são em bytes.
 */
const bin = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return s; };
const bytes = (s: string) => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const erro = () => new Error('Esse MOBI está corrompido ou incompleto.');
const xml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

interface Cabeca { base: number; compressao: number; registros: number; versao: number; decodificar: (s: string) => string; imagem: number; extras: number; ncx: number; fdst: number; frag: number; esqueleto: number; exth: Map<number, Uint8Array[]>; titulo: string }
type Reg = (i: number) => Uint8Array;
const vis = (u: Uint8Array) => new DataView(u.buffer, u.byteOffset, u.byteLength);

function cabeca(reg: Reg, base: number): Cabeca {
  const u = reg(base), d = vis(u); if (u.length < 132 || bin(u.subarray(16, 20)) !== 'MOBI') throw erro();
  if (d.getUint16(12)) throw new Error('Esse livro tem proteção contra cópia (DRM) e só abre no aplicativo da loja onde foi comprado.');
  const tam = d.getUint32(20), u32 = (o: number) => (o + 4 <= Math.min(u.length, 16 + tam) ? d.getUint32(o) : 0xffffffff), dec = new TextDecoder(d.getUint32(28) === 65001 ? 'utf-8' : 'windows-1252'), exth: Cabeca['exth'] = new Map();
  if (d.getUint32(128) & 0x40) { let p = 16 + tam; if (bin(u.subarray(p, p + 4)) === 'EXTH') { const n = d.getUint32(p + 8); p += 12; for (let i = 0; i < n && p + 8 <= u.length; i++) { const t = d.getUint32(p), l = d.getUint32(p + 4); if (l < 8) break; exth.set(t, [...(exth.get(t) ?? []), u.subarray(p + 8, p + l)]); p += l; } } }
  const o = d.getUint32(84), versao = d.getUint32(36);
  return { base, compressao: d.getUint16(0), registros: d.getUint16(8), versao, decodificar: (s) => dec.decode(bytes(s)), imagem: u32(108), extras: tam >= 228 ? d.getUint16(242) : 0, ncx: u32(244), fdst: versao >= 8 ? u32(192) : 0xffffffff, frag: versao >= 8 ? u32(248) : 0xffffffff, esqueleto: versao >= 8 ? u32(252) : 0xffffffff, exth, titulo: dec.decode(u.subarray(o, o + d.getUint32(88))) };
}
function palmdoc(u: Uint8Array): Uint8Array {
  let s = new Uint8Array(8192), n = 0; const por = (b: number) => { if (n === s.length) { const m = new Uint8Array(n * 2); m.set(s); s = m; } s[n++] = b; };
  for (let i = 0; i < u.length;) { const b = u[i++]; if (b === 0 || (b >= 9 && b < 128)) por(b); else if (b < 9) { for (let k = 0; k < b; k++) por(u[i++]); } else if (b < 192) { const v = (b << 8) | u[i++], dist = (v & 0x3fff) >> 3; if (!dist || dist > n) throw erro(); for (let k = (v & 7) + 3; k > 0; k--) por(s[n - dist]); } else { por(32); por(b ^ 128); } }
  return s.subarray(0, n);
}
function textoCru(reg: Reg, c: Cabeca): string {
  if (c.compressao === 17480) throw new Error('Esse MOBI usa uma compactação rara que ainda não abro. Converta para EPUB e importe de novo.');
  let s = '';
  for (let i = 1; i <= c.registros; i++) {
    let u = reg(c.base + i);
    // cada registro pode terminar com dados que não são texto
    for (let f = c.extras >> 1; f; f >>= 1) if (f & 1) { let n = 0; for (const b of u.subarray(-4)) { if (b & 128) n = 0; n = (n << 7) | (b & 127); } u = u.subarray(0, Math.max(0, u.length - n)); }
    if (c.extras & 1 && u.length) u = u.subarray(0, Math.max(0, u.length - (u[u.length - 1] & 3) - 1));
    s += bin(c.compressao === 1 ? u : palmdoc(u));
  }
  return s;
}
/** Tabelas INDX: usadas no sumário e na montagem dos capítulos do AZW3. */
interface Entrada { nome: string; v: Map<number, number[]> }
function indx(reg: Reg, i: number): { itens: Entrada[]; texto: (o: number) => string } {
  const u = reg(i), d = vis(u); if (bin(u.subarray(0, 4)) !== 'INDX') throw erro();
  const ini = d.getUint32(4), n = d.getUint32(24), nTexto = d.getUint32(52); if (bin(u.subarray(ini, ini + 4)) !== 'TAGX') throw erro();
  const fimTags = ini + d.getUint32(ini + 4), nCtl = d.getUint32(ini + 8), tags: number[][] = []; for (let p = ini + 12; p < fimTags; p += 4) tags.push([u[p], u[p + 1], u[p + 2], u[p + 3]]);
  const variavel = (b: Uint8Array, p: number): [number, number] => { let v = 0, k = 0; while (p + k < b.length && k < 5) { const x = b[p + k++]; v = v * 128 + (x & 127); if (x & 128) break; } return [v, k]; };
  const itens: Entrada[] = [];
  for (let r = 1; r <= n; r++) {
    const b = reg(i + r), e = vis(b), tab = e.getUint32(20), q = e.getUint32(24);
    for (let k = 0; k < q; k++) {
      let p = e.getUint16(tab + 4 + 2 * k); const l = b[p], nome = bin(b.subarray(p + 1, p + 1 + l)); p += 1 + l; let ctl = p; p += nCtl; const v: Entrada['v'] = new Map(), pend: { t: number; por: number; conta: number; tam: number }[] = [];
      for (const [t, por, mask, fim] of tags) {
        if (fim === 1) { ctl++; continue; } let x = b[ctl] & mask; if (!x) continue;
        if (x === mask) { let uns = 0; for (let m = mask; m; m >>= 1) uns += m & 1; if (uns > 1) { const [a, c] = variavel(b, p); p += c; pend.push({ t, por, conta: 0, tam: a }); } else pend.push({ t, por, conta: 1, tam: 0 }); }
        else { let m = mask; while (!(m & 1)) { m >>= 1; x >>= 1; } pend.push({ t, por, conta: x, tam: 0 }); }
      }
      for (const { t, por, conta, tam } of pend) { const vs: number[] = []; if (conta) for (let z = 0; z < conta * por; z++) { const [a, c] = variavel(b, p); p += c; vs.push(a); } else for (let z = 0; z < tam;) { const [a, c] = variavel(b, p); p += c; z += c; vs.push(a); } v.set(t, vs); }
      itens.push({ nome, v });
    }
  }
  const nomes = Array.from({ length: nTexto }, (_, k) => reg(i + n + 1 + k));
  return { itens, texto: (o) => { const b = nomes[o >> 16]; if (!b) return ''; const [l, k] = variavel(b, o & 0xffff); return bin(b.subarray((o & 0xffff) + k, (o & 0xffff) + k + l)); } };
}
interface ItemNcx { t: string; pos: number; fid: [number, number] | null; nivel: number }
function lerNcx(reg: Reg, c: Cabeca): ItemNcx[] {
  if (c.ncx === 0xffffffff) return [];
  try { const { itens, texto } = indx(reg, c.base + c.ncx); const lista = itens.map(({ v }, i) => { const f = v.get(6); return { t: c.decodificar(texto(v.get(3)?.[0] ?? 0)).trim(), pos: v.get(1)?.[0] ?? 0, fid: f ? [f[0], f[1] ?? 0] as [number, number] : null, nivel: v.get(4)?.[0] ?? 0, pai: v.get(21)?.[0] ?? -1, i }; });
    // a tabela vem nível por nível; aqui cada subitem volta para baixo do seu capítulo
    const saida: ItemNcx[] = [], por = (pai: number, prof: number) => { if (prof < 6) for (const x of lista) if (x.pai === pai) { if (x.t) saida.push(x); por(x.i, prof + 1); } }; por(-1, 0); return saida.length ? saida : lista.filter((x) => x.t); } catch (e) { console.warn('Sumário do MOBI ilegível', e); return []; }
}
/** Se o endereço cair no meio de uma marcação, vai para logo depois dela. */
const foraDaTag = (s: string, p: number) => { p = Math.max(0, Math.min(s.length, p)); const a = s.lastIndexOf('<', p - 1), f = s.lastIndexOf('>', p - 1); if (a > f) { const x = s.indexOf('>', p); return x < 0 ? s.length : x + 1; } return p; };
function comAncoras(s: string, lista: [number, string][]): string { const o = [...lista].map(([p, id]): [number, string] => [foraDaTag(s, p), id]).sort((a, b) => a[0] - b[0]); let r = '', u = 0; for (const [p, id] of o) { r += s.slice(u, p) + `<a id="${id}"></a>`; u = p; } return r + s.slice(u); }

export async function converterMobi(arquivo: Blob): Promise<Blob> {
  const u = new Uint8Array(await arquivo.arrayBuffer()), d = vis(u); if (u.length < 100 || bin(u.subarray(60, 68)) !== 'BOOKMOBI') throw new Error('Esse arquivo não é um MOBI válido.');
  const n = d.getUint16(76), reg: Reg = (i) => { if (i < 0 || i >= n) throw erro(); const a = d.getUint32(78 + 8 * i), f = i + 1 < n ? d.getUint32(78 + 8 * (i + 1)) : u.length; if (a > f || f > u.length) throw erro(); return u.subarray(a, f); };
  const antiga = cabeca(reg, 0); let c = antiga;
  // arquivos "duplos" trazem também a versão nova, que é melhor
  const lim = antiga.exth.get(121)?.[0]; if (antiga.versao < 8 && lim) { const b = vis(lim).getUint32(0); if (b !== 0xffffffff && b < n) try { c = cabeca(reg, b); } catch { c = antiga; } }
  const cru = textoCru(reg, c); if (!cru.trim()) throw erro();
  const arquivos: { nome: string; dados: Blob }[] = [], itens: string[] = [], imagens = new Map<number, string>();
  const imagem = (k: number): string => {
    const ja = imagens.get(k); if (ja !== undefined) return ja; let nome = '';
    try { const b = reg(antiga.imagem + k - 1), t = b[0] === 0xff && b[1] === 0xd8 ? 'jpeg' : b[0] === 0x89 ? 'png' : bin(b.subarray(0, 3)) === 'GIF' ? 'gif' : ''; if (t) { nome = `img/${k}.${t === 'jpeg' ? 'jpg' : t}`; arquivos.push({ nome: 'livro/' + nome, dados: new Blob([b.slice()]) }); itens.push(`<item id="i${k}" href="${nome}" media-type="image/${t}"/>`); } } catch { nome = ''; }
    imagens.set(k, nome); return nome;
  };
  const paginas = c.versao >= 8 ? kf8(reg, c, cru, imagem, (nome, css) => { arquivos.push({ nome: 'livro/' + nome, dados: new Blob([css]) }); itens.push(`<item id="${nome.replace(/\W/g, '')}" href="${nome}" media-type="text/css"/>`); }) : mobi6(reg, c, cru, imagem);
  paginas.textos.forEach((t, i) => arquivos.push({ nome: `livro/t${i}.xhtml`, dados: new Blob([t]) }));
  const campo = (k: number) => (c.exth.get(k) ?? antiga.exth.get(k) ?? []).map((x) => c.decodificar(bin(x)).trim()).filter(Boolean), capa = c.exth.get(201) ?? antiga.exth.get(201), nCapa = capa ? vis(capa[0]).getUint32(0) : 0xffffffff, imgCapa = nCapa !== 0xffffffff ? imagem(nCapa + 1) : '';
  const dc = (t: string, v: string[]) => v.map((x) => `<dc:${t}>${xml(x)}</dc:${t}>`).join('');
  const titulo = (campo(503)[0] ?? c.titulo).replace(/&amp;/g, '&');
  const opf = `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">${dc('title', [titulo])}${dc('creator', campo(100))}${dc('publisher', campo(101).slice(0, 1))}${dc('description', campo(103).slice(0, 1))}${dc('subject', campo(105).slice(0, 1))}${dc('date', campo(106).slice(0, 1))}${imgCapa ? `<meta name="cover" content="i${nCapa + 1}"/>` : ''}</metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>${itens.join('')}${paginas.textos.map((_, i) => `<item id="t${i}" href="t${i}.xhtml" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine>${paginas.textos.map((_, i) => `<itemref idref="t${i}"/>`).join('')}</spine></package>`;
  let nav = '', nivel = -1; for (const s of paginas.sumario) { const v = Math.min(s.nivel, nivel + 1); if (v > nivel) nav += '<ol>'; else nav += '</li>' + '</ol></li>'.repeat(nivel - v); nav += `<li><a href="${s.h}">${xml(s.t)}</a>`; nivel = v; } if (nivel >= 0) nav += '</li></ol>' + '</li></ol>'.repeat(nivel);
  return criarZip([{ nome: 'mimetype', dados: new Blob(['application/epub+zip']) }, { nome: 'META-INF/container.xml', dados: new Blob(['<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="livro/livro.opf" media-type="application/oebps-package+xml"/></rootfiles></container>']) },
    { nome: 'livro/livro.opf', dados: new Blob([opf]) }, { nome: 'livro/nav.xhtml', dados: new Blob([`<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc">${nav || '<ol></ol>'}</nav></body></html>`]) }, ...arquivos]);
}
interface Resultado { textos: string[]; sumario: { t: string; h: string; nivel: number }[] }
const casca = (corpo: string) => `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${corpo}</body></html>`;

/** Formato antigo: um HTML só, com ligações por posição. */
function mobi6(reg: Reg, c: Cabeca, cru: string, imagem: (k: number) => string): Resultado {
  const ncx = lerNcx(reg, c), pos = new Map<number, string>(); for (const m of cru.matchAll(/filepos=["']?0*(\d+)/gi)) pos.set(Number(m[1]), `p${Number(m[1])}`); ncx.forEach((x) => pos.set(x.pos, `p${x.pos}`));
  const corpo = comAncoras(cru, [...pos]), partes = corpo.split(/<mbp:pagebreak[^>]*\/?>(?:\s*<\/mbp:pagebreak>)?/i).map((p) => p.replace(/<\/?(?:html|body)\b[^>]*>|<head\b[\s\S]*?<\/head>/gi, '')).filter((p) => /<a id=|<img/i.test(p) || p.replace(/<[^>]*>/g, '').trim());
  const onde = new Map<string, number>(); partes.forEach((p, i) => { for (const m of p.matchAll(/<a id="(p\d+)">/g)) onde.set(m[1], i); });
  const h = (id: string) => `t${onde.get(id) ?? 0}.xhtml#${id}`;
  const textos = partes.map((p) => casca(c.decodificar(p.replace(/<a\b([^>]*?)\bfilepos=["']?0*(\d+)["']?/gi, (_, a: string, k: string) => `<a${a} href="${h('p' + Number(k))}"`).replace(/<img\b([^>]*?)\brecindex=["']?0*(\d+)["']?/gi, (_, a: string, k: string) => `<img${a} src="${imagem(Number(k))}"`))));
  let sumario = ncx.map((x) => ({ t: x.t, h: h(`p${x.pos}`), nivel: x.nivel }));
  if (!sumario.length) sumario = textos.flatMap((t, i) => { const m = /<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/i.exec(t), s = m?.[1].replace(/<[^>]*>/g, '').trim(); return s ? [{ t: s, h: `t${i}.xhtml`, nivel: 0 }] : []; });
  return { textos, sumario };
}
/** Formato novo (AZW3): esqueletos de capítulo onde os trechos de texto são encaixados. */
function kf8(reg: Reg, c: Cabeca, cru: string, imagem: (k: number) => string, folha: (nome: string, css: string) => void): Resultado {
  const fluxos: string[] = []; if (c.fdst !== 0xffffffff) try { const f = reg(c.base + c.fdst), d = vis(f); if (bin(f.subarray(0, 4)) === 'FDST') for (let i = 0; i < d.getUint32(8); i++) fluxos.push(cru.slice(d.getUint32(12 + 8 * i), d.getUint32(16 + 8 * i))); } catch { fluxos.length = 0; }
  const html = fluxos[0] ?? cru, esq = indx(reg, c.base + c.esqueleto).itens, frag = c.frag !== 0xffffffff ? indx(reg, c.base + c.frag).itens : [];
  const partes: { ini: number; s: string }[] = []; let k = 0;
  for (const e of esq) {
    const [ini, tam] = e.v.get(6) ?? [0, 0]; let p = ini + tam, s = html.slice(ini, p);
    for (let i = 0; i < (e.v.get(1)?.[0] ?? 0) && k < frag.length; i++, k++) { const t = frag[k].v.get(6)?.[1] ?? 0, a = Number(frag[k].nome) - ini; s = s.slice(0, a) + html.slice(p, p + t) + s.slice(a); p += t; }
    partes.push({ ini, s });
  }
  const ncx = lerNcx(reg, c), alvos = new Map<string, [number, number]>(), chave = (f: number, o: number) => `k${f}-${o}`;
  for (const p of partes) for (const m of p.s.matchAll(/kindle:pos:fid:(\w+):off:(\w+)/g)) { const f = parseInt(m[1], 32), o = parseInt(m[2], 32); alvos.set(chave(f, o), [f, o]); }
  ncx.forEach((x) => { if (x.fid) alvos.set(chave(...x.fid), x.fid); });
  const porParte = partes.map((): [number, string][] => []), onde = new Map<string, number>();
  for (const [id, [f, o]] of alvos) { const pos = (frag[f] ? Number(frag[f].nome) : 0) + o; let i = partes.length - 1; while (i > 0 && pos < partes[i].ini) i--; porParte[i].push([pos - partes[i].ini, id]); onde.set(id, i); }
  const h = (f: number, o: number) => `t${onde.get(chave(f, o)) ?? 0}.xhtml#${chave(f, o)}`, css = new Set<number>();
  const textos = partes.map((p, i) => {
    const s = comAncoras(p.s, porParte[i]).replace(/kindle:pos:fid:(\w+):off:(\w+)/g, (_, a: string, b: string) => h(parseInt(a, 32), parseInt(b, 32)))
      .replace(/kindle:flow:(\w+)\?mime=([\w/+-]+)/g, (_, a: string, m: string) => { const n = parseInt(a, 32); if (/css/.test(m)) { css.add(n); return `f${n}.css`; } const e = /kindle:embed:(\w+)/.exec(fluxos[n] ?? ''); return e ? imagem(parseInt(e[1], 32)) : ''; })
      .replace(/kindle:embed:(\w+)(?:\?mime=[\w/+-]+)?/g, (_, a: string) => imagem(parseInt(a, 32)));
    return c.decodificar(s).replace(/<\?xml[^>]*\?>/, '');
  });
  css.forEach((n) => folha(`f${n}.css`, c.decodificar(fluxos[n] ?? '')));
  return { textos, sumario: ncx.filter((x) => x.fid).map((x) => ({ t: x.t, h: h(...x.fid!), nivel: x.nivel })) };
}
