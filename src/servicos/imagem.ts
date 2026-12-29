import type { Capa } from '../tipos/modelos';
export const TIPOS_IMAGEM = 'image/jpeg,image/png';
export interface Corte { zoom: number; x: number; y: number } // x,y: centro do corte, 0 a 1

const paraBlob = (c: HTMLCanvasElement, q: number) =>
  new Promise<Blob>((ok, falha) => c.toBlob((b) => (b ? ok(b) : falha(new Error('Não foi possível gerar a imagem.'))), 'image/jpeg', q));

export async function medir(blob: Blob): Promise<{ l: number; a: number }> {
  const url = URL.createObjectURL(blob);
  try { const i = new Image(); i.src = url; await i.decode(); return { l: i.naturalWidth, a: i.naturalHeight }; }
  finally { URL.revokeObjectURL(url); }
}
/** Valida e reduz a foto antes de editar, para não estourar a memória com imagens de 50 MP. */
export async function prepararImagem(arquivo: Blob, maximo = 1400, qualquer = false): Promise<Blob> {
  if (qualquer ? !/^image\//.test(arquivo.type) : !/^image\/(jpe?g|png)$/.test(arquivo.type)) throw new Error('Escolha uma imagem JPG, JPEG ou PNG.');
  let m: { l: number; a: number };
  try { m = await medir(arquivo); } catch { throw new Error('Essa imagem não abriu. O arquivo pode estar corrompido.'); }
  const k = Math.min(1, maximo / Math.max(m.l, m.a));
  const l = Math.max(1, Math.round(m.l * k)), a = Math.max(1, Math.round(m.a * k));
  const bmp = await createImageBitmap(arquivo, { resizeWidth: l, resizeHeight: a, resizeQuality: 'high' });
  const c = document.createElement('canvas'); c.width = l; c.height = a;
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, l, a); g.drawImage(bmp, 0, 0); bmp.close();
  return paraBlob(c, 0.88);
}
export async function cortar(original: Blob, corte: Corte, largura: number, altura: number, q = 0.86): Promise<Blob> {
  const bmp = await createImageBitmap(original);
  const base = Math.min(bmp.width / largura, bmp.height / altura) / corte.zoom;
  const w = largura * base, h = altura * base;
  const x = Math.min(bmp.width - w, Math.max(0, corte.x * bmp.width - w / 2));
  const y = Math.min(bmp.height - h, Math.max(0, corte.y * bmp.height - h / 2));
  const c = document.createElement('canvas'); c.width = largura; c.height = altura;
  const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(bmp, x, y, w, h, 0, 0, largura, altura); bmp.close();
  return paraBlob(c, q);
}
export async function montarCapa(original: Blob, corte: Corte): Promise<Omit<Capa, 'id'>> {
  const cheia = await cortar(original, corte, 720, 1080);
  return { original, cheia, mini: await cortar(cheia, { zoom: 1, x: .5, y: .5 }, 280, 420, .82) };
}
export const paraDataUrl = (b: Blob) => new Promise<string>((ok, falha) => {
  const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => falha(r.error); r.readAsDataURL(b);
});
export function deDataUrl(s: string): Blob {
  const m = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(s);
  if (!m) throw new Error('Imagem inválida no backup.');
  const bin = atob(m[2]); const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Blob([u], { type: m[1] });
}
