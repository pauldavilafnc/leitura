import type { Capa, Livro } from '../tipos/modelos';
import { plano, SELECAO, type Escolhido } from '../dados/selecao';
import { montarCapa, prepararImagem } from './imagem';
/**
 * De onde vêm os livros do Explorar. Tudo que depende da fonte está neste arquivo, para poder trocá-la.
 * Open Library: busca, capas e edições. BrasilAPI: ficha em português pelo ISBN.
 * A Open Library não é para uso comercial intenso: antes de publicar em loja, trocar por outra base.
 */
const OL = 'https://openlibrary.org', BR = 'https://brasilapi.com.br/api/isbn/v1/';
export interface Achado { id: string; titulo: string; autor: string; ano: number | null; capa: string; obra?: string; edicao?: string }
export interface Edicao { id: string; titulo: string; editora: string; ano: number | null; paginas: number | null; isbn: string; capa: string; portugues: boolean }
export interface Ficha extends Achado { sinopse: string; editora: string; paginas: number | null; isbn: string }
export class SemInternet extends Error { constructor() { super('Sem resposta da base de livros. Confira a internet e tente de novo.'); } }

/* ---------- pedidos: no máximo um por segundo em média; o que a pessoa pediu passa na frente das capas ---------- */
type Espera = { go: () => void; vale: () => boolean };
const urgentes: Espera[] = [], calmos: Espera[] = [], feitos = new Map<string, Promise<unknown>>();
let fichas = 4, relogio = 0;
function andar() {
  while (fichas > 0) { const e = urgentes.shift() ?? calmos.shift(); if (!e) break; if (!e.vale()) { e.go(); continue; } fichas--; e.go(); }
  if (!relogio && fichas < 4) relogio = window.setInterval(() => { fichas = Math.min(4, fichas + 1); andar(); if (fichas === 4 && !urgentes.length && !calmos.length) { clearInterval(relogio); relogio = 0; } }, 1000);
}
async function json<T>(url: string, vale?: () => boolean): Promise<T | null> {
  const ja = feitos.get(url); if (ja) return ja as Promise<T | null>;
  const p = (async () => {
    if (url.startsWith(OL)) { await new Promise<void>((go) => { (vale ? calmos : urgentes).push({ go, vale: vale ?? (() => true) }); andar(); }); if (vale && !vale()) throw new Error('desistiu'); }
    const c = new AbortController(), t = setTimeout(() => c.abort(), 15_000);
    try { const r = await fetch(url, { signal: c.signal, credentials: 'omit' }); if (r.status === 404 || r.status === 400) return null; if (!r.ok) throw new SemInternet(); return (await r.json()) as T; }
    catch { throw new SemInternet(); } finally { clearTimeout(t); }
  })();
  feitos.set(url, p); p.catch(() => feitos.delete(url)); if (feitos.size > 200) feitos.delete(feitos.keys().next().value!);
  return p;
}
/* ---------- leitura das respostas ---------- */
const s = (x: unknown) => (typeof x === 'string' ? x.trim() : ''), n = (x: unknown) => (typeof x === 'number' && x > 0 ? Math.round(x) : null), um = (x: unknown) => (Array.isArray(x) ? s(x[0]) : '');
const anoDe = (x: unknown) => Number(/\b(1[4-9]|20)\d\d\b/.exec(String(x ?? ''))?.[0]) || null;
const urlCapa = (c: unknown) => (typeof c === 'number' && c > 0 ? `https://covers.openlibrary.org/b/id/${c}-M.jpg` : '');
const chave = (k: unknown) => s(k).split('/').pop() ?? '';
interface DocEd { key?: string; title?: string; cover_i?: number; language?: string[] }
interface Doc { key: string; title?: string; author_name?: string[]; cover_i?: number; first_publish_year?: number; editions?: { docs?: DocEd[] } }
const CAMPOS = 'key,title,author_name,cover_i,first_publish_year,editions,editions.key,editions.title,editions.cover_i,editions.language';
const urlBusca = (q: string, limite: number) => `${OL}/search.json?${new URLSearchParams({ q, fields: CAMPOS, lang: 'pt', limit: String(limite) })}`;
const memoria = new Map<string, Achado>();
const lembrar = (a: Achado) => { memoria.set(a.id, a); return a; };
function deDoc(d: Doc): Achado {
  const e = d.editions?.docs?.[0], pt = !!e?.language?.includes('por');
  return { id: chave(d.key), obra: chave(d.key), titulo: (pt && s(e?.title)) || s(d.title), autor: (d.author_name ?? []).slice(0, 2).join(', '), ano: n(d.first_publish_year), capa: (pt && urlCapa(e?.cover_i)) || urlCapa(d.cover_i) || urlCapa(e?.cover_i), edicao: chave(e?.key) || undefined };
}
const buscas = new Map<string, Achado[]>();
export const buscaPronta = (q: string) => buscas.get(plano(q));
export async function buscar(q: string): Promise<Achado[]> {
  const r = await json<{ docs?: Doc[] }>(urlBusca(q.trim(), 24)), o = (r?.docs ?? []).filter((d) => d.key && d.title).map((d) => lembrar(deDoc(d)));
  buscas.set(plano(q), o); return o;
}
/* ---------- capas da seleção: descobertas quando aparecem na tela e guardadas no aparelho ---------- */
const GUARDADO = 'catalogo-1', SEMANA = 6048e5;
type Guardado = Record<string, { o: string; c: string; e?: string; q?: number }>;
let salvo: Guardado = {}; try { salvo = JSON.parse(localStorage.getItem(GUARDADO) ?? '{}') as Guardado; } catch { /* sem guardado, busca de novo */ }
export const guardadoDe = (id: string) => salvo[id];
export async function descobrir(l: Escolhido, vale?: () => boolean) {
  const g = salvo[l.id]; if (g && (g.o || Date.now() - (g.q ?? 0) < SEMANA)) return g;
  const nomes = [plano(l.autor).split(' ').pop()!, ...plano(l.original).split(' ')].filter((x) => x.length > 2).map((x) => x.slice(0, 4));
  for (const q of [`${l.titulo} ${l.autor}`, l.original && (/Machiavelli/.test(l.original) ? l.original : `${l.original} ${l.autor}`)]) {
    if (!q) continue;
    const d = (await json<{ docs?: Doc[] }>(urlBusca(q, 5), vale))?.docs?.find((x) => x.author_name?.some((a) => plano(a).split(' ').some((p) => nomes.some((m) => p.startsWith(m)))));
    if (d) { const a = deDoc(d); return anotar(l.id, { o: a.id, c: a.capa, e: a.edicao }); }
  }
  return anotar(l.id, { o: '', c: '', q: Date.now() });
}
function anotar(id: string, g: Guardado[string]) { salvo[id] = g; try { localStorage.setItem(GUARDADO, JSON.stringify(salvo)); } catch { /* sem espaço: fica só na memória */ } return g; }

/* ---------- ficha do livro ---------- */
interface EdOL { key?: string; title?: string; covers?: number[]; number_of_pages?: number; publishers?: string[]; publish_date?: string; isbn_13?: string[]; isbn_10?: string[]; languages?: { key: string }[] }
const deEdicao = (e: EdOL): Edicao => ({ id: chave(e.key), titulo: s(e.title), editora: um(e.publishers), ano: anoDe(e.publish_date), paginas: n(e.number_of_pages), isbn: (um(e.isbn_13) || um(e.isbn_10)).replace(/-/g, ''), capa: urlCapa(e.covers?.[0]), portugues: !!e.languages?.some((l) => chave(l.key) === 'por') });
interface FichaBR { title?: string; subtitle?: string; authors?: string[]; publisher?: string; synopsis?: string; year?: number; page_count?: number; cover_url?: string }
/** O que já se sabe do livro, sem esperar a internet. */
export function rapida(id: string): Ficha | null {
  const l = SELECAO.find((x) => x.id === id), g = l && salvo[id], m = memoria.get(id);
  if (l) return { id, titulo: l.titulo, autor: l.autor, ano: null, capa: g?.c ?? '', obra: g?.o || undefined, edicao: g?.e, sinopse: '', editora: '', paginas: null, isbn: '' };
  return m ? { ...m, sinopse: '', editora: '', paginas: null, isbn: '' } : null;
}
export async function detalhar(id: string, parcial: (f: Ficha) => void): Promise<Ficha | null> {
  let f = rapida(id); const daSelecao = id.startsWith('s-'), isbn = id.startsWith('isbn-') ? id.slice(5) : '';
  const vazia: Ficha = { id, titulo: '', autor: '', ano: null, capa: '', sinopse: '', editora: '', paginas: null, isbn };
  const por = (p: Partial<Ficha>) => { f = { ...(f ?? vazia), ...p }; if (f.titulo) parcial(f); };
  let br: FichaBR | null = null, erro: unknown = null;
  if (isbn) {
    const [a, b] = await Promise.allSettled([json<FichaBR>(BR + isbn), json<{ docs?: Doc[] }>(urlBusca(`isbn:${isbn}`, 1))]);
    if (a.status === 'fulfilled') br = a.value; else erro = a.reason; if (b.status === 'rejected') erro = b.reason;
    const d = b.status === 'fulfilled' ? b.value?.docs?.[0] : undefined;
    if (d) por({ ...deDoc(d), id });
    if (!br?.title && !d) { if (erro) throw erro; return null; }
  } else if (daSelecao) { const l = SELECAO.find((x) => x.id === id); if (!l) return null; const g = await descobrir(l); por({ obra: g.o || undefined, capa: g.c, edicao: g.e }); }
  else if (!f) { const d = (await json<{ docs?: Doc[] }>(urlBusca(`key:/works/${id}`, 1)))?.docs?.[0]; if (!d) return null; por(deDoc(d)); }
  const daBR = (b: FichaBR | null, principal: boolean) => { if (!b?.title) return; por({ ...(principal && { titulo: semGrito(s(b.title)) + (s(b.subtitle) ? `: ${s(b.subtitle)}` : ''), autor: (b.authors ?? []).map((a) => arrumarNome(a)).join(', ') || f?.autor || '' }), sinopse: s(b.synopsis) || f?.sinopse || '', editora: s(b.publisher) || f?.editora || '', ano: n(b.year) ?? f?.ano ?? null, paginas: n(b.page_count) ?? f?.paginas ?? null, capa: f?.capa || (/^https:/.test(s(b.cover_url)) ? s(b.cover_url) : '') }); };
  daBR(br, true);
  const obra = f?.obra, ed = f?.edicao;
  const [w, e] = await Promise.allSettled([obra ? json<{ description?: string | { value?: string } }>(`${OL}/works/${obra}.json`) : null, ed ? json<EdOL>(`${OL}/books/${ed}.json`) : null]);
  if (e.status === 'fulfilled' && e.value) {
    const x = deEdicao(e.value);
    // edição de outro idioma não serve de ficha: páginas e editora seriam de outro livro
    if (x.portugues || isbn) por({ editora: f!.editora || x.editora, paginas: f!.paginas ?? x.paginas, isbn: isbn || x.isbn, ano: isbn ? f!.ano ?? x.ano : x.ano ?? f!.ano });
    if (!isbn && x.portugues && x.isbn.length === 13) daBR(await json<FichaBR>(BR + x.isbn).catch(() => null), false);
  }
  if (w.status === 'fulfilled' && w.value && !f!.sinopse) { const t = w.value.description; por({ sinopse: limpar(typeof t === 'string' ? t : s(t?.value)) }); }
  return f;
}
/** Fichas antigas vêm TODAS EM MAIÚSCULAS. */
const semGrito = (t: string) => (t.length > 4 && t === t.toUpperCase() && /[A-Z]{4}/.test(t) ? t.toLowerCase().replace(/(^|[\s"“(-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()).replace(/ (De|Da|Do|Das|Dos|E|Em|No|Na|Com|Para)(?= )/g, (x) => x.toLowerCase()) : t);
const arrumarNome = (a: string) => { const p = semGrito(a).split(',').map((x) => x.trim()).filter(Boolean); return p.length === 2 ? `${p[1]} ${p[0]}` : semGrito(a.trim()); };
const limpar = (t: string) => t.split(/\n-{3,}|\(\[source\]/i)[0].replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\r/g, '').trim();
/** A base mistura idiomas; a tela avisa quando a sinopse não está em português. */
export const emPortugues = (t: string) => { const c = (r: RegExp) => (t.toLowerCase().match(r) ?? []).length; return c(/\b(que|uma|não|com|para|dos|seu|sua|mais|como|do|da|em)\b/g) >= c(/\b(the|and|with|his|her|that|from|this|los|las|una|del|der|und)\b/g); };
export async function edicoes(obra: string): Promise<Edicao[]> {
  const r = await json<{ entries?: EdOL[] }>(`${OL}/works/${obra}/editions.json?limit=200`);
  return (r?.entries ?? []).map(deEdicao).filter((e) => e.portugues && (e.editora || e.paginas || e.capa)).sort((a, b) => Number(!!b.capa) - Number(!!a.capa) || (b.ano ?? 0) - (a.ano ?? 0)).slice(0, 24);
}
/** Baixa a capa para o aparelho, para o livro continuar bonito sem internet. Se não der, fica a ilustrada. */
export async function baixarCapa(url: string): Promise<Omit<Capa, 'id'> | null> {
  if (!url) return null;
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15_000);
  try { const r = await fetch(url.replace(/-M\.jpg$/, '-L.jpg'), { signal: c.signal, credentials: 'omit' }); if (!r.ok) return null; const b = await r.blob(); return b.size < 1500 ? null : await montarCapa(await prepararImagem(b), { zoom: 1, x: .5, y: .5 }); } catch { return null; } finally { clearTimeout(t); }
}
/** O livro do catálogo que já está na biblioteca. */
export const naBiblioteca = (livros: Livro[], f: Pick<Ficha, 'titulo' | 'autor' | 'obra'> & { isbn?: string }) => livros.find((l) => (!!f.obra && l.obra === f.obra) || (!!f.isbn && l.isbn === f.isbn) || (plano(l.titulo) === plano(f.titulo) && plano(l.autor) === plano(f.autor)));
