// Gestos dos ícones ao tocar. Uso: npm run build && node testes/gestos.mjs
import assert from 'node:assert/strict';
import { primeiroAcesso, semIntro } from './apoio.mjs';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
import { chromium } from 'playwright';
const PORTA = 5203, U = `http://localhost:${PORTA}/`, tmp = mkdtempSync(path.join(os.tmpdir(), 'ges-'));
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
const vivos = (p) => p.evaluate(() => document.getAnimations().filter((a) => a.id === 'gesto').map((a) => { const e = a.effect.target; return e.closest('[data-i]')?.dataset.i ?? e.className; }));
await t('cada ícone da navegação faz um gesto só e para', async () => {
  const q = await nova(); await semear(q, { livros: [livro('a')] }); for (const [nome, i, n] of [['Biblioteca', 'n-livros', 1], ['Explorar', 'n-explorar', 1], ['Notas', 'n-notas', 1], ['Estatísticas', 'n-estatisticas', 3], ['Início', 'n-inicio', 1]]) { await bt(q, nome).click(); assert.deepEqual(await vivos(q), Array(n).fill(i), nome); await q.waitForTimeout(950); assert.equal((await vivos(q)).length, 0, `${nome} continuou`); }
  await bt(q, 'Explorar').click(); await bt(q, 'Explorar').click(); assert.equal((await vivos(q)).length, 1, 'dois toques não empilham'); await q.waitForTimeout(950); assert.equal(await q.locator('.nav [data-i=n-notas]').evaluate((e) => e.style.transformOrigin), ''); await q.context().close();
});
await t('coração, estrela, tinteiro e brasão também respondem', async () => {
  const q = await nova(); await semear(q, { livros: [livro('a')] }); await ir(q, '#/livro/a'); await bt(q, 'Favorito').click(); assert.deepEqual(await vivos(q), ['coracao']); await q.waitForTimeout(700); await q.getByRole('radio', { name: '4 de 5' }).click(); assert.deepEqual(await vivos(q), ['estrela']); await ir(q, '#/desafios?aba=conquistas'); await q.waitForTimeout(500); await q.locator('.brasao').first().click(); assert.match((await vivos(q)).join(), /medalha/); await q.context().close();
});
await t('tinteiro e troféu têm vida própria, e tudo some com as animações desligadas', async () => {
  const q = await nova(), h = await q.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await semear(q, { livros: [livro('a')], sessoes: [{ id: 's', livroId: 'a', dia: h, quando: Date.now(), de: 1, ate: 13, minutos: 20, statusAntes: 'lendo' }] });
  const ativas = () => q.evaluate(() => [...new Set(document.getAnimations().map((a) => a.animationName).filter(Boolean))]), v = await ativas();
  for (const x of ['borbulha', 'passa-vidro']) assert.ok(v.includes(x), x); assert.equal(await q.locator('.tinteiro-vivo .bolha').count(), 3); assert.ok(await q.locator('.trofeu .tf-faisca').count() > 0);
  await ir(q, '#/ajustes/aparencia'); await q.getByRole('switch', { name: 'Animações' }).click(); await ir(q, '#/'); await q.waitForTimeout(300); assert.deepEqual(await ativas(), []); assert.equal(await q.locator('.bolha:visible, .reflexo:visible, .tinteiro-vivo .tf-faisca:visible').count(), 0); assert.ok(await q.locator('.tinteiro-vivo .tinteiro').first().isVisible()); await q.context().close();
});
await t('com as animações desligadas nos Ajustes ou no aparelho, nada se mexe', async () => {
  const q = await nova(); await ir(q, '#/ajustes/aparencia'); await q.getByRole('switch', { name: 'Animações' }).click(); await ir(q, '#/'); await bt(q, 'Explorar').click(); assert.equal((await vivos(q)).length, 0); await q.context().close(); const r = await nova({ reducedMotion: 'reduce' }); await bt(r, 'Notas').click(); assert.equal((await vivos(r)).length, 0); await r.context().close();
});
await t('nenhum erro de JavaScript', async () => assert.deepEqual(erros, []));
console.log(`\n${n} passaram, ${falhas} falharam`); await b.close(); srv.kill(); process.exit(falhas ? 1 : 0);
