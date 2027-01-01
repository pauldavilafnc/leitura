import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ajustar, avisar, pegar, useEstado } from '../estado/loja';
import { abrirFolha, trocar, useRota, voltar } from '../nav/rota';
import { Corvo } from '../componentes/Corvo';
import { Icone, type NomeIcone } from '../componentes/Icone';
import { Livro3D } from '../componentes/Livro3D';
import { Chave, Folha, Segmentos } from '../componentes/Pecas';
import { moverPena, moverRosacea, Pena, Rosacea, type Figura } from '../componentes/Respiro';
import { arEm, arrumarFoco, ciclosDe, falaDe, GUIAS, instante, MUSICAS_FOCO, ritmoDe, RITMOS, SONS_FOCO, type Guia, type Instante, type MusicaFoco, type PrefsFoco, type SomFoco as Som } from '../tipos/foco';
import { SomFoco } from '../servicos/somFoco';
import { ultimoLido } from '../servicos/calculos';
import { iniciar as cronometrar, relogio } from '../servicos/cronometro';
import { vibrar } from '../servicos/aparelho';
import type { Livro } from '../tipos/modelos';
import { manterAcesa } from '../servicos/tela';

const FIG_SOM: Record<Som, NomeIcone> = { nenhum: 'mudo', chuva: 'gota', mar: 'mar', riacho: 'riacho', vento: 'vento', noite: 'lua', lareira: 'chama' };
const FIG_MUSICA: Record<MusicaFoco, NomeIcone> = { nenhuma: 'mudo', vitral: 'vitral', sinos: 'sino', harpa: 'harpa', relaxante: 'musica', piano: 'piano' };
const FIG_GUIA: Record<Guia, NomeIcone> = { mulher: 'voz', homem: 'voz', sino: 'sino', nenhuma: 'mudo' };
const mudarFoco = (p: Partial<PrefsFoco>) => void ajustar({ foco: { ...arrumarFoco(pegar().ajustes.foco), ...p } });
const suave = () => document.documentElement.dataset.movimento === 'nao';

/** Um momento curto entre o dia e o livro: escolher, respirar, ler. A rota `#/foco/agora` é a respiração; `livro` diz para onde ir depois. */
export function Foco() {
  const { ajustes, livros, sessoes } = useEstado(), rota = useRota(), p = arrumarFoco(ajustes.foco), agora = rota.partes[1] === 'agora', [acabou, setAcabou] = useState(false), som = useRef<SomFoco | null>(null), chegou = useRef(false);
  const pedido = rota.consulta.get('livro') ?? '', livro = livros.find((l) => l.id === pedido) ?? ultimoLido(livros, sessoes), q = pedido ? `?livro=${encodeURIComponent(pedido)}` : '', painel = rota.folha === 'som-foco';
  // aberto direto no meio (recarga, link), não há toque para liberar o som: volta ao começo
  useEffect(() => { if (agora && !chegou.current) trocar(`/foco${q}`); }, []);
  const tocando = (agora && chegou.current) || painel, falhou = () => avisar('Um dos sons não abriu. Confira a internet.', 'erro');
  useEffect(() => { if (!tocando || acabou) return; som.current ??= new SomFoco(falhou); void som.current.usar(p); }, [tocando, acabou, ajustes.foco]);
  useEffect(() => { if (tocando || acabou) return; som.current?.fechar(); som.current = null; }, [tocando, acabou]);
  useEffect(() => () => { som.current?.fechar(); som.current = null; }, []);
  useEffect(() => { if (!agora) setAcabou(false); }, [agora]);
  const ler = () => { if (!livro) { trocar('/biblioteca'); return; } if (livro.arquivo) trocar(`/ler/${livro.id}`); else { if (acabou) cronometrar(livro.id); trocar(`/livro/${livro.id}`); } };
  return <main className={`foco${agora ? ' respirando' : ''}`}>
    {!agora ? <Preparo p={p} livro={livro?.titulo} comecar={() => { chegou.current = true; som.current ??= new SomFoco(falhou); trocar(`/foco/agora${q}`); }} ler={ler} />
      : acabou ? <Depois livro={livro} ler={ler} mais={() => { som.current?.fechar(); som.current = null; setAcabou(false); }} mascote={ajustes.mascote} />
        : chegou.current && <Sessao p={p} som={som} sair={() => trocar(`/foco${q}`)} fim={() => setAcabou(true)} mascote={ajustes.mascote} />}
    <Folha nome="som-foco" titulo="Som e ritmo"><Painel p={p} amostra={() => setTimeout(() => som.current?.amostra(), 250)} respirando={agora} /></Folha>
    <Folha nome="por-que" titulo="Por que respirar antes?"><div className="pilha foco-porque"><p>Ler pede atenção, e a atenção não muda de assunto na hora. Um instante acompanhando a própria respiração é um jeito simples de treinar isto: perceber que a mente fugiu e trazê-la de volta. É o mesmo gesto que a leitura pede.</p>
      <p>Em um estudo com 104 universitários, quem fez um exercício de respiração antes foi melhor em um teste de leitura. Os autores não descobriram o motivo. Outras pesquisas com uma sessão só não viram ganho de memória. Então é um bom ritual, não uma promessa.</p>
      <p>Aqui você nunca precisa prender o ar. Se ficar desconfortável ou tonto, respire do seu jeito e pare. Não é tratamento de saúde.</p>
      <p className="foco-fontes"><a href="https://doi.org/10.1007/s41465-018-0067-2" target="_blank" rel="noopener noreferrer">Clinton, Swenseth e Carlson, 2018</a><a href="https://doi.org/10.3390/brainsci11020175" target="_blank" rel="noopener noreferrer">Respiração e memória de trabalho, 2021</a></p></div></Folha></main>;
}

/* ---------- escolher ---------- */
function Preparo({ p, livro, comecar, ler }: { p: PrefsFoco; livro?: string; comecar: () => void; ler: () => void }) {
  const r = ritmoDe(p), a = useRef<HTMLDivElement>(null), b = useRef<HTMLDivElement>(null);
  // as duas amostras respiram de verdade, no ritmo escolhido
  useEffect(() => { const fs: Figura['por'][] = [moverRosacea(a.current!), moverPena(b.current!)], c = r.entra + r.sai; let q = 0; const t0 = performance.now(); if (suave()) { fs.forEach((f) => f(1, r.entra)); return; } const passo = () => { const t = (performance.now() - t0) / 1000; if (!document.hidden) fs.forEach((f) => f(arEm(t % c, r.entra, r.sai), t)); q = requestAnimationFrame(passo); }; passo(); return () => cancelAnimationFrame(q); }, [p.ritmo]);
  const resumo = [GUIAS.find((x) => x.id === p.guia)!.nome, ...(p.musica !== 'nenhuma' ? [MUSICAS_FOCO.find((x) => x.id === p.musica)!.nome] : []), ...(p.som !== 'nenhum' ? [SONS_FOCO.find((x) => x.id === p.som)!.nome] : [])].join(', ');
  return <div className="foco-preparo"><header><button className="redondo" aria-label="Voltar" onClick={() => voltar('/')}><Icone n="voltar" /></button><button className="redondo" aria-label="Por que respirar antes?" onClick={() => abrirFolha('por-que')}><Icone n="info" /></button></header>
    <div className="foco-titulo"><h1>Momento de foco</h1><p>Uma pausa curta entre o dia e o livro.</p></div>
    <div className="foco-estilos" role="radiogroup" aria-label="Estilo">
      <button role="radio" aria-checked={p.estilo === 'vitral'} onClick={() => mudarFoco({ estilo: 'vitral' })}><span className="foco-mini"><Rosacea ref={a} /></span><b>Vitral</b></button>
      <button role="radio" aria-checked={p.estilo === 'pena'} onClick={() => mudarFoco({ estilo: 'pena' })}><span className="foco-mini"><Pena key={p.ritmo} ref={b} entra={r.entra} sai={r.sai} larg={460} /></span><b>Pena</b></button></div>
    <Segmentos rotulo="Duração" valor={String(p.minutos)} mudar={(m) => mudarFoco({ minutos: Number(m) as 1 | 3 | 5 })} opcoes={[{ id: '1', nome: '1 min' }, { id: '3', nome: '3 min' }, { id: '5', nome: '5 min' }]} />
    <button className="linha foco-som" onClick={() => abrirFolha('som-foco')}><Icone n={FIG_GUIA[p.guia]} t={21} /><span className="linha-texto"><b>Som e ritmo</b><small>{resumo}</small></span><Icone n="seta" t={17} /></button>
    <div className="foco-acoes"><button className="botao cor" onClick={comecar}>Começar</button><button className="botao texto" onClick={ler}>{livro ? 'Ir direto para o livro' : 'Ir para a biblioteca'}</button></div></div>;
}
function Painel({ p, amostra, respirando }: { p: PrefsFoco; amostra: () => void; respirando: boolean }) {
  return <div className="pilha foco-painel">
    <Escolha titulo="Guia" itens={GUIAS} figuras={FIG_GUIA} valor={p.guia} mudar={(guia) => { mudarFoco({ guia }); if (!respirando) amostra(); }} volume={p.guia === 'nenhuma' ? null : p.volGuia} porVolume={(volGuia) => mudarFoco({ volGuia })} duas />
    {(p.guia === 'mulher' || p.guia === 'homem') && <Chave nome="Falar menos depois do começo" ajuda="A voz ensina o ritmo e depois deixa você em silêncio" valor={p.menos} mudar={(menos) => mudarFoco({ menos })} />}
    <Escolha titulo="Música" itens={MUSICAS_FOCO} figuras={FIG_MUSICA} valor={p.musica} mudar={(musica) => mudarFoco({ musica })} volume={p.musica === 'nenhuma' ? null : p.volMusica} porVolume={(volMusica) => mudarFoco({ volMusica })} />
    <Escolha titulo="Ambiente" itens={SONS_FOCO} figuras={FIG_SOM} valor={p.som} mudar={(som) => mudarFoco({ som })} volume={p.som === 'nenhum' ? null : p.volSom} porVolume={(volSom) => mudarFoco({ volSom })} />
    {!respirando && <div className="campo"><span>Ritmo</span><Segmentos rotulo="Ritmo" valor={p.ritmo} mudar={(ritmo) => mudarFoco({ ritmo })} opcoes={RITMOS} /><small className="foco-ritmo">{ritmoDe(p).entra} segundos puxando o ar, {ritmoDe(p).sai} soltando</small></div>}
    <Chave nome="Vibrar a cada respiração" valor={p.vibrar} mudar={(v) => { if (v) vibrar(25); mudarFoco({ vibrar: v }); }} /></div>;
}
function Escolha<T extends string>({ titulo, itens, figuras, valor, mudar, volume, porVolume, duas }: { titulo: string; itens: { id: T; nome: string }[]; figuras: Record<T, NomeIcone>; valor: T; mudar: (v: T) => void; volume: number | null; porVolume: (v: number) => void; duas?: boolean }) {
  return <div className="campo"><span>{titulo}</span><div className={`musicas${duas ? ' duas' : ''}`} role="group" aria-label={titulo}>{itens.map((x) => <button key={x.id} aria-pressed={valor === x.id} onClick={() => mudar(x.id)}><Icone n={figuras[x.id]} t={21} />{x.nome}</button>)}</div>
    {volume !== null && <label className="deslizante"><span>Volume</span><input type="range" min={0} max={100} step={5} value={volume} aria-label={`Volume: ${titulo}`} onChange={(e) => porVolume(Number(e.currentTarget.value))} /><output>{volume}%</output></label>}</div>;
}

/* ---------- respirar ---------- */
function Sessao({ p, som, sair, fim, mascote }: { p: PrefsFoco; som: { current: SomFoco | null }; sair: () => void; fim: () => void; mascote: boolean }) {
  // ritmo e duração valem até o fim da sessão; sons e volumes mudam na hora
  const [{ entra, sai, ciclos }] = useState(() => ({ ...ritmoDe(p), ciclos: ciclosDe(p) })), total = (entra + sai) * ciclos, pref = useRef(p); pref.current = p;
  const figura = useRef<HTMLDivElement>(null), aro = useRef<HTMLElement>(null), [x, setX] = useState<Instante | null>(null), [pausado, setPausado] = useState(false), [resta, setResta] = useState(total), [controles, setControles] = useState(true), tempo = useRef({ soma: 0, desde: 0 }), esconder = useRef(0), parado = useRef(false);
  const mostrar = () => { setControles(true); clearTimeout(esconder.current); esconder.current = window.setTimeout(() => setControles(false), 5500); };
  useEffect(() => { mostrar(); const solta = manterAcesa(); return () => { solta(); clearTimeout(esconder.current); }; }, []);
  const pausar = (v: boolean) => { if (v === parado.current) return; parado.current = v; const t = tempo.current; if (v) { t.soma += t.desde ? performance.now() - t.desde : 0; t.desde = 0; } else t.desde = performance.now(); som.current?.pausar(v); setPausado(v); if (!v) mostrar(); };
  useEffect(() => { const f = () => { if (document.hidden) pausar(true); }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  useLayoutEffect(() => {
    let q = 0, vivo = true, ultimo = '', ultimoS = -1, abertura = 4.5, falou = 0, d1 = 0, pronto = false; const mover = figura.current ? (p.estilo === 'vitral' ? moverRosacea : moverPena)(figura.current) : () => undefined, calmo = suave(); mover(0, 0);
    const voz = () => pref.current.guia === 'mulher' || pref.current.guia === 'homem';
    const passo = () => {
      q = requestAnimationFrame(passo); const c = tempo.current; if (!c.desde || !pronto) return; const s = (c.soma + performance.now() - c.desde) / 1000, t = s - abertura;
      if (t < 0) { if (voz() && !falou && s > .7) { falou = 1; som.current?.falar('abre1'); } if (voz() && falou === 1 && s > 1.5 + d1) { falou = 2; som.current?.falar('abre2'); } return; }
      const i = instante(t, entra, sai, ciclos); if (i.acabou) { cancelAnimationFrame(q); if (voz()) som.current?.falar('fim1'); else if (pref.current.guia === 'sino') som.current?.sino(false); som.current?.sumir(); if (pref.current.vibrar) vibrar(40); fim(); return; }
      if (calmo) figura.current!.style.opacity = String(.55 + i.ar * .45); else mover(i.ar, t);
      const k = `${i.ciclo}${i.fase}`, mudou = !ultimo.startsWith(k + '/'), todo = `${k}/${i.conta}`;
      if (mudou) { const g = pref.current; if (g.vibrar) vibrar(i.fase === 'entra' ? 22 : 12); if (g.guia === 'sino') som.current?.sino(i.fase === 'entra'); else if (voz()) { const f = falaDe(i.ciclo, i.fase, ciclos, g.menos), dura = f ? som.current?.duracao(f) ?? 0 : 0; if (f) som.current?.falar(dura > (i.fase === 'sai' ? sai : entra) - .2 ? (i.fase === 'sai' ? 'expire1' : 'inspire1') : f); } }
      if (todo !== ultimo) { ultimo = todo; setX(i); } const inteiro = Math.ceil(total - t); if (inteiro !== ultimoS) { ultimoS = inteiro; setResta(inteiro); aro.current?.style.setProperty('--anda', String(t / total)); }
    };
    // espera a voz abrir, mas nunca mais do que dois segundos e meio
    void Promise.race([som.current?.usar(p) ?? Promise.resolve(), new Promise((ok) => setTimeout(ok, 2500))]).then(() => { if (!vivo) return; if (voz() && som.current?.duracao('abre1')) { d1 = som.current.duracao('abre1'); abertura = 2.3 + d1 + som.current.duracao('abre2'); } pronto = true; if (!parado.current) tempo.current.desde = performance.now(); });
    q = requestAnimationFrame(passo); return () => { vivo = false; cancelAnimationFrame(q); };
  }, []);
  const nome = !x ? 'Acompanhe a sua respiração' : pausado ? 'Em pausa' : x.fase === 'entra' ? 'Inspire' : 'Expire', visivel = controles || pausado, voz = p.guia !== 'nenhuma', tem = p.musica !== 'nenhuma';
  return <div className={`sessao de-${p.estilo}${visivel ? ' com-controles' : ''}${x ? '' : ' abrindo'}`} onPointerDown={() => { if (!pausado) mostrar(); }}>
    <header><button className="solto" aria-label="Encerrar" onClick={sair}><Icone n="voltar" /></button><time aria-label="Tempo restante">{x ? relogio(resta) : ''}</time><button className="solto" aria-label="Som e ritmo" onClick={() => abrirFolha('som-foco')}><Icone n="ajustes" /></button></header>
    <p className="sessao-ciclo" aria-label="Respirações">{x && <><b>{x.ciclo}</b> / {ciclos}</>}</p>
    <div className="sessao-meio">
      <Volume lado="e" icone={FIG_GUIA[p.guia]} nome="Volume da guia" valor={p.volGuia} mudar={(volGuia) => { mudarFoco({ volGuia }); mostrar(); }} oculto={!visivel || !voz} />
      {p.estilo === 'vitral' ? <Rosacea ref={figura}><span className="sessao-conta">{x ? x.conta : mascote ? <Corvo busto tam={132} olhosFechados /> : ''}</span></Rosacea>
        : <div className="sessao-pena"><div className="sessao-alto"><span className="sessao-conta">{x?.conta}</span></div><Pena ref={figura} entra={entra} sai={sai} larg={Math.max(760, innerWidth + 120)} /></div>}
      <Volume lado="d" icone={FIG_MUSICA[p.musica]} nome="Volume da música" valor={p.volMusica} mudar={(volMusica) => { mudarFoco({ volMusica }); mostrar(); }} oculto={!visivel || !tem} /></div>
    <p className="sessao-fase" role="status">{nome}</p><i className="sessao-anda" ref={aro} aria-hidden="true"><u /></i>
    <footer><div className="sessao-sons" role="group" aria-label="Ambiente" inert={!visivel}>{SONS_FOCO.map((s, i) => <button key={s.id} style={{ '--i': Math.abs(i - 3) } as never} aria-pressed={p.som === s.id} aria-label={s.nome} onClick={() => { mudarFoco({ som: s.id }); mostrar(); }}><Icone n={FIG_SOM[s.id]} t={20} /></button>)}</div>
      <div className="sessao-botoes"><button className="botao cor" disabled={!x} onClick={() => pausar(!pausado)}><Icone n={pausado ? 'play' : 'pausa'} t={20} cheio />{pausado ? 'Continuar' : 'Pausar'}</button>{pausado && <button className="botao vidro" onClick={sair}>Encerrar</button>}</div></footer></div>;
}
/** Barra de volume em pé: toque ou arraste. */
function Volume({ lado, icone, nome, valor, mudar, oculto }: { lado: 'e' | 'd'; icone: NomeIcone; nome: string; valor: number; mudar: (v: number) => void; oculto: boolean }) {
  const por = (e: PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); mudar(Math.round(Math.max(0, Math.min(1, (r.bottom - e.clientY) / r.height)) * 20) * 5); };
  const tecla = (e: KeyboardEvent) => { const d = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5 }[e.key]; if (d) { e.preventDefault(); mudar(Math.max(0, Math.min(100, valor + d))); } };
  return <div className={`volume ${lado}`} role="slider" tabIndex={oculto ? -1 : 0} inert={oculto} aria-label={nome} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={valor} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); por(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) por(e); }} onKeyDown={tecla}><i style={{ transform: `scaleY(${valor / 100})` }} /><Icone n={valor ? icone : 'mudo'} t={21} /></div>;
}

/* ---------- abrir o livro ---------- */
function Depois({ livro, ler, mais, mascote }: { livro?: Livro; ler: () => void; mais: () => void; mascote: boolean }) {
  return <div className="foco-depois"><div className="foco-cena">{livro ? <Livro3D livro={livro} /> : mascote && <Corvo tam={200} reage />}</div><h1>{livro ? 'Agora, a história' : 'Pronto para ler'}</h1>{livro && <p>{livro.titulo}</p>}
    <div className="foco-acoes"><button className="botao cor" onClick={ler}>{livro ? (livro.arquivo ? 'Abrir o livro' : 'Começar a ler') : 'Escolher um livro'}</button><div className="lado-a-lado">{livro && <button className="botao vidro" onClick={() => trocar('/biblioteca')}>Outro livro</button>}<button className="botao vidro" onClick={mais}>De novo</button></div><button className="botao texto" onClick={() => trocar('/')}>Voltar ao início</button></div></div>;
}
