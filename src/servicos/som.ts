/** Sons da leitura. Só baixam quando alguém liga; depois ficam no aparelho. Origem e licença em public/sons/CREDITOS.txt. */
export type Musica = 'nenhuma' | 'medieval' | 'classica' | 'piano' | 'relaxante' | 'chuva' | 'lareira';
export const MUSICAS: { id: Musica; nome: string }[] = [{ id: 'nenhuma', nome: 'Nenhuma' }, { id: 'medieval', nome: 'Medieval' }, { id: 'classica', nome: 'Clássica' }, { id: 'piano', nome: 'Piano' }, { id: 'relaxante', nome: 'Relaxante' }, { id: 'chuva', nome: 'Chuva' }, { id: 'lareira', nome: 'Lareira' }];
const baixar = async (n: string) => { const r = await fetch(`./sons/${n}.webm`); if (!r.ok) throw new Error('Som indisponível'); return new Blob([await r.arrayBuffer()], { type: 'audio/webm' }); };

/* ---------- virar a página ---------- */
let ctx: AudioContext | null = null, folhas: Promise<AudioBuffer[]> | null = null, ultima = -1;
export function prepararPagina() { ctx ??= new AudioContext(); folhas ??= Promise.all([1, 2, 3].map(async (n) => ctx!.decodeAudioData(await (await baixar(`pagina${n}`)).arrayBuffer()))); folhas.catch(() => { folhas = null; }); return folhas; }
export async function somDePagina() {
  try {
    const b = await prepararPagina(); if (ctx!.state === 'suspended') await ctx!.resume();
    let n = Math.floor(Math.random() * b.length); if (n === ultima) n = (n + 1) % b.length; ultima = n;
    const s = ctx!.createBufferSource(), g = ctx!.createGain(); s.buffer = b[n]; s.playbackRate.value = .94 + Math.random() * .12; g.gain.value = .38; s.connect(g).connect(ctx!.destination); s.start();
  } catch { /* sem som, a leitura segue */ }
}
/* ---------- música de fundo: dois tocadores se revezam, para emendar o fim com o começo ---------- */
const TROCA = 2.5;
export class Fundo {
  private a: HTMLAudioElement[] = []; private vez = 0; private url = ''; private nome: Musica = 'nenhuma'; private vol = .4; private relogio = 0; private rampa = 0; private fim = false;
  /** Avisa quando a música não pôde tocar. */
  constructor(private falhou: () => void) { document.addEventListener('visibilitychange', this.ver); addEventListener('pointerup', this.retomar); }
  private ver = () => { if (document.hidden) this.a.forEach((x) => x.pause()); else this.retomar(); };
  private retomar = () => { const x = this.a[this.vez]; if (x?.paused && !document.hidden && this.nome !== 'nenhuma') void x.play().catch(() => { /* espera um toque */ }); };
  volume(v: number) { this.vol = (v / 100) ** 1.6; const x = this.a[this.vez]; if (x && !this.rampa) x.volume = this.vol; }
  async tocar(nome: Musica) {
    if (nome === this.nome) return; this.parar(); this.nome = nome; if (nome === 'nenhuma') return;
    try {
      const b = await baixar(nome); if (this.fim || this.nome !== nome) return;
      this.url = URL.createObjectURL(b); this.a = [0, 1].map(() => { const x = new Audio(this.url); x.preload = 'auto'; x.volume = 0; return x; }); this.vez = 0;
      this.subir(this.a[0], null); this.retomar();
      this.relogio = window.setInterval(() => { const x = this.a[this.vez]; if (x && x.duration - x.currentTime < TROCA && !this.rampa) { const y = this.a[this.vez = 1 - this.vez]; y.currentTime = 0; this.subir(y, x); this.retomar(); } }, 400);
    } catch { if (!this.fim && this.nome === nome) { this.nome = 'nenhuma'; this.falhou(); } }
  }
  private subir(entra: HTMLAudioElement, sai: HTMLAudioElement | null) {
    clearInterval(this.rampa); const de = sai?.volume ?? 0; let t = 0;
    this.rampa = window.setInterval(() => { if (entra.paused) return; t = Math.min(1, t + .06 / (sai ? TROCA - .4 : 1.2)); entra.volume = this.vol * Math.sin(t * Math.PI / 2); if (sai) sai.volume = de * Math.cos(t * Math.PI / 2); if (t === 1) { clearInterval(this.rampa); this.rampa = 0; sai?.pause(); } }, 60);
  }
  private parar() { clearInterval(this.relogio); clearInterval(this.rampa); this.rampa = 0; this.a.forEach((x) => { x.pause(); x.removeAttribute('src'); }); this.a = []; if (this.url) URL.revokeObjectURL(this.url); this.url = ''; }
  fechar() { this.fim = true; this.parar(); this.nome = 'nenhuma'; document.removeEventListener('visibilitychange', this.ver); removeEventListener('pointerup', this.retomar); }
}
