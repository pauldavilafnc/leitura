import { textoLimpo } from './textoNota';
import { ler } from '../db/banco';
import { sementeCapa } from '../componentes/Capa';
import type { Estado } from '../estado/loja';
import type { Capa, Livro } from '../tipos/modelos';
import { ehEscuro } from '../temas/aplicar';
import { paleta } from '../temas/cores';
import { lendoAgora, paginasPorDia, porcentagem, sequencia, ultimaVez } from './calculos';
import { hoje, somarDias } from './datas';
import { paraDataUrl } from './imagem';
import { android } from './nativo';
/** Manda para os widgets da tela inicial do Android só o que eles mostram. */
export const WIDGETS = [{ id: 'livros', nome: 'Últimos três livros' }, { id: 'livro', nome: 'Um livro' }, { id: 'continuar', nome: 'Continuar lendo' }, { id: 'meta', nome: 'Meta de hoje' }, { id: 'semana', nome: 'Sequência da semana' }, { id: 'frase', nome: 'Trecho marcado' }];
export function dadosDosWidgets(e: Pick<Estado, 'livros' | 'sessoes' | 'marcas' | 'notas' | 'ajustes'>) {
  const lendo = lendoAgora(e.livros, e.sessoes), resto = e.livros.filter((l) => l.status !== 'lendo').map((l) => ({ l, q: ultimaVez(l, e.sessoes) })).sort((a, b) => b.q - a.q).map((x) => x.l), livros = [...lendo, ...resto].slice(0, 3);
  const dias = paginasPorDia(e.sessoes), h = hoje(), p = paleta(e.ajustes.cor, ehEscuro(e.ajustes)), nomeDe = (id: string | null) => e.livros.find((l) => l.id === id)?.titulo ?? '';
  const frases = [...e.marcas.filter((m) => m.tipo === 'destaque' && m.texto.length > 12).map((m) => ({ texto: m.texto.slice(0, 260), livro: nomeDe(m.livroId), q: m.criadoEm })), ...e.notas.filter((n) => n.tipo === 'frase' && !n.arquivada && n.texto.trim()).map((n) => ({ texto: textoLimpo(n.texto).trim().slice(0, 260), livro: nomeDe(n.livroId) || n.titulo, q: n.criadoEm }))].sort((a, b) => b.q - a.q).slice(0, 20).map(({ texto, livro }) => ({ texto, livro }));
  return { livros, json: { cor: p.cor, cor2: p.cor2, superficie: p.superficie, tinta: p.tinta, tinta2: p.tinta2, realce: p.corTexto, sobre: p.sobre, meta: e.ajustes.metaDiaria, sequencia: sequencia(dias, h), dia: h, dias: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((n) => { const d = somarDias(h, -n); return [d, dias.get(d) ?? 0]; })), frases,
    livros: livros.map((l) => ({ id: l.id, titulo: l.titulo, autor: l.autor, pct: porcentagem(l) ?? -1, pagina: l.paginaAtual, paginas: l.paginas ?? 0, ler: !!l.arquivo, lendo: l.status === 'lendo' })) } };
}
const CORES = [['#1f2f5c', '#f0b85a', '#fff6e2'], ['#6e1f3a', '#f3a88b', '#ffefe6'], ['#0f4a4a', '#f2d48a', '#f3fbf0'], ['#efe2c6', '#c4502f', '#3a1d12'], ['#3b2566', '#f59ac0', '#fdf0fb'], ['#22252d', '#c9a24b', '#f6efdd']];
/** Livro sem capa: a mesma encadernação do aplicativo, desenhada como imagem. */
export function desenharCapa(l: Pick<Livro, 'titulo' | 'autor'>): Promise<Blob> {
  const c = document.createElement('canvas'); c.width = 280; c.height = 420; const g = c.getContext('2d')!, [fundo, fio, letra] = CORES[sementeCapa(l) % 6];
  g.fillStyle = fundo; g.fillRect(0, 0, 280, 420); g.strokeStyle = fio; g.globalAlpha = .75; g.lineWidth = 2.5; g.strokeRect(24, 22, 232, 376); g.strokeRect(32, 30, 216, 360); g.globalAlpha = 1;
  g.textAlign = 'center'; g.fillStyle = letra; let t = 34, linhas: string[] = [];
  for (; t > 15; t--) { g.font = `800 ${t}px Manrope, sans-serif`; linhas = []; let a = ''; for (const p of l.titulo.split(/\s+/)) { const n = a ? `${a} ${p}` : p; if (g.measureText(n).width > 190 && a) { linhas.push(a); a = p; } else a = n; } linhas.push(a); if (linhas.length <= 4 && linhas.every((x) => g.measureText(x).width <= 190)) break; }
  linhas.slice(0, 5).forEach((x, i) => g.fillText(x, 140, 82 + i * t * 1.12, 200));
  g.save(); g.translate(140, 282); g.fillStyle = fio; g.beginPath(); g.moveTo(0, -34); g.lineTo(20, 0); g.lineTo(0, 34); g.lineTo(-20, 0); g.fill(); g.lineWidth = 2; g.strokeStyle = fio; g.beginPath(); g.moveTo(0, -52); g.lineTo(34, 0); g.lineTo(0, 52); g.lineTo(-34, 0); g.closePath(); g.stroke(); g.restore();
  g.fillStyle = letra; g.font = '600 17px Manrope, sans-serif'; g.fillText(l.autor, 140, 372, 200);
  return new Promise((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error('capa'))), 'image/jpeg', .88));
}
const GUARDADO = 'widget-capas'; let espera = 0, ultimo = '';
export function sincronizarWidgets(e: Estado) {
  if (!android?.widgets) return; clearTimeout(espera);
  espera = window.setTimeout(() => void (async () => {
    const { livros, json } = dadosDosWidgets(e); let ja: Record<string, string> = {}; try { ja = JSON.parse(localStorage.getItem(GUARDADO) ?? '{}') as Record<string, string>; } catch { /* manda de novo */ }
    const nova: Record<string, string> = {}, txt = JSON.stringify(json); let mudou = txt !== ultimo;
    for (const l of livros) { const k = `2|${l.capa}|${l.capa ? '' : l.titulo + l.autor}`; if (ja[l.id] !== k) { try { await document.fonts.ready; const b = (l.capa && (await ler<Capa>('capas', l.id))?.mini) || await desenharCapa(l); android!.widgetCapa(l.id, (await paraDataUrl(b)).split(',')[1]); mudou = true; } catch { continue; } } nova[l.id] = k; }
    try { localStorage.setItem(GUARDADO, JSON.stringify(nova)); } catch { /* só refaz depois */ }
    if (mudou) { ultimo = txt; android!.widgets(txt); }
  })(), 700);
}
