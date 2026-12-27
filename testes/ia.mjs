// Assistente de IA com respostas simuladas do Gemini. Uso: npm run build && node testes/ia.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
import { primeiroAcesso, semIntro } from './apoio.mjs';
import * as L from './livros.mjs';
const { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url)('playwright');
const PORTA = 5193, U = `http://localhost:${PORTA}/`, tmp = mkdtempSync(path.join(os.tmpdir(), 'ia-')), CHAVE = 'AQ.chave-de-teste_0123456789abcdef', FOTO = process.env.FOTO;
const srv = spawn('node', ['build.mjs', '--servir'], { env: { ...process.env, PORT: String(PORTA) }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('localhost') && r()));
const b = await chromium.launch(), erros = [], pedidos = [], outros = []; let n = 0, falhas = 0, modo = 'bom';
const t = async (nome, f) => { try { await f(); n++; console.log('ok', nome); } catch (e) { falhas++; console.log('FALHOU', nome, '\n   ', String(e.message).split('\n').slice(0, 8).join('\n    ')); } };
const c = await semIntro(await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pt-BR', permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true }));
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, sse = (...x) => x.map((o) => `data: ${JSON.stringify(o)}\r\n\r\n`).join(''), pedaco = (text, extra = {}) => ({ candidates: [{ content: { parts: [{ text, ...extra }] } }] });
await c.route(/^https:\/\/(?!localhost)/, (r) => { outros.push(r.request().url()); return r.abort(); });
await c.route(/generativelanguage/, async (r) => {
  const q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors }); const p = { url: q.url(), chave: q.headers()['x-goog-api-key'], corpo: q.postDataJSON() }; pedidos.push(p); const erro = (status, message, reason) => r.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify({ error: { code: status, message, details: [{ reason }] } }) });
  if (p.chave !== CHAVE) return erro(400, 'API key not valid. Please pass a valid API key.', 'API_KEY_INVALID'); if (modo === 'limite') return erro(429, 'quota', 'RATE'); if (modo === 'reserva' && /gemini-flash-latest/.test(p.url)) return erro(503, 'overloaded', ''); if (modo === 'antigo' && p.corpo.generationConfig) return erro(400, 'Thinking level is not supported', ''); if (modo === 'caiu') return r.abort();
  if (modo === 'barrado') return r.fulfill({ headers: cors, contentType: 'text/event-stream', body: sse({ promptFeedback: { blockReason: 'SAFETY' } }) });
  return r.fulfill({ headers: cors, contentType: 'text/event-stream', body: sse(pedaco('pensamento secreto', { thought: true }), pedaco('## Em resumo\nO **corvo** é'), pedaco(' um símbolo.\n* paciência\n* silêncio\nVeja [aqui](https://mau.exemplo/x).'), { candidates: [{ finishReason: 'STOP' }] }) });
});
const p = await c.newPage(); p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load/.test(m.text()) && erros.push(m.text()));
const bt = (o, name, exact = true) => o.getByRole('button', { name, exact }), ir = (r) => p.evaluate((x) => { location.hash = x; }, r).then(() => p.waitForTimeout(400)), foto = async (x) => { if (FOTO) { await p.waitForTimeout(350); await p.screenshot({ path: `${FOTO}/ia-${x}.png` }); } };
const selecionar = () => p.evaluate(() => { const w = document.createTreeWalker([...document.querySelectorAll('.camada')].find((x) => x.style.visibility === 'visible'), 4); for (let k; (k = w.nextNode());) if (k.data.trim().length > 60) { const r = document.createRange(); r.setStart(k, 5); r.setEnd(k, 58); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return s.toString(); } });
await p.goto(U); await primeiroAcesso(p); await ir('#/adicionar'); await p.getByLabel('Arquivo do livro').setInputFiles(L.epub(tmp)); await p.waitForFunction(() => location.hash.startsWith('#/livro/')); const id = p.url().split('/livro/')[1].split('?')[0], d = p.getByRole('dialog');
const abrirLivro = async () => { await ir(`#/ler/${id}`); await p.waitForTimeout(1200); }, abrirIA = async () => { const s = await selecionar(); await bt(p, 'Perguntar à IA').click(); await d.locator('.ia-trecho').waitFor(); return s; };
await t('sem chave, o leitor não mostra nem envia nada', async () => { await abrirLivro(); await selecionar(); await bt(p, 'Copiar').waitFor(); assert.equal(await bt(p, 'Perguntar à IA').count(), 0); assert.equal(pedidos.length, 0); });
await t('ligar pede aceite, testa a chave e avisa quando ela não serve', async () => {
  await ir('#/ajustes/ia'); await foto('ajustes'); const ligar = bt(p, 'Ligar assistente'); assert.ok(await ligar.isDisabled()); await p.getByLabel('Chave do Gemini').fill('AQ.errada-errada-errada-1234'); assert.ok(await ligar.isDisabled()); await p.getByRole('switch').click(); await ligar.click(); await p.getByText('O Google não aceitou essa chave').waitFor(); assert.equal(await p.getByLabel('Chave do Gemini').getAttribute('type'), 'password');
  await p.getByLabel('Chave do Gemini').fill(` ${CHAVE}\n`); await ligar.click(); await p.getByText('Pronto para usar').waitFor(); await foto('ligada'); assert.ok(pedidos.every((x) => !x.url.includes(CHAVE))); await p.reload(); await p.getByText('Pronto para usar').waitFor();
});
await t('explicar: envia só o trecho e o contexto, mostra limpo e conversa', async () => {
  pedidos.length = 0; await abrirLivro(); await selecionar(); await bt(p, 'Perguntar à IA').waitFor(); await foto('barra'); const s = await abrirIA(); assert.equal(pedidos.length, 0); await foto('inicio'); await bt(d, 'Explicar').click(); await d.getByText('paciência').waitFor(); await bt(d, 'Guardar em Notas').waitFor(); await foto('resposta');
  const x = await d.locator('.ia-resposta').innerText(); assert.ok(!/secreto|##|mau\.exemplo|\*\*/.test(x), x); const e = pedidos[0].corpo.contents[0].parts[0].text; assert.ok(e.includes(s.trim()) && /Livro: /.test(e) && e.length < 6000); assert.match(pedidos[0].corpo.systemInstruction.parts[0].text, /spoiler/);
  await d.getByLabel('Sua pergunta').fill('E o piano?'); await bt(d, 'Enviar pergunta').click(); await d.locator('.ia-resposta').nth(1).getByText('silêncio').waitFor(); assert.deepEqual(pedidos[1].corpo.contents.map((y) => y.role), ['user', 'model', 'user']);
  await bt(d, 'Guardar em Notas').first().click(); await p.getByText('Guardada em Notas').waitFor(); assert.equal(outros.filter((u) => /mau/.test(u)).length, 0); await p.goBack(); await ir('#/notas'); await p.getByText(/^IA: /).waitFor();
});
await t('erros: limite, reserva, modelo antigo, bloqueio e queda', async () => {
  await abrirLivro(); await abrirIA(); modo = 'limite'; await bt(d, 'Explicar').click(); await d.getByText('limite grátis').waitFor(); await foto('erro'); for (const [m, texto] of [['caiu', 'Não consegui falar'], ['barrado', 'bloqueou'], ['reserva', 'paciência']]) { modo = m; await bt(d, 'Tentar de novo').click(); await d.getByText(texto).waitFor(); } modo = 'antigo'; await d.getByLabel('Sua pergunta').fill('De novo'); await bt(d, 'Enviar pergunta').click(); await d.locator('.ia-resposta').nth(1).getByText('silêncio').waitFor(); modo = 'bom'; await p.goBack();
});
await t('a chave não entra no backup; desligar apaga', async () => {
  await ir('#/ajustes/dados'); const [f] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /^Exportar tudo/ }).click()]); const { readFileSync } = await import('node:fs'); assert.ok(!readFileSync(await f.path()).includes(CHAVE)); await ir('#/ajustes/ia'); await bt(p, 'Desligar e apagar a chave').click(); await p.getByLabel('Chave do Gemini').waitFor(); await p.waitForTimeout(300);
  assert.ok(!(await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('app-leitura'); r.onsuccess = () => { const g = r.result.transaction('chaves').objectStore('chaves').getAll(); g.onsuccess = () => { r.result.close(); ok(JSON.stringify(g.result)); }; }; }))).includes(CHAVE)); await abrirLivro(); await selecionar(); await bt(p, 'Copiar').waitFor(); assert.equal(await bt(p, 'Perguntar à IA').count(), 0);
});
await t('nenhum erro na página', async () => assert.deepEqual(erros, []));
await b.close(); srv.kill(); rmSync(tmp, { recursive: true, force: true }); console.log(`${n} passaram, ${falhas} falharam`); process.exit(falhas ? 1 : 0);
