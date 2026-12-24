import type { Seguranca } from '../tipos/modelos';
/** A senha nunca é guardada: só o resultado de PBKDF2-SHA256 com sal aleatório. */
const VOLTAS = 210_000;
export const senhaDisponivel = () => typeof crypto !== 'undefined' && !!crypto.subtle;
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const deB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derivar(texto: string, sal: string, voltas: number): Promise<string> {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(texto.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: deB64(sal), iterations: voltas }, chave, 256);
  return b64(new Uint8Array(bits));
}
const novoSal = () => b64(crypto.getRandomValues(new Uint8Array(16)));
const limpar = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Código sem letras que se confundem (0/O, 1/I/L), mostrado uma única vez. */
function novoCodigo(): string {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  while (s.length < 12) { const [n] = crypto.getRandomValues(new Uint8Array(1)); if (n < 248) s += abc[n % 31]; }
  return s.match(/.{4}/g)!.join('-');
}
export async function criarSenha(senha: string): Promise<{ seguranca: Seguranca; codigo: string }> {
  const sal = novoSal(), salCodigo = novoSal(), codigo = novoCodigo();
  const [hash, hashCodigo] = await Promise.all([derivar(senha, sal, VOLTAS), derivar(limpar(codigo), salCodigo, VOLTAS)]);
  return { codigo, seguranca: { sal, hash, voltas: VOLTAS, salCodigo, hashCodigo } };
}
const iguais = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length); return d === 0; };
export const conferirSenha = async (s: Seguranca, senha: string) => iguais(await derivar(senha, s.sal, s.voltas), s.hash);
export const conferirCodigo = async (s: Seguranca, codigo: string) => iguais(await derivar(limpar(codigo), s.salCodigo, s.voltas), s.hashCodigo);
