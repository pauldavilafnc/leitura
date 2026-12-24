// Empacota o aplicativo. Uso: node build.mjs [--servir] [--unico]
//   dist/     → site pronto para hospedar (PWA, funciona offline)
//   --unico   → previa/index.html, tudo em um arquivo só, para prévia
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const esbuild = await import(process.env.ESBUILD ?? req.resolve('esbuild')).then((m) => m.default ?? m);
const unico = process.argv.includes('--unico'), saida = unico ? 'previa' : 'dist';

const { CONFIG } = await esbuild.transform(await readFile('src/config.ts', 'utf8'), { loader: 'ts', format: 'esm' }).then((r) => import('data:text/javascript,' + encodeURIComponent(r.code)));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
await rm(saida, { recursive: true, force: true }); await mkdir(saida, { recursive: true });

const r = await esbuild.build({
  entryPoints: ['src/main.tsx'], bundle: true, minify: true, format: 'esm', target: ['chrome107', 'firefox110', 'safari16'], jsx: 'automatic',
  outdir: saida, entryNames: 'app', assetNames: '[name]', metafile: true, write: !unico, legalComments: 'none',
  loader: { '.webp': unico ? 'dataurl' : 'file', '.woff2': unico ? 'dataurl' : 'file' },
  define: { 'process.env.NODE_ENV': '"production"', __PREVIA__: String(unico) },
  nodePaths: process.env.NODE_PATH?.split(':') ?? [],
});
const cabeca = `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(CONFIG.nome)}</title>`;
const inicio = `<script>try{var f=localStorage.getItem('fundo');if(f)document.documentElement.style.background=f}catch(e){}</script>`;

if (unico) {
  const js = r.outputFiles.find((f) => f.path.endsWith('.js')).text.replace(/<\/script/g, '<\\/script'), css = r.outputFiles.find((f) => f.path.endsWith('.css')).text;
  await writeFile('previa/index.html', `<!DOCTYPE html><html lang="pt-BR"><head>${cabeca}<meta name="claude:search" content="${esc(CONFIG.nome)}: aplicativo de leitura em português, com biblioteca de livros, capas, progresso por página, meta diária, sequência de dias, temas em nove cores e um corvo 3D como mascote. Tracker de leitura pessoal com visual de vidro.">${inicio}<style>${css}</style></head><body><div id="raiz"></div><script type="module">${js}</script></body></html>`);
} else {
  await cp('public/icones', 'dist', { recursive: true });
  const nomes = Object.keys(r.metafile.outputs).map((p) => path.relative('dist', p)), js = nomes.find((n) => /^app\.js$/.test(n)), css = nomes.find((n) => /^app\.css$/.test(n)), fontes = nomes.filter((n) => n.endsWith('.woff2'));
  await writeFile('dist/index.html', `<!DOCTYPE html>
<html lang="pt-BR"><head>${cabeca}
<meta name="description" content="${esc(CONFIG.descricao)}"><meta name="theme-color" content="#ece9f5">
<link rel="manifest" href="./manifest.webmanifest"><link rel="icon" href="./icone-192.png"><link rel="apple-touch-icon" href="./icone-192.png">
${fontes.map((f) => `<link rel="preload" href="./${f}" as="font" type="font/woff2" crossorigin>`).join('')}${inicio}
<link rel="stylesheet" href="./${css}"></head><body><div id="raiz"></div><noscript>Este aplicativo precisa do JavaScript ligado.</noscript><script type="module" src="./${js}"></script></body></html>`);
  const ic = (t, purpose) => ({ src: `./icone-${purpose === 'maskable' ? 'mascara-' : ''}${t}.png`, sizes: `${t}x${t}`, type: 'image/png', purpose });
  await writeFile('dist/manifest.webmanifest', JSON.stringify({
    id: './', name: CONFIG.nome, short_name: CONFIG.nome, description: CONFIG.descricao, lang: 'pt-BR', start_url: './', scope: './', display: 'standalone', orientation: 'any',
    background_color: '#1b1430', theme_color: '#1b1430', categories: ['books'], icons: [ic(192, 'any'), ic(512, 'any'), ic(192, 'maskable'), ic(512, 'maskable')],
    shortcuts: [{ name: 'Adicionar livro', url: './#/adicionar' }, { name: 'Biblioteca', url: './#/biblioteca' }],
  }));
  const lista = (await readdir('dist', { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => './' + path.relative('dist', path.join(f.parentPath, f.name)).replaceAll('\\', '/'));
  const h = createHash('sha256'); for (const f of lista.sort()) h.update(f).update(await readFile('dist/' + f));
  await writeFile('dist/sw.js', (await readFile('src/sw.js', 'utf8')).replace('__VERSAO__', h.digest('hex').slice(0, 12)).replace('__ARQUIVOS__', JSON.stringify(['./', ...lista])));
  console.log('dist/ pronto:', [js, css].map((n) => `${n} ${(r.metafile.outputs['dist/' + n].bytes / 1024).toFixed(0)} KB`).join(', '));
}
if (process.argv.includes('--servir')) {
  const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
  const raiz = path.resolve(saida), porta = Number(process.env.PORT ?? 5173);
  http.createServer(async (q, s) => {
    try { const p = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(raiz)) throw 0; const f = p.endsWith('/') || p === raiz ? path.join(p, 'index.html') : p; const d = await readFile(f); s.writeHead(200, { 'content-type': T[f.split('.').pop()] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(d); }
    catch { s.writeHead(404).end(); }
  }).listen(porta, () => console.log(`http://localhost:${porta}`));
}
