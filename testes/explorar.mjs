// Explorar, página do livro e câmera, com respostas simuladas das bases. Uso: npm run build && node testes/explorar.mjs
import assert from 'node:assert/strict';
import { primeiroAcesso, semIntro } from './apoio.mjs';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url)('playwright');
const PORTA = 5191, U = `http://localhost:${PORTA}/`, tmp = mkdtempSync(path.join(os.tmpdir(), 'explorar-'));
const srv = spawn('node', ['build.mjs', '--servir'], { env: { ...process.env, PORT: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('localhost') && r()));
/* câmera falsa: um vídeo parado com o código de barras 9788535914849 */
const COD = '9788535914849', LL = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const inv = (x) => [...x].map((c) => (c === '1' ? '0' : '1')).join(''), bar = '101' + [...COD.slice(1, 7)].map((d, i) => (PAR[COD[0]][i] === 'L' ? LL[d] : [...inv(LL[d])].reverse().join(''))).join('') + '01010' + [...COD.slice(7)].map((d) => inv(LL[d])).join('') + '101';
{ const l = 640, a = 480, q = Buffer.alloc(l * a * 1.5, 128); for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) { const u = Math.floor((x - 130) / 4); q[y * l + x] = y > 140 && y < 340 && x > 90 && x < 550 ? (bar[u] === '1' ? 35 : 220) : 95; } const f = Buffer.concat([Buffer.from('FRAME\n'), q]); writeFileSync(path.join(tmp, 'c.y4m'), Buffer.concat([Buffer.from(`YUV4MPEG2 W${l} H${a} F10:1 Ip A1:1 C420mpeg2\n`), f, f, f, f, f])); }
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${tmp}/c.y4m`] }), semCam = await chromium.launch(), erros = []; let n = 0, falhas = 0;
const t = async (nome, f) => { try { await f(); n++; console.log('ok', nome); } catch (e) { falhas++; console.log('FALHOU', nome, '\n   ', String(e.message).split('\n').slice(0, 6).join('\n    ')); } };
const bt = (p, name, exact = true) => p.getByRole('button', { name, exact }), ir = (p, r) => p.evaluate((x) => { location.hash = x; }, r).then(() => p.waitForTimeout(200));
const pedidos = []; let fora = false, capaFora = false;
const CORS = { 'access-control-allow-origin': '*' }, j = (o, status = 200) => ({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(o) });
const doc = (k, title, autor, c, ed) => ({ key: `/works/${k}`, title, author_name: [autor], cover_i: c, first_publish_year: 1949, editions: { docs: ed ? [ed] : [] } });
let figura;
const simular = async (c) => {
  await c.route(/openlibrary\.org|brasilapi/, async (r) => {
    const u = new URL(r.request().url()); pedidos.push(u.href); if (fora) return r.abort();
    if (u.host.startsWith('covers')) return capaFora ? r.fulfill({ status: 404, headers: CORS }) : r.fulfill({ headers: CORS, contentType: 'image/jpeg', body: figura });
    if (u.host.startsWith('brasil')) return r.fulfill(u.pathname.endsWith(COD) ? j({ isbn: COD, title: 'Livro da Câmera', authors: ['SILVA, ANA'], publisher: 'Editora Teste', synopsis: 'Uma sinopse em português do livro que foi lido pela câmera.', year: 2020, page_count: 264 }) : j({ message: 'nada' }, 404));
    if (u.pathname === '/search.json') { const q = u.searchParams.get('q');
      if (/^isbn:/.test(q)) return r.fulfill(j({ docs: [] })); if (/zzzz/.test(q)) return r.fulfill(j({ docs: [] }));
      if (/orwell|key:\/works\/OL1W/i.test(q)) return r.fulfill(j({ docs: [doc('OL1W', 'Nineteen Eighty-Four', 'George Orwell', 11, { key: '/books/OL1M', title: '1984', cover_i: 12, language: ['por'] }), doc('OL2W', 'Animal Farm', 'George Orwell', 0)] }));
      if (/stoker/i.test(q)) return r.fulfill(j({ docs: [doc('OL9W', 'Outro', 'Fulano', 5), doc('OL3W', 'Dracula', 'Bram Stoker', 33)] })); return r.fulfill(j({ docs: [] })); }
    if (u.pathname === '/works/OL1W.json') return r.fulfill(j({ description: { value: 'The story of a man and his struggle with the state that watches from everywhere. '.repeat(9) + '\n----------\n([source][1])' } }));
    if (u.pathname === '/books/OL1M.json') return r.fulfill(j({ key: '/books/OL1M', title: '1984', publishers: ['Editora Um'], publish_date: '2009', number_of_pages: 416, isbn_13: ['9780306406157'], languages: [{ key: '/languages/por' }], covers: [12] }));
    if (u.pathname.endsWith('/editions.json')) return r.fulfill(j({ entries: [{ key: '/books/OL1M', title: '1984', publishers: ['Editora Um'], publish_date: '2009', number_of_pages: 416, languages: [{ key: '/languages/por' }], covers: [12] }, { key: '/books/OL5M', title: 'Mil novecentos e oitenta e quatro', publishers: ['Editora Dois'], publish_date: 'Jan 2021', number_of_pages: 336, languages: [{ key: '/languages/por' }], covers: [-1] }, { key: '/books/OL6M', title: '1984 EN', publishers: ['Penguin'], languages: [{ key: '/languages/eng' }] }] }));
    return r.fulfill(j({}, 404));
  });
};
const nova = async (nav = semCam, o = {}) => { const c = await semIntro(await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', ...o })); await simular(c); const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', (e) => erros.push(e.message)); await p.goto(U); await primeiroAcesso(p); return p; };
{ const p = await semCam.newPage(); figura = Buffer.from((await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 600; const g = c.getContext('2d'); const d = g.createLinearGradient(0, 0, 400, 600); d.addColorStop(0, '#7a2b3a'); d.addColorStop(1, '#1c2440'); g.fillStyle = d; g.fillRect(0, 0, 400, 600); g.fillStyle = '#e8dcc0'; g.fillRect(60, 90, 280, 8); g.fillRect(60, 480, 280, 8); return c.toDataURL('image/jpeg', .9); })).split(',')[1], 'base64'); await p.close(); }
const foto = (p, nome) => process.env.FOTO && p.screenshot({ path: `${process.env.FOTO}/${nome}.png` });
const banco = (p) => p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('app-leitura'); r.onsuccess = () => { const q = r.result.transaction('livros').objectStore('livros').getAll(); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; }));
const p = await nova();

await t('Explorar abre pela barra com as vitrines, e as capas só são pedidas quando aparecem', async () => {
  await p.getByRole('navigation').getByRole('button', { name: 'Explorar' }).click(); await p.getByRole('heading', { name: 'Noites góticas' }).waitFor(); await bt(p, 'Drácula, Bram Stoker').locator('img:not([data-indo])').waitFor(); await p.waitForTimeout(2500);
  const b = pedidos.filter((x) => x.includes('search.json')).length; assert(b > 0 && b < 24, `${b} pedidos`); await foto(p, 'explorar');
});
await t('capa descoberta fica guardada e não é pedida de novo', async () => { pedidos.length = 0; await p.reload(); await bt(p, 'Drácula, Bram Stoker').locator('img:not([data-indo])').waitFor(); assert(!pedidos.some((x) => /Stoker/.test(x))); });
await t('clima mostra só os livros dele e volta com a página', async () => { await bt(p, 'Rir').click(); await bt(p, 'Macunaíma, Mário de Andrade').waitFor(); assert.equal(await bt(p, 'Drácula, Bram Stoker').count(), 0); await foto(p, 'clima'); await bt(p, 'Macunaíma, Mário de Andrade').click(); await p.getByRole('heading', { name: 'Macunaíma' }).waitFor(); await p.goBack(); await bt(p, 'Macunaíma, Mário de Andrade').waitFor(); await bt(p, 'Tudo').click(); });
await t('busca por autor, abre o livro, sinopse e ficha', async () => {
  await p.getByRole('searchbox', { name: 'Buscar livros' }).fill('orwell'); await p.getByRole('list', { name: 'Livros encontrados' }).waitFor(); await foto(p, 'busca'); await p.getByRole('button', { name: /^1984/ }).click();
  await p.getByRole('heading', { name: '1984', level: 1 }).waitFor(); await p.getByText('Editora Um').waitFor(); await p.getByText('416').waitFor(); await foto(p, 'livro');
});
await t('capa do catálogo abre o livro na sinopse e já começa a acompanhar', async () => { const q = await nova();
  await ir(q, '#/explorar/isbn-' + COD); await q.getByRole('heading', { name: 'Livro da Câmera' }).waitFor(); await q.locator('.capa-viva').tap(); await q.locator('.livrao.pronto .lv-texto').getByText(/lido pela câmera/).waitFor(); await foto(q, 'abertocat'); await bt(q, 'Começar a acompanhar').click(); await q.locator('.livrao').waitFor({ state: 'detached' }); await bt(q, 'Lendo, abrir na biblioteca').waitFor(); const l = (await banco(q)).find((x) => x.titulo === 'Livro da Câmera'); assert.equal(l.status, 'lendo'); assert.ok(l.inicio);
  await ir(q, '#/explorar/OL1W'); await q.getByText('416').waitFor(); await q.locator('.capa-viva').tap(); await q.locator('.livrao.pronto').waitFor(); await q.waitForTimeout(1800); for (let i = 0; i < 9 && await q.locator('.lv-mais').isVisible(); i++) { await q.locator('.lv-mais').click(); await q.waitForTimeout(1150); } await q.getByText('Sinopse disponível só em outro idioma.').last().waitFor(); await bt(q, 'Guardar para ler depois').waitFor(); await bt(q, 'Fechar o livro').click(); await q.locator('.livrao').waitFor({ state: 'detached' });
 await q.context().close();
});
await t('na animação, a capa do catálogo cobre a página inteira; capas ficam guardadas e abrem sem internet', async () => {
  const q = await nova(); await ir(q, '#/explorar'); await bt(q, 'Drácula, Bram Stoker').locator('img:not([data-indo])').waitFor(); await q.waitForFunction(() => caches.open('capas-catalogo').then((c) => c.keys()).then((k) => k.length > 0));
  await ir(q, '#/explorar/OL1W'); await q.getByText('416').waitFor(); await q.locator('.capa-viva img:not([data-indo])').first().waitFor(); await q.locator('.capa-viva').tap(); await q.locator('.livrao').waitFor();
  const m = await q.evaluate(() => { const n = (s) => { const e = document.querySelector(s); return [e.offsetWidth, e.offsetHeight]; }; return [n('.lv-capa'), n('.lv-frente .capa-web'), n('.lv-frente .capa'), n('.lv-frente img:last-of-type'), !!document.querySelector('.lv-frente img:not([data-indo])')]; }); assert.deepEqual(m[1], m[0]); assert.deepEqual(m[2], m[0]); assert.deepEqual(m[3], m[0]); assert.equal(m[4], true, 'a capa de verdade aparece desde o primeiro quadro'); await q.goBack(); await q.locator('.livrao').waitFor({ state: 'detached' });
  capaFora = true; pedidos.length = 0; await ir(q, '#/explorar'); await q.reload(); await bt(q, 'Drácula, Bram Stoker').locator('img[src^="blob:"]:not([data-indo])').waitFor(); capaFora = false; await q.context().close();
});
await t('outra edição troca editora e páginas', async () => { await bt(p, 'Escolher outra edição').click(); await p.getByRole('button', { name: /Editora Dois/ }).waitFor(); assert.equal(await p.getByRole('button', { name: /Penguin/ }).count(), 0); await foto(p, 'edicoes'); await p.getByRole('button', { name: /Editora Dois/ }).click(); await p.getByText('336').waitFor(); assert(await p.getByRole('heading', { name: 'Mil novecentos e oitenta e quatro' }).count()); });
await t('entra na biblioteca com o status escolhido, capa e ficha, e não repete', async () => {
  await bt(p, 'Adicionar à biblioteca').click(); await foto(p, 'status'); await bt(p, 'Concluído').click(); await bt(p, 'Concluído, abrir na biblioteca').waitFor();
  const l = (await banco(p)).find((x) => x.obra === 'OL1W'); assert.equal(l.status, 'concluido'); assert.equal(l.paginaAtual, 336); assert.equal(l.editora, 'Editora Dois'); assert(l.capa > 0 && l.fim && l.obra === 'OL1W');
  await p.goBack(); await p.getByRole('list', { name: 'Livros encontrados' }).waitFor(); assert.equal(await p.getByRole('searchbox').inputValue(), 'orwell'); await p.getByRole('button', { name: /^1984/ }).click(); await bt(p, 'Concluído, abrir na biblioteca').click(); await p.locator('.detalhe-topo .capa img').waitFor();
});
await t('sem internet: vitrines continuam, busca avisa e o livro salvo abre', async () => {
  fora = true; await ir(p, '#/explorar'); await p.getByRole('searchbox').fill('machado'); await p.getByText('Não deu para buscar').waitFor(); await foto(p, 'seminternet'); fora = false; await bt(p, 'Tentar de novo').click(); await p.getByText('Nada encontrado').waitFor();
  await bt(p, 'Limpar busca').click(); await p.getByRole('heading', { name: 'Noites góticas' }).waitFor();
});
await t('sem capa na base, o livro entra com a ilustrada', async () => { capaFora = true; await ir(p, '#/explorar/s-frankenstein'); await bt(p, 'Adicionar à biblioteca').click(); await bt(p, 'Quero ler').click(); await bt(p, 'Quero ler, abrir na biblioteca').click(); await p.locator('.detalhe-topo .capa-gerada').waitFor(); capaFora = false; });
await t('ISBN digitado na busca abre a ficha; ISBN desconhecido oferece o cadastro', async () => {
  await ir(p, '#/explorar'); await p.getByRole('searchbox').fill('978-85-359-1484-9'); await p.getByText('Ver o livro deste ISBN').click(); await p.getByRole('heading', { name: 'Livro da Câmera' }).waitFor(); await p.getByRole('paragraph').filter({ hasText: 'Ana Silva' }).waitFor();
  await ir(p, '#/explorar/isbn-9780306406157'); await p.getByText('Livro não encontrado').waitFor(); await bt(p, 'Cadastrar por conta própria').click(); await p.getByRole('heading', { name: 'Adicionar livro' }).waitFor();
});
await t('sem câmera: explica e aceita o número digitado', async () => { await ir(p, '#/explorar/escanear'); await p.getByRole('alert').waitFor(); await p.getByLabel('Ou digite o ISBN').fill('123'); await bt(p, 'Buscar').click(); await p.getByText('Confira os números').waitFor(); await foto(p, 'semcamera'); await p.getByLabel('Ou digite o ISBN').fill(COD); await bt(p, 'Buscar').click(); await p.getByRole('heading', { name: 'Livro da Câmera' }).waitFor(); });
const c = await nova(b);
await t('câmera lê o código de barras e abre o livro; Voltar retorna ao Explorar e a câmera desliga', async () => {
  await c.evaluate(() => { const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.fluxos = []; navigator.mediaDevices.getUserMedia = async (x) => { const s = await g(x); window.fluxos.push(s); return s; }; });
  await ir(c, '#/explorar'); await bt(c, 'Escanear código de barras').click(); await foto(c, 'camera'); await c.getByRole('heading', { name: 'Livro da Câmera' }).waitFor(); await foto(c, 'lido');
  assert(await c.evaluate(() => fluxos.length > 0 && fluxos.every((s) => s.getTracks().every((x) => x.readyState === 'ended')))); await c.goBack(); await c.getByRole('heading', { name: 'Explorar' }).waitFor();
});
await t('nada passa da largura, em 320, 360 e tablet, claro e escuro', async () => {
  for (const [w, h] of [[320, 640], [360, 740], [820, 1100]]) for (const cor of ['light', 'dark']) { await p.setViewportSize({ width: w, height: h }); await p.emulateMedia({ colorScheme: cor });
    for (const r of ['#/explorar', '#/explorar?c=pensar', '#/explorar?q=orwell', '#/explorar/OL1W', '#/explorar/OL1W?f=estante', '#/explorar/OL1W?f=edicoes', '#/explorar/escanear', '#/biblioteca']) { await ir(p, r); await p.waitForTimeout(200); assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${r} em ${w}`);
      const peq = await p.evaluate(() => [...document.querySelectorAll('main button, dialog[open] button')].filter((x) => { const b = x.getBoundingClientRect(); return b.width && (b.width < 40 || b.height < 40); }).map((x) => x.outerHTML.slice(0, 90))); assert.deepEqual(peq, [], `${r} em ${w}`); if (w === 820 || cor === 'dark') await foto(p, `t${w}${cor}${r.replace(/\W+/g, '_')}`); } }
});
await t('nenhum erro inesperado', () => assert.deepEqual(erros, []));
await b.close(); await semCam.close(); srv.kill(); rmSync(tmp, { recursive: true, force: true });
console.log(`${n} testes passaram, ${falhas} falharam`); process.exit(falhas ? 1 : 0);
