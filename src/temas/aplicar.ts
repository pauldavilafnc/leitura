import type { Ajustes } from '../tipos/modelos';
import { paleta, variaveis } from './cores';
import { android } from '../servicos/nativo';
import { molduraPronta, sombrasNitidas } from './leve';
import { desenharCenario, desenharPapel, moldura } from './cenario';

const sistemaEscuro = matchMedia('(prefers-color-scheme: dark)');
const luz = (c: number[]) => `rgba(${c.join(',')},.42)`;
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');
let urlCena = '', chaveCena = '', atual: Ajustes | null = null;

export const ehEscuro = (a: Pick<Ajustes, 'tema'>) => a.tema === 'escuro' || (a.tema === 'sistema' && sistemaEscuro.matches);
export const movimentoLigado = () => document.documentElement.dataset.movimento !== 'nao';

export function aplicarTema(a: Ajustes) {
  atual = a;
  const raiz = document.documentElement, escuro = ehEscuro(a), p = paleta(a.cor, escuro);
  for (const [k, v] of Object.entries(variaveis(p))) raiz.style.setProperty(k, v);
  raiz.dataset.tema = escuro ? 'escuro' : 'claro'; raiz.dataset.cor = a.cor;
  raiz.dataset.vidro = a.vidro; raiz.dataset.fundo = a.fundo;
  // a economia de bateria do celular não entra aqui: ela só encurta o descanso dos enfeites (servicos/descanso.ts)
  raiz.dataset.movimento = a.movimento && !menosMovimento.matches ? 'sim' : 'nao';
  raiz.style.colorScheme = escuro ? 'dark' : 'light';
  if (android) { raiz.dataset.app = ''; sombrasNitidas(); }
  android?.tema(p.fundo[0], p.fundo[1], p.fundo[2], escuro);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', `rgb(${p.fundo.join(',')})`);
  // guardado à parte para a primeira pintura já sair na cor certa
  try { localStorage.setItem('fundo', `rgb(${p.fundo.join(',')})`); localStorage.setItem('carga', [p.cor, p.cor2, escuro ? p.fundo : p.cor2].map((c) => `rgb(${c.join(',')})`).join('|')); localStorage.setItem('movimento', raiz.dataset.movimento); localStorage.setItem('sem-intro', a.intro === false ? '1' : ''); } catch { /* modo privado */ }
  if (!raiz.style.getPropertyValue('--grao')) for (const [k, t] of [['--grao', 128], ['--textura', 256]] as const) raiz.style.setProperty(k, `url("${desenharPapel(t, k === '--textura')}")`);
  for (const [k, m] of [['--moldura', moldura(escuro ? 'rgba(206,196,226,.42)' : 'rgba(92,70,118,.38)')], ['--moldura-clara', moldura(luz(p.sobre))]] as const) {
    if (!android) raiz.style.setProperty(k, m);
    else void molduraPronta(m).then((u) => { raiz.style.setProperty('--corte', '42'); raiz.style.setProperty(k, u); });
  }
  if (a.fundo === 'simples') { chaveCena = ''; raiz.style.removeProperty('--cena'); if (urlCena) URL.revokeObjectURL(urlCena); urlCena = ''; return; }
  const largo = innerWidth > innerHeight, chave = `${a.cor}-${escuro}-${largo}`;
  if (chave !== chaveCena) {
    chaveCena = chave;
    const k = Math.min(1.35, 1000 / Math.max(innerWidth, innerHeight)), L = Math.round(Math.max(320, innerWidth) * k), A = Math.round(Math.max(innerHeight, largo ? 0 : screen.height || 0) * k);
    desenharCenario(p, escuro, L, A).toBlob((b) => {
      if (!b || chave !== chaveCena) return;
      const nova = URL.createObjectURL(b);
      raiz.style.setProperty('--cena', `url("${nova}")`);
      const velha = urlCena; urlCena = nova;
      if (velha) setTimeout(() => URL.revokeObjectURL(velha), 1500);
    }, 'image/webp', .9);
  }
}
const reaplicar = () => atual && aplicarTema(atual);
sistemaEscuro.addEventListener('change', reaplicar);
menosMovimento.addEventListener('change', reaplicar);
matchMedia('(orientation: landscape)').addEventListener('change', () => setTimeout(reaplicar, 200));
