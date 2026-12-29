// Testes dos cálculos, das datas, das cores e do backup. Uso: node testes/unidade.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const esbuild = await import(process.env.ESBUILD ?? createRequire(import.meta.url).resolve('esbuild')).then((m) => m.default ?? m);
const fonte = `export * from './src/leitor/frases'; export * from './src/servicos/dicionario'; export * from './src/servicos/trechos'; export * from './src/servicos/avisos'; export { fimDe, velocidade, planejar, minutosQueCabem, ateOndeDa, andamento, conferir, medidas, novasConquistas, CONQUISTAS } from './src/servicos/desafios'; export * from './src/servicos/jornada'; export * from './src/servicos/recortar'; export * from './src/servicos/recados'; export { AJUSTES_PADRAO } from './src/tipos/modelos'; export * from './src/servicos/calculos'; export * from './src/servicos/datas'; export * from './src/temas/cores'; export * from './src/servicos/backup'; export * from './src/servicos/senha'; export * from './src/servicos/isbn'; export * from './src/servicos/textoNota'; export * from './src/dados/selecao'; export * from './src/leitor/tipos'; export * from './src/servicos/zip'; export * from './src/temas/leve';`;
const r = await esbuild.build({ stdin: { contents: fonte, resolveDir: process.cwd() }, bundle: true, format: 'esm', write: false, platform: 'node', external: ['react'], define: { __PREVIA__: 'false' } });
const m = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text.replace(/^import .*"react";$/gm, '')).toString('base64'));
let n = 0; const t = async (nome, f) => { await f(); n++; console.log('ok', nome); };
const L = (p = {}) => ({ id: 'a', titulo: 'T', autor: '', descricao: '', genero: '', editora: '', ano: null, paginas: 350, paginaAtual: 125, inicio: null, fim: null, status: 'lendo', avaliacao: 0, favorito: false, observacoes: '', tipo: 'fisico', capa: 0, criadoEm: 1, atualizadoEm: 1, ...p });
const S = (dia, de, ate, p = {}) => ({ id: dia + de, livroId: 'a', dia, quando: 1, de, ate, minutos: 0, statusAntes: 'lendo', ...p });

/** Desenha um código EAN-13 como a câmera veria: tamanho, desfoque, ruído, sombra e inclinação. */
const LL = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const inv = (x) => [...x].map((c) => (c === '1' ? '0' : '1')).join(''), barras = (c) => '101' + [...c.slice(1, 7)].map((d, i) => (PAR[c[0]][i] === 'L' ? LL[d] : [...inv(LL[d])].reverse().join(''))).join('') + '01010' + [...c.slice(7)].map((d) => inv(LL[d])).join('') + '101';
const foto = (c, { mod = 4, l = 900, a = 240, desfoque = 0, ruido = 0, sombra = 0, giro = 0, vira = false } = {}) => {
  const b = barras(c), px = new Uint8ClampedArray(l * a * 4), x0 = (l - b.length * mod) / 2; let sem = 7; const acaso = () => ((sem = (sem * 16807) % 2147483647) / 2147483647 - .5) * 2;
  const cor = (x, y) => { const u = Math.floor((x + (y - a / 2) * giro - x0) / mod); return y > a * .1 && y < a * .9 && b[u] === '1' ? 30 : u < -9 || u > 104 ? 90 + ((x * 7 + y * 3) % 60) : 225; };
  for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) { let s = 0, n = 0; for (let k = -desfoque; k <= desfoque; k += .5) { s += cor(x + k + .25, y); n++; } const v = (s / n) * (1 - sombra * (x / l)) + ruido * acaso(), p = (y * l + (vira ? l - 1 - x : x)) * 4; px[p] = px[p + 1] = px[p + 2] = v; px[p + 3] = 255; }
  return m.lerCodigo(px, l, a);
};
const ISBNS = ['9788535914849', '9788532530783', '9788595084742', '9786555320053', '9788535902778', '9780141439518', '9791032305690'].map((s) => { const b = s.slice(0, 12), d = [...b].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0); return b + ((10 - (d % 10)) % 10); });
await t('código de barras: nítido, de cabeça para baixo, desfocado, com ruído, sombra e torto', () => {
  for (const c of ISBNS) for (const o of [{}, { vira: true }, { mod: 2 }, { mod: 2.6, ruido: 12 }, { desfoque: 2 }, { ruido: 25 }, { sombra: .6 }, { giro: .15 }, { mod: 3, desfoque: 1.5, ruido: 15, sombra: .4, giro: .08 }]) assert.equal(foto(c, o), c, `${c} ${JSON.stringify(o)}`);
});
await t('código de barras: sem código, produto comum e ruído não viram livro', () => {
  assert.equal(foto('7891000100103'), null); let sem = 3;
  for (let k = 0; k < 60; k++) { const px = new Uint8ClampedArray(600 * 120 * 4); for (let i = 0; i < px.length; i += 4) { sem = (sem * 16807) % 2147483647; px[i] = px[i + 1] = px[i + 2] = k % 2 ? sem & 255 : ((Math.floor((i / 4 % 600) / (2 + k / 10)) * 2654435761) >>> 24) > 128 ? 220 : 40; } assert.equal(m.lerCodigo(px, 600, 120), null); }
});
await t('ISBN digitado: 13, 10, com traços, X no fim e números errados', () => {
  assert.equal(m.lerIsbn('978-0-306-40615-7'), '9780306406157'); assert.equal(m.lerIsbn('0-306-40615-2'), '9780306406157'); assert.equal(m.lerIsbn('ISBN: 080442957X'), '9780804429573'); assert.equal(m.lerIsbn('9780306406158'), null); assert.equal(m.lerIsbn('1984'), null); assert.equal(m.lerIsbn('dom casmurro'), null);
});
await t('seleção: sem repetição, etiquetas conhecidas e nenhuma vitrine vazia', () => {
  const ids = m.SELECAO.map((l) => l.id); assert.equal(new Set(ids).size, ids.length); const tags = [...m.VITRINES.map((v) => v[0]), ...m.CLIMAS.map((c) => c.id)];
  for (const l of m.SELECAO) { assert(l.titulo && l.autor && l.tags.length, l.id); for (const x of l.tags) assert(tags.includes(x), `${l.id}: ${x}`); }
  for (const x of tags) assert(m.SELECAO.filter((l) => l.tags.includes(x)).length >= 6, x);
});

await t('voz: frases na ordem, sem cortar abreviatura e com posição exata', () => {
  const x = 'O Sr. Lima chegou às 3 h. “Quem é?”, perguntou ela. Ninguém respondeu… E a Dra. Ana saiu!', l = m.cortarFrases(x, 10); assert.ok(l.some((f) => f.t.startsWith('O Sr. Lima chegou'))); assert.ok(l.some((f) => /E a Dra\. Ana saiu!$/.test(f.t))); for (const f of l) assert.equal(x.slice(f.c - 10, f.f - 10).replace(/\s+/g, ' '), f.t); assert.equal(l.map((f) => f.t).join('').replace(/\s/g, ''), x.replace(/\s/g, ''));
  const longa = 'palavra comprida, '.repeat(60), k = m.cortarFrases(longa); assert.ok(k.length > 3 && k.every((f) => f.t.length <= 285)); assert.deepEqual(m.cortarFrases(' * * * '), []); assert.equal(m.cortarFrases('uma palavra que- brou no meio.', 0, true)[0].t, 'uma palavra quebrou no meio.');
  assert.deepEqual(['A chuva não parou e ela foi para casa com os livros.', 'The rain had not stopped and he was in the house.', 'El hombre no había visto a los niños en la calle, pero su madre es así.', 'Oi'].map(m.idiomaDe), ['pt', 'en', 'es', 'pt']);
});
await t('dicionário: só português, sem etimologia nem autores', () => {
  const v = m.lerVerbete('gato', '\n= Português =\n\n\n== Substantivo ==\n\nga.to, masculino\n\nfelino\nO gato dormia. (Fulano, 1999)\n\n=== Sinônimos ===\n\nbichano\n\n== Pronúncia ==\n\n/x/\n\n= Galego =\n\n== Substantivo ==\n\noutro'); assert.deepEqual(v, { palavra: 'gato', classes: [{ nome: 'Substantivo', forma: 'ga·to, masculino', sentidos: ['Felino'] }] }); assert.equal(m.lerVerbete('x', '= Inglês =\n== Verbo ==\n\nabc'), null);
  assert.deepEqual(m.lerVerbete('chuva', '= Português =\n== Substantivo ==\n\nchu.va feminino\n\n(Meteorologia) fenômeno recorrente\nA destruição das florestas causou severas chuvas.\na água que cai\nEnquanto estava lá, pegou muita chuva.').classes, [{ nome: 'Substantivo', forma: 'chu·va feminino', sentidos: ['(Meteorologia) fenômeno recorrente', 'A água que cai'] }]); assert.deepEqual(m.lerVerbete('x', '= Português =\n== Verbo ==\n\nDar um passo.').classes[0].sentidos, ['Dar um passo.']);
  assert.deepEqual(m.lerVerbete('casa', '= Português =\n== Substantivo ==\n\nca.sa, feminino, (Datação: 1221)\n\nconstrução que serve de moradia\nSua casa é muito bonita!\n2004, Olgário Vogt, Abrindo o baú, página: 25\nfamília nobre').classes[0], { nome: 'Substantivo', forma: 'ca·sa, feminino', sentidos: ['Construção que serve de moradia', 'Família nobre'] });
  assert.deepEqual([m.palavraDe(' “Gato, '), m.palavraDe('uma frase longa demais aqui'), m.palavraDe('123')], ['Gato', '', '']); assert.ok(m.parecidas('Corações').includes('coração') && m.parecidas('disse-lhe').includes('disse') && m.parecidas('animais').includes('animal'));
});
await t('trecho do dia: estável no dia e nunca igual ao de ontem', () => {
  const l = [1, 2, 3, 4].map((i) => ({ id: 'm' + i, texto: 't', livro: 'l', rota: '' })); assert.equal(m.trechoDoDia([], '2026-12-27'), null); assert.equal(m.trechoDoDia(l.slice(0, 1), '2026-12-27').id, 'm1'); const vistos = new Set(); for (let d = 1; d < 30; d++) { const dia = `2026-11-${String(d).padStart(2, '0')}`, x = m.trechoDoDia(l, dia); vistos.add(x.id); assert.equal(m.trechoDoDia([...l].reverse(), dia).id, x.id); } assert.equal(vistos.size, 4);
});
await t('resumo do livro: só o que foi registrado', () => {
  assert.deepEqual(m.fatosDoLivro(L({ inicio: '2026-12-01', fim: '2026-12-10' }), [S('2026-12-02', 0, 50, { minutos: 80 }), S('2026-12-03', 50, 60, { livroId: 'b', minutos: 500 })]).map((f) => `${f.valor} ${f.nome}`), ['350 páginas', '10 dias', '1h 20min de leitura']); assert.deepEqual(m.fatosDoLivro(L({ paginas: null }), []), []); assert.equal(m.nomeDaImagem('Coração & Alma: parte 1'), 'Ravenhall Coracao Alma parte 1.jpg');
});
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
// ---- avisos automáticos
const AG = new Date(2026, 11, 28, 12, 0), D = (n) => m.somarDias('2026-12-28', n), SS = (n, h, de = 0, ate = 20, x = {}) => ({ id: `s${n}-${h}-${de}`, livroId: 'a', dia: D(n), quando: new Date(2026, 11, 28 + n, h, 30).getTime(), de, ate, minutos: 30, statusAntes: 'lendo', ...x });
const E = (p = {}, av = {}) => ({ perfil: { nome: 'Paul Teste', foto: null, criadoEm: new Date(2026, 11, 1).getTime() }, livros: [L({ status: 'lendo', titulo: 'Drácula', paginas: 400, paginaAtual: 100 })], sessoes: [], marcas: [], notas: [], lembretes: [], ajustes: { ...m.AJUSTES_PADRAO, avisos: { ...m.AJUSTES_PADRAO.avisos, ...av } }, ...p }), tipos = (l) => l.map((x) => x.tipo), dia = (x) => m.diasEntre('2026-12-28', m.diaDe(new Date(x.quando)));
await t('horário de ler: aprende, dá a volta na meia-noite e não incomoda de madrugada', () => {
  assert.deepEqual(m.horaDeLer([], AG), { min: 1230, conhecida: false }); assert.equal(m.horaDeLer([SS(-1, 19), SS(-2, 19)], AG).conhecida, false);
  assert.deepEqual(m.horaDeLer([1, 2, 3, 4, 5].map((n) => SS(-n, 19)).concat(SS(-3, 8)), AG), { min: 1140, conhecida: true }); assert.equal(m.horaDeLer([1, 2, 3, 4, 5].map((n) => SS(-n, n % 2 ? 23 : 0)), AG).min, 1320); assert.equal(m.horaDeLer([1, 2, 3, 4].map((n) => SS(-n, 6)), AG).min, 480);
});
await t('agenda: um por dia, saudade nos dias certos, sem livro parado cobrando todo dia', () => {
  const l = m.montarAgenda(E({ sessoes: [SS(-1, 20)] }), AG), dias = l.map(dia); assert.equal(new Set(dias).size, dias.length); assert.deepEqual(l.filter((x) => x.tipo === 'volta').map(dia), [2, 6, 13, 29, 59]); assert.ok(l.filter((x) => x.tipo === 'hora').every((x) => dia(x) < 2)); assert.ok(l.every((x) => x.quando > AG.getTime() && !/[{}]|undefined|NaN/.test(x.titulo + x.texto) && x.titulo.length < 60)); assert.ok(l.find((x) => x.tipo === 'volta').texto.includes('Drácula')); assert.equal(l.find((x) => x.tipo === 'volta').rota, '/livro/a');
  assert.deepEqual(m.passosDeVolta(7), [7, 14, 30, 60]); assert.deepEqual(m.montarAgenda(E({ sessoes: [SS(-1, 20)] }, { voltaDias: 5 }), AG).filter((x) => x.tipo === 'volta').map(dia), [4, 13, 29, 59]);
});
await t('agenda: desligar funciona, por tipo e tudo; sem perfil ou estante vazia, silêncio', () => {
  assert.deepEqual(m.montarAgenda(E({}, { ativos: false }), AG), []); assert.deepEqual(m.montarAgenda({ ...E(), perfil: null }, AG), []); assert.deepEqual(m.montarAgenda(E({ livros: [] }), AG), []);
  for (const { id } of [{ id: 'volta' }, { id: 'hora' }, { id: 'semana' }]) assert.ok(!tipos(m.montarAgenda(E({ sessoes: [SS(-1, 20)] }, { tipos: { ...m.AJUSTES_PADRAO.avisos.tipos, [id]: false } }), AG)).includes(id));
});
await t('agenda: meta cumprida cala; meta parcial diz quanto falta; lembrete marcado não duplica', () => {
  const hora = (e) => m.montarAgenda(e, AG).filter((x) => x.tipo === 'hora' && dia(x) === 0); assert.equal(hora(E({ sessoes: [SS(0, 10, 0, 25)] })).length, 0); assert.match(hora(E({ sessoes: [SS(0, 10, 0, 8)] }))[0].titulo, /Faltam 12 páginas/); assert.equal(hora(E({ sessoes: [SS(-1, 10)], lembretes: [{ id: 'x', titulo: 'L', hora: '21:00', dias: [1], ativo: true }] })).length, 0);
});
await t('agenda: sequência em risco, conquista, reta final, semana e trecho', () => {
  const seq = (n, de = 1) => Array.from({ length: n }, (_, i) => SS(-de - i, 20)), h = (e) => m.montarAgenda(e, AG).filter((x) => dia(x) === 0); assert.deepEqual(tipos(h(E({ sessoes: seq(4) }))), ['sequencia']); assert.match(h(E({ sessoes: seq(4) }))[0].titulo + h(E({ sessoes: seq(4) }))[0].texto, /4 dias/); const marco = m.montarAgenda(E({ sessoes: seq(7, 0) }), AG).find((x) => dia(x) === 1); assert.equal(marco.tipo, 'marcos');
  assert.equal(h(E({ sessoes: [SS(-2, 20)], livros: [L({ status: 'lendo', paginas: 400, paginaAtual: 385 })] }))[0].tipo, 'quase'); const s = m.montarAgenda(E({ sessoes: [SS(0, 10, 0, 40), SS(-1, 9, 0, 10), SS(-5, 9, 0, 15)] }), AG).find((x) => x.tipo === 'semana'); assert.equal(new Date(s.quando).getDay(), 0); assert.equal(new Date(s.quando).getHours(), 10); assert.match(s.titulo, /50 páginas/); assert.match(s.texto, /^2 dias lidos, 1 h\. 35 a mais/); assert.equal(m.resumoDaSemana(E(), '2026-12-28'), null);
  const t2 = m.montarAgenda(E({ marcas: [{ id: 'm', livroId: 'a', tipo: 'destaque', texto: 'O corvo pousou devagar sobre a janela.', s: 0, c: 0 }] }, { tipos: { ...m.AJUSTES_PADRAO.avisos.tipos, trecho: true } }), AG).filter((x) => x.tipo === 'trecho'); assert.equal(t2.length, 13); assert.equal(t2[0].rota, '/ler/a?m=m');
});
await t('recados: nenhum com pedaço por preencher', () => { for (const r of [...m.VOLTA.flatMap((g) => [...g.com, ...g.sem]), ...m.LER, ...m.LER_SEM, ...m.SEQUENCIA, ...m.QUASE, ...m.MARCO, ...m.BACKUP]) { const [a, b] = m.preencher(r, { n: 'Paul', l: 'Drácula', p: '5', f: '3 páginas', d: '4', e: '5' }); assert.ok(a && b && !/[{}]/.test(a + b)); assert.ok(a.length <= 48, a); } });
await t('previsão pelo ritmo recente e páginas por dia até a data', () => {
  const l = L({ status: 'lendo', paginas: 200, paginaAtual: 100 }), h = '2026-12-28'; assert.deepEqual(m.prever(l, [SS(-4, 20, 0, 50), SS(0, 9, 50, 100)], h), { dias: 5, dia: '2027-01-02', porDia: 20 }); assert.equal(m.prever(l, [SS(-40, 20, 0, 100)], h), null); assert.equal(m.prever({ ...l, status: 'concluido' }, [SS(0, 9)], h), null); assert.equal(m.prever(l, [SS(-2, 20, 0, 20)], h).porDia, 10);
  assert.equal(m.porDiaAte(l, '2027-01-06', h), 10); assert.equal(m.porDiaAte(l, h, h), 100); assert.equal(m.porDiaAte(l, '2026-12-27', h), null); assert.deepEqual([0, 1, 3, 5, 6].map((n) => m.emQueDia(m.somarDias(h, n), h)), ['hoje', 'amanhã', 'na quinta', 'no sábado', 'no domingo']); assert.equal(m.emQueDia('2027-01-12', h), 'em 12 de janeiro');
});
await t('backup leva as escolhas de notificação e a data do livro, e conserta o que vier estranho', async () => { const b = await m.lerBackup(arq({ ...base, ajustes: { avisos: { ativos: false, tipos: { volta: false, hora: 'x' }, voltaDias: 99 } }, livros: [L({ prazo: '2027-01-10' })] })); assert.equal(b.ajustes.avisos.ativos, false); assert.equal(b.ajustes.avisos.tipos.volta, false); assert.equal(b.ajustes.avisos.tipos.hora, true); assert.equal(b.ajustes.avisos.voltaDias, 14); assert.equal(b.livros[0].prazo, '2027-01-10'); });
await t('valores estranhos no backup são normalizados', async () => { const b = await m.lerBackup(arq({ ...base, ajustes: { cor: 'neon', metaDiaria: -5 }, livros: [L({ paginaAtual: 9999, status: '?', avaliacao: 40, inicio: 'ontem' })] })); assert.equal(b.livros[0].paginaAtual, 350); assert.equal(b.livros[0].status, 'quero'); assert.equal(b.livros[0].avaliacao, 5); assert.equal(b.livros[0].inicio, null); assert.equal(b.ajustes.cor, 'roxo'); assert.equal(b.ajustes.metaDiaria, 1); });
await t('notas: links, negrito, tarefas e listas', () => {
  const v = (s) => m.lerPartes(s).map((p) => [p.t, p.s, p.url].filter((x) => x !== undefined && x !== '')); assert.deepEqual(v('veja https://a.com/x(1), e www.b.com.'), [['texto', 'veja '], ['elo', 'https://a.com/x(1)'], ['texto', ', e '], ['elo', 'https://www.b.com'], ['texto', '.']]); assert.deepEqual(v('(https://a.com/p) **forte** [Meu site](https://c.com/q)'), [['texto', '('], ['elo', 'https://a.com/p'], ['texto', ') '], ['forte', 'forte'], ['texto', ' '], ['elo', 'Meu site', 'https://c.com/q']]);
  for (const s of ['a\n- [ ] b https://x.com\n- [x] c\n- d\n\n**e**', '', '\n\n']) assert.equal(m.lerTexto(s).map((l) => { const c = s.slice(l.ini, l.fim); for (const p of l.partes) assert.ok(p.ini >= l.ini && p.fim <= l.fim); return c; }).join('\n'), s);
  const s = '- [ ] um\n- [x] dois\n- tres', l = m.lerTexto(s); assert.deepEqual(l.map((x) => x.t), ['tarefa', 'feita', 'item']); assert.equal(m.virarTarefa(s, l[0]), '- [x] um\n- [x] dois\n- tres'); assert.equal(m.virarTarefa(s, l[1]), '- [ ] um\n- [ ] dois\n- tres'); assert.equal(m.textoLimpo(s + '\n[N](https://a.com) **b**'), '☐ um\n☑ dois\n• tres\nN: https://a.com b');
  assert.equal(m.marcarLinhas('a\nb', 0, 3, '- [ ] ')[0], '- [ ] a\n- [ ] b'); assert.equal(m.marcarLinhas('- [ ] a\n- [ ] b', 0, 15, '- [ ] ')[0], 'a\nb'); assert.equal(m.marcarLinhas('- a', 3, 3, '- [ ] ')[0], '- [ ] a'); assert.deepEqual(m.marcarLinhas('', 0, 0, '- [ ] '), ['- [ ] ', 6, 6]);
  assert.deepEqual(m.continuarLista('- [x] a', '- [x] a\n', 8), ['- [x] a\n- [ ] ', 14]); assert.deepEqual(m.continuarLista('- a\n- ', '- a\n- \n', 7), ['- a\n', 4]); assert.equal(m.continuarLista('a', 'a\n', 2), null);
  assert.equal(m.endereco('javascript:alert(1)'), null); assert.equal(m.endereco('site.com/a'), 'https://site.com/a'); assert.equal(m.endereco('nada'), null); assert.equal(m.nomeCurto('https://www.a.com/pt/'), 'a.com/pt'); assert.equal(m.escreverElo('a]b\nc', 'https://x.com/a(1)'), '[a b c](https://x.com/a(1%29)');
});
await t('juntar mantém o mais recente e não duplica', () => { const r = m.juntar({ livros: [L({ atualizadoEm: 5 })], sessoes: [S('2026-01-01', 0, 5)], marcas: [{ id: 'm1' }], notas: [{ id: 'n', atualizadoEm: 5 }], lembretes: [], desafios: [{ id: 'd' }], conquistas: { 'livros-1': '2026-01-02' }, jornada: { semanas: [], visto: 0 } }, { livros: [L({ atualizadoEm: 3 }), L({ id: 'b' })], sessoes: [S('2026-01-01', 0, 5)], capas: [], marcas: [{ id: 'm1' }, { id: 'm2' }], leituras: [{ id: 'a' }, { id: 'b' }], notas: [{ id: 'n', atualizadoEm: 3 }, { id: 'n2', atualizadoEm: 1 }], lembretes: [{ id: 'l' }], desafios: [{ id: 'd' }, { id: 'e' }], conquistas: { 'livros-1': '2026-05-05', 'horas-1': '2026-05-05' }, jornada: { semanas: [], visto: 0 }, arquivos: [{ id: 'a' }, { id: 'b' }] }); assert.deepEqual([r.desafios.map((x) => x.id).join(), r.conquistas], ['d,e', { 'livros-1': '2026-01-02', 'horas-1': '2026-05-05' }]); assert.deepEqual([r.marcas.length, r.leituras.length, r.notas.map((n) => n.id).join(), r.lembretes.length], [1, 1, 'n2', 1]); assert.deepEqual(r.livros.map((l) => l.id), ['b']); assert.equal(r.sessoes.length, 0); assert.equal(r.novos, 1); });
await t('juntar não solta nem esquece o arquivo do livro', () => {
  const A = { formato: 'epub', nome: 'x', tamanho: 1 }, vazio = { sessoes: [], marcas: [], notas: [], lembretes: [], desafios: [], conquistas: {}, jornada: { semanas: [], visto: 0 } }, bk = { ...vazio, capas: [], leituras: [] };
  assert.deepEqual(m.juntar({ ...vazio, livros: [L({ atualizadoEm: 1, arquivo: A })] }, { ...bk, livros: [L({ atualizadoEm: 9 })], arquivos: [] }).livros[0].arquivo, A);
  const r = m.juntar({ ...vazio, livros: [L({ atualizadoEm: 9, titulo: 'Meu' })] }, { ...bk, livros: [L({ atualizadoEm: 1, arquivo: A })], arquivos: [{ id: L({}).id }] }); assert.deepEqual([r.livros[0].titulo, r.livros[0].arquivo, r.arquivos.length], ['Meu', A, 1]);
});
const TODO = [0, 1, 2, 3, 4, 5, 6], IT = (id, de, ate, feito = null) => ({ livroId: id, titulo: id, autor: '', de, ate, feito }), DS = (o) => ({ id: 'd', tipo: 'mes', inicio: '2026-12-01', fim: '2026-12-31', minutos: 30, dias: TODO, itens: [IT('a', 0, 300)], lembrar: '', criadoEm: 1, ganhoEm: null, visto: false, ...o });
await t('desafio: prazo de cada troféu, inclusive em fim de mês', () => {
  assert.deepEqual(['semana', 'mes', 'trimestre', 'semestre', 'ano'].map((x) => m.fimDe(x, '2026-12-28')), ['2027-01-03', '2027-01-27', '2027-03-27', '2027-06-27', '2027-12-27']); assert.equal(m.fimDe('mes', '2027-01-31'), '2027-02-28'); assert.equal(m.fimDe('mes', '2027-02-01'), '2027-02-28'); assert.equal(m.fimDe('ano', '2028-02-29'), '2029-02-28');
});
await t('desafio: o plano diz quando cada livro termina e oferece saídas', () => {
  const p = [{ id: 'a', de: 0, resta: 100, porHora: 40 }, { id: 'b', de: 20, resta: 60, porHora: 40 }]; // 150 e 90 minutos
  assert.deepEqual(m.planejar(p, 30, TODO, '2026-12-28').linhas.map((x) => [x.inicio, x.fim]), [['2026-12-28', '2027-01-01'], ['2027-01-02', '2027-01-04']]);
  assert.equal(m.planejar(p, 30, [6], '2026-12-28').fim, '2027-02-20'); assert.equal(m.planejar(p, 5, [], '2026-12-28').fim, null); assert.equal(m.planejar([{ id: 'x', resta: 99999, porHora: 8 }], 5, TODO, '2026-12-28').fim, null);
  assert.equal(m.minutosQueCabem(240, '2026-12-28', '2027-01-03', TODO), 35); assert.equal(m.ateOndeDa(p, 30, '2026-12-28', '2027-01-03', TODO), 60); assert.equal(m.ateOndeDa(p, 60, '2026-12-28', '2027-01-03', TODO), null);
});
await t('desafio: velocidade vem das leituras com tempo, senão é a padrão', () => {
  const s = (l, n, min) => ({ livroId: l, de: 0, ate: n, minutos: min, dia: '2026-12-01', quando: 1 }); assert.deepEqual(m.velocidade([]), { porHora: 40, base: 'padrao' }); assert.deepEqual(m.velocidade([s('a', 30, 30), s('b', 10, 30)], 'a'), { porHora: 60, base: 'livro' }); assert.deepEqual(m.velocidade([s('b', 20, 30)], 'a'), { porHora: 40, base: 'geral' }); assert.equal(m.velocidade([s('b', 9000, 30)]).porHora, 200);
});
await t('desafio: andamento, situação e leitura do dia', () => {
  const l = [L({ id: 'a', paginas: 300, paginaAtual: 150, status: 'lendo' })], a = m.andamento(DS(), l, [], '2026-12-16'); assert.deepEqual([a.parte, a.faltamDias, a.situacao, a.hoje.paginas, a.previsto], [.5, 16, 'folga', 20, '2026-12-23']);
  const s = [{ livroId: 'a', dia: '2026-12-16', de: 150, ate: 175, minutos: 0, quando: 1 }], b = m.andamento(DS(), [L({ id: 'a', paginas: 300, paginaAtual: 175, status: 'lendo' })], s, '2026-12-16'); assert.deepEqual([b.hoje.lidas, b.hoje.paginas, b.previsto], [25, 20, '2026-12-23']);
  assert.equal(m.andamento(DS(), l, [], '2026-12-28').situacao, 'apertado'); assert.equal(m.andamento(DS(), l, [], '2026-12-30').situacao, 'dificil'); assert.equal(m.andamento(DS(), l, [], '2027-01-01').situacao, 'encerrado'); assert.equal(m.andamento(DS({ dias: [1] }), l, [], '2026-12-16').hoje.livre, true); assert.equal(m.andamento(DS(), [], [], '2026-12-16').linhas[0].livro, null);
});
await t('desafio: troféu só no prazo, desfaz no mesmo dia e depois é para sempre', () => {
  const fim = L({ id: 'a', status: 'concluido', paginaAtual: 300, paginas: 300, fim: '2026-12-20' }), lendo = L({ id: 'a', status: 'lendo', paginaAtual: 200, paginas: 300 }), g = m.conferir([DS()], [fim], '2026-12-20'); assert.deepEqual([g[0].ganhoEm, g[0].itens[0].feito], ['2026-12-20', '2026-12-20']); assert.equal(m.conferir(g, [fim], '2026-12-20'), g);
  assert.equal(m.conferir(g, [lendo], '2026-12-20')[0].ganhoEm, null); assert.equal(m.conferir(g, [lendo], '2026-12-21'), g); assert.equal(m.conferir(g, [], '2026-12-21'), g);
  const tarde = [DS()]; assert.equal(m.conferir(tarde, [{ ...fim, fim: '2027-01-02' }], '2027-01-02'), tarde); assert.equal(m.conferir([DS({ itens: [IT('a', 0, 120)] })], [lendo], '2026-12-05')[0].ganhoEm, '2026-12-05'); const some = [DS()]; assert.equal(m.conferir(some, [], '2026-12-05'), some);
});
const dd = (ini, l) => l.map((n) => m.somarDias(ini, n)), W = (inicio, n = 3) => ({ inicio, feita: m.somarDias(inicio, n) });
await t('conquistas saem dos registros e não se repetem', () => {
  const e = { livros: [L({ id: 'a', status: 'concluido', genero: 'Terror' }), L({ id: 'b', status: 'concluido', genero: 'terror ' })], sessoes: [S('2026-01-01', 0, 60), S('2026-01-02', 60, 170), S('2026-01-03', 170, 171)], marcas: [{ tipo: 'destaque' }, { tipo: 'marcador' }], notas: [], semanas: [0, 1, 2, 3].map((n) => W(m.somarDias('2026-02-01', n * 8))) }, v = m.medidas(e);
  assert.deepEqual([v.paginas, v.livros, v.sequencia, v.trechos, v.generos, v.trofeus, v.constante, v.perfeita, v.maratona], [171, 2, 3, 1, 1, 2, 4, 0, 110]); const n = m.novasConquistas(v, {}).map((x) => `${x.c.id}-${x.nivel}`); assert.ok(['paginas-1', 'livros-1', 'sequencia-1', 'trofeus-1', 'constante-1', 'maratona-1'].every((x) => n.includes(x))); assert.equal(m.novasConquistas(v, Object.fromEntries(n.map((x) => [x, '2026-01-01']))).length, 0);
});
await t('semana vale com 4 dias em 7, a partir do dia em que se lê', () => {
  const c = (l, g = [], h = '2026-12-31') => m.contarSemanas(l, g, h).semanas; assert.deepEqual(c(dd('2026-12-03', [0, 2, 4, 6])), [{ inicio: '2026-12-03', feita: '2026-12-09' }]); assert.equal(c(dd('2026-12-03', [0, 2, 4, 7])).length, 0); assert.equal(c(dd('2026-12-01', [...Array(28).keys()])).length, 4);
  assert.deepEqual(c(dd('2026-12-01', [0, 5, 7, 8, 9, 10])), [W('2026-12-08')], 'semana ruim não atrapalha a seguinte'); assert.equal(c([]).length, 0); assert.equal(m.contarSemanas(dd('2026-12-29', [0, 1, 2, 3]), [], '2026-12-30').semanas.length, 0, 'dia no futuro não conta');
  assert.deepEqual(m.diasLidos([S('2026-01-01', 0, 1), { ...S('2026-01-02', 5, 5), minutos: 6 }, { ...S('2026-01-03', 5, 5), minutos: 3 }, S('2026-01-04', 9, 2)]), ['2026-01-01', '2026-01-02']);
});
await t('semana guardada nunca se perde; só a de hoje pode ser desfeita', () => {
  const g = [W('2026-12-01')]; assert.deepEqual(m.contarSemanas([], g, '2026-12-20').semanas, g); assert.deepEqual(m.contarSemanas(dd('2026-12-01', [0, 1, 2]), g, '2026-12-04').semanas, []); assert.deepEqual(m.contarSemanas(dd('2026-12-01', [0, 1, 2]), g, '2026-12-05').semanas, g); assert.equal(m.contarSemanas(dd('2026-11-29', [0, 1, 2, 3, 4, 5]), g, '2026-12-20').semanas.length, 1);
});
await t('a semana diz o que falta, quando decide e quando não dá mais', () => {
  const r = (l, h) => { const a = m.contarSemanas(dd('2026-12-01', l), [], h).atual; return a && m.ritmoDaSemana(a, h); }; assert.deepEqual(r([0], '2026-12-01'), { falta: 3, restam: 6, leuHoje: true, decide: false, possivel: true }); assert.deepEqual(r([0, 1], '2026-12-06'), { falta: 2, restam: 2, leuHoje: false, decide: true, possivel: true }); assert.equal(r([0], '2026-12-06').possivel, false); assert.equal(r([0], '2026-12-08'), null); assert.equal(r([0, 1, 2, 3], '2026-12-05').falta, 0);
});
await t('troféus pelas semanas, data prevista e segunda volta', () => {
  assert.deepEqual([0, 1, 3, 4, 13, 26, 51, 52, 53, 56, 104].map((n) => m.TROFEUS_SEMANAS.map((t) => m.vezes(t.id, n)).join('')), ['00000', '10000', '10000', '11000', '11100', '11110', '11110', '11111', '21111', '22111', '22222']);
  const s = [...Array(4).keys()].map((n) => W(m.somarDias('2026-11-01', n * 7))), p = m.proximo(s, null, '2026-12-28'); assert.deepEqual([p.t.id, p.feitas, p.faltam, p.ate], ['trimestre', 4, 9, '2027-02-28']); assert.equal(m.ganhoEm('mes', s), '2026-11-25'); assert.equal(m.ganhoEm('ano', s), null);
  const a = m.contarSemanas(dd('2026-12-27', [0, 1]), [], '2026-12-28'), q = m.proximo(a.semanas, a.atual, '2026-12-28'); assert.deepEqual([q.t.id, q.parte, q.ate], ['semana', .5, '2027-01-02']); assert.deepEqual(m.novosTrofeus(0, 4).map((x) => x.id), ['semana', 'mes']); assert.deepEqual(m.novosTrofeus(4, 5), []); assert.deepEqual(m.novosTrofeus(52, 53).map((x) => x.id), ['semana']);
  assert.equal(m.corrida([W('2026-01-01'), W('2026-01-10'), W('2026-01-20')]), 2); assert.equal(m.perfeitas([W('2026-01-01')], dd('2026-01-01', [0, 1, 2, 3, 4, 5, 6])), 1);
});
await t('avisos da semana: um dia antes, no dia que decide, e silêncio quando já vale', () => {
  const livro = L({ id: 'a', titulo: 'Drácula', paginas: 300, paginaAtual: 30, status: 'lendo' }), s = (l) => l.map((n) => S(m.somarDias('2026-12-01', n), n * 5, n * 5 + 5)), e = (l, x = {}) => ({ livros: [livro], sessoes: s(l), marcas: [], notas: [], lembretes: [], perfil: { nome: 'Paul', foto: null, criadoEm: 1 }, ajustes: { ...m.AJUSTES_PADRAO, avisos: { ...m.AJUSTES_PADRAO.avisos, tipos: { ...m.AJUSTES_PADRAO.avisos.tipos, ...x.tipos } } }, desafios: x.d ?? [], jornada: { semanas: x.s ?? [], visto: 0 } }), ver = (l, x, tipo = 'desafio') => m.montarAgenda(e(l, x), new Date(2026, 11, 2, 22)).filter((y) => y.tipo === tipo).map((y) => ({ ...y, d: m.diaDe(new Date(y.quando)) }));
  assert.deepEqual(ver([0, 1]).map((x) => x.d), ['2026-12-06'], 'no dia da saudade só o que decide fala'); const v = ver([0, 1], { s: [W('2026-11-01')], tipos: { volta: false } }); assert.deepEqual(v.map((x) => x.d), ['2026-12-05', '2026-12-06']); assert.match(v[0].titulo + v[0].texto, /2 dias/); assert.match(v[1].titulo + v[1].texto, /decide|escapar/); assert.ok(v.every((x) => !/\{|undefined/.test(x.titulo + x.texto))); assert.match(ver([0, 1])[0].titulo, /A Pluma de Bronze está por um fio/); assert.equal(ver([0, 1], { tipos: { desafio: false } }).length, 0); assert.equal(ver([0, 1, -1, -2], {}).length, 0);
  const pl = ver([0, 1], { d: [DS({ lembrar: '19:00', inicio: '2026-12-01' })] }, 'plano'); assert.ok(pl.length > 3 && pl.every((x) => x.rota === '/plano/d' && !/\{|undefined/.test(x.titulo + x.texto))); assert.match(pl.map((x) => x.titulo).join('|'), /Metade do prazo[\s\S]*Último dia do seu plano[\s\S]*O prazo acabou/);
});
await t('backup leva semanas, planos e conquistas e recusa o que vier estranho', async () => { const b = await m.lerBackup(arq({ ...base, livros: [L()], desafios: [DS(), { id: 'x', itens: [] }, DS({ id: 'y', minutos: -4, dias: ['a'], lembrar: '99:00', tipo: '?' })], conquistas: { 'livros-1': '2026-01-01', 'livros-9': '2026-01-01', 'horas-1': 'ontem' } })); assert.deepEqual(b.desafios[0], DS()); assert.deepEqual([b.desafios.length, b.desafios[1].minutos, b.desafios[1].dias.length, b.desafios[1].lembrar, b.desafios[1].tipo], [2, 5, 7, '', 'semana']); assert.deepEqual(b.conquistas, { 'livros-1': '2026-01-01' }); const j = (await m.lerBackup(arq({ ...base, livros: [L()], jornada: { semanas: [W('2026-02-01'), W('2026-01-01'), W('2026-01-03'), { inicio: 'x' }], visto: 9 } }))).jornada; assert.deepEqual(j, { semanas: [W('2026-01-01'), W('2026-02-01')], visto: 2 }); assert.deepEqual((await m.lerBackup(arq({ ...base, livros: [L()] }))).jornada, { semanas: [], visto: 0 }); assert.equal(m.juntarJornadas(j, { semanas: [W('2026-01-02'), W('2026-03-01')], visto: 0 }).semanas.length, 3); });
await t('trecho do livro: pula ficha e sumário e termina no fim de uma frase', () => {
  const f = 'A chuva batia na janela da pensão enquanto ela contava as moedas. ', t = f.repeat(30), r = m.recortar(t); assert.ok(r.length > 400 && r.length <= 1100 && r.endsWith('moedas.')); assert.equal(m.recortar('Todos os direitos reservados. ' + t), null); assert.equal(m.recortar('Sumário\n' + t), null); assert.equal(m.recortar('curto'), null); assert.equal(m.recortar('Capítulo ........ 12\n'.repeat(60)), null); assert.equal(m.recortar('palavra '.repeat(200)), null); assert.equal(m.recortar(f.repeat(9)), f.repeat(9).trim()); assert.ok(m.recortar('CAPÍTULO I\nA chegada\n' + t).startsWith('A chuva')); assert.equal(m.juntarLinhas('A noite caiu sobre a vi-\nla inteira e ninguém mais\nsaiu.\nPela manhã a neve cobria o'), 'A noite caiu sobre a vila inteira e ninguém mais saiu.\nPela manhã a neve cobria o');
});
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
