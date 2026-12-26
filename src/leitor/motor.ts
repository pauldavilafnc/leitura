import { FONTES, type LivroAberto, type Lugar, type Marca, type PrefsLeitor } from './tipos';

/** Uma seção pintada: `el` recorta, `mov` desliza, `cont` é o conteúdo. */
interface Camada { s: number; el: HTMLDivElement; mov: HTMLDivElement; cont: HTMLDivElement; n: number; k: number; pronta: Promise<void>; nos: Text[] | null; ini: number[]; morta: boolean }
export interface Trecho { s: number; c: number; f: number }
export interface Situacao { lugar: Lugar; fim: boolean; inicio: boolean; salto: boolean }
interface Eventos { virou(): void; mover(s: Situacao): void; tocarCentro(): void; tocarMarca(id: string): void; link(href: string, s: number): void; fora(url: string): void; tamanho(passo: number): void }

const px = (n: number) => `${Math.round(n * 100) / 100}px`;
const suave = (t: number) => 1 - (1 - t) ** 3;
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
  private camadas = new Map<number, Camada>(); private copia: Camada | null = null; private aba: HTMLDivElement; private rolo: HTMLDivElement;
  private s = 0; private p = 0; private ancora: Lugar = { s: 0, c: 0 }; private vez = 0; private quadro = 0; private animando = false; private fechado = false;
  private marcas: Marca[] = []; private achado: Trecho | null = null; private espera = 0; private pan = { x: 0, y: 0 }; private obs: ResizeObserver; private sinal = new AbortController(); private proprio = 0;
  readonly n: number;

  constructor(private palco: HTMLElement, private livro: LivroAberto, private prefs: PrefsLeitor, private ev: Eventos) {
    this.n = livro.formato === 'pdf' ? livro.indice.total : livro.indice.secoes.length;
    this.aba = document.createElement('div'); this.aba.className = 'aba'; this.rolo = document.createElement('div'); this.rolo.className = 'rolo'; palco.replaceChildren(this.rolo, this.aba);
    this.obs = new ResizeObserver(() => { const l = palco.clientWidth, a = palco.clientHeight; if (this.L && (l !== this.L || a !== this.A) && l && a) { clearTimeout(this.espera); this.espera = window.setTimeout(() => void this.refazer(), 120); } });
    this.obs.observe(palco); this.gestos();
    this.rolo.addEventListener('scroll', () => this.aoRolar(), { passive: true, signal: this.sinal.signal });
  }
  async abrir(l: Lugar) { this.ancora = l; await this.refazer(); }
  async aplicar(p: PrefsLeitor) { const so = (['brilho', 'fundo', 'tinta', 'papel', 'textura', 'grao', 'sombra', 'amarelado', 'folhas', 'orientacao', 'telaAcesa', 'somPagina', 'musica', 'volume'] as string[]); const muda = Object.keys(p).some((k) => !so.includes(k) && p[k as keyof PrefsLeitor] !== this.prefs[k as keyof PrefsLeitor]); this.prefs = p; if (muda) await this.refazer(); }
  fechar() { this.fechado = true; this.vez++; cancelAnimationFrame(this.quadro); clearTimeout(this.espera); this.obs.disconnect(); this.sinal.abort(); this.soltarTudo(); for (const c of ['amarelo', 'verde', 'azul', 'rosa', 'busca']) realces?.delete('l-' + c); this.palco.replaceChildren(); }

  /* ---------- montagem ---------- */
  private margens() { const m = this.livro.formato === 'pdf' ? 0 : Math.min(this.prefs.margem, this.L * .16); return { m, col: this.modo === 'pagina' && this.livro.formato !== 'pdf' && this.L >= 900 && this.L > this.A ? 2 : 1 }; }
  private soltarTudo() { this.camadas.forEach((c) => this.soltar(c)); this.camadas.clear(); if (this.copia) this.soltar(this.copia); this.copia = null; }
  private soltar(c: Camada) { c.morta = true; this.livro.limpar(c.cont); c.el.remove(); }
  private async refazer() {
    const v = ++this.vez; cancelAnimationFrame(this.quadro); this.animando = false; this.aba.style.opacity = '0';
    this.L = Math.floor(this.palco.clientWidth); this.A = Math.floor(this.palco.clientHeight); this.modo = this.prefs.virada === 'rolagem' ? 'rolagem' : 'pagina'; this.pan = { x: 0, y: 0 };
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
      el.style.visibility = 'hidden'; this.palco.insertBefore(el, this.aba);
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
  /** Coloca as camadas no lugar; dx é o quanto o dedo já arrastou. */
  private posicionar(dx = 0) {
    this.aba.style.opacity = '0'; const at = this.camadas.get(this.s); if (!at) return;
    this.camadas.forEach((c) => {
      const base = c.s === this.s ? -this.p * this.L : c.s > this.s ? (at.n - this.p) * this.L : -(this.p + c.n) * this.L, x = base + dx, perto = c.s === this.s || (dx < 0 && c.s === this.s + 1 && this.p === at.n - 1) || (dx > 0 && c.s === this.s - 1 && !this.p);
      c.el.style.visibility = perto ? '' : 'hidden'; c.el.style.transform = ''; c.el.style.zIndex = ''; c.mov.style.transform = this.livro.formato === 'pdf' && c.s === this.s && this.zoom > 1 ? `translate3d(${px(x + this.pan.x)},${px(this.pan.y)},0) scale(${this.zoom})` : `translate3d(${px(x)},0,0)`;
    });
    if (this.copia) this.copia.el.style.visibility = 'hidden';
  }
  /** Folha virando: a de cima encolhe pela direita e uma aba com o verso acompanha a dobra. */
  private folhear(d: 1 | -1, t: number, al: { c: Camada; s: number; p: number }) {
    const at = this.camadas.get(this.s)!, mesma = al.s === this.s, outra = mesma ? this.copia! : al.c, cima = d > 0 ? at : outra, baixo = d > 0 ? outra : at, pc = d > 0 ? this.p : al.p, pb = d > 0 ? al.p : this.p, k = d > 0 ? t : 1 - t, x = this.L * (1 - k), w = this.L * .42 * Math.sin(Math.PI * Math.min(1, k * .92 + .04));
    this.camadas.forEach((c) => { if (c !== cima && c !== baixo) c.el.style.visibility = 'hidden'; });
    baixo.el.style.cssText = 'z-index:1'; baixo.mov.style.transform = `translate3d(${px(-pb * this.L)},0,0)`;
    cima.el.style.cssText = `z-index:2;transform:translate3d(${px(x - this.L)},0,0)`; cima.mov.style.transform = `translate3d(${px(this.L - x - pc * this.L)},0,0)`;
    this.aba.style.opacity = '1'; this.aba.style.transform = `translate3d(${px(x - w)},0,0) scaleX(${w / 100})`;
  }
  private desenhar(d: 1 | -1, t: number, al: { c: Camada | undefined; s: number; p: number }) {
    if (this.prefs.virada === 'folhear' && al.c && (al.s !== this.s || this.copia)) this.folhear(d, t, al as never); else this.posicionar(-d * t * this.L);
  }
  avancar(d: 1 | -1, de = 0) {
    if (this.modo === 'rolagem') { this.rolo.scrollBy({ top: d * this.A * .88, behavior: this.semMov() ? 'auto' : 'smooth' }); return; }
    if (this.animando) { cancelAnimationFrame(this.quadro); this.concluir?.(); }
    const al = this.alvo(d); if (!al) { this.voltarAoLugar(d, de); if (d > 0) this.avisar(false); return; }
    this.ev.virou();
    const fim = () => { this.animando = false; this.concluir = null; this.s = al.s; if (al.c) { this.p = al.p; this.posicionar(); this.ancora = { s: this.s, c: this.letraDaPagina(al.c, this.p) }; this.avisar(false); this.vizinhos(++this.vez); } else void this.ir({ s: al.s, c: d > 0 ? 0 : 1e9 }).then(() => 0); };
    if (!al.c || this.prefs.virada === 'simples' || this.semMov()) { fim(); return; }
    this.animar(de, 1, this.prefs.virada === 'folhear' ? 420 : 240, (t) => this.desenhar(d, t, al), fim);
  }
  private concluir: (() => void) | null = null;
  private voltarAoLugar(d: 1 | -1, de: number) { const al = this.alvo(d); if (!de) { this.posicionar(); return; } this.animar(de, 0, 180, (t) => (al ? this.desenhar(d, t, al) : this.posicionar(-d * t * this.L * .25)), () => { this.animando = false; this.concluir = null; this.posicionar(); }); }
  private animar(a: number, b: number, ms: number, f: (t: number) => void, fim: () => void) {
    this.animando = true; this.concluir = fim; const t0 = performance.now(), dur = Math.max(90, ms * Math.abs(b - a));
    const passo = (n: number) => { if (this.fechado) return; const t = Math.min(1, (n - t0) / dur); f(a + (b - a) * suave(t)); if (t < 1) this.quadro = requestAnimationFrame(passo); else fim(); };
    this.quadro = requestAnimationFrame(passo);
  }
  private semMov() { return document.documentElement.dataset.movimento === 'nao'; }
  private avisar(salto: boolean) {
    const at = this.camadas.get(this.s); if (!at || this.fechado) return; let fim: boolean;
    if (this.modo === 'rolagem') fim = this.camadas.has(this.n - 1) && this.rolo.scrollTop + this.A >= this.rolo.scrollHeight - 6; else fim = this.s === this.n - 1 && this.p >= at.n - 1;
    this.ev.mover({ lugar: this.ancora, fim, inicio: !this.s && !this.p, salto });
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
    const h = new Realce(); if (this.achado) for (const c of cs) if (c.s === this.achado.s) { const r = this.faixa(c, this.achado.c, this.achado.f); if (r) h.add(r); } realces.set('l-busca', h);
  }
  /** Trecho selecionado, preso à seção onde a seleção começou. */
  selecao(): (Trecho & { texto: string }) | null {
    const g = getSelection(); if (!g || g.isCollapsed || !g.rangeCount) return null; const r = g.getRangeAt(0);
    for (const c of this.camadas.values()) if (c.cont.contains(r.startContainer)) { this.indexar(c); const a = this.letraEm(c, r.startContainer, r.startOffset), f = c.cont.contains(r.endContainer) ? this.letraEm(c, r.endContainer, r.endOffset) : c.ini[c.ini.length - 1]; const texto = g.toString().trim(); return f > a && texto ? { s: c.s, c: a, f, texto: texto.slice(0, 4000) } : null; }
    return null;
  }
  private letraEm(c: Camada, no: Node, o: number): number { const i = c.nos!.indexOf(no as Text); if (i >= 0) return c.ini[i] + o; const r = document.createRange(); r.selectNodeContents(c.cont); r.setEnd(no, o); return r.toString().length; }
  private letraNoPonto(x: number, y: number): Lugar | null {
    const r = document.caretRangeFromPoint?.(x, y); if (!r || r.startContainer.nodeType !== 3) return null;
    for (const c of this.camadas.values()) if (c.cont.contains(r.startContainer)) { this.indexar(c); return { s: c.s, c: this.letraEm(c, r.startContainer, r.startOffset) }; } return null;
  }
  /* ---------- toque ---------- */
  private gestos() {
    const o = { signal: this.sinal.signal }; let t: { x: number; y: number; t: number; eixo: '' | 'x' | 'y'; px: number; py: number } | null = null, pinca: { d: number; z: number; feito: number; mx: number; my: number } | null = null, ultimo = 0;
    const dist = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    const texto = this.livro.formato !== 'pdf', selecionando = () => !!getSelection()?.toString();
    this.palco.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) { t = null; pinca = { d: dist(e), z: this.zoom, feito: 0, mx: (e.touches[0].clientX + e.touches[1].clientX) / 2, my: (e.touches[0].clientY + e.touches[1].clientY) / 2 }; if (!this.animando && this.modo === 'pagina') this.posicionar(); return; }
      if (e.touches.length === 1) { if (this.animando) { cancelAnimationFrame(this.quadro); this.concluir?.(); } t = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now(), eixo: '', px: this.pan.x, py: this.pan.y }; }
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
      if (!t.eixo && Math.hypot(dx, dy) > 9) t.eixo = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if (t.eixo !== 'x') return;
      e.preventDefault(); if (this.prefs.virada === 'simples') return; const d = dx < 0 ? 1 : -1, al = this.alvo(d); if (al) this.desenhar(d, Math.min(1, Math.abs(dx) / this.L), al); else this.posicionar(dx * .25);
    }, { ...o, passive: false });
    const soltou = (e: TouchEvent) => {
      if (pinca) { if (e.touches.length < 2) { const era = pinca; pinca = null; if (!texto && this.modo === 'rolagem') { const m = /scale\(([\d.]+)\)/.exec(this.rolo.style.transform); this.rolo.style.cssText = ''; if (m) { this.zoom = Math.max(1, Math.min(3, era.z * Number(m[1]))); const v = ++this.vez; this.soltarTudo(); void this.irPara(this.ancora, v, false); } } } return; }
      if (!t) return; const f = e.changedTouches[0], dx = f.clientX - t.x, ms = performance.now() - t.t, era = t; t = null;
      if (this.modo === 'pagina' && era.eixo === 'x' && !selecionando()) { const d = dx < 0 ? 1 : -1, foi = Math.min(1, Math.abs(dx) / this.L); if (e.type !== 'touchcancel' && (foi > .28 || (ms < 320 && Math.abs(dx) > 28))) this.avancar(d, this.prefs.virada === 'simples' ? 0 : foi); else this.voltarAoLugar(d, foi); }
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
  private prender(x: number, y: number) { const mx = (this.L * (this.zoom - 1)) / 2, my = (this.A * (this.zoom - 1)) / 2; return { x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) }; }
  private ampliar(z: number, x = this.L / 2, y = this.A / 2) { const de = this.zoom; this.zoom = Math.max(1, Math.min(4, z)); if (de <= 1 && this.zoom > 1) this.pan = { x: (this.L / 2 - x) * (this.zoom - 1), y: (this.A / 2 - y) * (this.zoom - 1) }; this.pan = this.prender(this.pan.x, this.pan.y); this.posicionar(); }
}
