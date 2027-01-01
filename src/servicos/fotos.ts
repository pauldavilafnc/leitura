import { useEffect, useState } from 'react';
import { ler, lerTodos, transacao } from '../db/banco';
import type { Foto, FotoNota, Nota } from '../tipos/modelos';
import { medir, prepararImagem } from './imagem';
import { useChegada } from './capas';
/** Imagens das notas: uma cópia de até 1600 px para ver e uma pequena para as listas. */
const LIMITE = 40, cache = new Map<string, Promise<string | null>>();
const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export async function guardarFoto(arquivo: Blob): Promise<FotoNota> {
  const cheia = await prepararImagem(arquivo, 1600, true), m = await medir(cheia), mini = await prepararImagem(cheia, 560), id = novoId();
  await transacao(['fotos'], (l) => { l('fotos').put({ id, cheia, mini } satisfies Foto); }); recentes.add(id); return { id, l: m.l, a: m.a };
}
function endereco(id: string, tam: 'cheia' | 'mini') {
  const k = `${id}|${tam}`; let p = cache.get(k); if (p) { cache.delete(k); cache.set(k, p); return p; }
  p = ler<Foto>('fotos', id).then((f) => (f ? URL.createObjectURL(f[tam]) : null)).catch(() => null); cache.set(k, p); void p.then((u) => { if (!u) cache.delete(k); }); // pode ainda estar vindo da conta
  if (cache.size > LIMITE) { const v = cache.keys().next().value!; void cache.get(v)!.then((u) => u && URL.revokeObjectURL(u)); cache.delete(v); } return p;
}
export function useFoto(id: string, tam: 'cheia' | 'mini') { const [url, setUrl] = useState<string | null>(null), chegou = useChegada(id); useEffect(() => { let vivo = true; void endereco(id, tam).then((u) => { if (vivo) setUrl(u); }); return () => { vivo = false; }; }, [id, tam, chegou]); return url; }
/** Foto tirada de uma nota ou de uma nota excluída sai do aparelho só na próxima abertura: até lá, dá para desfazer. */
export async function varrerFotos(notas: () => Nota[]) {
  const ids = (await lerTodos<Foto>('fotos')).map((f) => f.id), usa = new Set(notas().flatMap((n) => n.fotos?.map((f) => f.id) ?? [])), sobra = ids.filter((i) => !usa.has(i) && !recentes.has(i)); if (sobra.length) await transacao(['fotos'], (l) => sobra.forEach((i) => l('fotos').delete(i)));
}
/** Acabou de entrar e a nota ainda não foi gravada. */
export const recentes = new Set<string>();
