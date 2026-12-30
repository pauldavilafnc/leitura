import { MUSICAS, type Musica } from '../servicos/som';
/** Lugar no livro: seção (capítulo ou página do PDF) e letra dentro dela. Não depende do tamanho da fonte. */
export interface Lugar { s: number; c: number }
export type Formato = 'epub' | 'pdf' | 'txt';
export interface ItemSumario extends Lugar { t: string; nivel: number }
/** Calculado uma vez, na importação, e guardado junto do arquivo. */
export interface Indice { secoes: { h: string; parte: number; n: number }[]; sumario: ItemSumario[]; total: number }
export interface ArquivoLivro { id: string; blob: Blob; formato: Formato; nome: string; indice: Indice | null }
export interface Leitura { id: string; lugar: Lugar; prefs: PrefsLeitor | null; quando: number }
export interface Marca {
  id: string; livroId: string; tipo: 'marcador' | 'destaque'; s: number; c: number; f: number;
  texto: string; nota: string; cor: CorDestaque; favorito: boolean; pagina: number; criadoEm: number;
}
export type CorDestaque = 'amarelo' | 'verde' | 'azul' | 'rosa';
export const CORES_DESTAQUE: CorDestaque[] = ['amarelo', 'verde', 'azul', 'rosa'];

export type Papel = 'claro' | 'sepia' | 'papel' | 'escuro' | 'noite' | 'proprio';
export type Virada = 'rolagem' | 'simples' | 'deslizar' | 'folhear';
export type Fonte = 'gelasio' | 'lora' | 'crimson' | 'bitter' | 'dmsans' | 'source';
export type Orientacao = 'auto' | 'vertical' | 'horizontal';
export interface PrefsLeitor {
  fonte: Fonte; tamanho: number; linhas: number; paragrafos: number; margem: number; alinhar: 'esquerda' | 'justificado';
  papel: Papel; fundo: string; tinta: string; brilho: number; virada: Virada; orientacao: Orientacao; telaAcesa: boolean;
  textura: boolean; grao: boolean; sombra: boolean; amarelado: boolean; folhas: boolean;
  hifen: boolean; teclasVolume: boolean; somPagina: boolean; musica: Musica; volume: number;
  /** Leitura em voz alta: velocidade e voz escolhida (vazio = a melhor do aparelho). */
  vozRitmo: number; voz: string;
}
export const PREFS_PADRAO: PrefsLeitor = {
  fonte: 'gelasio', tamanho: 19, linhas: 1.6, paragrafos: .5, margem: 24, alinhar: 'esquerda',
  papel: 'claro', fundo: '#f4ecd8', tinta: '#33271a', brilho: 100, virada: 'deslizar', orientacao: 'auto', telaAcesa: true,
  textura: false, grao: false, sombra: true, amarelado: false, folhas: false,
  hifen: false, teclasVolume: false, somPagina: false, musica: 'nenhuma', volume: 50, vozRitmo: 1, voz: '',
};
export const FONTES: { id: Fonte; nome: string; css: string }[] = [
  { id: 'gelasio', nome: 'Gelasio', css: "'Gelasio', serif" }, { id: 'lora', nome: 'Lora', css: "'Lora', serif" }, { id: 'crimson', nome: 'Crimson', css: "'Crimson Text', serif" },
  { id: 'bitter', nome: 'Bitter', css: "'Bitter', serif" }, { id: 'dmsans', nome: 'DM Sans', css: "'DM Sans', sans-serif" }, { id: 'source', nome: 'Source Sans', css: "'Source Sans 3', sans-serif" },
];
export const PAPEIS: Record<Exclude<Papel, 'proprio'>, { nome: string; fundo: string; tinta: string }> = {
  claro: { nome: 'Claro', fundo: '#ffffff', tinta: '#1f1d24' }, papel: { nome: 'Papel', fundo: '#f6f1e4', tinta: '#2c261d' }, sepia: { nome: 'Sépia', fundo: '#ecdcbb', tinta: '#43301a' },
  escuro: { nome: 'Escuro', fundo: '#1d1b24', tinta: '#d9d5df' }, noite: { nome: 'Preto', fundo: '#000000', tinta: '#b5b1ba' },
};
const LIM = { tamanho: [13, 40], linhas: [1.1, 2.4], paragrafos: [0, 2], margem: [8, 64], brilho: [20, 100], volume: [5, 100], vozRitmo: [.5, 2.5] } as const;
/** Corrige qualquer preferência inválida (vinda de backup ou de versão antiga). */
export function arrumarPrefs(v: unknown, base: PrefsLeitor = PREFS_PADRAO): PrefsLeitor {
  const o = (typeof v === 'object' && v ? v : {}) as Record<string, unknown>, r = { ...base } as Record<string, unknown>;
  for (const k of Object.keys(base) as (keyof PrefsLeitor)[]) {
    const x = o[k]; if (typeof x !== typeof base[k]) continue;
    if (k in LIM) { const [a, b] = LIM[k as keyof typeof LIM]; if (Number.isFinite(x)) r[k] = Math.min(b, Math.max(a, x as number)); }
    else if (k === 'fundo' || k === 'tinta') { if (/^#[0-9a-f]{6}$/i.test(x as string)) r[k] = x; }
    else if (typeof x === 'boolean') r[k] = x;
    else if (k === 'voz') r[k] = (x as string).slice(0, 160);
    else if (({ fonte: FONTES.map((f) => f.id), alinhar: ['esquerda', 'justificado'], papel: [...Object.keys(PAPEIS), 'proprio'], virada: ['rolagem', 'simples', 'deslizar', 'folhear'], orientacao: ['auto', 'vertical', 'horizontal'], musica: [...MUSICAS.map((m) => m.id), 'arquivo', 'link'] } as Record<string, string[]>)[k]?.includes(x as string)) r[k] = x;
  }
  // antes da 2.5 a hifenização vinha junto com o texto justificado
  if (typeof o.hifen !== 'boolean') r.hifen = r.alinhar === 'justificado' && typeof o.alinhar === 'string';
  return r as unknown as PrefsLeitor;
}

/** 1500 letras valem uma página: a contagem não muda quando a pessoa aumenta a fonte. */
export const LETRAS_POR_PAGINA = 1500;
export function paginaDe(i: Indice, formato: Formato, l: Lugar): number {
  if (formato === 'pdf') return Math.min(i.total, l.s + 1);
  let n = l.c; for (let k = 0; k < l.s && k < i.secoes.length; k++) n += i.secoes[k].n;
  return Math.max(1, Math.min(i.total, Math.floor(n / LETRAS_POR_PAGINA) + 1));
}
export function lugarDaPagina(i: Indice, formato: Formato, pagina: number): Lugar {
  if (formato === 'pdf') return { s: Math.max(0, Math.min(i.total, pagina) - 1), c: 0 };
  let n = Math.max(0, pagina - 1) * LETRAS_POR_PAGINA;
  for (let s = 0; s < i.secoes.length; s++) { if (n < i.secoes[s].n) return { s, c: n }; n -= i.secoes[s].n; }
  const s = i.secoes.length - 1; return { s, c: Math.max(0, i.secoes[s].n - 1) };
}
export const totalDeLetras = (secoes: Indice['secoes']) => Math.max(1, Math.ceil(secoes.reduce((t, x) => t + x.n, 0) / LETRAS_POR_PAGINA));

/** O que o motor de leitura precisa saber de um livro aberto, seja qual for o formato. */
export interface LivroAberto {
  formato: Formato; indice: Indice;
  /** Coloca a seção dentro do elemento. Resolve quando já dá para medir. */
  pintar(el: HTMLElement, s: number, medidas: { l: number; a: number; zoom: number }): Promise<void>;
  limpar(el: HTMLElement): void;
  texto(s: number): Promise<string>;
  /** O mesmo texto com um parágrafo por linha, para mostrar fora do leitor. As posições não valem aqui. */
  corrido(s: number): Promise<string>;
  ancora(s: number, href: string): Promise<Lugar | null>;
  fechar(): void;
}
export interface Metadados { titulo: string; autor: string; descricao: string; editora: string; genero: string; ano: number | null; capa: Blob | null }
export type Andamento = (feito: number, total: number) => void;
