/** O som do Momento de foco: o que respira junto, os toques da virada, a música e o ambiente. */
import { FALAS, PRIMEIRA, type Fala, type Fase, type Guia, type PrefsFoco, type Sopro, type Toque } from '../tipos/foco';
import { Fundo } from './som';
const PASTA: Partial<Record<Guia, string>> = { mulher: 'f', mulher2: 'f2', homem: 'm' };
const SINO = [[1, .24, 3], [2.76, .07, 1.4], [5.4, .025, .6]] as const, CRISTAL = [[1, .15, 2.4], [2.01, .05, 1.5], [3.02, .018, .8]] as const, CAIXA = [[1, .15, 1.3], [3.9, .05, .5], [6.7, .015, .2]] as const, TIGELA = [[1, .2, 6.5], [1.004, .14, 6], [2.74, .07, 3.4], [2.75, .05, 3], [5.1, .02, 1.5]] as const, CORDA = [[1, .15, 2], [2, .06, 1.2], [3, .028, .8], [4, .012, .5]] as const;
const forca = (v: number) => (v / 100) ** 1.6;
export class SomFoco {
  private ctx: AudioContext | null = null; private ganho: GainNode | null = null; private ganhoToque: GainNode | null = null; private falando = new Set<AudioBufferSourceNode>(); private livre = 0; private vozes = new Map<string, Promise<Map<Fala, AudioBuffer>>>(); private prontas = new Map<Fala, AudioBuffer>(); private guia: Guia = 'nenhuma'; private p: PrefsFoco | null = null; private sumindo = 0; private fim = false;
  private musica: Fundo; private ambiente: Fundo;
  constructor(falhou: () => void) { this.musica = new Fundo(falhou); this.ambiente = new Fundo(falhou); this.falhou = falhou; } private falhou: () => void;
  private abrir() { if (!this.ctx) { this.ctx = new AudioContext(); this.ganho = this.ctx.createGain(); this.ganho.connect(this.ctx.destination); this.sala(this.ctx, this.ganho, .13); this.ganhoToque = this.ctx.createGain(); this.ganhoToque.connect(this.ctx.destination); this.sala(this.ctx, this.ganhoToque, .55); } if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => 0); return this.ctx; }
  /** Eco de uma sala de pedra, feito na hora. É o que tira o som seco de aparelho. */
  private sala(c: AudioContext, de: AudioNode, quanto: number) { const n = Math.floor(c.sampleRate * 2.6), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (Math.random() * 2 - 1 - y) * (.62 - t * .5); d[i] = y * (1 - t) ** 3.2 * (i < 700 ? i / 700 : 1); } } const v = c.createConvolver(), g = c.createGain(); v.buffer = b; g.gain.value = quanto; de.connect(v).connect(g).connect(c.destination); }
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
  private calar() { this.falando.forEach((s) => { try { s.stop(); } catch { /* já tinha acabado */ } }); this.falando.clear(); this.livre = 0; }
  /** Marca a fala no relógio do próprio som, que para junto com a pausa. Se a anterior ainda não acabou, espera a vez; se for demorar muito, fica calada. */
  falar(f: Fala, atraso = 0) { const b = this.prontas.get(f), c = this.ctx; if (!b || !c) return; const quer = c.currentTime + atraso, t = Math.max(quer, this.livre); if (t - quer > .9) return; const s = c.createBufferSource(); s.buffer = b; s.connect(this.ganho!); s.onended = () => this.falando.delete(s); s.start(t); this.falando.add(s); this.livre = t + b.duration + .05; }
  /** Uma nota com harmônicos próprios: [múltiplo, força, segundos]. */
  private nota(f: number, parciais: readonly (readonly [number, number, number])[], forca = 1, quando = 0, lado = 0) {
    const c = this.abrir(), t = c.currentTime + .02 + quando, p = c.createStereoPanner(); p.pan.value = lado; p.connect(this.ganhoToque!);
    for (const [m, a, d] of parciais) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * forca, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(p); o.start(t); o.stop(t + d + .05); }
  }
  /** O som da virada. Cada fase tem a sua nota, todas da mesma escala: mais aguda em cima, mais grave embaixo. */
  virada(fase: Fase, toque: Toque) {
    if (toque === 'nenhum') return; const f = { entra: 440, mais: 587.33, topo: 587.33, sai: 392, fundo: 293.66 }[fase], sobe = fase === 'entra' || fase === 'mais';
    if (toque === 'sino') this.nota(f, SINO); else if (toque === 'triangulo') this.nota(f * 3, [[1, .16, 2.2], [2.31, .09, 1.5], [3.87, .05, .9]]);
    else if (toque === 'tigela') this.nota(f / 2, TIGELA);
    else if (toque === 'arpejo') (sobe ? [0, 5, 7, 12, 17] : [17, 12, 7, 5, 0]).forEach((n, i) => this.nota(293.66 * 2 ** (n / 12), CORDA, .95 - i * .08, i * .13, (sobe ? i - 2 : 2 - i) * .2));
    else if (toque === 'caixinha') { this.nota(f * 2, CAIXA); this.nota(f * 3, CAIXA, .7, .13); }
    else if (toque === 'cristal') { this.nota(f * 2, CRISTAL); this.nota(f * 4, CRISTAL, .3, .09, .35); this.nota(f * 3, CRISTAL, .32, .2, -.35); }
    else { const c = this.abrir(), t = c.currentTime + .02, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 1.1, t); o.frequency.exponentialRampToValueAtTime(f * 2.6, t + .11); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .34); o.connect(g).connect(this.ganhoToque!); o.start(t); o.stop(t + .4); }
  }
  /** Poeira mágica: uma escala que sobe brilhando, de um lado para o outro. */
  magia() { [0, 5, 7, 12, 14, 17, 19, 24, 26, 29, 31, 36].forEach((n, i) => this.nota(587.33 * 2 ** (n / 12), CRISTAL, .5 - i * .025, i * .11 + (i % 3) * .02, i % 2 ? .5 : -.5)); [293.66, 440, 587.33].forEach((f, i) => this.nota(f, [[1, .16, 4.5], [2, .05, 3]], 1, 1.1 + i * .06)); }
  /* ---------- o som que respira ---------- */
  private ar: { tipo: Sopro; nivel: number; ganho: GainNode; filtro: BiquadFilterNode | null; freq: (n: number) => number; forca: number; nos: AudioScheduledSourceNode[] } | null = null; private ruido: AudioBuffer | null = null;
  private montar(tipo: Exclude<Sopro, 'nenhum'>) {
    const c = this.abrir(), ganho = c.createGain(), filtro = c.createBiquadFilter(), nos: AudioScheduledSourceNode[] = []; ganho.gain.value = 0; filtro.connect(ganho).connect(this.ganhoToque!);
    if (tipo === 'onda' || tipo === 'brisa') {
      if (!this.ruido) { const n = c.sampleRate * 6; this.ruido = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = this.ruido.getChannelData(k); let a = 0, b = 0, e = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; e = .57 * e + w * 1.0526913; d[i] = (a + b + e + w * .1848) * .16; } for (let i = 0; i < 4000; i++) { const q = i / 4000; d[i] = d[i] * q + d[n - 4000 + i] * (1 - q); } } }
      const s = c.createBufferSource(); s.buffer = this.ruido; s.loop = true; s.loopEnd = this.ruido.duration - 4000 / c.sampleRate; s.connect(filtro); s.start(); nos.push(s); filtro.type = tipo === 'onda' ? 'lowpass' : 'bandpass'; filtro.Q.value = tipo === 'onda' ? .3 : 1.5;
    } else {
      // notas abertas de ré, que combinam com todas as músicas; cada uma dobrada e levemente desafinada, para não soar parada
      filtro.type = 'lowpass'; filtro.Q.value = .2; const l = tipo === 'coral' ? [[146.83, .5], [220, .42], [293.66, .34], [440, .2], [587.33, .1]] : [[146.83, .8], [147.4, .6], [293.66, .16], [402.3, .22], [403.4, .16], [748.8, .05]];
      for (const [f, a] of l) for (const des of tipo === 'coral' ? [-5, 4] : [0]) { const o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = tipo === 'coral' ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = des; g.gain.value = a; p.pan.value = des * .1; o.connect(g).connect(p).connect(filtro); o.start(); nos.push(o); }
    }
    const freq = { onda: (n: number) => 180 + n ** 1.5 * 1900, brisa: (n: number) => 300 + n * 640, coral: (n: number) => 260 + n * n * 2300, tigela: (n: number) => 300 + n * 2600 }[tipo]; filtro.frequency.value = freq(0);
    this.ar = { tipo, nivel: 0, ganho, filtro, freq, forca: { onda: .62, brisa: .8, coral: .16, tigela: .2 }[tipo], nos };
  }
  /** Leva o som até onde o peito vai estar no fim desta parte da respiração. */
  respirar(fase: Fase, dura: number, tipo: Sopro, suspiro = false) {
    if (this.ar && this.ar.tipo !== tipo) this.esvaziar(.4); if (tipo === 'nenhum') return; if (!this.ar) this.montar(tipo);
    const a = this.ar!, c = this.abrir(), t = c.currentTime, n = { entra: suspiro ? PRIMEIRA : 1, mais: 1, topo: .86, sai: 0, fundo: 0 }[fase], de = a.nivel; a.nivel = n;
    const g = (x: number) => .0001 + a.forca * x ** 1.25; a.ganho.gain.cancelScheduledValues(t); a.ganho.gain.setValueAtTime(g(de), t); a.ganho.gain.linearRampToValueAtTime(g(n), t + dura);
    const f = a.filtro!.frequency; f.cancelScheduledValues(t); f.setValueAtTime(a.freq(de), t); f.exponentialRampToValueAtTime(a.freq(n), t + dura);
  }
  esvaziar(seg = 2) { const a = this.ar; this.ar = null; if (!a || !this.ctx) return; const t = this.ctx.currentTime, g = a.ganho.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, seg / 4); a.nos.forEach((n) => n.stop(t + seg)); }
  private provando = 0;
  /** Uma respiração curtinha, para a pessoa ouvir o que escolheu. */
  provar(tipo: Sopro) { clearTimeout(this.provando); this.respirar('entra', 2.2, tipo); this.provando = window.setTimeout(() => { this.respirar('sai', 2.6, tipo); this.provando = window.setTimeout(() => this.esvaziar(.5), 2700); }, 2300); }
  /** Assim que a voz escolhida abrir, ela se apresenta. */
  async amostra(f: Fala) { const g = this.guia, pasta = PASTA[g]; if (!pasta) return; try { await this.carregar(pasta); await 0; } catch { return; } if (this.guia === g && !this.fim) { this.calar(); this.falar(f); } }
  pausar(v: boolean) { this.musica.pausar(v); this.ambiente.pausar(v); if (v) void this.ctx?.suspend().catch(() => 0); else void this.ctx?.resume().catch(() => 0); }
  /** A música some devagar; quem fala no fim termina a frase. */
  sumir(seg = 5) { this.esvaziar(3); const p = this.p; if (!p || this.sumindo) return; let t = 0; this.sumindo = window.setInterval(() => { t += .1 / seg; const k = Math.max(0, 1 - t); this.musica.volume(p.volMusica * k); this.ambiente.volume(p.volSom * k); if (!k) { clearInterval(this.sumindo); this.sumindo = 0; void this.musica.tocar('nenhuma'); void this.ambiente.tocar('nenhuma'); } }, 100); }
  fechar() { this.fim = true; clearTimeout(this.provando); clearInterval(this.sumindo); this.calar(); this.musica.fechar(); this.ambiente.fechar(); void this.ctx?.close().catch(() => 0); this.ctx = null; }
}
