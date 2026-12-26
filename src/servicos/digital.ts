import { android, resposta } from './nativo';
/** Impressão digital: no aplicativo, a janela do Android; no navegador, a chave de acesso do próprio aparelho. Nada sai daqui. */
const sorte = () => crypto.getRandomValues(new Uint8Array(32)), paraTexto = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))), deTexto = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export async function temDigital(): Promise<boolean> {
  if (android) return !!android.digitalDisponivel?.();
  try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; }
}
async function noAndroid() { const r = resposta('digital'); android!.pedirDigital(); return (await r) === 'ok'; }
/** Devolve o que guardar em `seguranca.digital`, ou null se a pessoa desistiu. */
export async function ligarDigital(nome: string): Promise<string | null> {
  if (android) return (await noAndroid()) ? 'android' : null;
  try {
    const c = await navigator.credentials.create({ publicKey: { challenge: sorte(), rp: { name: 'Ravenhall' }, user: { id: sorte(), name: nome, displayName: nome }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60_000 } }) as PublicKeyCredential | null;
    return c && paraTexto(c.rawId);
  } catch { return null; }
}
export async function pedirDigital(guardada: string): Promise<boolean> {
  if (android) return guardada === 'android' && noAndroid();
  if (guardada === 'android') return false;
  try { return !!(await navigator.credentials.get({ publicKey: { challenge: sorte(), allowCredentials: [{ type: 'public-key', id: deTexto(guardada), transports: ['internal'] }], userVerification: 'required', timeout: 60_000 } })); } catch { return false; }
}
