import { CONFIG } from '../config';

/**
 * Migrações do IndexedDB. Para mudar a estrutura, acrescente uma função ao fim da lista:
 * quem já tem dados salvos recebe só o que falta, sem perder nada.
 */
const MIGRACOES: ((db: IDBDatabase, tx: IDBTransaction) => void)[] = [
  (db) => {
    db.createObjectStore('chaves');                       // perfil, ajustes, segurança
    db.createObjectStore('livros', { keyPath: 'id' });
    db.createObjectStore('capas', { keyPath: 'id' });
    db.createObjectStore('sessoes', { keyPath: 'id' }).createIndex('livro', 'livroId');
  },
  (db) => {
    db.createObjectStore('arquivos', { keyPath: 'id' });  // EPUB, PDF e TXT importados
    db.createObjectStore('leituras', { keyPath: 'id' });  // onde parou e preferências por livro
    db.createObjectStore('marcas', { keyPath: 'id' });    // marcadores, destaques e comentários
  },
  (db) => {
    db.createObjectStore('notas', { keyPath: 'id' });
    db.createObjectStore('lembretes', { keyPath: 'id' });
  },
  (db) => { db.createObjectStore('fotos', { keyPath: 'id' }); }, // imagens das notas
];
export type Loja = 'chaves' | 'livros' | 'capas' | 'sessoes' | 'arquivos' | 'leituras' | 'marcas' | 'notas' | 'lembretes' | 'fotos';
export const LOJAS: Loja[] = ['chaves', 'livros', 'capas', 'sessoes', 'arquivos', 'leituras', 'marcas', 'notas', 'lembretes', 'fotos'];

let conexao: Promise<IDBDatabase> | null = null;

function abrir(): Promise<IDBDatabase> {
  conexao ??= new Promise<IDBDatabase>((ok, falha) => {
    const req = indexedDB.open(CONFIG.idInterno, MIGRACOES.length);
    req.onupgradeneeded = (ev) => {
      for (let v = ev.oldVersion; v < MIGRACOES.length; v++) MIGRACOES[v](req.result, req.transaction!);
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => { db.close(); conexao = null; };
      db.onclose = () => { conexao = null; };
      ok(db);
    };
    req.onerror = () => { conexao = null; falha(req.error); };
    req.onblocked = () => falha(new Error('Feche as outras abas do aplicativo e tente de novo.'));
  });
  return conexao;
}

const pedido = <T,>(r: IDBRequest<T>) => new Promise<T>((ok, falha) => { r.onsuccess = () => ok(r.result); r.onerror = () => falha(r.error); });

/** Avisa a conta de que algo mudou no aparelho. Fica vazio até ela se apresentar. */
let aoGravar: (lojas: readonly Loja[]) => void = () => undefined;
export const ouvirGravacoes = (f: typeof aoGravar) => { aoGravar = f; };
/** Tudo o que existe agora, em uma leitura só: nada muda no meio. */
export async function retrato(lojas: readonly Loja[], chaves: readonly string[], soIds: readonly Loja[]): Promise<{ listas: Record<string, { id: string }[]>; chaves: Record<string, unknown>; ids: Record<string, Set<string>> }> {
  const db = await abrir();
  return new Promise((ok, falha) => {
    const tx = db.transaction([...new Set([...lojas, ...soIds, 'chaves' as const])]), o = { listas: {} as Record<string, { id: string }[]>, chaves: {} as Record<string, unknown>, ids: {} as Record<string, Set<string>> };
    for (const l of lojas) tx.objectStore(l).getAll().onsuccess = (e) => { o.listas[l] = (e.target as IDBRequest<{ id: string }[]>).result; };
    for (const k of chaves) tx.objectStore('chaves').get(k).onsuccess = (e) => { o.chaves[k] = (e.target as IDBRequest).result as unknown; };
    for (const l of soIds) tx.objectStore(l).getAllKeys().onsuccess = (e) => { o.ids[l] = new Set((e.target as IDBRequest<IDBValidKey[]>).result.map(String)); };
    tx.oncomplete = () => ok(o); tx.onerror = tx.onabort = () => falha(tx.error);
  });
}
/** Executa tudo em uma única transação: ou grava tudo, ou não grava nada. `calada` não avisa a conta. */
export async function transacao(lojas: readonly Loja[], escrever: (loja: (l: Loja) => IDBObjectStore) => void, fechar = false, calada = false): Promise<void> {
  const db = await abrir();
  return new Promise((ok, falha) => {
    const tx = db.transaction([...lojas], 'readwrite');
    tx.oncomplete = () => { ok(); if (!calada) aoGravar(lojas); };
    tx.onerror = () => falha(tx.error);
    tx.onabort = () => falha(tx.error ?? new Error('Gravação cancelada.'));
    try { escrever((l) => tx.objectStore(l)); if (fechar) tx.commit?.(); } catch (e) { tx.abort(); falha(e); }
  });
}
export async function ler<T>(loja: Loja, chave: string): Promise<T | undefined> {
  const db = await abrir();
  return pedido(db.transaction(loja).objectStore(loja).get(chave)) as Promise<T | undefined>;
}
export async function lerTodos<T>(loja: Loja): Promise<T[]> {
  const db = await abrir();
  return pedido(db.transaction(loja).objectStore(loja).getAll()) as Promise<T[]>;
}
/** Fecha a gravação na hora: vale mesmo se o aplicativo for fechado logo depois do toque. */
export const gravarChave = (chave: string, valor: unknown) => transacao(['chaves'], (l) => { l('chaves').put(valor, chave); }, true);
