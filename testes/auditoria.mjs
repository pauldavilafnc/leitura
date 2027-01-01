// Defeitos achados na auditoria de 28/12/2026: cada teste falhava antes da 2.13.1. Uso: npm run build && node testes/auditoria.mjs
import assert from 'node:assert/strict';
import { primeiroAcesso, semIntro } from './apoio.mjs';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
import { chromium } from 'playwright';
import * as L from './livros.mjs';
const PORTA = 5196, U = `http://localhost:${PORTA}/`, tmp = mkdtempSync(path.join(os.tmpdir(), 'aud-'));
const srv = spawn('node', ['build.mjs', '--servir'], { env: { ...process.env, PORT: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('localhost') && r()));
const b = await chromium.launch(), erros = []; let n = 0, falhas = 0;
const MOTO = { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', acceptDownloads: true };
const t = async (nome, f) => { try { await f(); n++; console.log('ok', nome); } catch (e) { falhas++; console.log('FALHOU', nome, '\n   ', String(e.stack).split('\n').slice(0, 9).join('\n    ')); } };
const bt = (p, name, exact = true) => p.getByRole('button', { name, exact }), cx = (p, name) => p.getByRole('textbox', { name, exact: true }), ir = (p, r) => p.evaluate((x) => { location.hash = x; }, r).then(() => p.waitForTimeout(250));
const ouvir = (p) => { p.setDefaultTimeout(8000); p.on('pageerror', (e) => erros.push(e.message)); return p; };
const nova = async (o = {}, relogio) => { const c = await semIntro(await b.newContext({ ...MOTO, ...o })), p = ouvir(await c.newPage()); if (relogio) await p.clock.install({ time: new Date(relogio) }); await p.goto(U); await primeiroAcesso(p); return p; };
const banco = (p, s) => p.evaluate((s) => new Promise((ok) => { const r = indexedDB.open('app-leitura'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).getAll(); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; }), s);
const semear = (p, dados) => p.evaluate((dados) => new Promise((ok) => { const r = indexedDB.open('app-leitura'); r.onsuccess = () => { const x = r.result.transaction(Object.keys(dados), 'readwrite'); for (const [s, l] of Object.entries(dados)) l.forEach((v) => x.objectStore(s).put(v)); x.oncomplete = () => { r.result.close(); ok(); }; }; }), dados).then(() => p.reload()).then(() => p.waitForTimeout(500));
const livro = (id, p = {}) => ({ id, titulo: `Livro ${id}`, autor: 'Autor', descricao: '', genero: 'Romance', editora: '', ano: null, paginas: 300, paginaAtual: 50, inicio: null, fim: null, status: 'lendo', avaliacao: 0, favorito: false, observacoes: '', tipo: 'fisico', capa: 0, criadoEm: 1, atualizadoEm: 1, ...p });
const nota = (id, p = {}) => ({ id, tipo: 'nota', titulo: 'Nota ' + id, texto: 'x', livroId: null, pagina: null, tags: [], favorito: false, dia: '2026-12-01', criadoEm: 1, atualizadoEm: 1, ...p });
const baixar = async (p, nome) => { const d = p.waitForEvent('download'); await p.getByRole('button', { name: nome }).click(); const x = await d, f = path.join(tmp, `${Math.random()}-${x.suggestedFilename()}`); await x.saveAs(f); return f; };
const escolher = async (p, f) => { await ir(p, '#/ajustes/dados'); await bt(p, 'Restaurar backup', false).click(); await p.getByRole('dialog').locator('input[type=file]').setInputFiles(f); await p.getByRole('dialog').getByText(/^Backup de/).waitFor(); };

await t('economia de bateria do celular não desliga as animações, só encurta o descanso', async () => {
  const c = await semIntro(await b.newContext(MOTO)); await c.addInitScript(() => { window.RavenhallAndroid = new Proxy({ versao: () => JSON.stringify({ nome: '2.25.1.50', codigo: 9999 }), economia: () => true, avisos: () => 'granted', recebido: () => '', digitalDisponivel: () => false, emTelaCheia: () => false, padraoDeLivros: () => '{"nosso":true,"nome":"","pacote":""}', pastaCopia: () => '' }, { get: (o, k) => o[k] ?? (() => undefined), has: () => true }); });
  await c.route('https://pauldavilafnc.github.io/leitura/apk.json', (r) => r.fulfill({ json: { versao: '2.25.1.50', codigo: 50, bytes: 13e6 }, headers: { 'access-control-allow-origin': '*' } }));
  const p = ouvir(await c.newPage()); await p.goto(U); await primeiroAcesso(p); await p.waitForTimeout(800); assert.equal(await p.evaluate(() => document.documentElement.dataset.movimento), 'sim'); assert.ok(await p.evaluate(() => document.getAnimations().some((a) => a.playState === 'running'))); await p.waitForFunction(() => 'descanso' in document.documentElement.dataset, null, { timeout: 14000 }); await p.locator('.ola').tap(); assert.equal(await p.evaluate(() => 'descanso' in document.documentElement.dataset), false); await ir(p, '#/ajustes/aplicativo'); await p.locator('dd', { hasText: /^2\.25\.1 é a mais nova$/ }).waitFor(); await c.close();
});
await t('com o armazenamento cheio, a nota que não chegou ao banco não impede o aplicativo de abrir', async () => {
  const q = await nova(); await q.evaluate((n) => localStorage.setItem('nota-pendente', JSON.stringify(n)), nota('p', { titulo: 'Quase perdida' }));
  await q.addInitScript(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...a) { if (this.name === 'notas') throw new DOMException('cheio', 'QuotaExceededError'); return put.apply(this, a); }; });
  await q.reload(); await q.locator('.ola').waitFor(); await ir(q, '#/notas'); await q.getByText('Quase perdida').waitFor(); assert.ok(await q.evaluate(() => localStorage.getItem('nota-pendente'))); await q.context().close();
});
await t('juntar um backup completo devolve os arquivos que faltavam', async () => {
  const a = await nova(); await ir(a, '#/adicionar'); await a.locator('input[type=file][multiple]').first().setInputFiles(L.epub(tmp)); for (let i = 0; i < 60 && !(await banco(a, 'arquivos')).length; i++) await a.waitForTimeout(200); await ir(a, '#/ajustes/dados');
  const zip = await baixar(a, /^Exportar tudo/), json = await baixar(a, /^Exportar sem/); await a.context().close();
  const q = await nova(); await escolher(q, json); await bt(q, 'Restaurar').click(); await q.waitForTimeout(700); assert.equal((await banco(q, 'livros')).length, 1); assert.equal((await banco(q, 'arquivos')).length, 0);
  await escolher(q, zip); await bt(q, 'Juntar com o que já tenho').click(); await q.waitForTimeout(700); assert.equal((await banco(q, 'arquivos')).length, 1); await q.context().close();
});
await t('restaurar num aplicativo sem livros traz também cores, metas e nome', async () => {
  const a = await nova(); await semear(a, { livros: [livro('a')] }); await ir(a, '#/'); await a.locator('button.meta').click(); const d = a.getByRole('dialog'); await cx(d, 'Páginas por dia').fill('77'); await bt(d, 'Salvar metas').click(); await a.waitForTimeout(400); await ir(a, '#/ajustes/dados'); const f = await baixar(a, /^Exportar backup/); await a.context().close();
  const q = await nova(); await escolher(q, f); await bt(q, 'Restaurar').click(); await q.waitForTimeout(600); await ir(q, '#/'); assert.match(await q.locator('button.meta').innerText(), /77/); await q.context().close();
});
await t('quem só tem notas escolhe entre juntar e substituir', async () => {
  const a = await nova(); await semear(a, { livros: [livro('a')] }); await ir(a, '#/ajustes/dados'); const f = await baixar(a, /^Exportar backup/); await a.context().close();
  const q = await nova(); await semear(q, { notas: [nota('minha')] }); await escolher(q, f); await bt(q, 'Apagar o atual e usar o backup').waitFor(); await bt(q, 'Juntar com o que já tenho').click(); await q.waitForTimeout(600); assert.equal((await banco(q, 'notas')).length, 1); assert.equal((await banco(q, 'livros')).length, 1); await q.context().close();
});
await t('o dia vira com o aplicativo aberto: o tinteiro começa vazio', async () => {
  const q = await nova({}, '2026-11-10T23:58:00-03:00'); await semear(q, { livros: [livro('a')], sessoes: [{ id: 's', livroId: 'a', dia: '2026-11-10', quando: Date.parse('2026-11-10T22:00:00-03:00'), de: 38, ate: 50, minutos: 9, statusAntes: 'lendo' }] });
  await ir(q, '#/'); assert.match(await q.locator('button.meta').innerText(), /^12\s/); await q.clock.runFor(4 * 60_000); await q.waitForTimeout(200); assert.match(await q.locator('button.meta').innerText(), /^0\s/); await q.context().close();
});
const sumir = (p, v) => p.evaluate((v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
await t('com PIN ao sair, escolher um arquivo não tranca no meio; sair de verdade tranca', async () => {
  const q = await nova(); await ir(q, '#/ajustes/seguranca'); await bt(q, 'Criar PIN', false).click(); const pin = async () => { for (const x of '2580') await bt(q, x).click(); await q.waitForTimeout(300); }; await pin(); await pin(); await cx(q, 'Senha').fill('corvo 1'); await cx(q, 'Repita a senha').fill('corvo 1'); await bt(q, 'Criar senha').click(); await bt(q, 'Já guardei').click(); await q.waitForTimeout(400); await bt(q, 'Ao sair').click();
  await ir(q, '#/adicionar'); const e = q.waitForEvent('filechooser'); await q.locator('label:has(input[type=file])').first().click(); await e; await sumir(q, true); await q.waitForTimeout(300); await sumir(q, false); await q.waitForTimeout(300); assert.equal(await q.getByRole('group', { name: /PIN/ }).count(), 0, 'trancou ao voltar do seletor');
  await sumir(q, true); await q.waitForTimeout(300); await sumir(q, false); await q.getByRole('group', { name: /PIN/ }).waitFor(); await q.context().close();
});
await t('uma página só é "1 página"', async () => {
  const q = await nova({}, '2026-11-10T12:00:00-03:00'), s = (id, de, ate, minutos) => ({ id, livroId: 'a', dia: '2026-11-10', quando: Date.parse('2026-11-10T09:00:00-03:00') + ate, de, ate, minutos, statusAntes: 'lendo' }); await semear(q, { livros: [livro('a')], sessoes: [s('1', 10, 11, 0), s('2', 11, 11, 25)] }); await ir(q, '#/');
  const x = await q.locator('.atividade').innerText(); assert.match(x, /1 página(?!s)/); assert.match(x, /25 min/); assert.doesNotMatch(x, /0 páginas/); assert.match(await q.locator('button.meta').innerText(), /página hoje/); await q.context().close();
});
await t('barra de espaço aciona o botão em foco em vez de virar a página', async () => {
  const q = await nova({ viewport: { width: 900, height: 740 }, isMobile: false }); await ir(q, '#/adicionar'); await q.locator('input[type=file][multiple]').first().setInputFiles(L.epub(tmp)); for (let i = 0; i < 60 && !(await banco(q, 'arquivos')).length; i++) await q.waitForTimeout(200); const [l] = await banco(q, 'livros'); await ir(q, `#/ler/${l.id}`); await q.locator('.leitor-palco p').first().waitFor(); await q.waitForTimeout(500);
  const foi = await q.evaluate(() => { const b = document.createElement('button'); document.body.append(b); b.focus(); const e = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }); b.dispatchEvent(e); return e.defaultPrevented; }); assert.equal(foi, false); await q.context().close();
});
await t('limpar a biblioteca e apagar tudo não deixam restos', async () => {
  const q = await nova(); await semear(q, { livros: [livro('a')] }); const vistos = () => q.evaluate(() => new Promise((ok) => { const r = indexedDB.open('app-leitura'); r.onsuccess = () => { const g = r.result.transaction('chaves').objectStore('chaves').get('arquivosVistos'); g.onsuccess = () => { r.result.close(); ok(g.result ?? null); }; }; })); await q.evaluate(() => new Promise((ok) => { const r = indexedDB.open('app-leitura'); r.onsuccess = () => { const t = r.result.transaction('chaves', 'readwrite'); t.objectStore('chaves').put(['x|1'], 'arquivosVistos'); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
  await ir(q, '#/livro/a'); await bt(q, 'Cronometrar').click(); await ir(q, '#/ajustes/dados'); await bt(q, 'Limpar biblioteca').click(); await q.getByRole('dialog').getByRole('button', { name: 'Limpar biblioteca' }).click(); await q.waitForTimeout(500); assert.equal(await vistos(), null); assert.equal(await q.evaluate(() => localStorage.getItem('cronometro')), null);
  await q.evaluate(() => localStorage.setItem('botao-ia', '{}')); await bt(q, 'Excluir todos os dados').click(); await cx(q, 'Digite APAGAR para confirmar').fill('apagar'); await bt(q, 'Excluir tudo').click(); await bt(q, 'Começar').waitFor(); assert.equal(await q.evaluate(() => localStorage.getItem('botao-ia')), null); await q.context().close();
});
await t('parado por meio minuto, os enfeites param; um toque traz de volta', async () => {
  const q = await nova(); await ir(q, '#/'); await q.waitForTimeout(500); assert.ok(await q.evaluate(() => document.getAnimations().some((a) => a.playState === 'running'))); await q.waitForTimeout(31000); /* o corvo termina o ato que já tinha começado */ await q.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running'), null, { timeout: 15000 }); await q.waitForTimeout(6000); assert.deepEqual(await q.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => a.animationName ?? a.id)), []); await q.touchscreen.tap(180, 60); await q.waitForTimeout(300); assert.ok(await q.evaluate(() => document.getAnimations().some((a) => a.playState === 'running'))); await q.context().close();
});
await t('celular deitado alcança as cinco abas; computador continua com o menu inteiro', async () => {
  const q = await nova(); for (const [w, h, n] of [[800, 336, 5], [760, 360, 5], [1280, 800, 7]]) { await q.setViewportSize({ width: w, height: h }); await ir(q, '#/notas'); await q.waitForTimeout(300); const v = await q.locator('.nav button').evaluateAll((l) => l.filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.top >= 0 && r.bottom <= innerHeight && r.height >= 40; }).map((e) => e.getAttribute('aria-label'))); assert.ok(v.length >= n && v.includes('Notas') && v.includes('Estatísticas'), `${w}x${h}: ${v}`); } await q.context().close();
});
await t('título comprido da nota quebra a linha; Enter leva ao texto; a aba escolhida aparece', async () => {
  const q = await nova(); await ir(q, '#/nota/tit'); const c = cx(q, 'Título'); await c.fill('Resumo do capítulo três com todas as personagens da história'); assert.ok((await c.boundingBox()).height > 60); await c.press('Enter'); await q.keyboard.type('oi'); await q.waitForTimeout(700); await ir(q, '#/notas?aba=trechos'); await q.waitForTimeout(300); const r = await q.getByRole('button', { name: 'Trechos', exact: true }).boundingBox(); assert.ok(r.x >= 0 && r.x + r.width <= 361, JSON.stringify(r)); await q.context().close();
});
await t('nenhum erro de JavaScript', async () => assert.deepEqual(erros, []));
console.log(`\n${n} passaram, ${falhas} falharam`); await b.close(); srv.kill(); process.exit(falhas ? 1 : 0);
