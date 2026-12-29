import { juntarLinhas } from '../../servicos/recortar';
import type { Andamento, Indice, ItemSumario, LivroAberto, Metadados } from '../tipos';
/** O PDF.js é pesado, então só é carregado quando um PDF é aberto. Tudo vem do próprio aplicativo, sem internet. */
type PdfJs = typeof import('pdfjs-dist');
type Doc = import('pdfjs-dist').PDFDocumentProxy;
type Pagina = import('pdfjs-dist').PDFPageProxy;
let lib: Promise<PdfJs> | null = null;
const carregar = () => (lib ??= import('pdfjs-dist/legacy/build/pdf.min.mjs').then((m) => { const p = m as unknown as PdfJs; p.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.js', document.baseURI).href; return p; }).catch((e) => { lib = null; throw e; }));
async function abrir(blob: Blob): Promise<Doc> {
  const p = await carregar(), raiz = new URL('./pdf/', document.baseURI).href;
  try { return await p.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), standardFontDataUrl: raiz, wasmUrl: raiz, cMapUrl: raiz + 'cmaps/', cMapPacked: true, isEvalSupported: false } as never).promise; }
  catch (e) {
    const n = (e as Error).name; console.warn(e);
    throw new Error(n === 'PasswordException' ? 'Esse PDF pede senha. Salve uma cópia sem senha e importe de novo.' : 'Esse PDF está corrompido ou não pôde ser aberto.');
  }
}
export async function indexarPdf(blob: Blob, andamento?: Andamento): Promise<{ indice: Indice; dados: Metadados }> {
  const d = await abrir(blob);
  try {
    andamento?.(0, 1);
    const total = d.numPages, sumario: ItemSumario[] = [];
    const andar = async (itens: Awaited<ReturnType<Doc['getOutline']>>, nivel: number) => {
      for (const i of itens ?? []) {
        if (sumario.length > 1500) return;
        try { const dest = typeof i.dest === 'string' ? await d.getDestination(i.dest) : i.dest, ref = dest?.[0]; const s = typeof ref === 'number' ? ref : ref ? await d.getPageIndex(ref) : -1; if (s >= 0 && s < total) sumario.push({ t: i.title.trim() || `Página ${s + 1}`, nivel: Math.min(3, nivel), s, c: 0 }); } catch { /* destino quebrado: ignora só este item */ }
        await andar(i.items, nivel + 1);
      }
    };
    try { await andar(await d.getOutline(), 0); } catch { /* sem sumário */ }
    const info = ((await d.getMetadata().catch(() => null))?.info ?? {}) as Record<string, unknown>, txt = (k: string) => (typeof info[k] === 'string' ? (info[k] as string).trim() : '');
    let capa: Blob | null = null;
    try { const pg = await d.getPage(1), v = pg.getViewport({ scale: 1 }), c = document.createElement('canvas'), vv = pg.getViewport({ scale: 900 / v.width }); c.width = 900; c.height = Math.min(2000, Math.round(vv.height)); await pg.render({ canvas: c, viewport: vv }).promise; capa = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', .85)); c.width = 0; } catch { capa = null; }
    const ano = /^D:(\d{4})/.exec(txt('CreationDate'));
    const titulo = /^(untitled|sem título|microsoft word)|\.(docx?|indd|pdf)$/i.test(txt('Title')) ? '' : txt('Title');
    return { indice: { secoes: [], sumario, total }, dados: { titulo, autor: txt('Author'), descricao: txt('Subject'), editora: '', genero: '', ano: ano ? Number(ano[1]) : null, capa } };
  } finally { void d.loadingTask.destroy(); }
}
/** Limite de pontos por página desenhada, para caber na memória de celulares simples. */
const MAX_PONTOS = 3_600_000;
export async function abrirPdf(blob: Blob, indice: Indice): Promise<LivroAberto> {
  const p = await carregar(), d = await abrir(blob);
  type Obra = { cancelar(): void }; const obras = new WeakMap<HTMLElement, Obra>(); let fechado = false;
  const paginas = new Map<number, Promise<Pagina>>();
  const pagina = (s: number) => { let x = paginas.get(s); if (!x) { x = d.getPage(s + 1); paginas.set(s, x); if (paginas.size > 8) { const [k, v] = paginas.entries().next().value!; paginas.delete(k); void v.then((q) => q.cleanup()).catch(() => 0); } } return x; };
  const limpar = (el: HTMLElement) => { obras.get(el)?.cancelar(); obras.delete(el); el.querySelectorAll('canvas').forEach((c) => { c.width = c.height = 0; }); el.replaceChildren(); };
  return {
    formato: 'pdf', indice,
    async pintar(el, s, m) {
      limpar(el); el.className = 'conteudo pdf';
      const pg = await pagina(s), v1 = pg.getViewport({ scale: 1 });
      // a = 0 na rolagem: ajusta só pela largura
      const esc = Math.min(m.l / v1.width, m.a ? m.a / v1.height : Infinity) * m.zoom, v = pg.getViewport({ scale: esc });
      const folha = document.createElement('div'); folha.className = 'pdf-folha'; folha.style.width = `${v.width}px`; folha.style.height = `${v.height}px`;
      const c = document.createElement('canvas'), dens = Math.min(devicePixelRatio || 1, 2.5, Math.sqrt(MAX_PONTOS / (v.width * v.height)));
      c.width = Math.floor(v.width * dens); c.height = Math.floor(v.height * dens); const letras = document.createElement('div'); letras.className = 'textLayer'; letras.style.setProperty('--total-scale-factor', String(esc)); letras.style.setProperty('--scale-factor', String(esc));
      folha.append(c, letras); el.replaceChildren(folha);
      let morto = false; const t = pg.render({ canvas: c, viewport: v, transform: [dens, 0, 0, dens, 0, 0] });
      obras.set(el, { cancelar() { morto = true; t.cancel(); } });
      const desenho = t.promise.then(async () => { if (morto || fechado) return; folha.classList.add('pronta'); const tl = new p.TextLayer({ textContentSource: await pg.getTextContent(), container: letras, viewport: v }); if (!morto) await tl.render(); el.dispatchEvent(new Event('letras')); }).catch((e) => { if ((e as Error).name !== 'RenderingCancelledException' && !morto) { console.warn(e); folha.classList.add('falhou'); } });
      // já dá para medir; o desenho termina em seguida
      if (m.a) await Promise.race([desenho, new Promise((r) => setTimeout(r, 350))]);
    },
    limpar,
    async corrido(s) { return juntarLinhas(await (this as unknown as LivroAberto).texto(s)); },
    async texto(s) { const t = await (await pagina(s)).getTextContent(); return t.items.map((i) => ('str' in i ? i.str + (i.hasEOL ? '\n' : '') : '')).join(''); },
    ancora: async () => null,
    fechar() { fechado = true; paginas.clear(); void d.loadingTask.destroy(); },
  };
}
