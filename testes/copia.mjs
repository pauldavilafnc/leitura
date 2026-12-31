// Backup automático, no site e com a ponte do Android simulada. Uso: npm run build && node testes/copia.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
import { primeiroAcesso, semIntro } from './apoio.mjs';
import * as L from './livros.mjs';
const { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url)('playwright');
const PORTA = 5195, U = `http://localhost:${PORTA}/`, tmp = mkdtempSync(path.join(os.tmpdir(), 'copia-')), FOTO = process.env.FOTO;
const srv = spawn('node', ['build.mjs', '--servir'], { env: { ...process.env, PORT: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('localhost') && r()));
const b = await chromium.launch(), erros = []; let n = 0, falhas = 0;
const t = async (nome, f) => { try { await f(); n++; console.log('ok', nome); } catch (e) { falhas++; console.log('FALHOU', nome, '\n   ', String(e.stack).split('\n').slice(0, 9).join('\n    ')); } };
const nova = async (celular) => {
  const c = await semIntro(await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', acceptDownloads: true })); await c.route(/^https:\/\/(?!localhost)/, (r) => r.abort());
  if (celular) await c.addInitScript(() => {
    const G = (k, v) => (v === undefined ? localStorage.getItem('t-' + k) ?? '' : localStorage.setItem('t-' + k, v)); window.COPIAS = []; let partes = []; const diga = (nome, estado) => setTimeout(() => dispatchEvent(new CustomEvent('android-' + nome, { detail: { estado } })), 60);
    window.RavenhallAndroid = new Proxy({ versao: () => JSON.stringify({ nome: '2.12.0.1', codigo: 99 }), avisos: () => 'granted', recebido: () => '', digitalDisponivel: () => false, emTelaCheia: () => false, padraoDeLivros: () => '{"nosso":true,"nome":"","pacote":""}', arquivoInicio: () => { partes = []; return true; }, arquivoParte: (x) => { partes.push(x); return true; },
      pastaCopia: () => G('pasta'), escolherPasta: () => { const r = window.ESCOLHA ?? 'ok'; if (r === 'ok') G('pasta', 'Documents'); diga('pasta', r); return true; }, esquecerCopias: () => { window.ESQUECEU = true; }, arquivoNaPasta: (nome, tipo) => { if (window.CHEIO) { diga('copia', 'erro'); return true; } window.COPIAS.push({ nome, tipo, b64: partes.map((x) => x) }); diga('copia', 'salvo'); return true; } }, { get: (o, k) => o[k] ?? (() => true) });
  });
  const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => erros.push(e.message)); await p.goto(U); await primeiroAcesso(p); return p;
};
const bt = (p, name, exact = true) => p.getByRole('button', { name, exact }), ir = (p, r) => p.evaluate((x) => { location.hash = x; }, r).then(() => p.waitForTimeout(400)), foto = async (p, x) => { if (FOTO) { await p.waitForTimeout(300); await p.screenshot({ path: `${FOTO}/copia-${x}.png` }); } };
const importar = async (p) => { await ir(p, '#/adicionar'); await p.getByLabel('Arquivo do livro').setInputFiles(L.epub(tmp)); await p.waitForFunction(() => location.hash.startsWith('#/livro/')); return p.url().split('/livro/')[1].split('?')[0]; };
const ajustes = (p, novo) => p.evaluate((novo) => new Promise((ok) => { const r = indexedDB.open('app-leitura'); r.onsuccess = () => { const l = r.result.transaction('chaves', 'readwrite').objectStore('chaves'), q = l.get('ajustes'); q.onsuccess = () => { const a = { ...q.result, ...novo }; if (novo) l.put(a, 'ajustes'); l.transaction.oncomplete = () => { r.result.close(); ok(a); }; }; }; }), novo);
const copias = (p) => p.evaluate(() => window.COPIAS), VELHA = Date.now() - 8 * 86400000;
let cel, id, zip;
await t('celular: desistir da pasta deixa desligado; escolher liga e já copia', async () => {
  cel = await nova(true); id = await importar(cel); await ir(cel, '#/ajustes/dados'); await foto(cel, 'desligado'); await cel.evaluate(() => { window.ESCOLHA = 'cancelado'; }); await bt(cel, 'Toda semana').click(); await cel.waitForTimeout(500); assert.equal(await bt(cel, 'Desligado').getAttribute('aria-pressed'), 'true'); await cel.evaluate(() => { window.ESCOLHA = 'ok'; }); await bt(cel, 'Toda semana').click(); await cel.getByText('Cópia salva').waitFor(); await cel.waitForTimeout(300); await foto(cel, 'ligado');
  const [x] = await copias(cel); assert.match(x.nome, /^ravenhall-automatico-\d{4}-\d\d-\d\d-\d{4}\.zip$/); assert.equal(x.tipo, 'application/zip'); zip = path.join(tmp, 'auto.zip'); writeFileSync(zip, Buffer.concat(x.b64.map((y) => Buffer.from(y, 'base64')))); const a = await ajustes(cel); assert.equal(a.copiaCada, 7); assert.ok(Date.now() - a.ultimaCopia < 60000);
});
await t('celular: fora da data não copia; na data copia sozinho, mas nunca durante a leitura', async () => {
  await cel.reload(); await cel.waitForTimeout(10000); assert.equal((await copias(cel)).length, 0); await ajustes(cel, { ultimaCopia: VELHA }); await ir(cel, `#/ler/${id}`); await cel.reload(); await cel.waitForTimeout(10500); assert.equal((await copias(cel)).length, 0, 'não atrapalha a leitura'); await ir(cel, '#/'); await cel.waitForFunction(() => window.COPIAS.length === 1); await cel.waitForTimeout(500); assert.ok(Date.now() - (await ajustes(cel)).ultimaCopia < 60000); assert.equal(await cel.locator('.aviso').count(), 0, 'em silêncio');
});
await t('celular: sem espaço ou sem pasta avisa uma vez e leva aos ajustes', async () => {
  await ajustes(cel, { ultimaCopia: VELHA }); await cel.evaluate(() => localStorage.setItem('t-pasta', '')); await cel.reload(); await bt(cel, 'Ver').click(); assert.match(cel.url(), /ajustes\/dados/); await cel.getByText('Escolha uma pasta para continuar').waitFor(); await foto(cel, 'sem-pasta'); assert.ok((await ajustes(cel)).ultimaCopia < Date.now() - 86400000, 'continua pendente');
});
await t('a cópia restaura em aparelho novo, com o livro, e não leva o agendamento', async () => {
  const q = await nova(); await ir(q, '#/ajustes/dados'); await bt(q, 'Restaurar backup', false).click(); await q.getByRole('dialog').locator('input[type=file]').setInputFiles(zip); await q.getByText('1 arquivo(s) para ler').waitFor(); await bt(q, 'Restaurar').click(); await q.waitForTimeout(700); assert.equal((await ajustes(q)).copiaCada || 0, 0); await ir(q, `#/ler/${id}`); await q.locator('.conteudo').first().waitFor({ state: 'attached' }); await q.context().close();
});
await t('limpar a biblioteca protege as cópias antigas, e biblioteca vazia não é copiada', async () => { await cel.evaluate(() => { localStorage.setItem('t-pasta', 'Documents'); window.ESQUECEU = false; }); await ir(cel, '#/ajustes/dados?f=limpar'); await bt(cel, 'Limpar biblioteca').last().click(); await cel.getByText('Livros na lixeira').waitFor(); assert.equal(await cel.evaluate(() => window.ESQUECEU), true); await cel.reload(); await cel.waitForTimeout(10000); assert.equal((await copias(cel)).length, 0); });
await t('site: na data aparece o aviso e um toque salva', async () => {
  const p = await nova(); await importar(p); await ir(p, '#/ajustes/dados'); await bt(p, 'Todo dia').click(); await p.getByText('O navegador não salva sozinho').waitFor(); await foto(p, 'site'); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); await p.reload(); await ir(p, '#/'); await p.getByText('Hora do backup').waitFor(); await foto(p, 'aviso'); const [d] = await Promise.all([p.waitForEvent('download'), bt(p, 'Salvar').click()]); const f = path.join(tmp, 'site.zip'); await d.saveAs(f); assert.equal(readFileSync(f).subarray(0, 2).toString(), 'PK'); await p.getByText('Backup salvo').waitFor(); await p.reload(); await p.waitForTimeout(10000); assert.equal(await p.getByText('Hora do backup').count(), 0);
});
await t('nenhum erro de script', () => assert.deepEqual(erros, []));
console.log(`\n${n} testes passaram, ${falhas} falharam`); await b.close(); srv.kill(); rmSync(tmp, { recursive: true, force: true }); process.exit(falhas ? 1 : 0);
