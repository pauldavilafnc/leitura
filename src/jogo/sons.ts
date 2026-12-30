/** Sons curtos feitos na hora, no próprio aparelho: nada para baixar e nada com dono. */
let ctx: AudioContext | null = null; const MUDO = 'jogo-mudo';
export const mudo = () => { try { return localStorage.getItem(MUDO) === '1'; } catch { return false; } };
export const calar = (s: boolean) => { try { localStorage.setItem(MUDO, s ? '1' : ''); } catch { /* vale só agora */ } };
/** Navegador só solta som depois de um toque: o botão Jogar chama isto. */
export const acordar = () => { try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); } catch { ctx = null; } };
export const dormir = () => { void ctx?.suspend().catch(() => undefined); };
function nota(de: number, ate: number, ini: number, dura: number, vol: number, tipo: OscillatorType) { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + ini; o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, ate), t + dura); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dura); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + .02); }
let vez = 0;
export function tocar(q: string) {
  if (!ctx || mudo()) return; if (q === 'gota') { vez ^= 1; nota(vez ? 420 : 520, vez ? 560 : 400, 0, .06, .035, 'triangle'); }
  else if (q === 'lua') [330, 440, 554, 740].forEach((f, i) => nota(f, f * 1.02, i * .07, .16, .06, 'triangle')); else if (q === 'traca') { nota(240, 900, 0, .16, .07, 'square'); nota(900, 1200, .12, .1, .04, 'triangle'); }
  else if (q === 'livro' || q === 'pena') [523, 659, 784].forEach((f, i) => nota(f, f, i * .08, .2, .06, 'triangle')); else if (q === 'pega') { nota(420, 70, 0, .7, .09, 'sawtooth'); nota(300, 50, .15, .7, .06, 'square'); }
  else if (q === 'noite') [392, 494, 587, 784, 988].forEach((f, i) => nota(f, f, i * .11, .26, .06, 'triangle')); else if (q === 'inicio') [220, 277, 330, 277, 440].forEach((f, i) => nota(f, f, i * .13, .2, .05, 'triangle'));
}
