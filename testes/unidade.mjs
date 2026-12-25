// Testes dos cálculos, das datas, das cores e do backup. Uso: node testes/unidade.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const esbuild = await import(process.env.ESBUILD ?? createRequire(import.meta.url).resolve('esbuild')).then((m) => m.default ?? m);
const fonte = `export * from './src/servicos/calculos'; export * from './src/servicos/datas'; export * from './src/temas/cores'; export * from './src/servicos/backup'; export * from './src/servicos/senha'; export * from './src/leitor/tipos'; export * from './src/servicos/zip'; export * from './src/temas/leve';`;
const r = await esbuild.build({ stdin: { contents: fonte, resolveDir: process.cwd() }, bundle: true, format: 'esm', write: false, platform: 'node', external: ['react'], define: { __PREVIA__: 'false' } });
const m = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text.replace(/^import .*"react";$/gm, '')).toString('base64'));
let n = 0; const t = async (nome, f) => { await f(); n++; console.log('ok', nome); };
const L = (p = {}) => ({ id: 'a', titulo: 'T', autor: '', descricao: '', genero: '', editora: '', ano: null, paginas: 350, paginaAtual: 125, inicio: null, fim: null, status: 'lendo', avaliacao: 0, favorito: false, observacoes: '', tipo: 'fisico', capa: 0, criadoEm: 1, atualizadoEm: 1, ...p });
const S = (dia, de, ate, p = {}) => ({ id: dia + de, livroId: 'a', dia, quando: 1, de, ate, minutos: 0, statusAntes: 'lendo', ...p });

await t('125 de 350 = 35,7%', () => assert.equal(m.textoPorcentagem(L()), '35,7%'));
await t('349 de 350 não vira 100%', () => { assert.equal(m.textoPorcentagem(L({ paginaAtual: 349 })), '99,7%'); assert.equal(m.textoPorcentagem(L({ paginas: 9999, paginaAtual: 9998 })), '99,9%'); assert.equal(m.textoPorcentagem(L({ paginaAtual: 350 })), '100%'); });
await t('sem total não inventa porcentagem', () => assert.equal(m.porcentagem(L({ paginas: null })), null));
await t('sequência conta dias seguidos e perdoa o dia de hoje em branco', () => {
  const h = '2026-03-02', d = (x) => m.paginasPorDia(x);
  assert.equal(m.sequencia(d([S('2026-02-28', 0, 5), S('2026-03-01', 5, 9)]), h), 2);
  assert.equal(m.sequencia(d([S('2026-02-28', 0, 5), S('2026-03-01', 5, 9), S(h, 9, 10)]), h), 3);
  assert.equal(m.sequencia(d([S('2026-02-28', 0, 5)]), h), 0);
});
await t('correção para trás desconta do dia', () => { const d = m.paginasPorDia([S('2026-01-01', 0, 50), S('2026-01-01', 50, 40), S('2026-01-02', 40, 30)]); assert.equal(d.get('2026-01-01'), 40); assert.equal(d.has('2026-01-02'), false); });
await t('ritmo e previsão', () => { const h = m.hoje(), r = m.ritmoDoLivro(L({ paginaAtual: 60, paginas: 100 }), [S(m.somarDias(h, -1), 0, 40, { minutos: 60 }), S(h, 40, 60)]); assert.equal(r.porDia, 30); assert.equal(r.diasRestantes, 2); assert.equal(r.porHora, 40); });
await t('soma de dias atravessa mês e ano bissexto', () => { assert.equal(m.somarDias('2028-02-28', 1), '2028-02-29'); assert.equal(m.somarDias('2026-12-31', 1), '2027-01-01'); assert.equal(m.diasEntre('2026-10-17', '2026-10-19'), 2); });
await t('contraste AA em todas as cores, claro e escuro', () => {
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  for (const c of m.CORES) for (const e of [false, true]) {
    const p = m.paleta(c.id, e), id = `${c.id} ${e ? 'escuro' : 'claro'}`;
    for (const f of [p.cor, p.cor2]) assert.ok(m.contraste(f, p.sobre) >= 4.5, `${id}: botão ${m.contraste(f, p.sobre).toFixed(2)}`);
    for (const f of [p.fundo, p.superficie, ...p.fitas.slice(0, 3).map((x) => mix(x, p.superficie, .25))]) {
      assert.ok(m.contraste(f, p.tinta) >= 7, `${id}: texto`);
      for (const k of ['tinta2', 'corTexto', 'perigo']) assert.ok(m.contraste(f, p[k]) >= 4.5, `${id}: ${k} ${m.contraste(f, p[k]).toFixed(2)}`);
    }
    for (const f of p.fitas.slice(0, 3)) assert.ok(m.contraste(f, p.tinta) >= 4.5, `${id}: título sobre a fita`);
  }
});
const arq = (o) => new Blob([typeof o === 'string' ? o : JSON.stringify(o)]);
const base = { formato: 'app-leitura/backup', versao: 1, criadoEm: '2026-01-01T00:00:00Z', perfil: { nome: 'Ana', foto: null, criadoEm: 1 }, ajustes: {}, livros: [L()], sessoes: [S('2026-01-01', 0, 5), S('2026-01-01', 1, 5, { livroId: 'sumiu' })], capas: {} };
await t('backup válido passa e descarta registro sem livro', async () => { const b = await m.lerBackup(arq(base)); assert.equal(b.livros.length, 1); assert.equal(b.sessoes.length, 1); });
await t('backups inválidos são recusados', async () => {
  for (const ruim of ['{x', {}, { ...base, versao: 99 }, { ...base, livros: null }, { ...base, livros: [{ id: 'x' }] }, { ...base, livros: [L(), L()] }, { ...base, sessoes: [{}] }, { ...base, capas: { a: { cheia: 'http://x', mini: '', original: '' } } }]) await assert.rejects(m.lerBackup(arq(ruim)), undefined, JSON.stringify(ruim).slice(0, 80));
});
await t('valores estranhos no backup são normalizados', async () => { const b = await m.lerBackup(arq({ ...base, ajustes: { cor: 'neon', metaDiaria: -5 }, livros: [L({ paginaAtual: 9999, status: '?', avaliacao: 40, inicio: 'ontem' })] })); assert.equal(b.livros[0].paginaAtual, 350); assert.equal(b.livros[0].status, 'quero'); assert.equal(b.livros[0].avaliacao, 5); assert.equal(b.livros[0].inicio, null); assert.equal(b.ajustes.cor, 'roxo'); assert.equal(b.ajustes.metaDiaria, 1); });
await t('juntar mantém o mais recente e não duplica', () => { const r = m.juntar({ livros: [L({ atualizadoEm: 5 })], sessoes: [S('2026-01-01', 0, 5)], marcas: [{ id: 'm1' }], notas: [{ id: 'n', atualizadoEm: 5 }], lembretes: [] }, { livros: [L({ atualizadoEm: 3 }), L({ id: 'b' })], sessoes: [S('2026-01-01', 0, 5)], capas: [], marcas: [{ id: 'm1' }, { id: 'm2' }], leituras: [{ id: 'a' }, { id: 'b' }], notas: [{ id: 'n', atualizadoEm: 3 }, { id: 'n2', atualizadoEm: 1 }], lembretes: [{ id: 'l' }], arquivos: [{ id: 'a' }, { id: 'b' }] }); assert.deepEqual([r.marcas.length, r.leituras.length, r.notas.map((n) => n.id).join(), r.lembretes.length], [1, 1, 'n2', 1]); assert.deepEqual(r.livros.map((l) => l.id), ['b']); assert.equal(r.sessoes.length, 0); assert.equal(r.novos, 1); });
await t('senha: confere, recusa e não guarda texto puro', async () => { const { seguranca: s, codigo } = await m.criarSenha('corvo 123'); assert.ok(await m.conferirSenha(s, 'corvo 123')); assert.ok(!(await m.conferirSenha(s, 'corvo 124'))); assert.ok(await m.conferirCodigo(s, codigo.toLowerCase().replaceAll('-', ' '))); assert.ok(!JSON.stringify(s).includes('corvo')); });
await t('página do livro vai e volta entre letra e número', () => { const i = { secoes: [{ n: 4000 }, { n: 0 }, { n: 10000 }], sumario: [], total: 10 }; for (let p = 1; p <= 9; p++) assert.equal(m.paginaDe(i, 'epub', m.lugarDaPagina(i, 'epub', p)), p); assert.equal(m.paginaDe(i, 'pdf', { s: 3, c: 0 }), 4); });
await t('preferências do leitor inválidas voltam ao padrão', () => { const p = m.arrumarPrefs({ tamanho: 900, papel: 'neon', fundo: 'url(x)', textura: true, linhas: NaN }); assert.deepEqual([p.tamanho, p.papel, p.fundo, p.textura, p.linhas], [40, 'claro', '#f4ecd8', true, 1.6]); });
await t('ZIP criado abre com o mesmo conteúdo', async () => { const z = await m.abrirZip(await m.criarZip([{ nome: 'dados.json', dados: new Blob(['{"á":1}']) }, { nome: 'arquivos/x.epub', dados: new Blob([new Uint8Array(70000).fill(7)]) }])); assert.equal(await z.texto('dados.json'), '{"á":1}'); assert.equal((await z.blob('arquivos/x.epub')).size, 70000); });
await t('meta antiga continua valendo para os dias antigos', () => { const a = { metaDiaria: 50, metaSemanal: 0, historicoMetas: [{ desde: '2000-01-01', diaria: 10, semanal: 70 }, { desde: '2026-02-01', diaria: 50, semanal: 0 }] }; assert.equal(m.metaNoDia(a, '2026-01-31').diaria, 10); assert.equal(m.metaNoDia(a, '2026-02-01').diaria, 50); const p = m.panorama([], [S('2026-01-05', 0, 80), S('2026-02-02', 0, 20)], a, null, '2026-02-02'); assert.deepEqual([p.metasDia, p.metasSemana, p.semanas, p.paginas, p.recorde.paginas], [1, 1, 1, 100, 80]); });
await t('meses atravessam o ano e a semana começa no domingo', () => { const d = m.paginasPorDia([S('2025-12-31', 0, 7), S('2026-01-01', 7, 10)]); assert.deepEqual(m.porMes(d, 2, '2026-01-15').map((x) => [x.chave, x.valor]), [['2025-12', 7], ['2026-01', 3]]); assert.equal(m.inicioDaSemana('2026-01-01'), '2025-12-28'); assert.equal(m.paginasNaSemana(d, '2026-01-03'), 10); });
await t('gêneros juntam maiúsculas e somam o resto em Outros', () => { const g = m.porGenero(['Romance', 'romance', 'A', 'B', 'C', 'D', 'E', 'F', ''].map((genero, i) => L({ id: String(i), genero }))); assert.equal(g.length, 6); assert.deepEqual([g[0].valor, g[5].nome, g.reduce((t, x) => t + x.valor, 0)], [2, 'Outros', 9]); });
await t('no aplicativo só ficam as sombras de contorno nítido', () => {
  assert.equal(m.sombraNitida('inset 0 0 0 1px rgb(var(--brilho) / calc(var(--fio) * .75)), 0 14px 26px -20px rgb(var(--tinta-t) / .5)'), 'inset 0 0 0 1px rgb(var(--brilho) / calc(var(--fio) * .75))');
  assert.equal(m.sombraNitida('1px 1px 0 #f4efe6, 2px 1.5px 0 #cfc8bb, 0 12px 18px -9px rgb(8 6 18 / .62)'), '1px 1px 0 #f4efe6, 2px 1.5px 0 #cfc8bb'); assert.equal(m.sombraNitida('0 0 8px var(--c1)'), 'none'); assert.equal(m.sombraNitida('0 0 0 2.5px var(--fundo)'), '0 0 0 2.5px var(--fundo)');
});
console.log(`${n} testes passaram`);
