/** O som do Momento de foco: guia, música e ambiente, cada um com o seu volume. */
import { FALAS, type Fala, type Guia, type PrefsFoco } from '../tipos/foco';
import { Fundo } from './som';
const PASTA: Partial<Record<Guia, string>> = { mulher: 'f', homem: 'm' };
const forca = (v: number) => (v / 100) ** 1.6;
export class SomFoco {
  private ctx: AudioContext | null = null; private ganho: GainNode | null = null; private falando: AudioBufferSourceNode | null = null; private vozes = new Map<string, Promise<Map<Fala, AudioBuffer>>>(); private prontas = new Map<Fala, AudioBuffer>(); private guia: Guia = 'nenhuma'; private p: PrefsFoco | null = null; private sumindo = 0; private fim = false;
  private musica: Fundo; private ambiente: Fundo;
  constructor(falhou: () => void) { this.musica = new Fundo(falhou); this.ambiente = new Fundo(falhou); this.falhou = falhou; } private falhou: () => void;
  private abrir() { if (!this.ctx) { this.ctx = new AudioContext(); this.ganho = this.ctx.createGain(); this.ganho.connect(this.ctx.destination); } if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => 0); return this.ctx; }
  /** Passa a valer o que a pessoa escolheu. Pode ser chamado a cada arrasto do volume. */
  async usar(p: PrefsFoco): Promise<void> {
    this.p = p; this.musica.volume(p.volMusica); this.ambiente.volume(p.volSom); void this.musica.tocar(p.musica); void this.ambiente.tocar(p.som === 'nenhum' ? 'nenhuma' : p.som);
    const c = this.abrir(); this.ganho!.gain.setTargetAtTime(forca(p.volGuia), c.currentTime, .05); if (p.guia === this.guia) return; this.calar(); this.guia = p.guia; this.prontas = new Map(); const pasta = PASTA[p.guia]; if (!pasta) return;
    try { const m = await this.carregar(pasta); if (this.guia === p.guia) this.prontas = m; } catch { this.vozes.delete(pasta); if (!this.fim && this.guia === p.guia) { this.guia = 'nenhuma'; this.falhou(); } }
  }
  private carregar(pasta: string) {
    let v = this.vozes.get(pasta); if (!v) { const c = this.abrir(); v = Promise.all(FALAS.map(async (f) => { const r = await fetch(`./sons/voz/${pasta}/${f}.webm`); if (!r.ok) throw new Error('Voz indisponível'); return [f, await c.decodeAudioData(await r.arrayBuffer())] as const; })).then((l) => new Map(l)); this.vozes.set(pasta, v); } return v;
  }
  duracao(f: Fala) { return this.prontas.get(f)?.duration ?? 0; }
  private calar() { const s = this.falando; this.falando = null; if (s) try { s.stop(); } catch { /* já tinha acabado */ } }
  falar(f: Fala) { const b = this.prontas.get(f); if (!b || !this.ctx) return; this.calar(); const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ganho!); s.onended = () => { if (this.falando === s) this.falando = null; }; s.start(); this.falando = s; }
  /** Um sino curto, mais agudo ao puxar o ar e mais grave ao soltar. */
  sino(agudo: boolean) {
    const c = this.abrir(), t = c.currentTime + .02, f = agudo ? 523.25 : 349.23;
    for (const [m, a, d] of [[1, .22, 2.6], [2.76, .07, 1.3], [5.4, .025, .6]] as const) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(this.ganho!); o.start(t); o.stop(t + d + .05); }
  }
  /** Mostra como soa a guia escolhida. */
  amostra() { if (this.guia === 'sino') this.sino(true); else this.falar('inspire2'); }
  pausar(v: boolean) { this.musica.pausar(v); this.ambiente.pausar(v); if (v) void this.ctx?.suspend().catch(() => 0); else void this.ctx?.resume().catch(() => 0); }
  /** A música some devagar; quem fala no fim termina a frase. */
  sumir(seg = 5) { const p = this.p; if (!p || this.sumindo) return; let t = 0; this.sumindo = window.setInterval(() => { t += .1 / seg; const k = Math.max(0, 1 - t); this.musica.volume(p.volMusica * k); this.ambiente.volume(p.volSom * k); if (!k) { clearInterval(this.sumindo); this.sumindo = 0; void this.musica.tocar('nenhuma'); void this.ambiente.tocar('nenhuma'); } }, 100); }
  fechar() { this.fim = true; clearInterval(this.sumindo); this.calar(); this.musica.fechar(); this.ambiente.fechar(); void this.ctx?.close().catch(() => 0); this.ctx = null; }
}
