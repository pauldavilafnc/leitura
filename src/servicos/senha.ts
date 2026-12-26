import type { Seguranca } from '../tipos/modelos';
import { CONFIG } from '../config';
import { paraDataUrl } from './imagem';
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
/** O PIN é curto, então quem protege é a espera depois de vários erros (Trava.tsx); aqui ele só não fica legível. */
export async function criarPin(pin: string): Promise<NonNullable<Seguranca['pin']>> { const sal = novoSal(); return { sal, hash: await derivar(pin, sal, VOLTAS), voltas: VOLTAS, digitos: pin.length === 6 ? 6 : 4 }; }
export const conferirPin = async (s: Seguranca, pin: string) => !!s.pin && iguais(await derivar(pin, s.pin.sal, s.pin.voltas), s.pin.hash);

/* ---------- backup com senha: AES-GCM, com a chave tirada da senha ---------- */
const CIFRADO = `${CONFIG.idInterno}/cifrado`;
const chaveDe = async (senha: string, sal: string, voltas: number) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: deB64(sal), iterations: voltas }, await crypto.subtle.importKey('raw', new TextEncoder().encode(senha.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
export async function cifrar(dados: Blob, senha: string): Promise<Blob> {
  const sal = novoSal(), iv = crypto.getRandomValues(new Uint8Array(12)), c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await chaveDe(senha, sal, VOLTAS), await dados.arrayBuffer());
  return new Blob([JSON.stringify({ formato: CIFRADO, versao: 1, voltas: VOLTAS, sal, iv: b64(iv), dados: (await paraDataUrl(new Blob([c]))).split(',')[1] })], { type: 'application/json' });
}
export class PedeSenha extends Error {}
/** Devolve o texto do backup, aberto. Sem senha, avisa que ela é necessária. */
export async function decifrar(d: Record<string, unknown>, senha?: string): Promise<string> {
  if (!senha) throw new PedeSenha('Esse backup tem senha.');
  const { voltas, sal, iv, dados } = d; if (typeof sal !== 'string' || typeof iv !== 'string' || typeof dados !== 'string' || typeof voltas !== 'number' || voltas > 5e6) throw new Error('O backup protegido está corrompido.');
  try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(iv) }, await chaveDe(senha, sal, voltas), deB64(dados))); }
  catch { throw new PedeSenha('Senha incorreta.'); }
}
export const ehCifrado = (d: Record<string, unknown>) => d.formato === CIFRADO;

const iguais = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length); return d === 0; };
export const conferirSenha = async (s: Seguranca, senha: string) => iguais(await derivar(senha, s.sal, s.voltas), s.hash);
export const conferirCodigo = async (s: Seguranca, codigo: string) => iguais(await derivar(limpar(codigo), s.salCodigo, s.voltas), s.hashCodigo);
