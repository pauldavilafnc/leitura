import { arrumarFoco } from '../tipos/foco';
import type { Ajustes, Capa, Desafio, Foto, FotoNota, ItemDesafio, Lembrete, Livro, Nota, Perfil, Sessao } from '../tipos/modelos';
import { AJUSTES_PADRAO, SECOES_INICIO, FUNDOS_NOTA, STATUS, TIPOS_AVISO, TIPOS_NOTA } from '../tipos/modelos';
import { CORES, COR_NOVA } from '../temas/cores';
import { CONFIG } from '../config';
import { ler, lerTodos } from '../db/banco';
import { juntarJornadas, semSobrar, type Jornada, type Semana } from './jornada';
import { CONQUISTAS, TIPOS, type Guardadas } from './desafios';
import { arrumarPrefs, CORES_DESTAQUE, type ArquivoLivro, type Formato, type Leitura, type Marca } from '../leitor/tipos';
import { diaDe } from './datas';
import { abrirZip, criarZip } from './zip';
import { decifrar, ehCifrado } from './senha';
import { deDataUrl, paraDataUrl } from './imagem';

const FORMATO = `${CONFIG.idInterno}/backup`;
const VERSAO = 3;
type CapaTexto = Record<'cheia' | 'mini' | 'original', string>;

export interface Backup {
  formato: string; versao: number; criadoEm: string; app: string;
  perfil: { nome: string; foto: string | null; criadoEm: number } | null;
  ajustes: Ajustes; livros: Livro[]; sessoes: Sessao[]; capas: Record<string, CapaTexto>;
  marcas: Marca[]; leituras: Leitura[]; notas: Nota[]; lembretes: Lembrete[]; desafios: Desafio[]; conquistas: Guardadas; jornada: Jornada;
  /** Imagens das notas. */ fotos?: Record<string, { cheia: string; mini: string }>;
  /** Só a lista. Os arquivos em si vão no pacote ZIP, na pasta arquivos/. */
  arquivos: { id: string; formato: Formato; nome: string; tamanho: number }[];
}
export interface BackupLido { perfil: Perfil | null; ajustes: Ajustes; livros: Livro[]; sessoes: Sessao[]; capas: Capa[]; marcas: Marca[]; leituras: Leitura[]; notas: Nota[]; lembretes: Lembrete[]; desafios: Desafio[]; conquistas: Guardadas; jornada: Jornada; fotos: Foto[]; arquivos: ArquivoLivro[]; criadoEm: Date | null }

export async function gerarBackup(perfil: Perfil | null, ajustes: Ajustes, livros: Livro[], sessoes: Sessao[], marcas: Marca[]): Promise<Blob> {
  const capas: Backup['capas'] = {};
  const daEstante = new Set(livros.map((l) => l.id)); // sem as capas do que está na lixeira
  for (const c of await lerTodos<Capa>('capas')) if (daEstante.has(c.id))
    capas[c.id] = { cheia: await paraDataUrl(c.cheia), mini: await paraDataUrl(c.mini), original: await paraDataUrl(c.original) };
  const fotos: NonNullable<Backup['fotos']> = {}, usadas = new Set((await lerTodos<Nota>('notas')).flatMap((n) => n.fotos?.map((f) => f.id) ?? []));
  for (const f of await lerTodos<Foto>('fotos')) if (usadas.has(f.id)) fotos[f.id] = { cheia: await paraDataUrl(f.cheia), mini: await paraDataUrl(f.mini) };
  const b: Backup = {
    formato: FORMATO, versao: VERSAO, criadoEm: new Date().toISOString(), app: `${CONFIG.nome} ${CONFIG.versao}`,
    perfil: perfil && { nome: perfil.nome, criadoEm: perfil.criadoEm, foto: perfil.foto ? await paraDataUrl(perfil.foto) : null },
    ajustes, livros, sessoes, capas, marcas, leituras: await lerTodos<Leitura>('leituras'), notas: await lerTodos<Nota>('notas'), lembretes: await lerTodos<Lembrete>('lembretes'),
    desafios: (await ler<Desafio[]>('chaves', 'desafios')) ?? [], conquistas: (await ler<Guardadas>('chaves', 'conquistas')) ?? {}, jornada: (await ler<Jornada>('chaves', 'jornada')) ?? { semanas: [], visto: 0 },
    fotos, arquivos: livros.flatMap((l) => (l.arquivo ? [{ id: l.id, ...l.arquivo }] : [])),
  };
  return new Blob([JSON.stringify(b)], { type: 'application/json' });
}

/** Pacote completo: o mesmo JSON, como índice, mais os livros importados. */
export async function gerarPacote(json: Blob, livros: Livro[], ler: (id: string) => Promise<ArquivoLivro | undefined>): Promise<Blob> {
  const itens = [{ nome: 'dados.json', dados: json }];
  for (const l of livros) if (l.arquivo) { const a = await ler(l.id); if (a) itens.push({ nome: `arquivos/${l.id}.${a.formato}`, dados: a.blob }); }
  return criarZip(itens);
}
/** Aceita o JSON ou o pacote ZIP. */
export async function lerBackup(arquivo: Blob, senha?: string): Promise<BackupLido> {
  if ((await arquivo.slice(0, 2).text()) !== 'PK') return lerJson(arquivo, senha);
  const z = await abrirZip(arquivo); if (!z.tem('dados.json')) throw new Error(`Esse ZIP não é um pacote do ${CONFIG.nome}.`);
  const b = await lerJson(await z.blob('dados.json'), senha);
  for (const l of b.livros) if (l.arquivo) { const n = `arquivos/${l.id}.${l.arquivo.formato}`; if (z.tem(n)) b.arquivos.push({ id: l.id, blob: await z.blob(n), formato: l.arquivo.formato, nome: l.arquivo.nome, indice: null }); }
  return b;
}

/* ---- validação: nada é gravado antes de o arquivo inteiro passar por aqui ---- */
const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const txt = (v: unknown, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
const int = (v: unknown, min: number, max: number, padrao: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : padrao);
const diaOk = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null);
const um = <T extends string>(v: unknown, lista: readonly T[], padrao: T): T => (lista.includes(v as T) ? (v as T) : padrao);
const idOk = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 80;
const secoes = (v: unknown) => SECOES_INICIO.map((s) => s.id).filter((s) => Array.isArray(v) && v.includes(s)).sort((x, y) => (v as string[]).indexOf(x) - (v as string[]).indexOf(y));
function avisosDe(v: unknown): Ajustes['avisos'] { const P = AJUSTES_PADRAO.avisos, x = obj(v) ? v : {}, t = obj(x.tipos) ? x.tipos : {}, tipos = { ...P.tipos }; for (const { id } of TIPOS_AVISO) if (typeof t[id] === 'boolean') tipos[id] = t[id] as boolean; return { ativos: x.ativos !== false, tipos, voltaDias: int(x.voltaDias, 2, 14, P.voltaDias) }; }
const status = STATUS.map((s) => s.id);

async function lerJson(arquivo: Blob, senha?: string): Promise<BackupLido> {
  let d: unknown;
  try { d = JSON.parse(await arquivo.text()); } catch { throw new Error('Esse arquivo não é um JSON válido.'); }
  if (obj(d) && ehCifrado(d)) d = JSON.parse(await decifrar(d, senha));
  if (!obj(d) || d.formato !== FORMATO) throw new Error(`Esse arquivo não é um backup do ${CONFIG.nome}.`);
  if (typeof d.versao !== 'number' || d.versao > VERSAO) throw new Error('Esse backup foi feito em uma versão mais nova. Atualize o aplicativo primeiro.');
  if (!Array.isArray(d.livros) || !Array.isArray(d.sessoes)) throw new Error('O backup está incompleto: faltam os livros ou o histórico.');

  const capasTexto = obj(d.capas) ? d.capas : {};
  const capas: Capa[] = [];
  const agora = Date.now();
  const livros = d.livros.map((l, i): Livro => {
    if (!obj(l) || !idOk(l.id) || !txt(l.titulo).trim()) throw new Error(`O livro número ${i + 1} do backup está corrompido.`);
    let capa = 0;
    const ct = capasTexto[l.id];
    if (obj(ct)) {
      try { capas.push({ id: l.id, cheia: deDataUrl(txt(ct.cheia, Infinity)), mini: deDataUrl(txt(ct.mini, Infinity)), original: deDataUrl(txt(ct.original, Infinity)) }); capa = int(l.capa, 1, 1e15, 1); }
      catch { throw new Error(`A capa de "${txt(l.titulo, 60)}" está corrompida no backup.`); }
    }
    const paginas = int(l.paginas, 0, 99999, 0) || null;
    return {
      id: l.id, titulo: txt(l.titulo, 300), autor: txt(l.autor, 300), descricao: txt(l.descricao), genero: txt(l.genero, 80), editora: txt(l.editora, 200),
      ano: int(l.ano, -3000, 3000, 0) || null, paginas, paginaAtual: int(l.paginaAtual, 0, paginas ?? 99999, 0),
      inicio: diaOk(l.inicio), fim: diaOk(l.fim), status: um(l.status, status, 'quero'), avaliacao: int(l.avaliacao, 0, 5, 0), favorito: l.favorito === true,
      observacoes: txt(l.observacoes), tipo: um(l.tipo, ['fisico', 'digital'] as const, 'fisico'), capa,
      ...(txt(l.isbn) && { isbn: txt(l.isbn, 13) }), ...(txt(l.obra) && { obra: txt(l.obra, 40) }), ...(diaOk(l.prazo) && { prazo: diaOk(l.prazo) }),
      ...(obj(l.arquivo) && { arquivo: { formato: um(l.arquivo.formato, ['epub', 'pdf', 'txt'] as const, 'epub'), nome: txt(l.arquivo.nome, 300), tamanho: int(l.arquivo.tamanho, 0, 9e15, 0) } }),
      criadoEm: int(l.criadoEm, 0, 9e15, agora), atualizadoEm: int(l.atualizadoEm, 0, 9e15, agora),
    };
  });
  const ids = new Set(livros.map((l) => l.id));
  if (ids.size !== livros.length) throw new Error('O backup tem livros repetidos com a mesma identificação.');
  const sessoes = d.sessoes.map((s, i): Sessao => {
    const dia = obj(s) ? diaOk(s.dia) : null;
    if (!obj(s) || !idOk(s.id) || !idOk(s.livroId) || !dia) throw new Error(`O registro de leitura número ${i + 1} está corrompido.`);
    return { id: s.id, livroId: s.livroId, dia, quando: int(s.quando, 0, 9e15, agora), de: int(s.de, 0, 99999, 0), ate: int(s.ate, 0, 99999, 0), minutos: int(s.minutos, 0, 1440, 0), statusAntes: um(s.statusAntes, status, 'lendo') };
  }).filter((s) => ids.has(s.livroId));

  const lista = (v: unknown) => (Array.isArray(v) ? v.filter(obj) : []);
  const marcas = lista(d.marcas).flatMap((m): Marca[] => (idOk(m.id) && idOk(m.livroId) && ids.has(m.livroId) ? [{
    id: m.id, livroId: m.livroId, tipo: um(m.tipo, ['marcador', 'destaque'] as const, 'marcador'), s: int(m.s, 0, 1e6, 0), c: int(m.c, 0, 1e9, 0), f: int(m.f, 0, 1e9, 0),
    texto: txt(m.texto), nota: txt(m.nota), cor: um(m.cor, CORES_DESTAQUE, 'amarelo'), favorito: m.favorito === true, pagina: int(m.pagina, 0, 99999, 0), criadoEm: int(m.criadoEm, 0, 9e15, agora),
  }] : []));
  const leituras = lista(d.leituras).flatMap((x): Leitura[] => (idOk(x.id) && ids.has(x.id) && obj(x.lugar) ? [{ id: x.id, lugar: { s: int(x.lugar.s, 0, 1e6, 0), c: int(x.lugar.c, 0, 1e9, 0) }, prefs: obj(x.prefs) ? arrumarPrefs(x.prefs) : null, quando: int(x.quando, 0, 9e15, 0) }] : []));

  const fotos: Foto[] = []; if (obj(d.fotos)) for (const [id, f] of Object.entries(d.fotos)) if (idOk(id) && obj(f)) try { fotos.push({ id, cheia: deDataUrl(txt(f.cheia, Infinity)), mini: deDataUrl(txt(f.mini, Infinity)) }); } catch { /* foto estragada: a nota entra sem ela */ }
  const temFoto = new Set(fotos.map((f) => f.id)), fotosDe = (v: unknown): FotoNota[] => lista(v).flatMap((f) => (idOk(f.id) && temFoto.has(f.id) ? [{ id: f.id, l: int(f.l, 1, 20000, 1), a: int(f.a, 1, 20000, 1) }] : [])).slice(0, 30);
  const notas = lista(d.notas).flatMap((n): Nota[] => (idOk(n.id) ? [{
    id: n.id, tipo: um(n.tipo, TIPOS_NOTA.map((t) => t.id), 'nota'), titulo: txt(n.titulo, 300), texto: txt(n.texto, 200000), livroId: idOk(n.livroId) && ids.has(n.livroId) ? n.livroId : null, pagina: int(n.pagina, 0, 99999, 0) || null,
    tags: Array.isArray(n.tags) ? n.tags.filter((t): t is string => typeof t === 'string' && !!t.trim()).map((t) => t.slice(0, 40)).slice(0, 30) : [], favorito: n.favorito === true, ...(n.fixada === true ? { fixada: true } : {}), ...(n.arquivada === true ? { arquivada: true } : {}), ...(typeof n.ordem === 'number' && Number.isFinite(n.ordem) ? { ordem: n.ordem } : {}), ...(fotosDe(n.fotos).length ? { fotos: fotosDe(n.fotos) } : {}), ...(FUNDOS_NOTA.some((f) => f.id === n.fundo) ? { fundo: um(n.fundo, FUNDOS_NOTA.map((f) => f.id), 'branco') } : {}), dia: diaOk(n.dia) ?? diaDe(new Date()), criadoEm: int(n.criadoEm, 0, 9e15, agora), atualizadoEm: int(n.atualizadoEm, 0, 9e15, agora),
  }] : []));
  const lembretes = lista(d.lembretes).flatMap((x): Lembrete[] => (idOk(x.id) && /^([01]\d|2[0-3]):[0-5]\d$/.test(txt(x.hora)) ? [{ id: x.id, titulo: txt(x.titulo, 80), hora: txt(x.hora), dias: Array.isArray(x.dias) ? [...new Set(x.dias.filter((n): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 7))].sort() : [], ativo: x.ativo !== false, avisadoEm: diaOk(x.avisadoEm), criadoEm: int(x.criadoEm, 0, 9e15, agora) }] : []));

  const desafios = lista(d.desafios).flatMap((x): Desafio[] => {
    const inicio = diaOk(x.inicio), fim = diaOk(x.fim), dias = Array.isArray(x.dias) ? [0, 1, 2, 3, 4, 5, 6].filter((n) => (x.dias as unknown[]).includes(n)) : [];
    const itens = lista(x.itens).flatMap((i): ItemDesafio[] => { const de = int(i.de, 0, 99999, 0), ate = int(i.ate, 0, 99999, 0); return idOk(i.livroId) && ate > 0 ? [{ livroId: i.livroId, titulo: txt(i.titulo, 300), autor: txt(i.autor, 300), de: Math.min(de, ate), ate, feito: diaOk(i.feito) }] : []; });
    return idOk(x.id) && inicio && fim && fim >= inicio && itens.length ? [{ id: x.id, tipo: um(x.tipo, TIPOS.map((t) => t.id), 'semana'), inicio, fim, minutos: int(x.minutos, 5, 720, 30), dias: dias.length ? dias : [0, 1, 2, 3, 4, 5, 6], itens, lembrar: /^([01]\d|2[0-3]):[0-5]\d$/.test(txt(x.lembrar)) ? txt(x.lembrar) : '', criadoEm: int(x.criadoEm, 0, 9e15, agora), ganhoEm: diaOk(x.ganhoEm), visto: x.visto === true }] : [];
  });
  const cq = obj(d.conquistas) ? d.conquistas : {}, conquistas: Guardadas = {}; for (const c of CONQUISTAS) c.niveis.forEach((_, i) => { const k = `${c.id}-${i + 1}`, dia = diaOk(cq[k]); if (dia) conquistas[k] = dia; });
  const jn = obj(d.jornada) ? d.jornada : {}, semanas = semSobrar(lista(jn.semanas).flatMap((s): Semana[] => { const inicio = diaOk(s.inicio), feita = diaOk(s.feita); return inicio && feita && feita >= inicio ? [{ inicio, feita }] : []; })), jornada: Jornada = { semanas, visto: int(jn.visto, 0, semanas.length, 0) }; if (obj(jn.registro) && diaOk(jn.registro.desde)) jornada.registro = { desde: diaOk(jn.registro.desde)!, dias: Array.isArray(jn.registro.dias) ? [...new Set(jn.registro.dias.flatMap((x) => diaOk(x) ?? []))].sort() : [] };

  const a = obj(d.ajustes) ? d.ajustes : {}, P = AJUSTES_PADRAO;
  const ajustes: Ajustes = {
    ...P,
    tema: um(a.tema, ['claro', 'escuro', 'sistema'] as const, P.tema), cor: COR_NOVA.get(a.cor) ?? um(a.cor, CORES.map((c) => c.id), P.cor),
    vidro: um(a.vidro, ['leve', 'equilibrado', 'intenso'] as const, P.vidro), fundo: um(a.fundo, ['cenario', 'simples'] as const, P.fundo), movimento: a.movimento !== false, intro: a.intro !== false, ...(int(a.corvoRecorde, 0, 99999999, 0) ? { corvoRecorde: int(a.corvoRecorde, 0, 99999999, 0) } : {}), ...(Array.isArray(a.enigmas) ? { enigmas: [...new Set(a.enigmas.flatMap((x: unknown) => diaOk(x) ?? []))].slice(0, 4000) } : {}), mascote: a.mascote !== false, botaoIA: a.botaoIA !== false,
    metaDiaria: int(a.metaDiaria, 1, 1000, P.metaDiaria), metaSemanal: int(a.metaSemanal, 0, 9999, 0),
    historicoMetas: lista(a.historicoMetas).flatMap((h) => { const desde = diaOk(h.desde); return desde ? [{ desde, diaria: int(h.diaria, 1, 1000, P.metaDiaria), semanal: int(h.semanal, 0, 9999, 0) }] : []; }),
    secoesInicio: secoes(a.secoesInicio), secoesOcultas: secoes(a.secoesOcultas), visao: um(a.visao, ['grade', 'lista', 'prateleira'] as const, P.visao),
    ordem: um(a.ordem, ['adicao', 'titulo', 'autor', 'genero', 'progresso', 'status'] as const, P.ordem), agrupar: um(a.agrupar, ['status', 'genero', 'autor'] as const, P.agrupar),
    bloquearApos: int(a.bloquearApos, -1, 1440, P.bloquearApos), viuBackup: a.viuBackup === true, ultimoBackup: int(a.ultimoBackup, 0, 9e15, 0), copiaCada: P.copiaCada, copiaLivros: P.copiaLivros, ultimaCopia: P.ultimaCopia, avisos: avisosDe(a.avisos), leitor: arrumarPrefs(a.leitor), foco: arrumarFoco(a.foco), ...(a.viuFoco === true ? { viuFoco: true } : {}),
  };
  let perfil: Perfil | null = null;
  if (obj(d.perfil) && txt(d.perfil.nome).trim()) {
    let foto: Blob | null = null;
    if (typeof d.perfil.foto === 'string') try { foto = deDataUrl(d.perfil.foto); } catch { foto = null; }
    perfil = { nome: txt(d.perfil.nome, 40), foto, criadoEm: int(d.perfil.criadoEm, 0, 9e15, agora) };
  }
  return { perfil, ajustes, livros, sessoes, capas, marcas, leituras, notas, lembretes, desafios, conquistas, jornada, fotos, arquivos: [], criadoEm: typeof d.criadoEm === 'string' && !Number.isNaN(Date.parse(d.criadoEm)) ? new Date(d.criadoEm) : null };
}

/** Junta sem apagar: livro repetido fica com a versão alterada por último. */
export function juntar(atual: { livros: Livro[]; sessoes: Sessao[]; marcas: Marca[]; notas: Nota[]; lembretes: Lembrete[]; desafios: Desafio[]; conquistas: Guardadas; jornada: Jornada }, novo: BackupLido, semArquivo = new Set<string>()) {
  const meus = new Map(atual.livros.map((l) => [l.id, l]));
  const livros = novo.livros.filter((l) => !meus.has(l.id) || l.atualizadoEm > meus.get(l.id)!.atualizadoEm)
    .map((l) => { const a = meus.get(l.id)?.arquivo; return !l.arquivo && a ? { ...l, arquivo: a } : l; }); // a ficha mais nova não pode soltar o arquivo que já está aqui
  const aceitos = new Set(livros.map((l) => l.id));
  // o meu é mais novo, mas estava sem arquivo: ganha o do backup
  for (const l of novo.livros) { const eu = meus.get(l.id); if (eu && !eu.arquivo && l.arquivo && !aceitos.has(l.id) && novo.arquivos.some((x) => x.id === l.id)) livros.push({ ...eu, arquivo: l.arquivo }); }
  const tenho = new Set(atual.sessoes.map((s) => s.id));
  return {
    livros, capas: novo.capas.filter((c) => aceitos.has(c.id)), sessoes: novo.sessoes.filter((s) => !tenho.has(s.id)),
    marcas: novo.marcas.filter((m) => !atual.marcas.some((x) => x.id === m.id)), leituras: novo.leituras.filter((x) => aceitos.has(x.id)),
    notas: novo.notas.filter((n) => !((atual.notas.find((x) => x.id === n.id)?.atualizadoEm ?? -1) >= n.atualizadoEm)), lembretes: novo.lembretes.filter((x) => !atual.lembretes.some((y) => y.id === x.id)),
    desafios: [...atual.desafios, ...novo.desafios.filter((x) => !atual.desafios.some((y) => y.id === x.id))], conquistas: { ...novo.conquistas, ...atual.conquistas }, jornada: juntarJornadas(atual.jornada, novo.jornada),
    // o arquivo entra se eu ainda não tinha o livro ou se o meu estava sem arquivo
    arquivos: novo.arquivos.filter((x) => aceitos.has(x.id) || !meus.get(x.id)?.arquivo || semArquivo.has(x.id)),
    novos: livros.filter((l) => !meus.has(l.id)).length, atualizados: livros.filter((l) => meus.has(l.id)).length,
  };
}
