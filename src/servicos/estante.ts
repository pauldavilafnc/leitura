import { gravarChave, ler } from '../db/banco';
import { pegar } from '../estado/loja';
import { android, resposta } from './nativo';
/** Pasta de livros vigiada: ao abrir o aplicativo, mostra o que chegou lá e ainda não está na estante. Só no Android. */
export interface Achado { n: number; nome: string; tamanho: number }
export const podeVigiar = () => !!android?.procurarLivros;
export const pastaDeLivros = () => android?.pastaLivros?.() ?? '';
export const chaveDe = (a: Pick<Achado, 'nome' | 'tamanho'>) => `${a.nome}|${a.tamanho}`;
export async function escolherPastaDeLivros(): Promise<boolean> { const r = resposta('pasta'); if (!android!.escolherPastaLivros!()) throw new Error('Este celular não abriu a escolha de pasta.'); const e = await r; if (e === 'erro') throw new Error('O Android não liberou essa pasta. Escolha outra.'); return e === 'ok'; }
let indo: Promise<Achado[]> | null = null;
const listar = () => (indo ??= new Promise<Achado[]>((ok) => { const t = setTimeout(() => fim([]), 30_000), f = (e: Event) => fim((e as CustomEvent<{ lista: Achado[] }>).detail.lista), fim = (l: Achado[]) => { clearTimeout(t); removeEventListener('android-estante', f); indo = null; ok(l); }; addEventListener('android-estante', f); android!.procurarLivros!(); }));
const vistos = async () => new Set((await ler<string[]>('chaves', 'arquivosVistos')) ?? []);
/** Já importado, ou que a pessoa dispensou, não volta a aparecer. */
export async function livrosNovos(): Promise<Achado[]> {
  if (!podeVigiar() || !pastaDeLivros()) return []; const v = await vistos(), l = await listar(), tem = new Set(pegar().livros.flatMap((x) => (x.arquivo ? [chaveDe(x.arquivo)] : []))), ja = new Set<string>();
  return l.filter((a) => { const k = chaveDe(a); if (tem.has(k) || v.has(k) || ja.has(k)) return false; ja.add(k); return true; });
}
export async function marcarVistos(l: Achado[]) { const v = await vistos(); l.forEach((a) => v.add(chaveDe(a))); await gravarChave('arquivosVistos', [...v].slice(-3000)); }
export async function trazer(a: Achado): Promise<File> { const r = await fetch(`/pasta/${a.n}`); if (!r.ok) throw new Error(`Não consegui ler “${a.nome}”.`); const b = await r.blob(); if (b.size !== a.tamanho) throw new Error(`“${a.nome}” ainda está baixando ou mudou. Tente de novo daqui a pouco.`); return new File([b], a.nome); }
