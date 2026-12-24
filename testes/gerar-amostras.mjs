// Gera o EPUB que o Calibre converte em MOBI e AZW3 para os testes. Uso: node testes/gerar-amostras.mjs pasta
import { epub } from './livros.mjs';
import { deflateSync, crc32 } from 'node:zlib';
const l = 240, a = 360, cru = Buffer.alloc(a * (l * 3 + 1)); for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) { const i = y * (l * 3 + 1) + 1 + x * 3, d = (x - 120) ** 2 + (y - 130) ** 2 < 4900; cru.set(d ? [240, 184, 90] : [40, 69, 107], i); }
const bloco = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), r = Buffer.alloc(b.length + 8); r.writeUInt32BE(d.length, 0); b.copy(r, 4); r.writeUInt32BE(crc32(b), b.length + 4); return r; }, h = Buffer.alloc(13); h.writeUInt32BE(l, 0); h.writeUInt32BE(a, 4); h[8] = 8; h[9] = 2;
export const CAPA = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', h), bloco('IDAT', deflateSync(cru)), bloco('IEND', Buffer.alloc(0))]);
if (process.argv[2]) console.log(epub(process.argv[2], { capa: CAPA, nome: 'pensao.epub' }));
