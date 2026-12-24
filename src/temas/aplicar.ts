import type { Ajustes } from '../tipos/modelos';
import { paleta, variaveis } from './cores';
import { desenharFita, desenharPapel } from './fita';

const sistemaEscuro = matchMedia('(prefers-color-scheme: dark)');
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');
let urlFita = '', chaveFita = '', atual: Ajustes | null = null;

export const ehEscuro = (a: Pick<Ajustes, 'tema'>) => a.tema === 'escuro' || (a.tema === 'sistema' && sistemaEscuro.matches);
export const movimentoLigado = () => document.documentElement.dataset.movimento !== 'nao';

export function aplicarTema(a: Ajustes) {
  atual = a;
  const raiz = document.documentElement, escuro = ehEscuro(a), p = paleta(a.cor, escuro);
  for (const [k, v] of Object.entries(variaveis(p))) raiz.style.setProperty(k, v);
  raiz.dataset.tema = escuro ? 'escuro' : 'claro';
  raiz.dataset.vidro = a.vidro;
  raiz.dataset.movimento = a.movimento && !menosMovimento.matches ? 'sim' : 'nao';
  raiz.style.colorScheme = escuro ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', `rgb(${p.fundo.join(',')})`);
  // guardado à parte para a primeira pintura já sair na cor certa
  try { localStorage.setItem('fundo', `rgb(${p.fundo.join(',')})`); } catch { /* modo privado */ }
  if (!raiz.style.getPropertyValue('--grao')) for (const [k, t] of [['--grao', 128], ['--textura', 256]] as const) raiz.style.setProperty(k, `url("${desenharPapel(t, k === '--textura')}")`);
  const chave = `${a.cor}-${escuro}`;
  if (chave !== chaveFita) {
    chaveFita = chave;
    const largo = innerWidth > innerHeight;
    desenharFita(p, escuro, largo ? 400 : 216, largo ? 280 : 432).toBlob((b) => {
      if (!b || chave !== chaveFita) return;
      const nova = URL.createObjectURL(b);
      raiz.style.setProperty('--fita', `url("${nova}")`);
      const velha = urlFita; urlFita = nova;
      if (velha) setTimeout(() => URL.revokeObjectURL(velha), 1500);
    }, 'image/webp', .92);
  }
}
const reaplicar = () => atual && aplicarTema(atual);
sistemaEscuro.addEventListener('change', reaplicar);
menosMovimento.addEventListener('change', reaplicar);
