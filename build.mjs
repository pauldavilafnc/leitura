// Empacota o aplicativo. Uso: node build.mjs [--servir]
//   dist/     → site pronto para hospedar (PWA, funciona offline)
import { createHash } from 'node:crypto';
import { mkdir, cp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const esbuild = await import(process.env.ESBUILD ?? req.resolve('esbuild')).then((m) => m.default ?? m);
const saida = 'dist';

const ler = (f) => readFile(f, 'utf8'), modulo = async (f, ajuste = (x) => x) => import('data:text/javascript,' + encodeURIComponent((await esbuild.transform(ajuste(await ler(f)), { loader: 'ts', format: 'esm' })).code));
const { CONFIG } = await modulo('src/config.ts'), { LETREIRO } = await modulo('src/temas/letreiro.ts'), { CASTELO } = await modulo('src/temas/castelo.ts');
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
await rm(saida, { recursive: true, force: true }); await mkdir(saida, { recursive: true });

const r = await esbuild.build({
  entryPoints: { app: 'src/main.tsx' }, bundle: true, splitting: true, chunkNames: 'parte-[hash]', minify: true, format: 'esm', target: ['chrome107', 'firefox110', 'safari16'], jsx: 'automatic',
  outdir: saida, entryNames: '[name]-[hash]', assetNames: '[name]', metafile: true, legalComments: 'none',
  loader: { '.webp': 'file', '.woff2': 'file', '.woff': 'file' },
  define: { 'process.env.NODE_ENV': '"production"', __PREVIA__: 'false', __NUVEM__: process.env.NUVEM_TESTE || 'null' /* os testes apontam para um servidor de mentira */ },
  nodePaths: process.env.NODE_PATH?.split(':') ?? [],
});
/**
 * Introdução: faz parte da própria página, então aparece antes de o aplicativo carregar e cobre esse tempo.
 * Toca quando o site é aberto; não toca ao recarregar nem ao trocar de tela. Um toque pula.
 */
const { CORVO } = await modulo('src/temas/sprites.ts', (x) => x.replace(/^import (\w+) from '.*\/([^/]+)';$/gm, "const $1 = './$2';")), cx = (p) => `left:${p.x}%;top:${p.y}%;width:${p.l}%;height:${p.a}%`;
const intro = `<div id="intro" aria-hidden="true"><div class="palco" style="container-type:inline-size"><svg class="longe" viewBox="0 0 400 340"><defs><linearGradient id="ig" x2="0" y2="1"><stop offset=".45" stop-color="#1a0a2c"/><stop offset=".96" stop-color="#1a0a2c" stop-opacity="0"/></linearGradient></defs><path fill="url(#ig)" d="${CASTELO}"/></svg><p class="lema">${esc(CONFIG.slogan)}</p><svg class="nome" viewBox="0 0 ${LETREIRO.largura} ${LETREIRO.altura}" fill="#fff" fill-rule="evenodd">${LETREIRO.letras.map((d) => `<path d="${d}"/>`).join('')}</svg><div class="ave"><img src="./corpo.webp" alt=""><div class="cab"><img src="./cabeca.webp" alt="">${CORVO.pupilas.map((p) => `<img class="pup" src="${p.url}" alt="" style="${cx(p)}">`).join('')}<div class="pal" style="${cx(CORVO.palpebras)}"><img src="${CORVO.palpebras.url}" alt=""></div></div></div><p class="pe">© <span>${CONFIG.anoDeCriacao}</span> ${esc(CONFIG.autor)}. Todos os direitos reservados.</p></div></div>
<script>(function(){var i=document.getElementById('intro'),an=i.querySelector('.pe span'),t0=performance.now(),vista,nav,calma;an.textContent=Math.max(+an.textContent,new Date().getFullYear());try{vista=sessionStorage.getItem('intro');sessionStorage.setItem('intro','1');calma=localStorage.getItem('movimento')==='nao';if(localStorage.getItem('sem-intro')){i.remove();return}}catch(e){}
nav=(performance.getEntriesByType('navigation')[0]||{}).type;calma=calma||matchMedia('(prefers-reduced-motion: reduce)').matches;
if((vista&&nav!=='navigate')||location.hash.length>2){i.remove();return}if(calma)i.classList.add('parada');
var a=i.querySelector('.ave'),fim=0;Promise.all([].map.call(a.querySelectorAll('img'),function(m){return m.decode().catch(function(){})})).then(function(){a.classList.add('ok')});
function sair(){if(fim)return;fim=1;removeEventListener('keydown',sair);i.classList.add('sai');setTimeout(function(){i.remove()},400)}
i.addEventListener('click',sair);addEventListener('keydown',sair);
setTimeout(function v(){var r=document.getElementById('raiz');if((r.firstChild&&!r.querySelector('.carregando')&&!document.getElementById('carga'))||performance.now()-t0>7000)sair();else setTimeout(v,80)},calma?1100:2500)})()</script>`;
/** Tela de carregamento: o pote enche conforme o aplicativo baixa, abre e lê os dados. As cores são as da última visita. */
const onda = 'q12.5 5 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0v90h-200z', corpo = 'M34 34h32v7c0 3 2 4.500 5 6 11 5 17 13 17 25v14c0 9-6 14-15 14H27c-9 0-15-5-15-14V72c0-12 6-20 17-25 3-1.500 5-3 5-6z';
const carga = `<div id="carga" role="status" aria-label="Carregando"><svg viewBox="0 0 100 106" width="132" height="140" aria-hidden="true"><defs><clipPath id="cg"><path d="M37 34h26v8c0 4 3 6 6 7.500 10 5 15 12 15 23v13c0 7-4.500 10.500-12 10.500H28c-7.500 0-12-3.500-12-10.500v-13c0-11 5-18 15-23 3-1.500 6-3.500 6-7.500z"/></clipPath><linearGradient id="ct" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="var(--k1)"/></linearGradient></defs><ellipse cx="50" cy="101" rx="36" ry="4" fill="#000" opacity=".28"/><path d="${corpo}" fill="#fff" fill-opacity=".14"/><g clip-path="url(#cg)"><g class="nv"><path class="o2" d="M-100 3${onda}" fill="#fff" opacity=".35"/><path class="o1" d="M-100 5${onda}" fill="url(#ct)"/></g></g><path d="${corpo}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/><path d="M20 72c0-8 4-13 10-17M19.500 81v4" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none"/><rect x="30" y="25" width="40" height="10" rx="4" fill="#fff"/><path d="M36 25v-7c0-3 2-5 5-5h18c3 0 5 2 5 5v7z" fill="#fff" opacity=".78"/></svg></div>
<script>(function(){var c=document.getElementById('carga'),g=c.querySelector('.nv'),n=0,t,fim;try{var k=(localStorage.getItem('carga')||'').split('|');if(k.length===3)k.forEach(function(v,i){c.style.setProperty('--k'+(i+1),v)});if(localStorage.getItem('movimento')==='nao')c.className='parada'}catch(e){}
window.carga=function(v){if(fim||v<=n)return;n=v;g.style.transform='translateY('+(98-n*62)+'px)';if(v>=1){fim=1;clearInterval(t);setTimeout(function(){c.classList.add('sai');setTimeout(function(){c.remove()},220)},c.className==='parada'?0:220)}};
carga(.06);t=setInterval(function(){if(n<.44)carga(n+(.46-n)*.12)},120)})()</script>`;
const cabeca = `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(CONFIG.nome)}</title>`;
const inicio = `<script>try{var f=localStorage.getItem('fundo');if(f)document.documentElement.style.background=f}catch(e){}</script>`;

{
  await cp('public/icones', 'dist', { recursive: true }); await cp('public/sons', 'dist/sons', { recursive: true }); await cp('public/apps', 'dist/apps', { recursive: true });
  const nomes = Object.keys(r.metafile.outputs).map((p) => path.relative('dist', p)), js = nomes.find((n) => /^app-.*\.js$/.test(n)), css = nomes.find((n) => /^app-.*\.css$/.test(n)), fontes = ['manrope.woff'];
  // PDF.js: motor, decodificadores de imagem e fontes padrão, tudo servido pelo próprio aplicativo
  const pdf = path.dirname(req.resolve('pdfjs-dist/package.json'));
  await cp(`${pdf}/legacy/build/pdf.worker.min.mjs`, 'dist/pdf.worker.js'); await mkdir('dist/pdf');
  for (const f of await readdir(`${pdf}/standard_fonts`)) await cp(`${pdf}/standard_fonts/${f}`, `dist/pdf/${f}`);
  for (const f of ['jbig2.wasm', 'openjpeg.wasm', 'qcms_bg.wasm', 'LICENSE_JBIG2', 'LICENSE_OPENJPEG', 'LICENSE_QCMS']) await cp(`${pdf}/wasm/${f}`, `dist/pdf/${f}`);
  await cp(`${pdf}/cmaps`, 'dist/pdf/cmaps', { recursive: true });
  await writeFile('dist/index.html', `<!DOCTYPE html>
<html lang="pt-BR"><head>${cabeca}
<meta name="description" content="${esc(CONFIG.descricao)}"><meta name="theme-color" content="#1e1c2f">
<link rel="manifest" href="./manifest.webmanifest"><link rel="icon" href="./icone-192.png"><link rel="apple-touch-icon" href="./icone-192.png">
${fontes.map((f) => `<link rel="preload" href="./${f}" as="font" type="font/woff" crossorigin>`).join('')}${inicio}<style>${(await esbuild.transform(await ler('src/intro.css'), { loader: 'css', minify: true })).code}</style>
<link rel="stylesheet" href="./${css}"></head><body><div id="raiz"></div>${carga}${intro}<noscript>Este aplicativo precisa do JavaScript ligado.</noscript><script type="module" src="./${js}"></script></body></html>`);
  const ic = (t, purpose) => ({ src: `./icone-${purpose === 'maskable' ? 'mascara-' : ''}${t}.png`, sizes: `${t}x${t}`, type: 'image/png', purpose });
  await writeFile('dist/manifest.webmanifest', JSON.stringify({
    id: './', name: CONFIG.nome, short_name: CONFIG.nome, description: CONFIG.descricao, lang: 'pt-BR', start_url: './', scope: './', display: 'standalone', orientation: 'any',
    background_color: '#1e1c2f', theme_color: '#1e1c2f', categories: ['books'], icons: [ic(192, 'any'), ic(512, 'any'), ic(192, 'maskable'), ic(512, 'maskable')],
    shortcuts: [['Continuar lendo', 'continuar'], ['Escanear livro', 'explorar/escanear'], ['Explorar', 'explorar'], ['Nova nota', 'nova-nota']].map(([name, r]) => ({ name, url: `./#/${r}`, icons: [{ src: './icone-192.png', sizes: '192x192' }] })),
  }));
  const lista = (await readdir('dist', { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => './' + path.relative('dist', path.join(f.parentPath, f.name)).replaceAll('\\', '/')).filter((f) => !/cmaps|LICENSE|sons\//.test(f)); // os mapas asiáticos (cmaps) só baixam se um PDF precisar
  const h = createHash('sha256'); for (const f of lista.sort()) h.update(f).update(await readFile('dist/' + f));
  await writeFile('dist/sw.js', (await readFile('src/sw.js', 'utf8')).replace('__VERSAO__', h.digest('hex').slice(0, 12)).replace('__ARQUIVOS__', JSON.stringify(['./', ...lista])));
  console.log('dist/ pronto:', [js, css].map((n) => `${n} ${(r.metafile.outputs['dist/' + n].bytes / 1024).toFixed(0)} KB`).join(', '));
}
if (process.argv.includes('--servir')) {
  const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', woff: 'font/woff', webm: 'audio/webm', wasm: 'application/wasm', webmanifest: 'application/manifest+json' };
  const raiz = path.resolve(saida), porta = Number(process.env.PORT ?? 5173);
  http.createServer(async (q, s) => {
    try { const p = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(raiz)) throw 0; const f = p.endsWith('/') || p === raiz ? path.join(p, 'index.html') : p; const d = await readFile(f); s.writeHead(200, { 'content-type': T[f.split('.').pop()] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(d); }
    catch { s.writeHead(404).end(); }
  }).listen(porta, () => console.log(`http://localhost:${porta}`));
}
