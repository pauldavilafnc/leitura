/** O som do Momento de foco: guia, música e ambiente, cada um com o seu volume. */
import { FALAS, type Fala, type Fase, type Guia, type PrefsFoco, type Toque } from '../tipos/foco';
import { Fundo } from './som';
const PASTA: Partial<Record<Guia, string>> = { mulher: 'f', homem: 'm' };
const SINO = [[1, .24, 3], [2.76, .07, 1.4], [5.4, .025, .6]] as const, CRISTAL = [[1, .15, 2.4], [2.01, .05, 1.5], [3.02, .018, .8]] as const, CAIXA = [[1, .15, 1.3], [3.9, .05, .5], [6.7, .015, .2]] as const;
const forca = (v: number) => (v / 100) ** 1.6;
export class SomFoco {
  private ctx: AudioContext | null = null; private ganho: GainNode | null = null; private ganhoToque: GainNode | null = null; private falando: AudioBufferSourceNode | null = null; private vozes = new Map<string, Promise<Map<Fala, AudioBuffer>>>(); private prontas = new Map<Fala, AudioBuffer>(); private guia: Guia = 'nenhuma'; private p: PrefsFoco | null = null; private sumindo = 0; private fim = false;
  private musica: Fundo; private ambiente: Fundo;
  constructor(falhou: () => void) { this.musica = new Fundo(falhou); this.ambiente = new Fundo(falhou); this.falhou = falhou; } private falhou: () => void;
  private abrir() { if (!this.ctx) { this.ctx = new AudioContext(); this.ganho = this.ctx.createGain(); this.ganho.connect(this.ctx.destination); this.ganhoToque = this.ctx.createGain(); this.ganhoToque.connect(this.ctx.destination); } if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => 0); return this.ctx; }
  /** Passa a valer o que a pessoa escolheu. Pode ser chamado a cada arrasto do volume. */
  async usar(p: PrefsFoco): Promise<void> {
    this.p = p; this.musica.volume(p.volMusica); this.ambiente.volume(p.volSom); void this.musica.tocar(p.musica); void this.ambiente.tocar(p.som === 'nenhum' ? 'nenhuma' : p.som);
    const c = this.abrir(); this.ganho!.gain.setTargetAtTime(forca(p.volGuia), c.currentTime, .05); this.ganhoToque!.gain.setTargetAtTime(forca(p.volToque), c.currentTime, .05); if (p.guia === this.guia) return; this.calar(); this.guia = p.guia; this.prontas = new Map(); const pasta = PASTA[p.guia]; if (!pasta) return;
    try { const m = await this.carregar(pasta); if (this.guia === p.guia) this.prontas = m; } catch { this.vozes.delete(pasta); if (!this.fim && this.guia === p.guia) { this.guia = 'nenhuma'; this.falhou(); } }
  }
  private carregar(pasta: string) {
    let v = this.vozes.get(pasta); if (!v) { const c = this.abrir(); v = Promise.all(FALAS.map(async (f) => { const r = await fetch(`./sons/voz/${pasta}/${f}.webm`); if (!r.ok) throw new Error('Voz indisponível'); return [f, await c.decodeAudioData(await r.arrayBuffer())] as const; })).then((l) => new Map(l)); this.vozes.set(pasta, v); } return v;
  }
  duracao(f: Fala) { return this.prontas.get(f)?.duration ?? 0; }
  private calar() { const s = this.falando; this.falando = null; if (s) try { s.stop(); } catch { /* já tinha acabado */ } }
  falar(f: Fala) { const b = this.prontas.get(f); if (!b || !this.ctx) return; this.calar(); const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ganho!); s.onended = () => { if (this.falando === s) this.falando = null; }; s.start(); this.falando = s; }
  /** Uma nota com harmônicos próprios: [múltiplo, força, segundos]. */
  private nota(f: number, parciais: readonly (readonly [number, number, number])[], forca = 1, quando = 0, lado = 0) {
    const c = this.abrir(), t = c.currentTime + .02 + quando, p = c.createStereoPanner(); p.pan.value = lado; p.connect(this.ganhoToque!);
    for (const [m, a, d] of parciais) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * forca, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(p); o.start(t); o.stop(t + d + .05); }
  }
  /** O som da virada. Cada fase tem a sua nota, todas da mesma escala: mais aguda em cima, mais grave embaixo. */
  virada(fase: Fase, toque: Toque) {
    if (toque === 'nenhum') return; const f = { entra: 392, topo: 587.33, sai: 493.88, fundo: 329.63 }[fase];
    if (toque === 'sino') this.nota(f, SINO); else if (toque === 'triangulo') this.nota(f * 3, [[1, .16, 2.2], [2.31, .09, 1.5], [3.87, .05, .9]]);
    else if (toque === 'caixinha') { this.nota(f * 2, CAIXA); this.nota(f * 3, CAIXA, .7, .13); }
    else if (toque === 'cristal') { this.nota(f * 2, CRISTAL); this.nota(f * 4, CRISTAL, .3, .09, .35); this.nota(f * 3, CRISTAL, .32, .2, -.35); }
    else { const c = this.abrir(), t = c.currentTime + .02, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 1.1, t); o.frequency.exponentialRampToValueAtTime(f * 2.6, t + .11); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .34); o.connect(g).connect(this.ganhoToque!); o.start(t); o.stop(t + .4); }
  }
  /** Poeira mágica: uma escala que sobe brilhando, de um lado para o outro. */
  magia() { [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 28].forEach((n, i) => this.nota(587.33 * 2 ** (n / 12), CRISTAL, .5 - i * .025, i * .11 + (i % 3) * .02, i % 2 ? .5 : -.5)); [293.66, 440, 587.33].forEach((f, i) => this.nota(f, [[1, .16, 4.5], [2, .05, 3]], 1, 1.1 + i * .06)); }
  /** Mostra como soa a guia escolhida. */
  amostra() { this.falar('inspire'); }
  pausar(v: boolean) { this.musica.pausar(v); this.ambiente.pausar(v); if (v) void this.ctx?.suspend().catch(() => 0); else void this.ctx?.resume().catch(() => 0); }
  /** A música some devagar; quem fala no fim termina a frase. */
  sumir(seg = 5) { const p = this.p; if (!p || this.sumindo) return; let t = 0; this.sumindo = window.setInterval(() => { t += .1 / seg; const k = Math.max(0, 1 - t); this.musica.volume(p.volMusica * k); this.ambiente.volume(p.volSom * k); if (!k) { clearInterval(this.sumindo); this.sumindo = 0; void this.musica.tocar('nenhuma'); void this.ambiente.tocar('nenhuma'); } }, 100); }
  fechar() { this.fim = true; clearInterval(this.sumindo); this.calar(); this.musica.fechar(); this.ambiente.fechar(); void this.ctx?.close().catch(() => 0); this.ctx = null; }
}
