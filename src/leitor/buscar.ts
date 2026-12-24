import type { LivroAberto } from './tipos';
import type { Trecho } from './motor';
export interface Resultado extends Trecho { antes: string; achado: string; depois: string }
/** Tira acentos sem mudar a quantidade de letras, para as posições continuarem valendo. */
export const dobrar = (s: string) => s.replace(/[À-ɏ]/g, (c) => c.normalize('NFD')[0]).toLowerCase().replace(/\s/g, ' ');
export async function buscar(livro: LivroAberto, termo: string, n: number, achou: (r: Resultado[], feito: number) => void, vivo: () => boolean, limite = 300) {
  const alvo = dobrar(termo.trim().replace(/\s+/g, ' ')); if (alvo.length < 2) return; let total = 0;
  for (let s = 0; s < n && total < limite && vivo(); s++) {
    let t = ''; try { t = await livro.texto(s); } catch { continue; }
    const d = dobrar(t), r: Resultado[] = [];
    for (let i = d.indexOf(alvo); i >= 0 && total < limite; i = d.indexOf(alvo, i + alvo.length)) {
      const f = i + alvo.length, quebras = (ate: number) => (livro.formato === 'pdf' ? t.slice(0, ate).split('\n').length - 1 : 0);
      r.push({ s, c: i - quebras(i), f: f - quebras(f), antes: t.slice(Math.max(0, i - 40), i), achado: t.slice(i, f), depois: t.slice(f, f + 60) }); total++;
    }
    if (vivo() && (r.length || s % 8 === 7 || s === n - 1)) achou(r, (s + 1) / n);
    if (s % 4 === 3) await new Promise((x) => setTimeout(x));
  }
  if (vivo()) achou([], 1);
}
