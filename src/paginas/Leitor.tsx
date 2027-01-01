import { useEffect, useMemo, useRef, useState } from 'react';
import { arquivoVelho, emDiaOu, temConta, trazerLivro } from '../servicos/nuvem';
import { ajustar, avisar, excluirMarca, novoId, pegar, registrarProgresso, salvarArquivo, salvarLeitura, salvarMarca, tentar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, rotaAtual, trocar, useRota, voltar } from '../nav/rota';
import { ler } from '../db/banco';
import type { Livro, Sessao } from '../tipos/modelos';
import { CORES_DESTAQUE, FONTES, lugarDaPagina, paginaDe, PAPEIS, type ArquivoLivro, type CorDestaque, type Leitura, type LivroAberto, type Lugar, type Marca, type PrefsLeitor } from '../leitor/tipos';
import { abrirLivro, preparar } from '../leitor/formatos';
import { Motor, temRealce, type Situacao } from '../leitor/motor';
import { buscar, type Resultado } from '../leitor/buscar';
import { acesaLendo, alternarTelaCheia, manterAcesa, sairTelaCheia, temTelaCheia, travarOrientacao } from '../servicos/tela';
import { Fundo, prepararPagina, somDePagina } from '../servicos/som';
import { android } from '../servicos/nativo';
import { hoje, num } from '../servicos/datas';
import { paginasPorDia } from '../servicos/calculos';
import { Chave, Folha } from '../componentes/Pecas';
import { Icone } from '../componentes/Icone';
import { Importar } from '../componentes/Importar';
import { Assistente } from '../componentes/Assistente';
import { FolhaConversa } from '../componentes/Conversar';
import { BotaoLateral, FolhaRapida, useBotaoLateral } from '../componentes/BotaoLateral';
import { Dicionario, Traducao, abrirTradutor } from '../componentes/Dicionario';
import { BarraVoz, PainelVoz } from '../componentes/Ouvir';
import { idiomaDe } from '../leitor/frases';
import { palavraDe } from '../servicos/dicionario';
import { enviarTexto } from '../servicos/enviar';
import { Narrador, temVoz } from '../servicos/voz';
import { useIA, type Contexto } from '../servicos/ia';
import { VideoFundo } from '../componentes/VideoFundo';
import { lerLink, useMinhas } from '../servicos/minhasMusicas';
import { BarraMovel } from '../componentes/BarraMovel';
import { Espiar } from '../componentes/Espiar';
import { PainelLeitor } from '../componentes/PainelLeitor';
import { PainelSom } from '../componentes/PainelSom';
import { Sumario } from '../componentes/Sumario';
import { Tinteiro } from '../componentes/Tinteiro';
import { Selo } from '../componentes/Ornamentos';

const escura = (h: string) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 110; };
interface Aberto { livro: LivroAberto; leitura: Leitura | undefined }

export function Leitor({ id }: { id: string }) {
  const { livros } = useEstado(), l = livros.find((x) => x.id === id);
  const [ab, setAb] = useState<Aberto | null>(null), [erro, setErro] = useState(''), [falta, setFalta] = useState(false), [vez, setVez] = useState(0), [anda, setAnda] = useState(''), [nivel, setNivel] = useState(.35);
  useEffect(() => {
    let vivo = true, meu: LivroAberto | null = null; setAb(null); setErro(''); setFalta(false);
    void (async () => {
      try {
        await emDiaOu(2500); let a = await ler<ArquivoLivro>('arquivos', id); const ficha = pegar().livros.find((x) => x.id === id);
        if (ficha && temConta() && (!a || await arquivoVelho(ficha))) try { if (vivo) setAnda('Baixando o livro da sua conta…'); if (await trazerLivro(id, (n) => { if (vivo) { setNivel(.1 + n * .5); setAnda(`Baixando o livro, ${Math.round(n * 100)}%`); } })) a = await ler<ArquivoLivro>('arquivos', id); } catch (e) { if (!a) throw e; } // sem internet, vale o arquivo que já estava aqui
        if (vivo) setAnda(''); if (!a) { if (vivo) setFalta(true); return; } const leitura = await ler<Leitura>('leituras', id);
        let { indice } = a; if (vivo) setNivel(.6);
        if (!indice) { ({ indice } = await preparar(a.blob, a.nome, a.formato, (x, y) => { if (vivo) { setNivel(.6 + (x / y) * .3); setAnda(`Preparando o livro, ${Math.round((x / y) * 100)}%`); } })); const at = pegar().livros.find((x) => x.id === id); if (at) await salvarArquivo(at, { ...a, indice }); }
        if (vivo) setNivel(.95); meu = await abrirLivro(a.blob, a.formato, indice); if (vivo) setAb({ livro: meu, leitura }); else meu.fechar();
      } catch (e) { console.error(e); if (vivo) setErro(e instanceof Error ? e.message : 'Não consegui abrir esse livro.'); }
    })();
    return () => { vivo = false; meu?.fechar(); };
  }, [id, vez]);
  if (!l || erro || falta) return <main className="leitor-aviso"><div className="nada"><Selo /><h2>{!l ? 'Esse livro não está na estante' : falta ? 'O arquivo não está neste aparelho' : 'Não consegui abrir esse livro'}</h2><p>{erro || (falta && l ? `Escolha de novo “${l.arquivo?.nome ?? l.titulo}”. Sua página e suas marcas continuam guardadas.` : '')}</p>{falta && l && <Importar para={l} compacto pronto={() => setVez(vez + 1)} />}<button className="botao texto" onClick={() => voltar('/biblioteca')}>Voltar</button></div></main>;
  if (!ab) return <main className="leitor-aviso"><div className="nada" role="status"><Tinteiro nivel={nivel} tam={96} /><p>{anda || 'Abrindo o livro…'}</p></div></main>;
  return <Aberta key={id} l={l} ab={ab} />;
}

function Aberta({ l, ab }: { l: Livro; ab: Aberto }) {
  const { ajustes, marcas: todas } = useEstado(), { folha } = useRota(), id = l.id, { livro } = ab, { indice, formato } = livro;
  const [doLivro, setDoLivro] = useState<PrefsLeitor | null>(ab.leitura?.prefs ?? null), prefs = doLivro ?? ajustes.leitor;
  const [menu, setMenu] = useState(false), [pagina, setPagina] = useState(1), [lugar, setLugar] = useState<Lugar>(ab.leitura?.lugar ?? { s: 0, c: 0 }), [fim, setFim] = useState(false), [volta, setVolta] = useState<Lugar | null>(null), [sel, setSel] = useState<ReturnType<Motor['selecao']>>(null), [emCima, setEmCima] = useState(false), [aberta, setAberta] = useState(''), [arrasta, setArrasta] = useState<number | null>(null);
  const marcas = useMemo(() => todas.filter((m) => m.livroId === id).sort((a, b) => a.s - b.s || a.c - b.c), [todas, id]);
  const palco = useRef<HTMLDivElement>(null), motor = useRef<Motor | null>(null), refPrefs = useRef(prefs), refLugar = useRef(lugar), refPag = useRef(1), refLivro = useRef(doLivro);
  const ses = useRef({ id: '', de: 0, segs: 0, moveu: false, dia: hoje(), status: l.status, acao: Date.now() }), relogio = useRef(0);
  refPrefs.current = prefs; refLivro.current = doLivro;

  /* leitura em voz alta */
  const voz = useRef<Narrador | null>(null), vozDe = useRef<Lugar | null>(null), [, setBatida] = useState(0), narrando = !!voz.current?.ligado;
  const itemDe = (s: number, c: number) => { let k = -1; indice.sumario.forEach((x, i) => { if (x.s < s || (x.s === s && x.c <= c + 2)) k = i; }); return k; };
  const ouvir = (de: Lugar, dentro = false) => {
    voz.current ??= new Narrador({ n: indice.secoes.length || indice.total, frases: (s) => motor.current?.frases(s) ?? Promise.resolve([]), lingua: idiomaDe, capitulo: itemDe, mudou: () => setBatida((x) => x + 1),
      mostrar: (s, f, letra) => { const m = motor.current; if (!m) return; m.falando(f && { s, c: f.c, f: f.f }); if (f) { ses.current.acao = Date.now(); void m.acompanhar({ s, c: letra }); } },
      acabou: (x) => avisar(x === 'livro' ? 'Fim do livro' : x === 'capitulo' ? 'Fim do capítulo' : 'Leitura encerrada no horário escolhido'),
      falhou: (x) => (x !== 'erro' && android?.ajustesDeVoz ? avisar(x === 'lingua' ? 'Falta a voz deste idioma no celular' : 'O celular está sem voz instalada', 'erro', { nome: 'Instalar', fazer: () => android!.ajustesDeVoz!() }) : avisar(x === 'erro' ? 'A voz do aparelho parou de responder. Tente de novo.' : 'Este navegador não tem voz para o idioma do livro', 'erro')) });
    const v = voz.current; vozDe.current = null; v.ritmo = refPrefs.current.vozRitmo; v.voz = refPrefs.current.voz; setMenu(false); setVolta(null); void v.comecar(de.s, de.c, dentro);
  };
  const tocarVoz = () => { const v = voz.current!; if (v.tocando) v.pausar(); else if (vozDe.current) { const x = vozDe.current; vozDe.current = null; void v.comecar(x.s, x.c); } else v.retomar(); };

  /* grava posição, página e tempo de leitura */
  const gravar = async () => {
    clearTimeout(relogio.current); const s = ses.current, min = Math.round(s.segs / 60), pags = refPag.current - s.de, vale = (s.moveu && pags > 0) || min > 0;
    const antes = paginasPorDia(pegar().sessoes).get(s.dia) ?? 0, meta = pegar().ajustes.metaDiaria;
    const sessao: Sessao | null = vale ? { id: (s.id ||= novoId()), livroId: id, dia: s.dia, quando: Date.now(), de: s.de, ate: s.moveu ? refPag.current : s.de, minutos: min, statusAntes: s.status } : null;
    try { await salvarLeitura({ id, lugar: refLugar.current, prefs: refLivro.current, quando: Date.now() }, s.moveu ? refPag.current : null, sessao); } catch (e) { console.error(e); return; }
    if (antes < meta && (paginasPorDia(pegar().sessoes).get(s.dia) ?? 0) >= meta && s.dia === hoje()) avisar('Meta de hoje batida');
  };
  const novaSessao = (de: number) => { ses.current = { id: '', de, segs: 0, moveu: false, dia: hoje(), status: pegar().livros.find((x) => x.id === id)?.status ?? 'lendo', acao: Date.now() }; };
  const mover = (m: Situacao, primeira: boolean) => {
    const p = m.fim ? indice.total : paginaDe(indice, formato, m.lugar), s = ses.current, mesmo = m.lugar.s === refLugar.current.s && m.lugar.c === refLugar.current.c; if (m.salto && !primeira) void gravar(); // fecha a sessão com o lugar antigo
    refLugar.current = m.lugar; setLugar(m.lugar); setPagina(p); setFim(m.fim); s.acao = Date.now();
    if (primeira) { refPag.current = p; const at = pegar().livros.find((x) => x.id === id)!; novaSessao(at.paginaAtual === p - 1 ? p - 1 : p); return; }
    if (mesmo && p === refPag.current) return; // só refez a página (girou a tela, mudou a letra)
    // pular pelo índice, pela busca ou pelo controle não conta como páginas lidas
    if (m.salto) { refPag.current = p; novaSessao(p); ses.current.moveu = true; } else { if (s.dia !== hoje()) { void gravar(); novaSessao(refPag.current); } if (p < ses.current.de) ses.current.de = p; refPag.current = p; ses.current.moveu = true; }
    clearTimeout(relogio.current); relogio.current = window.setTimeout(() => void gravar(), 900);
  };
  const pular = (x: Lugar) => { setVolta(refLugar.current); void motor.current?.ir(x); };

  useEffect(() => {
    let primeira = true;
    const m = new Motor(palco.current!, livro, refPrefs.current, {
      virou: () => { if (refPrefs.current.somPagina) void somDePagina(); },
      mover: (s) => { const mao = !primeira && !s.voz && refPrefs.current.virada !== 'rolagem' && (s.lugar.s !== refLugar.current.s || s.lugar.c !== refLugar.current.c); mover(s, primeira); primeira = false; const v = voz.current; if (mao && v?.ligado) { if (v.tocando) void v.comecar(s.lugar.s, s.lugar.c); else vozDe.current = s.lugar; } }, tocarCentro: () => setMenu((v) => !v), tocarMarca: (x) => { setAberta(x); abrirFolha('marca'); },
      link: (h, s) => void livro.ancora(s, h).then((x) => (x ? pular(x) : avisar('Esse link não leva a nenhum lugar do livro', 'erro'))), fora: (u) => { window.open(u, '_blank', 'noopener,noreferrer'); },
      tamanho: (n) => mudar({ tamanho: Math.min(40, Math.max(13, refPrefs.current.tamanho + n)) }),
    });
    motor.current = m;
    const pedida = pegar().marcas.find((x) => x.id === rotaAtual().consulta.get('m'));
    // se a página foi mudada à mão fora do leitor, ela manda
    const guardado = ab.leitura?.lugar, pg = guardado && paginaDe(indice, formato, guardado), at = pegar().livros.find((x) => x.id === id)!, manual = at.status !== 'concluido' && at.paginaAtual > 0 && at.paginaAtual !== pg && !(guardado && at.paginaAtual === indice.total);
    void document.fonts.ready.then(() => m.abrir(pedida ? { s: pedida.s, c: pedida.c } : manual || !guardado ? lugarDaPagina(indice, formato, Math.max(1, at.status === 'concluido' ? 1 : at.paginaAtual)) : guardado));
    const tique = setInterval(() => { if (!document.hidden && Date.now() - ses.current.acao < 180_000) { ses.current.segs += 5; if (ses.current.segs % 60 === 0) void gravar(); } }, 5000);
    const sair = () => { if (!document.hidden) return; void gravar(); if (android || matchMedia('(pointer: coarse)').matches) voz.current?.pausar(); }, escolher = () => { clearTimeout(esperaSel); esperaSel = window.setTimeout(() => { setEmCima(m.selecaoEmbaixo(android ? 150 : 250)); setSel(m.selecao()); }, 250); }; let esperaSel = 0;
    const tecla = (e: KeyboardEvent) => { if (document.querySelector('dialog[open]') || (e.target as Element).closest?.(e.key === ' ' ? 'input,textarea,button,a' : 'input,textarea')) return; if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); m.avancar(1); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); m.avancar(-1); } };
    document.addEventListener('visibilitychange', sair); document.addEventListener('selectionchange', escolher); addEventListener('keydown', tecla);
    return () => { clearInterval(tique); clearTimeout(esperaSel); document.removeEventListener('visibilitychange', sair); document.removeEventListener('selectionchange', escolher); removeEventListener('keydown', tecla); void gravar(); voz.current?.destruir(); voz.current = null; m.fechar(); motor.current = null; void travarOrientacao('auto'); sairTelaCheia(); };
  }, []);
  useEffect(() => { void motor.current?.aplicar(prefs); }, [prefs]);
  useEffect(() => { motor.current?.marcar(marcas); }, [marcas]);
  // teclas de volume: menos avança, mais volta; só com o texto na tela, sem painel aberto
  useEffect(() => {
    if (!android?.teclasVolume || !prefs.teclasVolume || narrando) return; const f = (e: Event) => { if (document.querySelector('dialog[open]')) return; motor.current?.avancar((e as CustomEvent<{ estado: string }>).detail.estado === 'menos' ? 1 : -1); };
    const ver = () => android!.teclasVolume(!document.hidden && !rotaAtual().folha); ver(); document.addEventListener('visibilitychange', ver); addEventListener('android-volume', f);
    return () => { android!.teclasVolume(false); document.removeEventListener('visibilitychange', ver); removeEventListener('android-volume', f); };
  }, [prefs.teclasVolume, folha, narrando]);
  const minhas = useMinhas(), video = prefs.musica === 'link' ? lerLink(minhas?.link ?? '') : null, comVideo = video?.de === 'youtube', fundo = useRef<Fundo | null>(null);
  useEffect(() => { const f = fundo.current = new Fundo((dela) => avisar(dela ? 'Este aparelho não abre esse áudio' : 'A música não carregou. Confira a internet.', 'erro')); return () => { f.fechar(); fundo.current = null; }; }, []);
  useEffect(() => { fundo.current?.volume(prefs.volume); void fundo.current?.tocar(prefs.musica, minhas?.faixas); }, [prefs.musica, prefs.volume, minhas]);
  useEffect(() => { if (prefs.somPagina) void prepararPagina().catch(() => 0); }, [prefs.somPagina]);
  const ouvindo = !!voz.current?.tocando || comVideo; useEffect(() => (ouvindo ? manterAcesa() : prefs.telaAcesa ? acesaLendo() : undefined), [ouvindo, prefs.telaAcesa]);
  useEffect(() => { voz.current?.ajustar(prefs.vozRitmo, prefs.voz); setBatida((x) => x + 1); }, [prefs.vozRitmo, prefs.voz]);
  useEffect(() => { void travarOrientacao(prefs.orientacao); }, [prefs.orientacao]);
  useEffect(() => { if (!volta) return; const t = setTimeout(() => setVolta(null), 4000); return () => clearTimeout(t); }, [volta]);

  const mudar = (p: Partial<PrefsLeitor>) => {
    const n = { ...refPrefs.current, ...p }; refPrefs.current = n;
    if (p.orientacao && p.orientacao !== 'auto') void travarOrientacao(p.orientacao).then((ok) => { if (!ok) avisar('Este navegador só trava a rotação em tela cheia ou com o aplicativo instalado', 'erro'); });
    if (refLivro.current) { setDoLivro(n); refLivro.current = n; clearTimeout(relogio.current); relogio.current = window.setTimeout(() => void gravar(), 500); } else void ajustar({ leitor: n });
  };
  const papel = prefs.papel === 'proprio' ? { fundo: prefs.fundo, tinta: prefs.tinta } : PAPEIS[prefs.papel], noite = escura(papel.fundo);
  const cap = useMemo(() => { let t = ''; for (const i of indice.sumario) if (i.s < lugar.s || (i.s === lugar.s && i.c <= lugar.c + 40)) t = i.t; else break; return t; }, [indice, lugar]);
  const pct = Math.min(100, (pagina / indice.total) * 100), fimPag = arrasta ?? pagina;
  // o marcador vale para a página da contagem, que é o que a pessoa enxerga
  const marcador = marcas.find((m) => m.tipo === 'marcador' && (formato === 'pdf' ? m.s === lugar.s : m.pagina === pagina)), marca = marcas.find((m) => m.id === aberta);
  const nova = (p: Partial<Marca>): Marca => ({ id: novoId(), livroId: id, tipo: 'marcador', s: lugar.s, c: lugar.c, f: lugar.c, texto: '', nota: '', cor: 'amarelo', favorito: false, pagina, criadoEm: Date.now(), ...p });
  const marcar = () => void tentar(async () => { if (marcador) await excluirMarca(marcador.id); else { const t = (await livro.texto(lugar.s)).slice(lugar.c, lugar.c + 140).replace(/\s+/g, ' ').trim(); await salvarMarca(nova({ texto: t })); } });
  const destacar = (cor: CorDestaque, comentar = false) => void tentar(async () => { if (!sel) return; const m = nova({ tipo: 'destaque', s: sel.s, c: sel.c, f: sel.f, texto: sel.texto, cor, pagina: paginaDe(indice, formato, { s: sel.s, c: sel.c }) }); await salvarMarca(m); getSelection()?.removeAllRanges(); setSel(null); if (comentar) { setAberta(m.id); abrirFolha('marca'); } });
  const [mais, setMais] = useState(false), [consulta, setConsulta] = useState(''), [achar, setAchar] = useState(''), palavra = sel ? palavraDe(sel.texto) : '', jaMarcados = sel ? marcas.filter((m) => m.tipo === 'destaque' && m.s === sel.s && m.c < sel.f && m.f > sel.c) : [];
  useEffect(() => setMais(false), [sel?.s, sel?.c, sel?.f]);
  const soltarSel = () => { getSelection()?.removeAllRanges(); setSel(null); };
  const excluirMarcados = () => void tentar(async () => { const l = jaMarcados; for (const m of l) await excluirMarca(m.id); soltarSel(); avisar('Destaque excluído', 'ok', { nome: 'Desfazer', fazer: () => void tentar(async () => { for (const m of l) await salvarMarca(m); }) }); });
  const lateral = useBotaoLateral(), temIA = useIA(), [ia, setIa] = useState<{ c: Contexto; pagina: number } | null>(null);
  const contextoIA = async () => {
    if (!sel) return; const { s, c, texto } = sel, antes = (await livro.texto(s)).slice(Math.max(0, c - 700), c).replace(/\s+/g, ' ').trim(); let cp = ''; for (const i of indice.sumario) if (i.s < s || (i.s === s && i.c <= c)) cp = i.t; else break;
    setIa({ c: { titulo: l.titulo, autor: l.autor, capitulo: cp, antes, trecho: texto }, pagina: paginaDe(indice, formato, { s, c }) }); };
  const abrirIA = () => void tentar(async () => { await contextoIA(); soltarSel(); abrirFolha('ia'); });
  const consultar = () => void tentar(async () => { setConsulta(palavra); if (temIA) await contextoIA(); soltarSel(); abrirFolha('dicionario'); });
  const traduzirSel = () => { const x = sel!.texto; soltarSel(); if (!temIA) { abrirTradutor(x); return; } setConsulta(x); abrirFolha('traducao'); };
  const concluir = () => void tentar(async () => { await gravar(); await registrarProgresso(id, indice.total, 0); trocar(`/livro/${id}?f=festa&livro=${id}`); });
  const estilo = { '--l-fundo': papel.fundo, '--l-tinta': papel.tinta, '--l-fonte': FONTES.find((f) => f.id === prefs.fonte)!.css, '--l-tam': `${prefs.tamanho}px`, '--l-linhas': prefs.linhas, '--l-par': `${prefs.paragrafos}em`, '--l-alinhar': prefs.alinhar === 'justificado' ? 'justify' : 'left' } as Record<string, string | number>;
  const classes = ['leitor', noite && 'noite', !noite && prefs.papel !== 'claro' && 'tingido', prefs.textura && 'textura', prefs.grao && 'grao', prefs.sombra && 'sombra', prefs.amarelado && 'amarelado', prefs.folhas && 'folhas', prefs.hifen && 'hifen', menu && !sel && 'com-menu', narrando && 'com-voz', comVideo && 'com-video'].filter(Boolean).join(' ');

  return (
    <main className={classes} style={estilo} data-virada={prefs.virada}>
      <div className="leitor-papel" aria-hidden="true" /><div className="leitor-palco" ref={palco} lang="pt-BR" aria-label={`Texto de ${l.titulo}`} role="document" />
      <div className="leitor-rodape"><span>{cap || l.titulo}</span><span className="leitor-posicao">{num(pagina)} de {num(indice.total)}</span><i style={{ transform: `scaleX(${pct / 100})` }} /></div>
      {prefs.brilho < 100 && <div className="leitor-escurecer" style={{ opacity: (100 - prefs.brilho) / 110 }} aria-hidden="true" />}
      <header className="leitor-topo" inert={!menu || !!sel}><button className="redondo" onClick={() => voltar(`/livro/${id}`)} aria-label="Sair do leitor"><Icone n="voltar" /></button><div><b>{l.titulo}</b><small>{l.autor}</small></div>{temVoz() && <button className={`redondo${narrando ? ' aceso' : ''}`} aria-pressed={narrando} onClick={() => (narrando ? voz.current!.fechar() : ouvir(lugar))} aria-label={narrando ? 'Parar de ouvir' : 'Ouvir'}><Icone n="som" cheio={narrando} /></button>}<button className="redondo" onClick={() => { setAchar(''); abrirFolha('busca'); }} aria-label="Buscar no livro"><Icone n="busca" /></button><button className={`redondo${marcador ? ' aceso' : ''}`} aria-pressed={!!marcador} onClick={marcar} aria-label="Marcar esta página"><Icone n="marcador" cheio={!!marcador} /></button></header>
      <footer className="leitor-baixo" inert={!menu || !!sel}><label className="leitor-regua"><span>{Math.floor((fimPag / indice.total) * 100)}%</span><input type="range" min={1} max={indice.total} value={fimPag} aria-label="Ir para a página" aria-valuetext={`Página ${fimPag} de ${indice.total}`} onChange={(e) => { const n = Number(e.currentTarget.value); setArrasta(n); clearTimeout(regua.t); regua.t = window.setTimeout(() => { setArrasta(null); pular(lugarDaPagina(indice, formato, n)); }, 350); }} /><span>pág. {num(fimPag)}</span></label>
        <div className="leitor-botoes">{indice.sumario.length > 0 && <button onClick={() => abrirFolha('sumario')}><Icone n="lista" />Índice</button>}<button onClick={() => abrirFolha('marcas')}><Icone n="lapis" />Marcas</button><button onClick={() => abrirFolha('sons')}><Icone n="musica" />Música</button><button onClick={() => abrirFolha('visual')}><Icone n="paleta" />Visual</button>{temTelaCheia() && <button onClick={() => void alternarTelaCheia().catch(() => avisar('O navegador não permitiu a tela cheia', 'erro'))}><Icone n="cheia" />Tela cheia</button>}</div></footer>
      {narrando && !sel && <BarraVoz n={voz.current!} tocar={tocarVoz} fechar={() => voz.current!.fechar()} ajustes={() => abrirFolha('voz')} />}
      {lateral && menu && !sel && <BotaoLateral livro={id} />}<FolhaRapida livroId={id} pagina={paginaDe(indice, formato, lugar)} />
      {comVideo && <VideoFundo key={minhas!.link} url={minhas!.link} volume={prefs.volume} fechar={() => mudar({ musica: 'nenhuma' })} />}
      {volta && !sel && <button className="leitor-ficha pequena" onClick={() => { const v = volta; setVolta(null); void motor.current?.ir(v); }}><Icone n="desfazer" t={15} />Voltar à pág. {num(paginaDe(indice, formato, volta))}</button>}
      {fim && l.status !== 'concluido' && !sel && !volta && <button className="leitor-ficha cheia" onClick={concluir}><Icone n="ok" t={18} />Marcar como concluído</button>}
      {sel && <BarraMovel emCima={emCima}>
        {(temRealce || temIA) && <div className="sel-cores">{temRealce && CORES_DESTAQUE.map((c) => <button key={c} className={`tinta-${c}`} aria-label={`Destacar em ${c}`} onClick={() => destacar(c)} />)}{jaMarcados.length > 0 && <button className="sel-ia perigosa" aria-label="Excluir destaque" onClick={excluirMarcados}><Icone n="lixo" t={20} /></button>}{temIA && <button className="sel-ia" aria-label="Perguntar à IA" onClick={abrirIA}><Icone n="faisca" t={19} />IA</button>}</div>}
        {mais ? <div className="sel-acoes"><button className="sel-volta" aria-label="Voltar às opções" onClick={() => setMais(false)}><Icone n="voltar" t={20} /></button>{temRealce && <button onClick={() => destacar('amarelo', true)}>Comentar</button>}{temVoz() && <button onClick={() => { const x = sel; soltarSel(); ouvir({ s: x.s, c: x.c }, true); }}>Ouvir</button>}<button onClick={() => { setAchar(sel.texto.replace(/\s+/g, ' ').trim().slice(0, 60)); soltarSel(); abrirFolha('busca'); }}>Buscar</button><button onClick={() => { const x = sel.texto; soltarSel(); void enviarTexto(l.titulo, `“${x.trim()}”\n\n${l.titulo}${l.autor ? `, ${l.autor}` : ''}`); }}>Enviar</button></div>
          : <div className="sel-acoes"><button onClick={async () => { try { await navigator.clipboard.writeText(sel.texto); avisar('Trecho copiado'); getSelection()?.removeAllRanges(); } catch { avisar('Não deu para copiar', 'erro'); } }}>Copiar</button><button onClick={traduzirSel}>Traduzir</button>{palavra && <button onClick={consultar}>Dicionário</button>}<button aria-expanded="false" onClick={() => setMais(true)}>Mais</button></div>}</BarraMovel>}

      <Folha nome="sumario" titulo="Índice"><Sumario itens={indice.sumario} atual={itemDe(lugar.s, lugar.c + 38)} pagina={(i) => paginaDe(indice, formato, i)} atualPagina={pagina} total={indice.total} ir={(i) => { fecharFolha(); setMenu(false); pular(i); }} /></Folha>
      <Folha nome="sons" titulo="Música e sons" className="baixa"><PainelSom prefs={prefs} mudar={mudar} /></Folha>
      <Folha nome="visual" titulo="Visual da leitura" className="baixa"><Espiar><PainelLeitor prefs={prefs} mudar={mudar} formato={formato} /><Chave nome="Só neste livro" ajuda="Desligado, vale para todos os livros" valor={!!doLivro} mudar={(v) => { setDoLivro(v ? prefs : null); refLivro.current = v ? prefs : null; void gravar(); }} /></Espiar></Folha>
      <Folha nome="busca" titulo="Buscar no livro"><Busca key={achar} inicial={achar} livro={livro} pagina={(r) => paginaDe(indice, formato, r)} ir={(r) => { fecharFolha(); setMenu(false); motor.current?.buscaAtiva(r); pular(r); }} /></Folha>
      <Folha nome="dicionario" titulo="Dicionário" className="baixa">{consulta ? <Dicionario palavra={consulta} perguntar={temIA && ia ? () => trocar(`${rotaAtual().caminho}?f=ia`) : undefined} /> : <p className="folha-texto">Selecione uma palavra do livro.</p>}</Folha>
      <Folha nome="traducao" titulo="Tradução">{consulta ? <Traducao texto={consulta} /> : <p className="folha-texto">Selecione um trecho do livro.</p>}</Folha>
      <Folha nome="voz" titulo="Voz" className="baixa">{voz.current && <PainelVoz n={voz.current} prefs={prefs} mudar={mudar} capitulos={indice.sumario.length > 1} />}</Folha>
      <FolhaConversa livroId={id} lendo={{ pagina: paginaDe(indice, formato, lugar), capitulo: indice.sumario[itemDe(lugar.s, lugar.c)]?.t }} />
      <Folha nome="ia" titulo="Assistente">{ia ? <Assistente contexto={ia.c} pagina={ia.pagina} livroId={id} /> : <p className="folha-texto">Selecione um trecho do livro para perguntar sobre ele.</p>}</Folha>
      <Folha nome="marcas" titulo="Marcas"><Marcas marcas={marcas} ir={(m) => { fecharFolha(); setMenu(false); pular(m); }} editar={(m) => { setAberta(m.id); abrirFolha('marca'); }} /></Folha>
      <Folha nome="marca" titulo={marca?.tipo === 'marcador' ? 'Página marcada' : 'Trecho destacado'}>{marca ? <EditarMarca key={marca.id} m={marca} /> : <p className="folha-texto">Essa marca não existe mais.</p>}</Folha>
    </main>);
}
const regua = { t: 0 };

function EditarMarca({ m }: { m: Marca }) {
  const [nota, setNota] = useState(m.nota), t = useRef(0), ultima = useRef(m); ultima.current = { ...m, nota };
  const gravar = () => { clearTimeout(t.current); const x = ultima.current; if (pegar().marcas.some((y) => y.id === x.id && y.nota !== x.nota)) void tentar(() => salvarMarca(x)); };
  useEffect(() => gravar, []);
  return <div className="pilha">{m.texto && <blockquote className={`trecho tinta-${m.tipo === 'destaque' ? m.cor : 'nada'}`}>{m.texto}</blockquote>}
    {m.tipo === 'destaque' && <div className="cores-destaque" role="radiogroup" aria-label="Cor">{CORES_DESTAQUE.map((c) => <button key={c} role="radio" aria-checked={m.cor === c} aria-label={c} className={`tinta-${c}`} onClick={() => void tentar(() => salvarMarca({ ...ultima.current, cor: c }))}>{m.cor === c && <Icone n="ok" t={20} />}</button>)}</div>}
    <label className="campo"><span>Comentário</span><textarea rows={4} value={nota} onChange={(e) => { const v = e.currentTarget.value; setNota(v); clearTimeout(t.current); t.current = window.setTimeout(gravar, 500); }} /></label>
    <Chave nome="Favorito" valor={m.favorito} mudar={(favorito) => void tentar(() => salvarMarca({ ...ultima.current, favorito }))} />
    <div className="lado-a-lado"><button className="botao vidro perigosa" onClick={() => void tentar(async () => { await excluirMarca(m.id); fecharFolha(); avisar('Marca removida', 'ok', { nome: 'Desfazer', fazer: () => void tentar(() => salvarMarca(ultima.current)) }); })}>Remover</button><button className="botao cor" onClick={fecharFolha}>Pronto</button></div></div>;
}
function Marcas({ marcas, ir, editar }: { marcas: Marca[]; ir: (m: Marca) => void; editar: (m: Marca) => void }) {
  const [so, setSo] = useState<'todas' | 'marcador' | 'destaque' | 'favorito'>('todas'), v = marcas.filter((m) => so === 'todas' || (so === 'favorito' ? m.favorito : m.tipo === so));
  if (!marcas.length) return <div className="nada"><p>Nenhuma marca neste livro.</p></div>;
  return <div className="pilha"><div className="opcoes" role="group" aria-label="Mostrar">{([['todas', 'Todas'], ['marcador', 'Páginas'], ['destaque', 'Trechos'], ['favorito', 'Favoritas']] as const).map(([k, n]) => <button key={k} aria-pressed={so === k} onClick={() => setSo(k)}>{n}</button>)}</div>
    {!v.length && <p className="folha-texto">Nenhuma marca desse tipo neste livro.</p>}
    <ul className="lista-marcas">{v.map((m) => <li key={m.id}><button onClick={() => ir(m)}><span className={m.tipo === 'destaque' ? `trecho tinta-${m.cor}` : 'trecho'}>{m.texto || 'Página marcada'}</span>{m.nota && <span>{m.nota}</span>}<small>Página {num(m.pagina)}{m.favorito && ', favorita'}</small></button><button className="redondo" aria-label="Editar marca" onClick={() => editar(m)}><Icone n="lapis" t={20} /></button></li>)}</ul></div>;
}
function Busca({ livro, pagina, ir, inicial }: { inicial: string; livro: LivroAberto; pagina: (r: Resultado) => number; ir: (r: Resultado) => void }) {
  const [q, setQ] = useState(inicial), [r, setR] = useState<Resultado[]>([]), [feito, setFeito] = useState(0), vez = useRef(0);
  const n = livro.formato === 'pdf' ? livro.indice.total : livro.indice.secoes.length;
  useEffect(() => { const v = ++vez.current; setR([]); setFeito(0); if (q.trim().length < 2) return; const t = setTimeout(() => void buscar(livro, q, n, (x, f) => { if (x.length) setR((a) => [...a, ...x]); setFeito(f); }, () => vez.current === v), 350); return () => { clearTimeout(t); vez.current++; }; }, [q]);
  return <div className="pilha"><label className="busca"><Icone n="busca" t={20} /><input type="search" value={q} aria-label="Palavra ou frase" placeholder="Palavra ou frase" onChange={(e) => setQ(e.currentTarget.value)} /></label>
    {q.trim().length > 1 && <p className="folha-texto" role="status">{feito < 1 ? `Procurando, ${Math.round(feito * 100)}%` : r.length ? `${num(r.length)}${r.length >= 300 ? ' ou mais' : ''} ${r.length === 1 ? 'resultado' : 'resultados'}` : 'Nada encontrado neste livro.'}</p>}
    <ul className="lista-marcas">{r.slice(0, 300).map((x) => <li key={`${x.s}-${x.c}`}><button onClick={() => ir(x)}><span>{x.antes}<mark>{x.achado}</mark>{x.depois}</span><small>Página {num(pagina(x))}</small></button></li>)}</ul></div>;
}
