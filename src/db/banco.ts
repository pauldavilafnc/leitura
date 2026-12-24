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
];
export type Loja = 'chaves' | 'livros' | 'capas' | 'sessoes';
export const LOJAS: Loja[] = ['chaves', 'livros', 'capas', 'sessoes'];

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

/** Executa tudo em uma única transação: ou grava tudo, ou não grava nada. */
export async function transacao(lojas: Loja[], escrever: (loja: (l: Loja) => IDBObjectStore) => void): Promise<void> {
  const db = await abrir();
  return new Promise((ok, falha) => {
    const tx = db.transaction(lojas, 'readwrite');
    tx.oncomplete = () => ok();
    tx.onerror = () => falha(tx.error);
    tx.onabort = () => falha(tx.error ?? new Error('Gravação cancelada.'));
    try { escrever((l) => tx.objectStore(l)); } catch (e) { tx.abort(); falha(e); }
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
export const gravarChave = (chave: string, valor: unknown) => transacao(['chaves'], (l) => { l('chaves').put(valor, chave); });
