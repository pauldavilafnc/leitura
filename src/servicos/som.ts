/** Sons da leitura. Só baixam quando alguém liga; depois ficam no aparelho. Origem e licença em public/sons/CREDITOS.txt. */
export type Musica = 'nenhuma' | 'medieval' | 'classica' | 'piano' | 'relaxante' | 'chuva' | 'lareira' | 'sombria' | 'arquivo' | 'link';
/** As do aplicativo. 'arquivo' e 'link' são as que a pessoa trouxe (minhasMusicas.ts). */
export const MUSICAS: { id: Musica; nome: string }[] = [{ id: 'nenhuma', nome: 'Nenhuma' }, { id: 'medieval', nome: 'Medieval' }, { id: 'classica', nome: 'Clássica' }, { id: 'piano', nome: 'Piano' }, { id: 'relaxante', nome: 'Relaxante' }, { id: 'chuva', nome: 'Chuva' }, { id: 'lareira', nome: 'Lareira' }, { id: 'sombria', nome: 'Sombria' }];
const baixar = async (n: string) => { const r = await fetch(`./sons/${n}.webm`); if (!r.ok) throw new Error('Som indisponível'); return new Blob([await r.arrayBuffer()], { type: 'audio/webm' }); };

/* ---------- virar a página ---------- */
let ctx: AudioContext | null = null, folhas: Promise<AudioBuffer[]> | null = null, ultima = -1, silencio = 0;
export function prepararPagina() { ctx ??= new AudioContext(); folhas ??= Promise.all([1, 2, 3].map(async (n) => ctx!.decodeAudioData(await (await baixar(`pagina${n}`)).arrayBuffer()))); folhas.catch(() => { folhas = null; }); return folhas; }
export async function somDePagina() {
  try {
    const b = await prepararPagina(); if (ctx!.state === 'suspended') await ctx!.resume();
    let n = Math.floor(Math.random() * b.length); if (n === ultima) n = (n + 1) % b.length; ultima = n;
    const s = ctx!.createBufferSource(), g = ctx!.createGain(); s.buffer = b[n]; s.playbackRate.value = .94 + Math.random() * .12; g.gain.value = .38; s.connect(g).connect(ctx!.destination); s.start();
    // com o som ligado à toa, o Android mantém a saída de áudio acordada durante a leitura toda
    clearTimeout(silencio); silencio = window.setTimeout(() => void ctx?.suspend().catch(() => 0), 2500);
  } catch { /* sem som, a leitura segue */ }
}
/* ---------- música de fundo: dois tocadores se revezam, para emendar uma faixa na outra ---------- */
const TROCA = 2.5;
export class Fundo {
  private a: HTMLAudioElement[] = []; private vez = 0; private urls: string[] = []; private faixa = 0; private ruins = 0; private chave = 'nenhuma'; private vol = .4; private relogio = 0; private rampa = 0; private fim = false; private quieto = false;
  /** Avisa quando a música não pôde tocar. */
  constructor(private falhou: (dela: boolean) => void) { document.addEventListener('visibilitychange', this.ver); addEventListener('pointerup', this.retomar); }
  private ver = () => { if (document.hidden) this.a.forEach((x) => x.pause()); else this.retomar(); };
  private retomar = () => { const x = this.a[this.vez]; if (x?.paused && !document.hidden && !this.quieto) void x.play().catch(() => { /* espera um toque */ }); };
  pausar(v: boolean) { this.quieto = v; if (v) this.a.forEach((x) => x.pause()); else this.retomar(); }
  volume(v: number) { this.vol = (v / 100) ** 1.6; const x = this.a[this.vez]; if (x && !this.rampa) x.volume = this.vol; }
  /** `minhas` são os áudios da pessoa: tocam em ordem e recomeçam. */
  async tocar(nome: string, minhas: { id: string; blob: Blob }[] = []) {
    const dela = nome === 'arquivo', chave = dela ? `arquivo:${minhas.map((x) => x.id).join()}` : nome; if (chave === this.chave) return; this.parar(); this.chave = chave; if (nome === 'nenhuma' || nome === 'link' || (dela && !minhas.length)) return;
    try {
      const bs = dela ? minhas.map((x) => x.blob) : [await baixar(nome)]; if (this.fim || this.chave !== chave) return;
      this.urls = bs.map((b) => URL.createObjectURL(b)); this.faixa = this.ruins = this.vez = 0; const n = this.urls.length;
      this.a = [0, 1].map((k) => { const x = new Audio(); x.preload = 'auto'; x.volume = 0; x.onplaying = () => { this.ruins = 0; };
        // áudio que o aparelho não abre: pula; se nenhum abrir, avisa
        x.onerror = () => { if (!x.getAttribute('src') || this.fim || this.chave !== chave) return; if (++this.ruins >= Math.max(2, n + 1)) { this.parar(); this.chave = 'nenhuma'; this.falhou(dela); } else if (k === this.vez) this.passar(); else { this.faixa++; this.por(x, this.faixa + 1); } };
        x.onended = () => { if (k === this.vez) this.passar(); }; this.por(x, k); return x; });
      this.subir(this.a[0], null); this.retomar();
      this.relogio = window.setInterval(() => { const x = this.a[this.vez]; if (x && x.duration > TROCA * 3 && x.duration - x.currentTime < TROCA && !this.rampa) this.passar(); }, 400);
    } catch { if (!this.fim && this.chave === chave) { this.chave = 'nenhuma'; this.falhou(dela); } }
  }
  private por(x: HTMLAudioElement, i: number) { x.src = this.urls[i % this.urls.length]; }
  private passar() { const x = this.a[this.vez], y = this.a[this.vez = 1 - this.vez]; this.faixa++; if (y.readyState) y.currentTime = 0; this.subir(y, x, () => { if (this.urls.length > 1) this.por(x, this.faixa + 1); }); this.retomar(); }
  private subir(entra: HTMLAudioElement, sai: HTMLAudioElement | null, depois?: () => void) {
    clearInterval(this.rampa); const de = sai?.volume ?? 0; let t = 0;
    this.rampa = window.setInterval(() => { if (entra.paused) return; t = Math.min(1, t + .06 / (sai ? TROCA - .4 : 1.2)); entra.volume = this.vol * Math.sin(t * Math.PI / 2); if (sai) sai.volume = de * Math.cos(t * Math.PI / 2); if (t === 1) { clearInterval(this.rampa); this.rampa = 0; sai?.pause(); depois?.(); } }, 60);
  }
  private parar() { clearInterval(this.relogio); clearInterval(this.rampa); this.rampa = 0; this.a.forEach((x) => { x.pause(); x.removeAttribute('src'); }); this.a = []; this.urls.forEach((u) => URL.revokeObjectURL(u)); this.urls = []; }
  fechar() { this.fim = true; this.parar(); this.chave = 'nenhuma'; document.removeEventListener('visibilitychange', this.ver); removeEventListener('pointerup', this.retomar); }
}
