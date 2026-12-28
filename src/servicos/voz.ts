import type { Frase } from '../leitor/frases';
import { android } from './nativo';
/** Leitura em voz alta com a voz do próprio aparelho. No aplicativo passa pelo Android; no site, pelo navegador. */
export interface Voz { id: string; nome: string; lingua: string; rede: boolean }
export type FalhaVoz = 'motor' | 'lingua' | 'erro';
type Ev = (t: 'inicio' | 'palavra' | 'fim' | 'erro' | 'interrompida', id: number, a: number) => void;
interface Fonte { vozes(): Promise<Voz[]>; falar(id: number, texto: string, ritmo: number, voz: string): void; parar(): void; fechar(): void }

function daWeb(ev: Ev): Fonte {
  const s = window.speechSynthesis; let vozes: SpeechSynthesisVoice[] = [];
  return {
    async vozes() { if (!s) throw new Error('motor'); for (let i = 0; i < 25; i++) { vozes = s.getVoices(); if (vozes.length) break; await new Promise((r) => setTimeout(r, 120)); } return vozes.map((v) => ({ id: v.voiceURI, nome: v.name, lingua: v.lang.replace('_', '-'), rede: !v.localService })); },
    falar(id, texto, ritmo, voz) { const u = new SpeechSynthesisUtterance(texto), v = vozes.find((x) => x.voiceURI === voz); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'pt-BR'; u.rate = ritmo; u.onstart = () => ev('inicio', id, 0); u.onboundary = (e) => ev('palavra', id, e.charIndex); u.onend = () => ev('fim', id, 0); u.onerror = (e) => ev(e.error === 'interrupted' || e.error === 'canceled' ? 'fim' : 'erro', id, 0); s.speak(u); },
    parar() { s?.cancel(); }, fechar() { s?.cancel(); },
  };
}
function doAndroid(ev: Ev): Fonte {
  const p = android!, f = (e: Event) => { const d = (e as CustomEvent<{ t: Parameters<Ev>[0]; id: number; a: number }>).detail; ev(d.t, d.id, d.a); }; addEventListener('android-voz', f);
  return {
    async vozes() { for (let i = 0; i < 70; i++) { const t = p.vozes!(); if (t) { const o = JSON.parse(t) as { erro?: string; lista: Voz[] }; if (o.erro) throw new Error(o.erro); return o.lista; } await new Promise((r) => setTimeout(r, 120)); } throw new Error('motor'); },
    falar: (id, texto, ritmo, voz) => p.vozFalar!(id, texto, ritmo, voz), parar: () => p.vozParar!(), fechar() { p.vozParar!(); removeEventListener('android-voz', f); },
  };
}
export const temVoz = () => (android ? !!android.vozFalar : 'speechSynthesis' in window);
/** Vozes da língua do livro, as do Brasil e as que funcionam sem internet na frente. */
export function escolherVozes(l: Voz[], lingua: string) { const nota = (v: Voz) => (v.lingua === (lingua === 'pt' ? 'pt-BR' : lingua === 'en' ? 'en-US' : '') ? 0 : 2) + (v.rede ? 1 : 0); return l.filter((v) => v.lingua.toLowerCase().startsWith(lingua)).sort((a, b) => nota(a) - nota(b)); }

export type Ate = 'nada' | 'capitulo' | number;
interface Casa { n: number; frases(s: number): Promise<Frase[]>; mostrar(s: number, f: Frase | null, letra: number): void; lingua(t: string): string; /** Em qual item do índice está a letra. */ capitulo(s: number, c: number): number; mudou(): void; acabou(motivo: 'livro' | 'hora' | 'capitulo'): void; falhou(m: FalhaVoz): void }
/** Conduz a leitura: frase a frase, sempre com a próxima já na fila para não haver silêncio entre elas. */
export class Narrador {
  ligado = false; tocando = false; ritmo = 1; voz = ''; vozes: Voz[] = []; ate: Ate = 'nada'; restam = 0; s = 0;
  private i = 0; private lista: Frase[] = []; private lote = 0; private pedidas = 0; private fonte: Fonte; private relogio = 0; private vez = 0; private todas: Voz[] | null = null; private piso = 0;
  constructor(private casa: Casa) { this.fonte = android ? doAndroid(this.ev) : daWeb(this.ev); }
  /** Começa na primeira frase inteira a partir daquela letra; com `dentro`, na frase que contém a letra. */
  async comecar(s: number, c: number, dentro = false) {
    const v = ++this.vez; this.fonte.parar(); this.lote++; this.ligado = this.tocando = true; this.casa.mudou();
    try {
      let l = await this.casa.frases(s); while (v === this.vez && !l.some((f) => f.f > c) && s + 1 < this.casa.n) { s++; c = 0; l = await this.casa.frases(s); } if (v !== this.vez) return;
      if (!l.length) { this.fechar(); this.casa.acabou('livro'); return; }
      let i = l.findIndex((f) => (dentro ? f.f > c : f.c >= c - 1)); if (i < 0) i = Math.max(0, l.findIndex((f) => f.f > c)); this.s = s; this.lista = l; this.i = i; this.piso = c;
      if (!this.todas) this.todas = await this.fonte.vozes(); if (v !== this.vez) return;
      const boas = escolherVozes(this.todas, this.casa.lingua(l.slice(i, i + 40).map((x) => x.t).join(' '))); this.vozes = boas; if (!boas.length) { this.fechar(); this.casa.falhou(this.todas.length ? 'lingua' : 'motor'); return; }
      this.tocar();
    } catch (e) { if (v !== this.vez) return; console.warn(e); this.todas = null; this.fechar(); this.casa.falhou(e instanceof Error && e.message === 'motor' ? 'motor' : 'erro'); }
  }
  private viraCapitulo(j: number) { return this.ate === 'capitulo' && this.casa.capitulo(this.s, this.lista[j].c) !== this.casa.capitulo(this.s, this.lista[this.i].c); }
  private get qual() { return this.vozes.some((x) => x.id === this.voz) ? this.voz : this.vozes[0]?.id ?? ''; }
  get vozAtual() { return this.qual; }
  private tocar() { this.fonte.parar(); this.lote++; this.pedidas = this.i; this.tocando = true; this.pedir(); this.casa.mostrar(this.s, this.lista[this.i], Math.max(this.piso, this.lista[this.i].c)); this.casa.mudou(); }
  private pedir() { while (this.pedidas < this.lista.length && this.pedidas <= this.i + 1) { if (this.pedidas > this.i && this.viraCapitulo(this.pedidas)) return; this.fonte.falar(this.lote * 100000 + this.pedidas, this.lista[this.pedidas].t, this.ritmo, this.qual); this.pedidas++; } }
  private ev: Ev = (t, id, a) => {
    if (t === 'interrompida') { if (this.tocando) this.pausar(); return; }
    if (!this.tocando || Math.floor(id / 100000) !== this.lote) return; const i = id % 100000, f = this.lista[i]; if (!f) return;
    if (t === 'inicio') { if (i > this.i && this.viraCapitulo(i)) { this.fechar(); this.casa.acabou('capitulo'); return; } if (i !== this.i) this.piso = 0; this.i = i; this.pedir(); this.casa.mostrar(this.s, f, Math.max(f.c, this.piso)); }
    else if (t === 'palavra') { const c = f.c + Math.min(a, f.f - f.c - 1); if (c >= this.piso) this.casa.mostrar(this.s, f, c); }
    else if (t === 'erro') { this.fechar(); this.casa.falhou('erro'); }
    else if (i === this.lista.length - 1) void this.seguinte(); else if (i === this.i && this.viraCapitulo(i + 1)) { this.fechar(); this.casa.acabou('capitulo'); }
  };
  private async seguinte() {
    if (this.ate === 'capitulo' && this.s + 1 < this.casa.n && this.casa.capitulo(this.s + 1, 0) !== this.casa.capitulo(this.s, this.lista[this.i]?.c ?? 0)) { this.fechar(); this.casa.acabou('capitulo'); return; }
    if (this.s + 1 >= this.casa.n) { this.fechar(); this.casa.acabou('livro'); return; } await this.comecar(this.s + 1, 0);
  }
  pausar() { if (!this.ligado) return; this.vez++; this.tocando = false; this.lote++; this.fonte.parar(); this.casa.mudou(); }
  retomar() { if (this.ligado && !this.tocando && this.lista.length) this.tocar(); }
  pular(d: 1 | -1) { if (!this.lista.length) return; const i = this.i + d; this.piso = 0; if (i >= this.lista.length) { if (this.s + 1 < this.casa.n) void this.comecar(this.s + 1, 0); return; } this.i = Math.max(0, i); if (this.tocando) this.tocar(); else { this.casa.mostrar(this.s, this.lista[this.i], this.lista[this.i].c); } }
  /** Troca de velocidade ou de voz recomeça a frase, porque a fila já foi entregue com o jeito antigo. */
  ajustar(ritmo: number, voz: string) { if (ritmo === this.ritmo && voz === this.voz) return; this.ritmo = ritmo; this.voz = voz; if (this.tocando && this.lista.length && this.vozes.length) this.tocar(); }
  dormir(a: Ate) { this.ate = a; clearInterval(this.relogio); this.restam = typeof a === 'number' ? a : 0; if (this.restam) this.relogio = window.setInterval(() => { if (!this.tocando) return; this.restam--; if (this.restam <= 0) { this.fechar(); this.casa.acabou('hora'); } else this.casa.mudou(); }, 60_000); this.casa.mudou(); }
  /** Lugar da frase que está sendo lida. */
  get lugar() { return { s: this.s, c: this.lista[this.i]?.c ?? 0 }; }
  fechar() { this.vez++; this.lote++; clearInterval(this.relogio); this.ate = 'nada'; this.restam = 0; this.ligado = this.tocando = false; this.lista = []; this.fonte.parar(); this.casa.mostrar(this.s, null, 0); this.casa.mudou(); }
  destruir() { this.vez++; this.lote++; clearInterval(this.relogio); this.tocando = this.ligado = false; this.fonte.fechar(); }
}
