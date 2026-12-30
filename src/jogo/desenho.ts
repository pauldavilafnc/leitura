import { COLS, CX, CY, em, LINS, lugarDe, sorteio, type Evento, type Jogo, type Traca } from './labirinto';
import { escrever } from './letreiro';
/** Pintura em pixels: 16 por casa, ampliada pelo CSS. Os bonecos são desenhados aqui mesmo, ponto a ponto. */
export const P = 16, LARG = COLS * P, ALT = LINS * P;
type G = CanvasRenderingContext2D; const tela = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const CORVO = [
  '......k.k.......', '....kkkkkk......', '...kkdkkkkkk....', '...kdkkkkkkkk...', '...kkkkkkkkkk...', '...dkkkwwpkbbb..', '...kkkkwwwkbbbbb', '...kkkkkkkkkbbb.',
  '..kkdkkkkkk.bb..', '..kddkkkkkkk....', '.kkdddkkkkkk....', '.kkkdddkkkkk....', 'kkkkkddkkkk.....', 'kk...kkkkk......'];
const PES = [['.....l..l.......', '....ll.ll.......'], ['....l....l......', '...ll...ll......']], ASA = [[4, 9, '.kkd'], [2, 8, 'kkkdd'], [1, 7, 'kkdd'], [0, 6, 'kkd']] as const;
const TRACA = [
  ['.....f....f.....', '......f..f......', '.aaa...cc...aaa.', 'aaaaa.cccc.aaaaa', 'aabbaacwwcaabbaa', 'aabwbaccccabwbaa', 'aaabbaccccabbaaa', '.aaaaaccccaaaaa.', '..aaaaaccaaaaa..', '...aabaccabaa...', '..aabbaccabbaa..', '..aabaa..aabaa..', '...aaa....aaa...'],
  ['.....f....f.....', '......f..f......', '....a..cc..a....', '...aaacccca.....', '...abacwwcaba...', '...abaccccaba...', '...aabccccbaa...', '....aaccccaa....', '....aabccbaa....', '.....abccba.....', '.....abccba.....', '.....aa..aa.....', '................']];
const LUA = ['', '....wwyy', '...wyy', '..wyy', '..wyy', '.wyyy', '.wyyy', '.wyyyy', '..yyyyy...y', '..yyyyyyyyy', '...yyyyyyy', '.....yyy'];
const CORES_T = [['#d8434f', '#7d1b2e'], ['#e0a63c', '#8a5a17'], ['#58b89a', '#1f6655'], ['#cfc4e8', '#7e6fae']], MEDO = ['#5a67d8', '#2d357f'];
function pintar(linhas: readonly string[], cores: Record<string, string>, contorno: string) {
  const [c, g] = tela(18, 18), cheio = (x: number, y: number) => !!cores[linhas[y]?.[x] ?? '.']; g.fillStyle = contorno;
  for (let y = -1; y <= 16; y++) for (let x = -1; x <= 16; x++) if (!cheio(x, y) && (cheio(x - 1, y) || cheio(x + 1, y) || cheio(x, y - 1) || cheio(x, y + 1))) g.fillRect(x + 1, y + 1, 1, 1);
  linhas.forEach((l, y) => [...l].forEach((k, x) => { if (cores[k]) { g.fillStyle = cores[k]; g.fillRect(x + 1, y + 1, 1, 1); } })); return c;
}
/** Quatro noites de cores que se revezam: violeta, vinho, musgo e meia-noite. */
const NOITES = [{ chao: '#43347a', chao2: '#3d2f70', junta: '#32265e', movel: '#140d28', topo: '#6d4bb3', brilho: '#8f6be0' }, { chao: '#5e2d3d', chao2: '#572938', junta: '#451f2c', movel: '#1c0a11', topo: '#9c4456', brilho: '#cf7284' }, { chao: '#334b3f', chao2: '#2e453a', junta: '#23372d', movel: '#0b1510', topo: '#4d7a5f', brilho: '#7fae8d' }, { chao: '#2f4267', chao2: '#2b3d60', junta: '#21304d', movel: '#0a111f', topo: '#46669c', brilho: '#7f9ed0' }];
const LOMBADAS = ['#7b2d3b', '#8c5a2b', '#3f5f4a', '#35517d', '#5b3a86', '#a58a4d', '#4a4358', '#6e3d2a'];
export interface Pincel { fundo: HTMLCanvasElement; noite: number }
let bonecos: { corvo: HTMLCanvasElement[]; tracas: HTMLCanvasElement[][]; medo: HTMLCanvasElement[][]; lua: HTMLCanvasElement } | null = null;
function criarBonecos() {
  const asa = (l: string[]) => { const m = l.map((s) => [...s]); for (const [x, y, t] of ASA) [...t].forEach((k, i) => { if (k !== '.') m[y - 2 + 0][x + i] = k; }); return m.map((x) => x.join('')); };
  const cc = { k: '#0f0b1c', d: '#3b2f63', w: '#fff4e2', p: '#0a0612', b: '#a7a0b8', l: '#8d849f' }, bravo = { ...cc, k: '#1a0f33', d: '#6b46c8', w: '#ffd257', p: '#a01020' };
  const quadros = (k: Record<string, string>, o: string) => [pintar([...CORVO, ...PES[0]], k, o), pintar([...asa(CORVO), ...PES[1]], k, o)];
  const t = (a: string, b: string, o: string) => TRACA.map((l) => pintar(['................', ...l], { a, b, c: '#e9dcc4', w: '#1a0b12', f: '#e9dcc4' }, o));
  return { corvo: [...quadros(cc, '#a58fe0'), ...quadros(bravo, '#ffd257')], tracas: CORES_T.map(([a, b]) => t(a, b, '#120a1e')), medo: [t(MEDO[0], MEDO[1], '#120a1e'), t('#f3ecff', '#a89cc9', '#120a1e')], lua: pintar(LUA, { y: '#ffd97a', w: '#fff6d8' }, '#3a2410') };
}
/** Chão de pedra e estantes cheias de livros. Pintado uma vez por noite. */
export function pintarFundo(j: Jogo): Pincel {
  bonecos ??= criarBonecos(); const [c, g] = tela(LARG, ALT), n = NOITES[(j.noite - 1) % 4], r = sorteio(j.noite * 101), m = j.mapa.casas, parede = (x: number, y: number) => y < 0 || y >= LINS || x < 0 || x >= COLS || !!m[y * COLS + x];
  for (let y = 0; y < LINS; y++) for (let x = 0; x < COLS; x++) {
    const X = x * P, Y = y * P; if (!parede(x, y)) { g.fillStyle = (x + y) % 2 ? n.chao : n.chao2; g.fillRect(X, Y, P, P); g.fillStyle = n.junta; g.fillRect(X, Y + P - 1, P, 1); g.fillRect(X + (y % 2 ? 5 : 11), Y, 1, P); if (r() < .12) { g.fillRect(X + 4 + r() * 6, Y + 5, 3, 1); g.fillRect(X + 6 + r() * 4, Y + 6, 1, 3); } if (parede(x, y - 1)) { g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(X, Y, P, 3); } continue; }
    g.fillStyle = n.movel; g.fillRect(X, Y, P, P); const frente = !parede(x, y + 1);
    if (frente) { let a = X + 1; while (a < X + P - 1) { const w = Math.min(2 + Math.floor(r() * 3), X + P - 1 - a), h = 8 + Math.floor(r() * 4), cor = LOMBADAS[Math.floor(r() * 8)]; if (r() < .07) { a += w; continue; } g.fillStyle = cor; g.fillRect(a, Y + P - 2 - h, w, h); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(a, Y + P - 2 - h, 1, h); if (w > 2) { g.fillStyle = 'rgba(255,225,150,.55)'; g.fillRect(a + 1, Y + P - h, w - 1, 1); g.fillRect(a + 1, Y + P - 5, w - 1, 1); } a += w; } g.fillStyle = n.topo; g.fillRect(X, Y + P - 2, P, 2); }
    else { g.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < 3; i++) g.fillRect(X + 1 + r() * 12, Y + 2 + r() * 12, 3, 1); }
    g.fillStyle = n.topo; if (!parede(x, y - 1)) { g.fillRect(X, Y, P, 2); g.fillStyle = n.brilho; g.fillRect(X, Y, P, 1); g.fillStyle = n.topo; } if (!parede(x - 1, y)) g.fillRect(X, Y, 1, P); if (!parede(x + 1, y)) g.fillRect(X + P - 1, Y, 1, P);
  }
  return { fundo: c, noite: j.noite };
}
interface Solto { x: number; y: number; vx: number; vy: number; v: number; cor: string; txt?: string }
/** O que salta da tela: respingos, penas e pontos. */
export class Efeitos {
  l: Solto[] = [];
  de(e: Evento) {
    const x = (e.x + .5) * P, y = (e.y + .5) * P, solta = (n: number, cores: string[], f: number) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, k = f * (.4 + Math.random()); this.l.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k - 14, v: .5 + Math.random() * .4, cor: cores[i % cores.length] }); } };
    if (e.q === 'lua') solta(12, ['#fff3c4', '#ffd257'], 52); else if (e.q === 'traca') solta(14, ['#e9dcc4', '#8f9bff', '#fff'], 58); else if (e.q === 'livro') solta(12, ['#ffd257', '#c58bff'], 50); else if (e.q === 'pega') solta(18, ['#0f0b1c', '#3b2f63', '#a58fe0'], 62); else if (e.q === 'gota') { if (this.l.length < 30) solta(2, ['#d9c2ff'], 20); }
    if (e.q === 'traca' || e.q === 'livro') this.l.push({ x, y: y - 6, vx: 0, vy: -16, v: 1, cor: '#fff3c4', txt: String(e.n) }); if (e.q === 'pena') this.l.push({ x, y: y - 12, vx: 0, vy: -14, v: 1.4, cor: '#c9f7d6', txt: '+1 pena' });
  }
  andar(dt: number) { for (const p of this.l) { p.x += p.vx * dt; p.y += p.vy * dt; if (!p.txt) p.vy += 90 * dt; p.v -= dt; } this.l = this.l.filter((p) => p.v > 0); }
}
const boneco = (g: G, c: HTMLCanvasElement, x: number, y: number, vira: boolean, larg = 18) => { g.save(); g.translate(Math.round(x), Math.round(y)); if (vira) g.scale(-1, 1); g.drawImage(c, -Math.round(larg / 2), -10, larg, 18); g.restore(); };
/** Repete a figura do outro lado enquanto ela atravessa a passagem. */
const dosLados = (x: number, f: (x: number) => void) => { f(x); if (x < P) f(x + LARG); else if (x > LARG - P) f(x - LARG); };
export function desenhar(g: G, j: Jogo, pin: Pincel, fx: Efeitos, agora: number) {
  const b = bonecos!, m = j.mapa; g.imageSmoothingEnabled = false; g.drawImage(pin.fundo, 0, 0);
  if (j.fase === 'noite' && Math.floor(j.t * 6) % 2) { g.fillStyle = 'rgba(255,240,200,.16)'; g.fillRect(0, 0, LARG, ALT); }
  const pulsa = Math.floor(agora * 3) % 2;
  for (let y = 0; y < LINS; y++) for (let x = 0; x < COLS; x++) {
    const it = m.itens[em(x, y)]; if (!it) continue; const X = x * P + 8, Y = y * P + 8; if (it === 1) { g.fillStyle = '#c9a8ff'; g.fillRect(X - 1, Y - 1, 3, 3); g.fillRect(X, Y - 2, 1, 1); g.fillStyle = '#fff'; g.fillRect(X - 1, Y, 1, 1); }
    else { g.fillStyle = pulsa ? 'rgba(255,220,130,.28)' : 'rgba(255,220,130,.16)'; g.fillRect(X - 6, Y - 4, 13, 9); g.fillRect(X - 4, Y - 6, 9, 13); g.drawImage(b.lua, X - 7, Y - 7); }
  }
  // o livro velho, de onde as traças saem
  { const X = CX * P + 8, Y = CY * P + 9; g.fillStyle = '#3a1c14'; g.fillRect(X - 8, Y - 3, 16, 8); g.fillStyle = '#d9c7a0'; g.fillRect(X - 7, Y - 4, 6, 7); g.fillRect(X + 1, Y - 4, 6, 7); g.fillStyle = '#8f7a54'; for (const a of [-6, 2]) for (let i = 0; i < 3; i++) g.fillRect(X + a, Y - 3 + i * 2, 4, 1); }
  if (j.achado) { const X = CX * P + 8, Y = CY * P + 6 - pulsa; g.fillStyle = 'rgba(255,210,87,.3)'; g.fillRect(X - 7, Y - 7, 14, 14); g.fillStyle = '#6d28d9'; g.fillRect(X - 5, Y - 6, 10, 12); g.fillStyle = '#ffd257'; g.fillRect(X - 5, Y - 6, 1, 12); g.fillRect(X - 2, Y - 2, 5, 1); g.fillRect(X, Y - 4, 1, 5); g.fillStyle = '#fff'; g.fillRect(X - 4, Y + 5, 9, 1); }
  const c = lugarDe(j.corvo), bate = Math.floor(agora * 9) % 2;
  if (j.fase !== 'pega' && j.fase !== 'noite') for (const t of j.tracas as Traca[]) { if (t.espera > 0 && t.espera > .5) continue; const p = lugarDe(t), acaba = t.assustada && j.medo < 2 && Math.floor(agora * 6) % 2, fig = (t.assustada ? b.medo[acaba ? 1 : 0] : b.tracas[t.tipo])[(Math.floor(agora * 10) + t.tipo) % 2]; dosLados((p.x + .5) * P, (x) => boneco(g, fig, x, (p.y + .5) * P - 1 + Math.sin(agora * 7 + t.tipo) * 1.2, false)); }
  if (j.fase === 'pega') { const k = Math.min(1, j.t / 1.1); if (k < 1) { g.save(); g.translate((c.x + .5) * P, (c.y + .5) * P + k * 4); g.rotate(k * 7); g.scale(1 - k, 1 - k); g.drawImage(b.corvo[1], -9, -9); g.restore(); } }
  else if (j.fase !== 'fim') { const mexe = j.corvo.anda && j.fase === 'jogo', q = (j.medo > 0 ? 2 : 0) + (mexe && bate ? 1 : 0); dosLados((c.x + .5) * P, (x) => boneco(g, b.corvo[q], x, (c.y + .5) * P - (mexe && bate ? 1 : 0), j.corvo.lado < 0)); }
  for (const p of fx.l) { if (p.txt) { g.font = 'bold 9px monospace'; g.textAlign = 'center'; g.fillStyle = '#120a1e'; g.fillText(p.txt, Math.round(p.x) + 1, Math.round(p.y) + 1); g.fillStyle = p.cor; g.fillText(p.txt, Math.round(p.x), Math.round(p.y)); } else { g.fillStyle = p.cor; g.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); } }
}
/** Capa do jogo: título em pontos e a perseguição correndo embaixo, como nas máquinas antigas. */
export const CAPA_L = 180, CAPA_A = 128;
export function desenharCapa(g: G, agora: number) {
  bonecos ??= criarBonecos(); const b = bonecos; g.imageSmoothingEnabled = false; g.clearRect(0, 0, CAPA_L, CAPA_A);
  escrever(g, 'A NOITE', 90, 6, 3, '#ffd97a', '#7a3d10'); escrever(g, 'DAS TRAÇAS', 90, 34, 2, '#c9a8ff', '#3a1a78');
  const y = 92, caca = Math.floor(agora / 6) % 2 === 1, p = (agora % 6) / 6, x = caca ? CAPA_L + 40 - p * (CAPA_L + 150) : -30 + p * (CAPA_L + 150), q = Math.floor(agora * 9) % 2;
  g.fillStyle = '#6d4bb3'; g.fillRect(0, y - 13, CAPA_L, 2); g.fillRect(0, y + 13, CAPA_L, 2); g.fillStyle = '#c9a8ff'; for (let i = 8; i < CAPA_L; i += 14) if (caca || i > x + 6) g.fillRect(i - 1, y - 1, 3, 3);
  boneco(g, b.corvo[(caca ? 2 : 0) + q], x, y, caca); for (let i = 0; i < 4; i++) boneco(g, (caca ? b.medo[0] : b.tracas[i])[(q + i) % 2], x - 34 - i * 20, y, false);
}
/** Figuras paradas para a lista de pontos. */
export function desenharItem(g: G, q: 'gota' | 'lua' | 'traca' | 'livro') {
  bonecos ??= criarBonecos(); g.clearRect(0, 0, 18, 18); if (q === 'gota') { g.fillStyle = '#c9a8ff'; g.fillRect(6, 7, 5, 5); g.fillRect(8, 4, 1, 3); g.fillRect(7, 6, 3, 1); g.fillStyle = '#fff'; g.fillRect(7, 9, 1, 2); } else if (q === 'lua') g.drawImage(bonecos.lua, 2, 2); else if (q === 'traca') g.drawImage(bonecos.medo[0][0], 0, 0);
  else { g.fillStyle = '#6d28d9'; g.fillRect(4, 3, 10, 12); g.fillStyle = '#ffd257'; g.fillRect(4, 3, 1, 12); g.fillRect(7, 7, 5, 1); g.fillRect(9, 5, 1, 5); g.fillStyle = '#fff'; g.fillRect(5, 14, 9, 1); }
}
