/**
 * Leitura e escrita de ZIP sem biblioteca. A leitura abre só o índice e descompacta um arquivo por vez,
 * para um livro grande não ocupar a memória inteira do celular.
 */
interface Entrada { nome: string; metodo: number; compactado: number; tamanho: number; inicio: number }
export interface Zip { nomes: string[]; tem(nome: string): boolean; blob(nome: string, tipo?: string): Promise<Blob>; texto(nome: string): Promise<string> }

const ver = async (b: Blob, a: number, f: number) => new DataView(await b.slice(a, f).arrayBuffer());
export async function abrirZip(arquivo: Blob): Promise<Zip> {
  const erro = () => new Error('O arquivo está corrompido ou incompleto.');
  const base = Math.max(0, arquivo.size - 65_557), fim = await ver(arquivo, base, arquivo.size);
  let p = fim.byteLength - 22; while (p >= 0 && fim.getUint32(p, true) !== 0x06054b50) p--;
  if (p < 0) throw erro();
  const total = fim.getUint16(p + 10, true), tam = fim.getUint32(p + 12, true), ini = fim.getUint32(p + 16, true);
  if (ini === 0xffffffff || ini + tam > arquivo.size) throw erro();
  const d = await ver(arquivo, ini, ini + tam), mapa = new Map<string, Entrada>(), minusculas = new Map<string, string>();
  for (let i = 0, q = 0; i < total; i++) {
    if (q + 46 > d.byteLength || d.getUint32(q, true) !== 0x02014b50) throw erro();
    const n = d.getUint16(q + 28, true), utf = d.getUint16(q + 8, true) & 0x800, bytes = new Uint8Array(d.buffer, d.byteOffset + q + 46, n);
    let nome: string; try { nome = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { nome = new TextDecoder(utf ? 'utf-8' : 'windows-1252').decode(bytes); }
    if (!nome.endsWith('/')) { mapa.set(nome, { nome, metodo: d.getUint16(q + 10, true), compactado: d.getUint32(q + 20, true), tamanho: d.getUint32(q + 24, true), inicio: d.getUint32(q + 42, true) }); minusculas.set(nome.toLowerCase(), nome); }
    q += 46 + n + d.getUint16(q + 30, true) + d.getUint16(q + 32, true);
  }
  const achar = (n: string) => mapa.get(n) ?? mapa.get(minusculas.get(n.toLowerCase()) ?? '');
  const blob = async (n: string, tipo = '') => {
    const e = achar(n); if (!e) throw new Error(`Falta uma parte do arquivo: ${n}`);
    const c = await ver(arquivo, e.inicio, e.inicio + 30); if (c.byteLength < 30 || c.getUint32(0, true) !== 0x04034b50) throw erro();
    const a = e.inicio + 30 + c.getUint16(26, true) + c.getUint16(28, true), cru = arquivo.slice(a, a + e.compactado, tipo);
    if (e.metodo === 0) return cru;
    if (e.metodo !== 8) throw new Error('Tipo de compactação não suportado.');
    try { return new Blob([await new Response(cru.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()], { type: tipo }); } catch { throw erro(); }
  };
  return { nomes: [...mapa.keys()], tem: (n) => !!achar(n), blob, texto: async (n) => decodificar(await (await blob(n)).arrayBuffer()) };
}
/** UTF-8, UTF-16 ou, se não der, a codificação antiga do Windows. */
export function decodificar(b: ArrayBuffer): string {
  const u = new Uint8Array(b);
  if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
}

const TABELA = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
async function crc32(b: Blob): Promise<number> {
  let c = 0xffffffff;
  for (let i = 0; i < b.size; i += 4_194_304) for (const x of new Uint8Array(await b.slice(i, i + 4_194_304).arrayBuffer())) c = TABELA[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
/** Junta arquivos em um ZIP sem recomprimir (EPUB, PDF e JPG já são compactados). */
export async function criarZip(itens: { nome: string; dados: Blob }[]): Promise<Blob> {
  const partes: BlobPart[] = [], indice: BlobPart[] = []; let pos = 0, tamIndice = 0;
  for (const { nome, dados } of itens) {
    const n = new TextEncoder().encode(nome), crc = await crc32(dados), l = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
    if (pos + dados.size > 0xf0000000) throw new Error('O pacote passaria de 4 GB. Exporte em partes.');
    l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint16(6, 0x800, true); l.setUint16(12, 0x21, true); l.setUint32(14, crc, true); l.setUint32(18, dados.size, true); l.setUint32(22, dados.size, true); l.setUint16(26, n.length, true);
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, dados.size, true); c.setUint32(24, dados.size, true); c.setUint16(28, n.length, true); c.setUint32(42, pos, true);
    partes.push(l.buffer, n, dados); indice.push(c.buffer, n); pos += 30 + n.length + dados.size; tamIndice += 46 + n.length;
  }
  const f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, itens.length, true); f.setUint16(10, itens.length, true); f.setUint32(12, tamIndice, true); f.setUint32(16, pos, true);
  return new Blob([...partes, ...indice, f.buffer], { type: 'application/zip' });
}
