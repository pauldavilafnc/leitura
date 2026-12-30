/**
 * O joguinho do corvo, sem tela: a biblioteca vira um labirinto novo a cada noite, o corvo junta a tinta derramada e as traças o perseguem.
 * Com uma lua, é ele quem caça. Tudo sai do número da noite, então a mesma noite tem sempre o mesmo labirinto.
 */
export const COLS = 15, LINS = 23, CX = 7, CY = 11;
/** cima, esquerda, baixo, direita */
export const DX = [0, -1, 0, 1], DY = [-1, 0, 1, 0]; const volta = (d: number) => (d + 2) % 4;
export type Casa = 0 | 1; // 0 corredor, 1 estante
export interface Mapa { casas: Uint8Array; /** 0 nada, 1 gota, 2 lua */ itens: Uint8Array; total: number; tunel: number }
export const em = (x: number, y: number) => y * COLS + ((x + COLS) % COLS);
export const sorteio = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const livre = (m: Mapa, x: number, y: number) => y >= 0 && y < LINS && !m.casas[em(x, y)];
export const saidas = (m: Mapa, x: number, y: number) => [0, 1, 2, 3].filter((d) => livre(m, x + DX[d], y + DY[d]));

/** Meia biblioteca sorteada e espelhada. Nenhum corredor sem saída, e as duas pontas do meio se ligam por fora. */
export function montar(noite: number): Mapa {
  const r = sorteio(noite * 7919 + 13), casas = new Uint8Array(COLS * LINS).fill(1), abrir = (x: number, y: number) => { casas[y * COLS + x] = 0; casas[y * COLS + COLS - 1 - x] = 0; }, C = 4, L = 11; // salas da metade esquerda, com a do meio
  const visto = new Set<number>(), pilha: [number, number][] = [[3, 5]]; visto.add(5 * C + 3); abrir(7, 11);
  while (pilha.length) {
    const [cx, cy] = pilha[pilha.length - 1], v = [0, 1, 2, 3].map((d) => [cx + DX[d], cy + DY[d], d]).filter(([x, y]) => x >= 0 && x < C && y >= 0 && y < L && !visto.has(y * C + x));
    if (!v.length) { pilha.pop(); continue; } const [x, y, d] = v[Math.floor(r() * v.length)]; visto.add(y * C + x); abrir(cx * 2 + 1 + DX[d], cy * 2 + 1 + DY[d]); abrir(x * 2 + 1, y * 2 + 1); pilha.push([x, y]);
  }
  const tunel = [3, 7, 11, 15][Math.floor(r() * 4)] | 1; abrir(0, tunel);
  const m: Mapa = { casas, itens: new Uint8Array(COLS * LINS), total: 0, tunel };
  const muros = (x: number, y: number) => [0, 1, 2, 3].filter((d) => { const a = x + DX[d], b = y + DY[d]; return a > 0 && a < COLS - 1 && b > 0 && b < LINS - 1 && casas[b * COLS + a]; });
  // sem beco: toda sala tem pelo menos duas saídas; algumas a mais deixam escapar
  for (let y = 1; y < LINS; y += 2) for (let x = 1; x <= 7; x += 2) while (saidas(m, x, y).length < 2 || (saidas(m, x, y).length < 3 && r() < .16)) { const l = muros(x, y); if (!l.length) break; const d = l[Math.floor(r() * l.length)]; abrir(x + DX[d], y + DY[d]); }
  for (let y = 0; y < LINS; y++) for (let x = 0; x < COLS; x++) if (!casas[y * COLS + x] && !(x === CX && Math.abs(y - CY) < 1) && !(x === CX && y === LINS - 2)) { m.itens[y * COLS + x] = 1; m.total++; }
  for (const [x, y] of [[1, 3], [COLS - 2, 3], [1, LINS - 4], [COLS - 2, LINS - 4]]) m.itens[y * COLS + x] = 2;
  return m;
}
/** Quem anda: está na casa (x, y), a caminho da vizinha em `d`, com `p` de 0 a 1 do trecho feito. */
export interface Ser { x: number; y: number; d: number; p: number; anda: boolean; quer: number; lado: 1 | -1 }
export interface Traca extends Ser { tipo: 0 | 1 | 2 | 3; /** segundos até sair do livro velho */ espera: number; assustada: boolean }
export type Fase = 'pronto' | 'jogo' | 'pega' | 'noite' | 'fim';
export interface Jogo { noite: number; mapa: Mapa; corvo: Ser; tracas: Traca[]; pontos: number; penas: number; fase: Fase; t: number; medo: number; seguidas: number; restam: number; achado: { x: number; y: number; t: number } | null; achados: number; rel: number }
export type Evento = { q: 'gota' | 'lua' | 'traca' | 'livro' | 'pega' | 'noite' | 'fim' | 'pena'; x: number; y: number; n: number };
const ser = (x: number, y: number, d: number): Ser => ({ x, y, d, p: 0, anda: false, quer: d, lado: 1 });
const quantas = (noite: number) => Math.min(4, 1 + noite);
function lugares(j: Jogo) { j.corvo = ser(CX, LINS - 2, 3); j.corvo.quer = -1; j.tracas = Array.from({ length: quantas(j.noite) }, (_, i) => ({ ...ser(CX, CY, i % 2 ? 1 : 3), tipo: i as 0, espera: 2 + i * 4, assustada: false })); j.medo = 0; j.seguidas = 0; }
function abrirNoite(j: Jogo) { j.mapa = montar(j.noite); j.restam = j.mapa.total; j.achado = null; j.achados = 0; j.rel = 0; lugares(j); j.fase = 'pronto'; j.t = 0; }
export function novoJogo(noite = 1): Jogo { const j = { noite, pontos: 0, penas: 3 } as Jogo; abrirNoite(j); return j; }
export const lugarDe = (s: Ser) => ({ x: s.x + DX[s.d] * (s.anda ? s.p : 0), y: s.y + DY[s.d] * (s.anda ? s.p : 0) });
/** Dá meia-volta no meio do corredor. */
function virar(s: Ser) { if (!s.anda) { s.d = volta(s.d); return; } s.x = (s.x + DX[s.d] + COLS) % COLS; s.y += DY[s.d]; s.d = volta(s.d); s.p = 1 - s.p; }
export function guiar(j: Jogo, d: number) { const c = j.corvo; c.quer = d; if (j.fase === 'jogo' && c.anda && d === volta(c.d)) virar(c); }
function andar(s: Ser, passo: number, escolher: () => number, chegou?: () => void) {
  let v = passo; for (let i = 0; i < 4 && v > 0; i++) {
    if (!s.anda) { const d = escolher(); if (d < 0) return; s.d = d; s.anda = true; s.p = 0; if (DX[d]) s.lado = DX[d] as 1; }
    const f = Math.min(v, 1 - s.p); s.p += f; v -= f; if (s.p < 1 - 1e-6) return;
    s.x = (s.x + DX[s.d] + COLS) % COLS; s.y += DY[s.d]; s.p = 0; s.anda = false; chegou?.();
  }
}
const CANTOS = [[13, 1], [1, 1], [13, 21], [1, 21]];
/** Cada traça tem seu jeito: uma segue, uma corta caminho, uma passeia e a tímida foge quando chega perto. */
function rumo(j: Jogo, t: Traca): number {
  const op = saidas(j.mapa, t.x, t.y), l = op.length > 1 ? op.filter((d) => d !== volta(t.d)) : op; if (!l.length) return -1; if (l.length === 1) return l[0];
  if (t.assustada || Math.random() < (t.tipo === 2 ? .55 : Math.max(.06, .42 - j.noite * .06))) return l[Math.floor(Math.random() * l.length)];
  const c = j.corvo; let a = c.x, b = c.y; if (j.rel % 20 < 6) [a, b] = CANTOS[t.tipo]; else if (t.tipo === 1) { a += DX[c.d] * 4; b += DY[c.d] * 4; } else if (t.tipo === 3 && Math.hypot(t.x - a, t.y - b) < 5) [a, b] = CANTOS[3];
  let melhor = l[0], q = 1e9; for (const d of l) { const x = t.x + DX[d], y = t.y + DY[d], k = (x - a) ** 2 + (y - b) ** 2; if (k < q) { q = k; melhor = d; } } return melhor;
}
export const ritmo = (noite: number) => ({ corvo: Math.min(6.4, 5.5 + noite * .09), traca: Math.min(5.8, 2.9 + noite * .24), medo: Math.max(2.8, 8.6 - noite * .5) });
/** Avança `dt` segundos e conta o que aconteceu. */
export function passo(j: Jogo, dt: number): Evento[] {
  const ev: Evento[] = [], m = j.mapa, c = j.corvo, r = ritmo(j.noite); j.t += dt;
  if (j.fase === 'pronto') { if (j.t > 1.5) { j.fase = 'jogo'; j.t = 0; } return ev; }
  if (j.fase === 'pega') { if (j.t > 1.5) { if (j.penas > 0) { lugares(j); j.fase = 'pronto'; j.t = .6; } else { j.fase = 'fim'; j.t = 0; ev.push({ q: 'fim', x: c.x, y: c.y, n: j.pontos }); } } return ev; }
  if (j.fase === 'noite') { if (j.t > 1.8) { j.noite++; abrirNoite(j); } return ev; }
  if (j.fase === 'fim') return ev;
  j.rel += dt; if (j.medo > 0) { j.medo -= dt; if (j.medo <= 0) { j.medo = 0; j.tracas.forEach((t) => { t.assustada = false; }); } }
  const ganhar = (q: Evento['q'], n: number, x: number, y: number) => { const a = Math.floor(j.pontos / 5000); j.pontos += n; ev.push({ q, n, x, y }); if (Math.floor(j.pontos / 5000) > a && j.penas < 5) { j.penas++; ev.push({ q: 'pena', n: 0, x, y }); } };
  const colher = () => {
    const i = em(c.x, c.y), it = m.itens[i]; if (it) { m.itens[i] = 0; j.restam--; if (it === 2) { j.medo = r.medo; j.seguidas = 0; j.tracas.forEach((t) => { if (t.espera <= 0) { t.assustada = true; virar(t); } }); ganhar('lua', 50, c.x, c.y); } else ganhar('gota', 10, c.x, c.y); }
    if (j.achado && j.achado.x === c.x && j.achado.y === c.y) { j.achado = null; ganhar('livro', 200 + j.noite * 100, c.x, c.y); }
  };
  andar(c, r.corvo * dt, () => (c.quer >= 0 && livre(m, c.x + DX[c.quer], c.y + DY[c.quer]) ? c.quer : c.quer >= 0 && livre(m, c.x + DX[c.d], c.y + DY[c.d]) ? c.d : -1), colher);
  // um livro raro aparece no meio da noite, duas vezes, no lugar de onde saem as traças
  const comidas = m.total - j.restam; if (!j.achado && j.achados < 2 && comidas > m.total * (j.achados ? .7 : .32)) { j.achados++; j.achado = { x: CX, y: CY, t: 10 }; } if (j.achado && (j.achado.t -= dt) <= 0) j.achado = null;
  const pc = lugarDe(c);
  for (const t of j.tracas) {
    if (t.espera > 0) { t.espera -= dt; continue; } andar(t, (t.assustada ? r.traca * .55 : t.tipo === 3 ? r.traca * .92 : r.traca) * dt, () => rumo(j, t));
    const p = lugarDe(t); if (Math.hypot(p.x - pc.x, p.y - pc.y) > .52) continue;
    if (t.assustada) { j.seguidas++; ganhar('traca', 100 * 2 ** j.seguidas, p.x, p.y); Object.assign(t, ser(CX, CY, 3), { espera: 3.5, assustada: false }); continue; }
    j.penas--; j.fase = 'pega'; j.t = 0; ev.push({ q: 'pega', x: pc.x, y: pc.y, n: 0 }); return ev;
  }
  if (!j.restam) { j.fase = 'noite'; j.t = 0; ev.push({ q: 'noite', x: c.x, y: c.y, n: j.noite }); }
  return ev;
}
