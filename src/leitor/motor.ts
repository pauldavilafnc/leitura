import { cortarFrases, type Frase } from './frases';
import { FONTES, type LivroAberto, type Lugar, type Marca, type PrefsLeitor } from './tipos';

/** Uma seção pintada: `el` recorta, `mov` desliza, `cont` é o conteúdo. */
interface Camada { s: number; el: HTMLDivElement; mov: HTMLDivElement; cont: HTMLDivElement; n: number; k: number; pronta: Promise<void>; nos: Text[] | null; ini: number[]; morta: boolean }
export interface Trecho { s: number; c: number; f: number }
export interface Situacao { lugar: Lugar; fim: boolean; inicio: boolean; salto: boolean; /** Foi a leitura em voz alta que virou a página. */ voz: boolean }
interface Eventos { virou(): void; mover(s: Situacao): void; tocarCentro(): void; tocarMarca(id: string): void; link(href: string, s: number): void; fora(url: string): void; tamanho(passo: number): void }

const px = (n: number) => `${Math.round(n * 100) / 100}px`;
const suave = (t: number) => 1 - (1 - t) ** 3;
const faz = (classe: string, pai?: HTMLElement) => { const e = document.createElement('div'); e.className = classe; pai?.append(e); return e; };
/** Onde está a ponta da folha que a mão segura, e a altura em que ela foi pega. */
interface Mao { x: number; y: number; g: number }
type MapaDestaques = { set(n: string, h: unknown): void; delete(n: string): void };
const Realce = (globalThis as unknown as { Highlight?: new (...r: Range[]) => { add(r: Range): void } }).Highlight;
const realces = (globalThis.CSS as unknown as { highlights?: MapaDestaques } | undefined)?.highlights;
export const temRealce = !!Realce && !!realces;

/**
 * Motor de leitura. Cuida sozinho do que acontece dentro da área de texto, fora do React, para que
 * virar a página custe só mover camadas prontas. Mantém em memória apenas a seção atual e as vizinhas.
 */
export class Motor {
  private L = 0; private A = 0; private zoom = 1; private modo: 'pagina' | 'rolagem' = 'pagina';
  private camadas = new Map<number, Camada>(); private copia: Camada | null = null; private aba: HTMLDivElement; private verso: { dentro: HTMLDivElement; folha: HTMLDivElement; luz: HTMLDivElement; fenda: HTMLDivElement; sombra: HTMLDivElement; chave: string; medida: string }; private T = 0; private H = 0; private mao: Mao | null = null; private rolo: HTMLDivElement;
  private s = 0; private p = 0; private ancora: Lugar = { s: 0, c: 0 }; private vez = 0; private quadro = 0; private animando = false; private fechado = false;
  private marcas: Marca[] = []; private achado: Trecho | null = null; private espera = 0; private pan = { x: 0, y: 0 }; private obs: ResizeObserver; private sinal = new AbortController(); private proprio = 0;
  readonly n: number;

  constructor(private palco: HTMLElement, private livro: LivroAberto, private prefs: PrefsLeitor, private ev: Eventos) {
    this.n = livro.formato === 'pdf' ? livro.indice.total : livro.indice.secoes.length;
    this.aba = faz('aba'); this.aba.setAttribute('aria-hidden', 'true'); this.rolo = faz('rolo'); const fenda = faz('aba-fenda'), dentro = faz('aba-dentro', this.aba), folha = faz('aba-folha', dentro); const sombra = faz('aba-sombra', dentro); this.verso = { dentro, folha, luz: faz('aba-luz'), fenda, sombra, chave: '', medida: '' }; palco.replaceChildren(this.rolo, fenda, this.aba);
    this.obs = new ResizeObserver(() => { const l = palco.clientWidth, a = palco.clientHeight; if (this.L && (l !== this.L || a !== this.A) && l && a) { clearTimeout(this.espera); this.espera = window.setTimeout(() => void this.refazer(), 120); } });
    this.obs.observe(palco); this.gestos();
    this.rolo.addEventListener('scroll', () => this.aoRolar(), { passive: true, signal: this.sinal.signal });
  }
  async abrir(l: Lugar) { this.ancora = l; await this.refazer(); }
  async aplicar(p: PrefsLeitor) { const so = (['brilho', 'fundo', 'tinta', 'papel', 'textura', 'grao', 'sombra', 'amarelado', 'folhas', 'orientacao', 'telaAcesa', 'somPagina', 'musica', 'volume', 'teclasVolume', 'vozRitmo', 'voz'] as string[]); const muda = Object.keys(p).some((k) => !so.includes(k) && p[k as keyof PrefsLeitor] !== this.prefs[k as keyof PrefsLeitor]); this.prefs = p; if (muda) await this.refazer(); }
  fechar() { this.fechado = true; this.vez++; cancelAnimationFrame(this.quadro); clearTimeout(this.espera); this.obs.disconnect(); this.sinal.abort(); this.soltarTudo(); for (const c of ['amarelo', 'verde', 'azul', 'rosa', 'busca', 'voz']) realces?.delete('l-' + c); this.palco.replaceChildren(); }

  /* ---------- montagem ---------- */
  private margens() { const m = this.livro.formato === 'pdf' ? 0 : Math.min(this.prefs.margem, this.L * .16); return { m, col: this.modo === 'pagina' && this.livro.formato !== 'pdf' && this.L >= 900 && this.L > this.A ? 2 : 1 }; }
  private soltarTudo() { this.camadas.forEach((c) => this.soltar(c)); this.camadas.clear(); if (this.copia) this.soltar(this.copia); this.copia = null; }
  private soltar(c: Camada) { c.morta = true; this.livro.limpar(c.cont); c.el.remove(); }
  private async refazer() {
    const v = ++this.vez; cancelAnimationFrame(this.quadro); this.animando = false; this.guardarFolha();
    this.L = Math.floor(this.palco.clientWidth); this.A = Math.floor(this.palco.clientHeight); this.T = this.palco.offsetTop; this.H = this.palco.parentElement?.clientHeight || this.A; this.verso.chave = ''; this.modo = this.prefs.virada === 'rolagem' ? 'rolagem' : 'pagina'; this.pan = { x: 0, y: 0 };
    if (this.modo === 'pagina' || this.livro.formato !== 'pdf') this.zoom = 1;
    this.soltarTudo(); this.palco.dataset.modo = this.modo; this.palco.dataset.formato = this.livro.formato; if (!this.L) return;
    if (this.livro.formato !== 'pdf') { await this.esperarFonte(); if (v !== this.vez) return; }
    await this.irPara(this.ancora, v, false);
  }
  /** A página só pode ser medida com a fonte certa já carregada; senão o texto anda depois. */
  private async esperarFonte() {
    const f = FONTES.find((x) => x.id === this.prefs.fonte)!.css;
    await Promise.race([Promise.all(['', 'bold ', 'italic '].map((e) => document.fonts.load(`${e}20px ${f}`, 'aã'))).catch(() => 0), new Promise((r) => setTimeout(r, 2500))]);
  }
  private camada(s: number): Camada {
    const existe = this.camadas.get(s); if (existe) return existe;
    const c = this.nova(s); this.camadas.set(s, c); return c;
  }
  private nova(s: number): Camada {
    const el = document.createElement('div'), mov = document.createElement('div'), cont = document.createElement('div'); el.className = 'camada'; mov.className = 'mov'; mov.append(cont); el.append(mov); el.dataset.s = String(s);
    const c: Camada = { s, el, mov, cont, n: 1, k: 1, nos: null, ini: [], morta: false, pronta: Promise.resolve() };
    const pdf = this.livro.formato === 'pdf', { m, col } = this.margens();
    if (this.modo === 'pagina') {
      el.style.visibility = 'hidden'; this.palco.insertBefore(el, this.verso.fenda);
      if (!pdf) { const w = this.L - 2 * m; mov.style.cssText = `padding:0 ${px(m)};height:100%`; cont.style.cssText = `width:${px(w)};height:100%;column-width:${px(col === 2 ? (w - 2 * m) / 2 : w)};column-gap:${px(2 * m)};column-fill:auto`; }
    } else mov.style.padding = pdf ? '0' : `0 ${px(m)}`;
    cont.addEventListener('letras', () => { c.nos = null; this.realcar(); });
    c.pronta = this.livro.pintar(cont, s, { l: this.L, a: this.modo === 'pagina' ? this.A : 0, zoom: this.zoom }).catch((e) => { console.warn(e); cont.textContent = 'Esta parte do livro não pôde ser aberta.'; }).then(() => {
      if (c.morta) { this.livro.limpar(cont); return; }
      if (this.modo === 'pagina' && !pdf) { c.k = col; const cols = Math.max(1, Math.round(((cont.scrollWidth + 2 * m) * col) / this.L)); c.n = Math.ceil(cols / col); }
      c.nos = null; this.realcar();
    });
    return c;
  }
  /* ---------- letra <-> lugar na tela ---------- */
  private indexar(c: Camada) { if (c.nos) return; c.nos = []; c.ini = []; let n = 0; for (const w = document.createTreeWalker(c.cont, 4); w.nextNode();) { const t = w.currentNode as Text; c.nos.push(t); c.ini.push(n); n += t.length; } c.ini.push(n); }
  private noDe(c: Camada, i: number): [Text, number] | null { this.indexar(c); const t = c.ini[c.ini.length - 1]; if (!c.nos!.length) return null; i = Math.max(0, Math.min(i, t)); let a = 0, b = c.nos!.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (c.ini[m] <= i) a = m; else b = m - 1; } while (a < c.nos!.length - 1 && i >= c.ini[a] + c.nos![a].length) a++; return [c.nos![a], Math.min(c.nos![a].length, i - c.ini[a])]; }
  private caixa(c: Camada, i: number): DOMRect | null {
    this.indexar(c); const fim = c.ini[c.ini.length - 1], r = document.createRange();
    for (let k = 0; k < 400 && i + k < fim; k++) { const x = this.noDe(c, i + k); if (!x || x[1] >= x[0].length) continue; r.setStart(x[0], x[1]); r.setEnd(x[0], x[1] + 1); const q = r.getClientRects()[0]; if (q && q.height) return q; }
    return null;
  }
  /** Primeira letra visível: busca binária, porque as letras seguem a ordem das páginas. */
  private primeira(c: Camada, antes: (r: DOMRect) => boolean): number {
    this.indexar(c); let a = 0, b = c.ini[c.ini.length - 1];
    while (a < b) { const m = (a + b) >> 1, r = this.caixa(c, m); if (r && antes(r)) a = m + 1; else b = m; }
    return a;
  }
  private paginaDaLetra(c: Camada, i: number): number { if (this.livro.formato === 'pdf' || c.n < 2) return 0; const r = this.caixa(c, i); if (!r) return i > 0 ? c.n - 1 : 0; return Math.max(0, Math.min(c.n - 1, Math.floor((r.left + r.width / 2 - c.mov.getBoundingClientRect().left) / this.L))); }
  private letraDaPagina(c: Camada, p: number): number { if (this.livro.formato === 'pdf' || !p) return 0; const x0 = c.mov.getBoundingClientRect().left + p * this.L; return this.primeira(c, (r) => r.left + r.width / 2 < x0); }

  /* ---------- navegação ---------- */
  async ir(l: Lugar) { const v = ++this.vez; cancelAnimationFrame(this.quadro); this.animando = false; await this.irPara(l, v, true); }
  private async irPara(l: Lugar, v: number, salto: boolean) {
    l = { s: Math.max(0, Math.min(this.n - 1, l.s)), c: Math.max(0, l.c) }; this.ancora = l;
    if (this.modo === 'rolagem') {
      this.camadas.forEach((c, k) => { if (k !== l.s) { this.soltar(c); this.camadas.delete(k); } });
      const c = this.camada(l.s); if (!c.el.isConnected) this.rolo.append(c.el);
      await c.pronta; if (v !== this.vez) return;
      this.s = l.s; this.proprio = performance.now() + 250; this.rolo.scrollTop = 0; await this.preencher(v); if (v !== this.vez) return;
      const r = l.c ? this.caixa(c, l.c) : null; this.proprio = performance.now() + 250; this.rolo.scrollTop += (r ? r.top - 14 : c.el.getBoundingClientRect().top) - this.rolo.getBoundingClientRect().top;
      this.avisar(salto); void this.preencher(v); return;
    }
    const c = this.camada(l.s); await c.pronta; if (v !== this.vez) return;
    this.s = l.s; this.p = this.paginaDaLetra(c, l.c); this.posicionar(); this.avisar(salto); this.vizinhos(v);
  }
  private vizinhos(v: number) {
    // carrega as seções ao lado quando o aparelho estiver parado
    const fazer = async () => {
      for (const k of [this.s + 1, this.s - 1]) if (k >= 0 && k < this.n) { await this.camada(k).pronta; if (v !== this.vez || this.fechado) return; await new Promise((r) => setTimeout(r, 30)); }
      // deixa o verso da próxima folha pronto, para a virada começar na hora
      const al = this.alvo(1); if (this.podeDobrar(al) && !this.animando && !this.mao) this.prepararVerso(1, al);
      this.camadas.forEach((c, k) => { if (Math.abs(k - this.s) > 1) { this.soltar(c); this.camadas.delete(k); } });
      if (this.prefs.virada === 'folhear' && this.livro.formato !== 'pdf') { if (this.copia && this.copia.s !== this.s) { this.soltar(this.copia); this.copia = null; } this.copia ??= this.nova(this.s); await this.copia.pronta; }
      if (v === this.vez && !this.animando) this.posicionar();
    };
    setTimeout(() => { if (v === this.vez) void fazer(); }, 60);
  }
  private alvo(d: 1 | -1): { c: Camada | undefined; s: number; p: number } | null {
    const at = this.camadas.get(this.s); if (!at) return null; const p = this.p + d;
    if (p >= 0 && p < at.n) return { c: at, s: this.s, p };
    const s = this.s + d; if (s < 0 || s >= this.n) return null; const c = this.camadas.get(s); return { c, s, p: d > 0 ? 0 : (c?.n ?? 1) - 1 };
  }
  private guardarFolha() { this.aba.style.visibility = this.verso.fenda.style.visibility = 'hidden'; }
  /** Coloca as camadas no lugar; dx é o quanto o dedo já arrastou. */
  private posicionar(dx = 0) {
    this.guardarFolha(); const at = this.camadas.get(this.s); if (!at) return; const pdf = this.livro.formato === 'pdf';
    const soltar = (c: Camada, vis: string) => { c.el.style.cssText = `visibility:${vis}`; const m = c.mov.style; m.transformOrigin = ''; m.width = ''; m.height = pdf ? '' : '100%'; };
    this.camadas.forEach((c) => {
      const base = c.s === this.s ? -this.p * this.L : c.s > this.s ? (at.n - this.p) * this.L : -(this.p + c.n) * this.L, x = base + dx, perto = c.s === this.s || (dx < 0 && c.s === this.s + 1 && this.p === at.n - 1) || (dx > 0 && c.s === this.s - 1 && !this.p);
      soltar(c, perto ? 'visible' : 'hidden'); c.mov.style.transform = pdf && c.s === this.s && this.zoom > 1 ? `translate3d(${px(x + this.pan.x)},${px(this.pan.y)},0) scale(${this.zoom})` : `translate3d(${px(x)},0,0)`;
    });
    if (this.copia) soltar(this.copia, 'hidden');
  }

  /* ---------- folha de papel ----------
   * A folha é presa na lombada e segurada na ponta. Levar a ponta G até a mão F dobra o papel exatamente na
   * mediatriz de G e F: o que está à direita dessa linha aparece espelhado do lado esquerdo, que é o verso.
   * Tudo é feito com deslocamento e rotação de camadas prontas, sem redesenhar o texto a cada quadro. */
  private podeDobrar(al: { c: Camada | undefined; s: number } | null): al is { c: Camada; s: number; p: number } { return this.prefs.virada === 'folhear' && this.zoom <= 1 && !!al?.c && (al.s !== this.s || !!this.copia); }
  private ponta(d: 1 | -1, g = this.A * .84): Mao { return { x: d > 0 ? this.L : -this.L, y: g, g }; }
  /** O verso mostra, bem fraco, a própria página vista por trás. */
  private prepararVerso(d: 1 | -1, al: { c: Camada; s: number; p: number }) {
    const c = d > 0 ? this.camadas.get(this.s)! : al.c, p = d > 0 ? this.p : al.p, chave = `${c.s}:${p}`, v = this.verso; if (v.chave === chave) return; v.chave = chave;
    const f = faz('conteudo fantasma'), { m } = this.margens(); f.style.cssText = `top:${px(this.T)};height:${px(this.A)};padding:0 ${px(m)}`;
    if (this.livro.formato === 'pdf') { const de = c.cont.querySelector('canvas'); if (de?.width) { const k = document.createElement('canvas'), q = de.getBoundingClientRect(), z = Math.min(1, 700 / de.width); k.width = de.width * z; k.height = de.height * z; k.getContext('2d')!.drawImage(de, 0, 0, k.width, k.height); k.style.cssText = `width:${px(q.width)};height:${px(q.height)};margin:${px(Math.max(0, (this.A - q.height) / 2))} auto 0;display:block`; f.append(k); } }
    else { this.indexar(c); const a = this.letraDaPagina(c, p), b = p + 1 < c.n ? this.letraDaPagina(c, p + 1) : c.ini[c.ini.length - 1], r = this.margens().col === 1 ? this.faixa(c, a, b) : null; if (r) f.append(r.cloneContents()); }
    v.folha.replaceChildren(f, v.luz);
  }
  /** Ao encostar o dedo, a página de baixo já vai sendo desenhada, escondida atrás da atual, para a virada começar lisa. */
  private aquecer() {
    const al = this.alvo(1), at = this.camadas.get(this.s); if (this.modo !== 'pagina' || this.animando || this.mao || !at || !this.podeDobrar(al)) return; const outra = al.s === this.s ? this.copia! : al.c;
    at.el.style.zIndex = '1'; outra.el.style.cssText = 'visibility:visible;z-index:0;pointer-events:none'; const m = outra.mov.style; m.transformOrigin = '0 0'; m.width = px(this.L); m.height = px(this.A); m.transform = `translate3d(${px(-al.p * this.L)},0,0)`;
  }
  private dobrar(d: 1 | -1, al: { c: Camada; s: number; p: number }, f: Mao) {
    this.mao = f; const at = this.camadas.get(this.s)!, outra = al.s === this.s ? this.copia! : al.c, cima = d > 0 ? at : outra, baixo = d > 0 ? outra : at, pc = d > 0 ? this.p : al.p, pb = d > 0 ? al.p : this.p, { L, A, T, H, verso: v } = this;
    const x = (L + f.x) / 2, y = (f.g + f.y) / 2, solto = Math.max(0, L - f.x), livre = Math.max(0, x);
    // inclinação da dobra: vem de subir ou descer o dedo, mais um pouco da altura em que a folha foi pega
    let k = (f.g - f.y) / Math.max(solto, 110) + (f.g / A - .5) * .34 * Math.min(1, solto / 130);
    // a lombada segura a folha: a dobra nunca passa dela nem em cima nem embaixo
    k = Math.min(k, livre / Math.max(1, H - T - y), .8); k = Math.max(k, -livre / Math.max(1, y + T), -.8);
    const th = Math.atan(k), R = Math.ceil(L + H), onde = `translate3d(${px(x)},${px(y)},0) rotate(${th.toFixed(5)}rad)`, volta = `rotate(${(-th).toFixed(5)}rad)`;
    this.camadas.forEach((c) => { if (c !== cima && c !== baixo) c.el.style.visibility = 'hidden'; }); if (this.copia && this.copia !== cima && this.copia !== baixo) this.copia.el.style.visibility = 'hidden';
    const fixo = (c: Camada) => { const m = c.mov.style; m.transformOrigin = '0 0'; m.width = px(L); m.height = px(A); };
    fixo(baixo); baixo.el.style.cssText = 'visibility:visible;z-index:0'; baixo.mov.style.transform = `translate3d(${px(-pb * L)},0,0)`;
    // a página de cima acaba um tico antes da dobra, por baixo do verso, para a borda clara dela não aparecer
    const quadro = (w: number) => `inset:auto;left:0;top:0;width:${w}px;height:${2 * R}px;transform-origin:0 0;transform:${onde} translate(${-R}px,${-R}px)`;
    fixo(cima); cima.el.style.cssText = `visibility:visible;z-index:1;${quadro(R - 1.5)}`; cima.mov.style.transform = `translate(${R}px,${R}px) ${volta} translate(${px(-x - pc * L)},${px(-y)})`;
    this.aba.style.cssText = `visibility:visible;${quadro(R)}`; v.dentro.style.transform = `translate(${R}px,${R}px) scaleX(-1) ${volta} translate(${px(-x)},${px(-y)})`; { const n = `${L} ${T} ${H}`; if (v.medida !== n) { v.medida = n; v.dentro.style.setProperty('--fl', px(L)); v.dentro.style.setProperty('--ft', px(-T)); v.dentro.style.setProperty('--fh', px(H)); } }
    const larg = Math.max(24, (L - x) * 1.12 + Math.abs(k) * H * .5), força = Math.min(1, solto / 70) * Math.min(1, Math.max(0, L + f.x) / 90);
    v.luz.style.transform = `translate(${px(x)},${px(y + T)}) rotate(${th.toFixed(5)}rad) translate(-2px,${-R}px) scale(${larg / 100},${(2 * R) / 100})`;
    v.fenda.style.cssText = `visibility:visible;opacity:${força.toFixed(3)};height:${2 * R}px;transform:${onde} translate(-2px,${-R}px)`; v.sombra.style.opacity = força.toFixed(3);
  }
  private desenhar(d: 1 | -1, t: number) { this.posicionar(-d * t * this.L); }
  avancar(d: 1 | -1, de = 0) {
    if (this.modo === 'rolagem') { this.rolo.scrollBy({ top: d * this.A * .88, behavior: this.semMov() ? 'auto' : 'smooth' }); return; }
    if (this.animando) { cancelAnimationFrame(this.quadro); this.concluir?.(); }
    const al = this.alvo(d); if (!al) { this.voltarAoLugar(d, de); if (d > 0) this.avisar(false); return; }
    this.ev.virou();
    const fim = () => { this.animando = false; this.concluir = null; this.mao = null; this.s = al.s; if (al.c) { this.p = al.p; this.posicionar(); this.ancora = { s: this.s, c: this.letraDaPagina(al.c, this.p) }; this.avisar(false); this.vizinhos(++this.vez); } else void this.ir({ s: al.s, c: d > 0 ? 0 : 1e9 }).then(() => 0); };
    if (!al.c || this.prefs.virada === 'simples' || this.semMov()) { fim(); return; }
    if (this.podeDobrar(al)) { const mao = de ? this.mao : null; if (!mao) this.prepararVerso(d, al); this.levar(d, al, mao ?? this.ponta(d), this.ponta(d > 0 ? -1 : 1, mao?.g), !mao, fim); return; }
    this.animar(de, 1, 200, (t) => this.desenhar(d, t), fim);
  }
  /** Leva a ponta da folha de um lugar a outro. Sem dedo, ela sobe um pouco no caminho, como quando a mão vira a página. */
  private levar(d: 1 | -1, al: { c: Camada; s: number; p: number }, a: Mao, b: Mao, arco: boolean, fim: () => void) {
    // depois do dedo, segue no embalo dele: gesto rápido, virada rápida
    const falta = Math.abs(b.x - a.x), ms = arco ? 370 : Math.max(110, Math.min(300 * falta / (2 * this.L), this.embalo > .1 ? falta / this.embalo : 1e4)); this.embalo = 0;
    this.animar(0, 1, ms, (t) => this.dobrar(d, al, { x: a.x + (b.x - a.x) * t, y: a.y + (a.g - a.y) * t - (arco ? Math.sin(Math.PI * t) * this.A * .15 : 0), g: a.g }), fim, suave);
  }
  private embalo = 0;
  private concluir: (() => void) | null = null;
  private voltarAoLugar(d: 1 | -1, de: number) {
    const al = this.alvo(d), fim = () => { this.animando = false; this.concluir = null; this.mao = null; this.posicionar(); }; if (!de) { this.posicionar(); return; }
    if (this.podeDobrar(al) && this.mao) { this.levar(d, al, this.mao, this.ponta(d, this.mao.g), false, fim); return; }
    this.animar(de, 0, 180, (t) => (al ? this.desenhar(d, t) : this.posicionar(-d * t * this.L * .25)), fim);
  }
  private animar(a: number, b: number, ms: number, f: (t: number) => void, fim: () => void, curva = suave) {
    this.animando = true; this.concluir = fim; const t0 = performance.now(), dur = Math.max(90, ms * Math.abs(b - a));
    const passo = (n: number) => { if (this.fechado) return; const t = Math.max(0, Math.min(1, (n - t0) / dur)); f(a + (b - a) * curva(t)); if (t < 1) this.quadro = requestAnimationFrame(passo); else fim(); };
    this.quadro = requestAnimationFrame(passo);
  }
  private semMov() { return document.documentElement.dataset.movimento === 'nao'; }
  private avisar(salto: boolean) {
    const at = this.camadas.get(this.s); if (!at || this.fechado) return; let fim: boolean;
    if (this.modo === 'rolagem') fim = this.camadas.has(this.n - 1) && this.rolo.scrollTop + this.A >= this.rolo.scrollHeight - 6; else fim = this.s === this.n - 1 && this.p >= at.n - 1;
    this.ev.mover({ lugar: this.ancora, fim, inicio: !this.s && !this.p, salto, voz: this.seguindo }); this.seguindo = false;
  }
  /* ---------- rolagem contínua ---------- */
  private enchendo = false; private relogio = 0;
  private async preencher(v: number) {
    if (this.enchendo) return; this.enchendo = true;
    try {
      for (let i = 0; i < 24 && v === this.vez && !this.fechado; i++) {
        const ks = [...this.camadas.keys()].sort((a, b) => a - b), a = ks[0], b = ks[ks.length - 1], topo = this.rolo.scrollTop, resta = this.rolo.scrollHeight - topo - this.A;
        if (resta < this.A * 1.6 && b + 1 < this.n) { const c = this.camada(b + 1); this.rolo.append(c.el); await c.pronta; }
        else if (topo < this.A * 1.2 && a > 0) { const c = this.camada(a - 1); c.el.style.cssText = 'position:absolute;visibility:hidden;width:100%'; this.rolo.prepend(c.el); await c.pronta; if (v !== this.vez) return; const h = this.rolo.scrollHeight, y = this.rolo.scrollTop; c.el.style.cssText = ''; this.proprio = performance.now() + 120; this.rolo.scrollTop = y + this.rolo.scrollHeight - h; }
        else {
          const ca = this.camadas.get(a)!, cb = this.camadas.get(b)!;
          if (ks.length > 3 && topo - ca.el.offsetHeight > this.A * 3) { const h = ca.el.offsetHeight, y = this.rolo.scrollTop; this.soltar(ca); this.camadas.delete(a); this.proprio = performance.now() + 120; this.rolo.scrollTop = y - h; }
          else if (ks.length > 3 && resta - cb.el.offsetHeight > this.A * 3) { this.soltar(cb); this.camadas.delete(b); } else break;
        }
      }
    } finally { this.enchendo = false; }
  }
  private aoRolar() {
    if (this.modo !== 'rolagem' || this.fechado || this.relogio) return;
    this.relogio = window.setTimeout(() => {
      this.relogio = 0; if (this.fechado || this.modo !== 'rolagem') return; void this.preencher(this.vez);
      if (performance.now() < this.proprio) return;
      const y = this.rolo.getBoundingClientRect().top; let at: Camada | null = null;
      for (const c of [...this.camadas.values()].sort((a, b) => a.s - b.s)) if (c.el.isConnected && c.el.getBoundingClientRect().bottom > y + 20) { at = c; break; }
      if (!at) return; this.s = at.s; const pdf = this.livro.formato === 'pdf';
      if (pdf) { const r = at.el.getBoundingClientRect(), k = this.camadas.get(at.s + 1); if (k && r.bottom - y < this.A * .4) this.s = k.s; }
      this.ancora = { s: this.s, c: pdf ? 0 : this.primeira(at, (r) => r.top < y + 4) }; this.avisar(false);
    }, 160);
  }
  /* ---------- destaques ---------- */
  marcar(m: Marca[]) { this.marcas = m; this.realcar(); }
  buscaAtiva(t: Trecho | null) { this.achado = t; this.realcar(); }
  private faixa(c: Camada, a: number, f: number): Range | null { const x = this.noDe(c, a), y = this.noDe(c, f - 1); if (!x || !y) return null; const r = document.createRange(); r.setStart(x[0], x[1]); r.setEnd(y[0], Math.min(y[0].length, y[1] + 1)); return r; }
  private realcar() {
    if (!Realce || !realces || this.fechado) return; const cs = [...this.camadas.values(), ...(this.copia ? [this.copia] : [])];
    for (const cor of ['amarelo', 'verde', 'azul', 'rosa']) { const h = new Realce(); for (const c of cs) for (const m of this.marcas) if (m.tipo === 'destaque' && m.s === c.s && m.cor === cor) { const r = this.faixa(c, m.c, m.f); if (r) h.add(r); } realces.set('l-' + cor, h); }
    const h = new Realce(); if (this.achado) for (const c of cs) if (c.s === this.achado.s) { const r = this.faixa(c, this.achado.c, this.achado.f); if (r) h.add(r); } realces.set('l-busca', h); this.realcarVoz();
  }
  private falado: Trecho | null = null; private seguindo = false;
  private realcarVoz() { if (!Realce || !realces || this.fechado) return; const h = new Realce(), t = this.falado; if (t) for (const c of [...this.camadas.values(), ...(this.copia ? [this.copia] : [])]) if (c.s === t.s) { const r = this.faixa(c, t.c, t.f); if (r) h.add(r); } realces.set('l-voz', h); }
  /* ---------- leitura em voz alta ---------- */
  falando(t: Trecho | null) { if (t?.s === this.falado?.s && t?.c === this.falado?.c) return; this.falado = t; this.realcarVoz(); }
  /** Frases de uma seção, na ordem da página. Parágrafos nunca se misturam. */
  async frases(s: number): Promise<Frase[]> {
    if (this.livro.formato === 'pdf') { // no PDF as linhas são separadas por quebra, que não conta como letra na página
      const t = await this.livro.texto(s), quebras = new Uint32Array(t.length + 1); for (let i = 0; i < t.length; i++) quebras[i + 1] = quebras[i] + (t[i] === '\n' ? 1 : 0);
      return cortarFrases(t.replace(/\n/g, ' '), 0, true).map((f) => ({ ...f, c: f.c - quebras[f.c], f: f.f - quebras[f.f] }));
    }
    for (let k = 0; k < 4 && !this.fechado; k++) {
      const tinha = this.camadas.get(s), c = tinha ?? this.nova(s); await c.pronta; if (c.morta) continue;
      const o: Frase[] = [], BLOCO = 'p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,dt,dd,figcaption,pre,div,section'; let t = '', ini = 0, n = 0, bloco: Element | null = null; const fechar = () => { if (t) o.push(...cortarFrases(t, ini)); t = ''; ini = n; };
      for (const w = document.createTreeWalker(c.cont, 5); w.nextNode();) { const x = w.currentNode; if (x.nodeType !== 3) { if ((x as Element).tagName === 'BR') fechar(); continue; } const b = x.parentElement!.closest(BLOCO); if (b !== bloco) { fechar(); bloco = b; } t += (x as Text).data; n += (x as Text).length; }
      fechar(); if (!tinha) this.soltar(c); return o;
    }
    return [];
  }
  /** Deixa na tela a letra que está sendo lida, virando a página quando a voz passa dela. */
  async acompanhar(l: Lugar) {
    if (this.fechado || this.animando || this.mao) return; const c = this.camadas.get(l.s);
    if (this.modo === 'rolagem') { const r = c?.el.isConnected ? this.caixa(c, l.c) : null, q = this.rolo.getBoundingClientRect(); if (!r) { this.seguindo = true; await this.irPara(l, ++this.vez, false); return; } if (r.top < q.top || r.bottom > q.bottom - 20) { this.seguindo = true; this.rolo.scrollBy({ top: r.top - q.top - this.A * .18, behavior: this.semMov() ? 'auto' : 'smooth' }); } return; }
    if (c) { await c.pronta; if (this.fechado || c.morta) return; const p = this.paginaDaLetra(c, l.c); if (l.s === this.s && p === this.p) return; this.seguindo = true; const al = this.alvo(1); if (al?.c === c && al.s === l.s && al.p === p) { this.avancar(1); return; } }
    this.seguindo = true; await this.irPara(l, ++this.vez, false);
  }
  /** Trecho selecionado, preso à seção onde a seleção começou. */
  selecao(): (Trecho & { texto: string }) | null {
    const g = getSelection(); if (!g || g.isCollapsed || !g.rangeCount) return null; const r = g.getRangeAt(0);
    for (const c of this.camadas.values()) if (c.cont.contains(r.startContainer)) { this.indexar(c); const a = this.letraEm(c, r.startContainer, r.startOffset), f = c.cont.contains(r.endContainer) ? this.letraEm(c, r.endContainer, r.endOffset) : c.ini[c.ini.length - 1]; const texto = g.toString().trim(); return f > a && texto ? { s: c.s, c: a, f, texto: texto.slice(0, 4000) } : null; }
    return null;
  }
  /** O trecho escolhido está na parte de baixo da tela? Aí a barra de ferramentas vai para cima. */
  selecaoEmbaixo(folga: number): boolean { const g = getSelection(); if (!g?.rangeCount) return false; const r = g.getRangeAt(0).getBoundingClientRect(); return r.bottom > innerHeight - folga && r.top > 190; }
  private letraEm(c: Camada, no: Node, o: number): number { const i = c.nos!.indexOf(no as Text); if (i >= 0) return c.ini[i] + o; const r = document.createRange(); r.selectNodeContents(c.cont); r.setEnd(no, o); return r.toString().length; }
  private letraNoPonto(x: number, y: number): Lugar | null {
    const r = document.caretRangeFromPoint?.(x, y); if (!r || r.startContainer.nodeType !== 3) return null;
    for (const c of this.camadas.values()) if (c.cont.contains(r.startContainer)) { this.indexar(c); return { s: c.s, c: this.letraEm(c, r.startContainer, r.startOffset) }; } return null;
  }
  /* ---------- toque ---------- */
  private gestos() {
    const o = { signal: this.sinal.signal }; let t: { x: number; y: number; t: number; eixo: '' | 'x' | 'y'; px: number; py: number; ux: number; ut: number; vx: number } | null = null, pinca: { d: number; z: number; feito: number; mx: number; my: number } | null = null, ultimo = 0;
    const dist = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    const texto = this.livro.formato !== 'pdf', selecionando = () => !!getSelection()?.toString();
    this.palco.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) { t = null; pinca = { d: dist(e), z: this.zoom, feito: 0, mx: (e.touches[0].clientX + e.touches[1].clientX) / 2, my: (e.touches[0].clientY + e.touches[1].clientY) / 2 }; if (!this.animando && this.modo === 'pagina') this.posicionar(); return; }
      if (e.touches.length === 1) { if (this.animando) { cancelAnimationFrame(this.quadro); this.concluir?.(); } t = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now(), eixo: '', px: this.pan.x, py: this.pan.y, ux: e.touches[0].clientX, ut: performance.now(), vx: 0 }; this.aquecer(); }
    }, { ...o, passive: true });
    this.palco.addEventListener('touchmove', (e) => {
      if (pinca && e.touches.length === 2) {
        e.preventDefault(); const k = dist(e) / pinca.d;
        if (texto) { const n = Math.trunc(Math.log(k) / Math.log(1.14)); if (n !== pinca.feito) { this.ev.tamanho(n - pinca.feito); pinca.feito = n; } }
        else if (this.modo === 'pagina') this.ampliar(pinca.z * k); else this.rolo.style.cssText = `transform-origin:${pinca.mx}px ${pinca.my}px;transform:scale(${Math.max(.6, Math.min(3, pinca.z * k)) / pinca.z})`;
        return;
      }
      if (!t || e.touches.length !== 1 || this.modo === 'rolagem' || selecionando()) return; const dx = e.touches[0].clientX - t.x, dy = e.touches[0].clientY - t.y;
      if (this.zoom > 1) { e.preventDefault(); this.pan = this.prender(t.px + dx, t.py + dy); this.posicionar(); t.eixo = 'y'; return; }
      if (!t.eixo && Math.hypot(dx, dy) > 9) t.eixo = Math.abs(dx) > Math.abs(dy) * .75 ? 'x' : 'y'; if (t.eixo !== 'x') return;
      { const n = performance.now(), x = e.touches[0].clientX; if (n > t.ut) { t.vx = t.vx * .4 + ((x - t.ux) / (n - t.ut)) * .6; t.ux = x; t.ut = n; } }
      e.preventDefault(); if (this.prefs.virada === 'simples') return; const d = dx < 0 ? 1 : -1, al = this.alvo(d); if (this.podeDobrar(al)) this.puxar(d, al, t.x, t.y, dx, dy); else if (al) this.desenhar(d, Math.min(1, Math.abs(dx) / this.L)); else this.posicionar(dx * .25);
    }, { ...o, passive: false });
    const soltou = (e: TouchEvent) => {
      if (pinca) { if (e.touches.length < 2) { const era = pinca; pinca = null; if (!texto && this.modo === 'rolagem') { const m = /scale\(([\d.]+)\)/.exec(this.rolo.style.transform); this.rolo.style.cssText = ''; if (m) { this.zoom = Math.max(1, Math.min(3, era.z * Number(m[1]))); const v = ++this.vez; this.soltarTudo(); void this.irPara(this.ancora, v, false); } } } return; }
      if (!t) return; const f = e.changedTouches[0], dx = f.clientX - t.x, ms = performance.now() - t.t, era = t; t = null;
      if (this.modo === 'pagina' && era.eixo === 'x' && !selecionando()) { const d = dx < 0 ? 1 : -1, foi = Math.min(1, Math.abs(dx) / this.L); const volta = era.vx * d > .25 && performance.now() - era.ut < 120; if (e.type !== 'touchcancel' && !volta && (foi > .28 || (ms < 320 && Math.abs(dx) > 28))) { this.embalo = performance.now() - era.ut < 120 ? Math.abs(era.vx) : 0; this.avancar(d, this.prefs.virada === 'simples' ? 0 : foi); } else this.voltarAoLugar(d, foi); } else if (this.modo === 'pagina' && !this.animando && !this.mao && this.zoom <= 1) setTimeout(() => { if (!this.animando && !this.mao && !this.fechado) this.posicionar(); }, 60);
    };
    this.palco.addEventListener('touchend', soltou, o); this.palco.addEventListener('touchcancel', soltou, o);
    this.palco.addEventListener('click', (e) => {
      if (selecionando()) return; const a = (e.target as Element).closest<HTMLElement>('[data-href],[data-fora]');
      if (a) { if (a.dataset.fora) this.ev.fora(a.dataset.fora); else this.ev.link(a.dataset.href!, Number(a.closest<HTMLElement>('.camada')?.dataset.s ?? this.s)); return; }
      const l = this.letraNoPonto(e.clientX, e.clientY), m = l && this.marcas.find((x) => x.tipo === 'destaque' && x.s === l.s && l.c >= x.c && l.c <= x.f); if (m) { this.ev.tocarMarca(m.id); return; }
      const agora = performance.now(); if (!texto && this.modo === 'pagina' && agora - ultimo < 300) { ultimo = 0; this.ampliar(this.zoom > 1 ? 1 : 2.2, e.clientX, e.clientY); return; } ultimo = agora;
      const r = this.palco.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; if (this.modo === 'pagina' && this.zoom <= 1 && x < .27) this.avancar(-1); else if (this.modo === 'pagina' && this.zoom <= 1 && x > .73) this.avancar(1); else this.ev.tocarCentro();
    }, o);
  }
  /** A ponta da folha chega depressa até o dedo e fica nele, para os lados, para cima e para baixo. */
  private puxar(d: 1 | -1, al: { c: Camada; s: number; p: number }, x0: number, y0: number, dx: number, dy: number) {
    const q = this.palco.getBoundingClientRect(), x = x0 - q.left, g = y0 - q.top; this.prepararVerso(d, al);
    if (d > 0) { const e = Math.min(1, -dx / 80); this.dobrar(d, al, { x: x + dx + (this.L - x) * (1 - e) ** 2, y: g + dy, g }); }
    else { const e = Math.min(1, dx / (this.L * .42)); this.dobrar(d, al, { x: x + dx - (x + this.L) * (1 - e * e * (3 - 2 * e)), y: g + dy, g }); }
  }
  private prender(x: number, y: number) { const mx = (this.L * (this.zoom - 1)) / 2, my = (this.A * (this.zoom - 1)) / 2; return { x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) }; }
  private ampliar(z: number, x = this.L / 2, y = this.A / 2) { const de = this.zoom; this.zoom = Math.max(1, Math.min(4, z)); if (de <= 1 && this.zoom > 1) this.pan = { x: (this.L / 2 - x) * (this.zoom - 1), y: (this.A / 2 - y) * (this.zoom - 1) }; this.pan = this.prender(this.pan.x, this.pan.y); this.posicionar(); }
}
