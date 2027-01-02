import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ajustar, avisar, pegar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, rotaAtual, trocar, useRota, voltar } from '../nav/rota';
import { Corvo } from '../componentes/Corvo';
import { RodaSons } from '../componentes/RodaSons';
import { Icone, type NomeIcone } from '../componentes/Icone';
import { Livro3D } from '../componentes/Livro3D';
import { Chave, Contador, Folha, Segmentos } from '../componentes/Pecas';
import { Linha, moverLinha, moverRosacea, Poeira, Rosacea, Traco } from '../componentes/Respiro';
import { arEm, arrumarFoco, ciclosDe, falasDe, GUIAS, instante, MAX_CICLOS, MUSICAS_FOCO, ritmoDe, RITMOS, SONS_FOCO, SOPROS, temposDe, TOQUES, voltaDe, type Guia, type Instante, type MusicaFoco, type PrefsFoco, type RitmoFoco, type SomFoco as Som, type Sopro, type Tempos, type Toque } from '../tipos/foco';
import { SomFoco } from '../servicos/somFoco';
import { ultimoLido } from '../servicos/calculos';
import { iniciar as cronometrar, relogio } from '../servicos/cronometro';
import { vibrar } from '../servicos/aparelho';
import type { Livro } from '../tipos/modelos';
import { manterAcesa } from '../servicos/tela';

const FIG_SOM: Record<Som, NomeIcone> = { nenhum: 'mudo', chuva: 'chuva', tempestade: 'raio', mar: 'mar', riacho: 'riacho', passaros: 'passaro', vento: 'vento', noite: 'lua', gotas: 'gota', lareira: 'chama' };
const FIG_MUSICA: Record<MusicaFoco, NomeIcone> = { nenhuma: 'mudo', vitral: 'vitral', aurora: 'sol', profundo: 'profundo', sinos: 'sino', harpa: 'harpa', relaxante: 'musica', piano: 'piano' };
const FIG_GUIA: Record<Guia, NomeIcone> = { mulher: 'voz', mulher2: 'voz', homem: 'voz', nenhuma: 'mudo' }, FIG_TOQUE: Record<Toque, NomeIcone> = { nenhum: 'mudo', tigela: 'tigela', arpejo: 'harpa', cristal: 'faisca', sino: 'sino', triangulo: 'triangulo', caixinha: 'musica', gota: 'gota' }, FIG_SOPRO: Record<Sopro, NomeIcone> = { nenhum: 'mudo', onda: 'mar', brisa: 'vento', coral: 'castelo', tigela: 'tigela' };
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
  return <main className={`foco${agora ? ' respirando' : ''}`}><Poeira />
    {!agora ? <Preparo p={p} livro={livro?.titulo} comecar={() => { chegou.current = true; som.current ??= new SomFoco(falhou); trocar(`/foco/agora${q}`); }} ler={ler} />
      : acabou ? <Depois livro={livro} ler={ler} mais={() => { som.current?.fechar(); som.current = null; setAcabou(false); }} mascote={ajustes.mascote} />
        : chegou.current && <Sessao p={p} livro={!!livro} som={som} sair={() => trocar(`/foco${q}`)} fim={() => setAcabou(true)} />}
    <Folha nome="som-foco" titulo="Sons"><Painel p={p} ouvir={(f) => setTimeout(() => som.current && f(som.current), 200)} respirando={agora} /></Folha>
    <Folha nome="meu-ritmo" titulo="Do seu jeito"><MeuRitmo p={p} /></Folha>
    <Folha nome="por-que" titulo="Por que respirar antes?"><div className="pilha foco-porque"><p>Ler pede atenção, e a atenção não muda de assunto na hora. Um instante acompanhando a própria respiração é um jeito simples de treinar isto: perceber que a mente fugiu e trazê-la de volta. É o mesmo gesto que a leitura pede.</p>
      <p>Em um estudo com 104 universitários, quem fez um exercício de respiração antes foi melhor em um teste de leitura. Os autores não descobriram o motivo. Outras pesquisas com uma sessão só não viram ganho de memória. Então é um bom ritual, não uma promessa.</p>
      <p>Num estudo de um mês, com cinco minutos por dia, o Suspiro foi o que mais melhorou o humor e acalmou a respiração. A Caixa também estava no teste. Nenhum dos dois foi medido com leitura.</p>
      <p>Nos ritmos com pausa, segure sem forçar. Prefira os sem pausa se estiver grávida ou tiver problema de coração ou de pulmão. Se ficar tonto, respire do seu jeito e pare. Não é tratamento de saúde.</p>
      <p className="foco-fontes"><a href="https://doi.org/10.1007/s41465-018-0067-2" target="_blank" rel="noopener noreferrer">Clinton, Swenseth e Carlson, 2018</a><a href="https://doi.org/10.3390/brainsci11020175" target="_blank" rel="noopener noreferrer">Respiração e memória de trabalho, 2021</a><a href="https://doi.org/10.1016/j.xcrm.2022.100895" target="_blank" rel="noopener noreferrer">Balban e outros, 2023</a></p></div></Folha></main>;
}

/* ---------- a primeira vez que um livro é aberto ---------- */
const VISTO = 'foco-visto', marcado = () => { try { return localStorage.getItem(VISTO) === '1'; } catch { return false; } };
export const naoViuFoco = (a: { viuFoco?: boolean }) => !a.viuFoco && !marcado();
/** Explica o Momento de foco uma vez só, no lugar do livro, e sai do caminho. */
export function AntesDoLivro({ id }: { id: string }) {
  const visto = (p: { foco?: PrefsFoco } = {}) => { try { localStorage.setItem(VISTO, '1'); } catch { /* fica só nos ajustes */ } void ajustar({ viuFoco: true, ...p }); };
  return <main className="foco"><Poeira /><div className="foco-antes"><Rosacea className="viva" /><h1>Quer respirar antes de ler?</h1><p>O Momento de foco é uma pausa curta para a cabeça chegar junto com você ao livro.</p>
    <ol><li><Icone n="relogio" t={24} />Escolha 1, 3 ou 5 minutos</li><li><Icone n="vitral" t={24} />Inspire quando a flor abrir e expire quando ela fechar</li><li><Icone n="mar" t={24} />Ou feche os olhos: o som sobe e desce junto com o ar</li></ol>
    <div className="foco-acoes"><button className="botao cor" onClick={() => { visto({ foco: { ...arrumarFoco(pegar().ajustes.foco), minutos: 1 } }); trocar(`/foco?livro=${encodeURIComponent(id)}`); }}>Experimentar por 1 minuto</button><button className="botao texto" onClick={() => visto()}>Abrir o livro</button></div><small>Fica sempre no Início, em Momento de foco.</small></div></main>;
}

/* ---------- escolher ---------- */
const TIPOS: RitmoFoco[] = [...RITMOS.map((r) => r.id), 'meu'];
function Preparo({ p, livro, comecar, ler }: { p: PrefsFoco; livro?: string; comecar: () => void; ler: () => void }) {
  const r = ritmoDe(p), n = ciclosDe(p), seg = n * voltaDe(r), a = useRef<HTMLDivElement>(null), b = useRef<HTMLDivElement>(null), fila = useRef<HTMLDivElement>(null), chave = temposDe(r).join();
  // as duas amostras respiram de verdade, no ritmo escolhido
  useEffect(() => { const fs = [moverRosacea(a.current!), moverLinha(b.current!, r)]; let q = 0; const t0 = performance.now(); if (suave()) { fs.forEach((f) => f.por(arEm(r.entra, r), r.entra)); return; } const passo = () => { const t = (performance.now() - t0) / 1000; if (!document.hidden) fs.forEach((f) => f.por(arEm(t, r), t)); q = requestAnimationFrame(passo); }; passo(); return () => cancelAnimationFrame(q); }, [chave]);
  useEffect(() => { const e = fila.current!, x = e.querySelector<HTMLElement>('[aria-checked=true]'); if (x) e.scrollTo({ left: x.offsetLeft - (e.clientWidth - x.offsetWidth) / 2, behavior: 'auto' }); }, []);
  const nome = <T extends string>(l: { id: T; nome: string }[], v: T) => (v === 'nenhum' || v === 'nenhuma' ? [] : [l.find((x) => x.id === v)!.nome]), resumo = [...(p.guia === 'nenhuma' ? [] : ['Voz']), ...nome(SOPROS, p.sopro), ...nome(MUSICAS_FOCO, p.musica), ...nome(SONS_FOCO, p.som)].join(', ');
  return <div className="foco-preparo"><header><button className="redondo" aria-label="Voltar" onClick={() => voltar('/')}><Icone n="voltar" /></button><h1>Momento de foco</h1><button className="redondo" aria-label="Por que respirar antes?" onClick={() => abrirFolha('por-que')}><Icone n="info" /></button></header>
    <div className="foco-estilos" role="radiogroup" aria-label="Estilo">
      <button role="radio" aria-checked={p.estilo === 'vitral'} onClick={() => mudarFoco({ estilo: 'vitral' })}><span className="foco-mini"><Rosacea ref={a} /></span><b>Vitral</b></button>
      <button role="radio" aria-checked={p.estilo === 'pena'} onClick={() => mudarFoco({ estilo: 'pena' })}><span className="foco-mini"><Linha ref={b} /></span><b>Linha</b></button></div>
    <div className="foco-respiracao"><div ref={fila} className="foco-tipos" role="radiogroup" aria-label="Respiração">{TIPOS.map((id) => { const x = ritmoDe({ ...p, ritmo: id }); return <button key={id} role="radio" aria-checked={p.ritmo === id} aria-label={`${x.nome}: ${temposDe(x).join(', ')} segundos`} onClick={(e) => { mudarFoco({ ritmo: id, ciclos: 0 }); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: suave() ? 'auto' : 'smooth' }); if (id === 'meu') abrirFolha('meu-ritmo'); }}><Traco ritmo={x} /><b>{x.nome}</b><small>{temposDe(x).join(' · ')}</small></button>; })}</div><p>{r.dica}</p></div>
    <div className="foco-tempo"><Segmentos rotulo="Duração" valor={p.ciclos ? '' : String(p.minutos)} mudar={(m) => mudarFoco({ minutos: Number(m) as 1 | 3 | 5, ciclos: 0 })} opcoes={[{ id: '1', nome: '1 min' }, { id: '3', nome: '3 min' }, { id: '5', nome: '5 min' }]} />
      <div className="foco-ciclos"><button aria-label="Menos um ciclo" disabled={n <= 1} onClick={() => mudarFoco({ ciclos: n - 1 })}>−</button><span role="status"><b>{n}</b> {n === 1 ? 'ciclo' : 'ciclos'}<small>{relogio(seg)}</small></span><button aria-label="Mais um ciclo" disabled={n >= MAX_CICLOS} onClick={() => mudarFoco({ ciclos: n + 1 })}>+</button></div></div>
    <button className="linha foco-som" onClick={() => abrirFolha('som-foco')}><Icone n={FIG_SOPRO[p.sopro]} t={21} /><span className="linha-texto"><b>Sons</b><small>{resumo || 'Silêncio'}</small></span><Icone n="seta" t={17} /></button>
    <div className="foco-acoes"><button className="botao cor" onClick={comecar}>Começar</button><button className="botao texto" onClick={ler}>{livro ? 'Ir direto para o livro' : 'Ir para a biblioteca'}</button></div></div>;
}
/** Os quatro tempos, escolhidos pela pessoa, com o desenho mudando na hora. */
function MeuRitmo({ p }: { p: PrefsFoco }) {
  const r = ritmoDe({ ...p, ritmo: 'meu' }), por = (m: Partial<Tempos>) => mudarFoco({ ritmo: 'meu', ciclos: 0, meu: { ...p.meu, ...m } });
  return <div className="pilha foco-meu"><Traco ritmo={r} />{([['entra', 'Inspire', 2, 10], ['topo', 'Segure cheio', 0, 6], ['sai', 'Expire', 2, 12], ['fundo', 'Segure vazio', 0, 6]] as const).map(([k, nome, min, max]) => <div key={k} className="foco-passo"><span>{nome}</span><Contador rotulo={`${nome}, em segundos`} valor={p.meu[k]} min={min} max={max} mudar={(v) => por({ [k]: v })} /></div>)}
    <p className="folha-texto">Soltar mais longo do que puxar costuma ser mais confortável. Segure sem forçar.</p><button className="botao cor" onClick={fecharFolha}>Pronto</button></div>;
}
function Painel({ p, ouvir }: { p: PrefsFoco; ouvir: (f: (s: SomFoco) => void) => void; respirando: boolean }) {
  const efeitos = p.sopro !== 'nenhum' || p.toque !== 'nenhum';
  return <div className="pilha foco-painel">
    <Escolha titulo="Voz · elevenlabs.io" nomeVolume="Volume da voz" itens={GUIAS} figuras={FIG_GUIA} valor={p.guia} mudar={(guia) => { mudarFoco({ guia }); ouvir((s) => void s.amostra(rotaAtual().partes[1] === 'agora' ? 'inspire' : 'relaxe')); }} volume={p.guia === 'nenhuma' ? null : p.volGuia} porVolume={(volGuia) => mudarFoco({ volGuia })} />
    {p.guia !== 'nenhuma' && <Chave nome="Voz só no começo" ajuda="Ensina o ritmo em três respirações e depois silencia" valor={p.soInicio} mudar={(soInicio) => mudarFoco({ soInicio })} />}
    <Escolha titulo="Som da respiração" ajuda="Sobe quando você puxa o ar e desce quando solta" itens={SOPROS} figuras={FIG_SOPRO} valor={p.sopro} mudar={(sopro) => { mudarFoco({ sopro }); if (rotaAtual().partes[1] !== 'agora') ouvir((s) => (sopro === 'nenhum' ? s.esvaziar(.4) : s.provar(sopro))); }} />
    <Escolha titulo="Toque na virada" itens={TOQUES} figuras={FIG_TOQUE} valor={p.toque} mudar={(toque) => { mudarFoco({ toque }); ouvir((s) => s.virada('topo', toque)); }} volume={efeitos ? p.volToque : null} nomeVolume="Volume da respiração e dos toques" porVolume={(volToque) => mudarFoco({ volToque })} />
    <Escolha titulo="Música" itens={MUSICAS_FOCO} figuras={FIG_MUSICA} valor={p.musica} mudar={(musica) => mudarFoco({ musica })} volume={p.musica === 'nenhuma' ? null : p.volMusica} porVolume={(volMusica) => mudarFoco({ volMusica })} />
    <Escolha titulo="Ambiente" itens={SONS_FOCO} figuras={FIG_SOM} valor={p.som} mudar={(som) => mudarFoco({ som })} volume={p.som === 'nenhum' ? null : p.volSom} porVolume={(volSom) => mudarFoco({ volSom })} />
    <Chave nome="Vibrar nas viradas" valor={p.vibrar} mudar={(v) => { if (v) vibrar(25); mudarFoco({ vibrar: v }); }} /></div>;
}
function Escolha<T extends string>({ titulo, ajuda, itens, figuras, valor, mudar, volume = null, porVolume, nomeVolume }: { titulo: string; ajuda?: string; itens: { id: T; nome: string }[]; figuras: Record<T, NomeIcone>; valor: T; mudar: (v: T) => void; volume?: number | null; porVolume?: (v: number) => void; nomeVolume?: string }) {
  return <div className="campo"><span>{titulo}{ajuda && <small>{ajuda}</small>}</span><div className="musicas" role="group" aria-label={titulo}>{itens.map((x) => <button key={x.id} aria-pressed={valor === x.id} onClick={() => mudar(x.id)}><Icone n={figuras[x.id]} t={21} />{x.nome}</button>)}</div>
    {volume !== null && <label className="deslizante"><span>Volume</span><input type="range" min={0} max={100} step={5} value={volume} aria-label={nomeVolume ?? `Volume: ${titulo}`} onChange={(e) => porVolume?.(Number(e.currentTarget.value))} /><output>{volume}%</output></label>}</div>;
}

/* ---------- respirar ---------- */
const PALAVRA = { entra: 'Inspire', mais: 'Mais um pouco', topo: 'Segure', sai: 'Expire', fundo: 'Fique assim' } as const;
function Sessao({ p, livro, som, sair, fim }: { p: PrefsFoco; livro: boolean; som: { current: SomFoco | null }; sair: () => void; fim: () => void }) {
  // ritmo e duração valem até o fim da sessão; sons e volumes mudam na hora
  const [{ r, ciclos }] = useState(() => ({ r: ritmoDe(p), ciclos: ciclosDe(p) })), total = voltaDe(r) * ciclos, pref = useRef(p); pref.current = p;
  const figura = useRef<HTMLDivElement>(null), [x, setX] = useState<Instante | null>(null), [antes, setAntes] = useState(0), [feito, setFeito] = useState(0), [pausado, setPausado] = useState(false), [resta, setResta] = useState(total), [controles, setControles] = useState(true), tempo = useRef({ soma: 0, desde: 0 }), parado = useRef(false), despede = useRef(0);
  useEffect(() => { const solta = manterAcesa(); return () => { solta(); clearTimeout(despede.current); }; }, []);
  const pausar = (v: boolean) => { if (v === parado.current) return; parado.current = v; const t = tempo.current; if (v) { t.soma += t.desde ? performance.now() - t.desde : 0; t.desde = 0; } else t.desde = performance.now(); som.current?.pausar(v); setPausado(v); };
  useEffect(() => { const f = () => { if (document.hidden) pausar(true); }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  useLayoutEffect(() => {
    let q = 0, vivo = true, ultimo = '', ultimoS = -1, passoAbre = 0, acabou = 0, pronto = false; const fig = p.estilo === 'vitral' ? moverRosacea(figura.current!) : moverLinha(figura.current!, r), calmo = suave(), voz = () => pref.current.guia !== 'nenhuma'; fig.por(calmo ? 1 : arEm(0, r), 0);
    // "Relaxe", "Foque" e um silêncio comprido antes da primeira inspiração
    let foque = 3.4, abertura = 7.4; const fecha = () => { setFeito(1); const s = som.current, ultima = livro ? 'leitura' : 'calma', bem = voz() ? s?.duracao('bem') ?? 0 : 0, vai = 1.3 + bem; s?.magia(); if (bem) { s!.falar('bem', .5); s!.falar(ultima, vai); setTimeout(() => vivo && setFeito(2), vai * 1000); } s?.sumir(7); if (pref.current.vibrar) vibrar(40); despede.current = window.setTimeout(fim, bem ? Math.max(4200, (vai + s!.duracao(ultima) + .9) * 1000) : 4200); };
    const passo = () => {
      q = requestAnimationFrame(passo); const c = tempo.current; if (!c.desde || !pronto) return; const s = (c.soma + performance.now() - c.desde) / 1000, t = s - abertura;
      if (acabou) { const k = Math.min(1, (s - acabou) / 2.6); if (!calmo) { if (p.estilo === 'vitral') fig.por(.5 - .5 * Math.cos(k * Math.PI), t); else fig.por(arEm(total, r), total); } return; }
      if (t < 0) { if (!passoAbre && s > .7) { passoAbre = 1; if (voz()) som.current?.falar('relaxe'); } if (passoAbre === 1 && s > foque) { passoAbre = 2; setAntes(1); if (voz()) som.current?.falar('foque'); } return; }
      const i = instante(t, r, ciclos); if (i.acabou) { acabou = s; setX(null); fecha(); return; }
      if (calmo) figura.current!.style.opacity = String(.55 + i.ar * .45); else fig.por(i.ar, t);
      const k = `${i.ciclo}${i.fase}`;
      if (!ultimo.startsWith(k + '/')) { const g = pref.current, falas = voz() ? falasDe(i.ciclo, i.fase, r, ciclos, g.soInicio) : [], folga = ultimo && g.toque !== 'nenhum' ? .18 : 0; if (g.vibrar) vibrar(i.fase === 'entra' ? 22 : 12); som.current?.respirar(i.fase, i.dura, g.sopro, r.mais > 0); if (ultimo) { som.current?.virada(i.fase, g.toque); fig.virou(); } falas.forEach(([f, depois]) => som.current?.falar(f, depois + folga)); }
      if (`${k}/${i.conta}` !== ultimo) { ultimo = `${k}/${i.conta}`; setX(i); } const inteiro = Math.ceil(total - t); if (inteiro !== ultimoS) { ultimoS = inteiro; setResta(inteiro); }
    };
    // espera a voz abrir, mas nunca mais do que dois segundos e meio
    void Promise.race([som.current?.usar(p) ?? Promise.resolve(), new Promise((ok) => setTimeout(ok, 2500))]).then(() => { if (!vivo) return; const d = (f: 'relaxe' | 'foque') => (voz() ? som.current?.duracao(f) ?? 0 : 0); foque = Math.max(3.4, 1.4 + d('relaxe')); abertura = foque + Math.max(4, d('foque') + 2.2); pronto = true; if (!parado.current) tempo.current.desde = performance.now(); });
    q = requestAnimationFrame(passo); return () => { vivo = false; cancelAnimationFrame(q); };
  }, []);
  const segura = x?.fase === 'topo' || x?.fase === 'fundo', frase = feito ? (feito < 2 ? 'Muito bem' : livro ? 'Boa leitura' : 'Leve essa calma com você') : pausado ? 'Em pausa' : x ? PALAVRA[x.fase] : antes ? 'Foque em sua respiração' : 'Relaxe e fique confortável', visivel = (controles || pausado) && !feito;
  const conta = <span className="sessao-conta">{x && (segura ? <i className="sessao-barras" role="img" aria-label={String(x.conta)}><u /><u /></i> : x.conta)}</span>;
  return <div className={`sessao de-${p.estilo}${visivel ? ' com-controles' : ''}${x ? '' : feito ? ' no-fim' : ' abrindo'}${segura ? ' segurando' : ''}`} onClick={(e) => { if (!pausado && !(e.target as Element).closest('button, [role=slider], .roda, dialog')) setControles(!controles); }}>
    <header inert={!visivel}><button className="solto" aria-label="Encerrar" onClick={sair}><Icone n="voltar" /></button><time aria-label="Tempo restante">{x ? relogio(resta) : ''}</time><button className="solto" aria-label="Sons" onClick={() => abrirFolha('som-foco')}><Icone n="ajustes" /></button></header>
    <p className="sessao-ciclo" aria-label="Respirações">{x && <span><b>{x.ciclo}</b> / {ciclos}</span>}</p>
    <div className="sessao-meio">
      <Volume lado="e" icone={p.sopro === 'nenhum' ? FIG_TOQUE[p.toque] : FIG_SOPRO[p.sopro]} nome="Volume da respiração" valor={p.volToque} mudar={(volToque) => mudarFoco({ volToque })} oculto={!visivel || (p.sopro === 'nenhum' && p.toque === 'nenhum')} />
      {p.estilo === 'vitral' ? <Rosacea ref={figura}>{conta}</Rosacea> : <div className="sessao-linha"><div className="sessao-alto">{conta}</div><Linha ref={figura} /></div>}
      <Volume lado="d" icone={FIG_MUSICA[p.musica]} nome="Volume da música" valor={p.volMusica} mudar={(volMusica) => mudarFoco({ volMusica })} oculto={!visivel || p.musica === 'nenhuma'} /></div>
    <p className="sessao-fase" role="status"><span key={frase}>{frase}</span></p>
    <div className="sessao-segura" aria-hidden="true">{!x && !feito && controles && <small className="sessao-dica">Um toque na tela esconde os botões</small>}{segura && !pausado && Array.from({ length: x!.dura }, (_, i) => <i key={`${x!.ciclo}${x!.fase}${i}`} className={i <= x!.dura - x!.conta ? 'cheia' : ''}><u /></i>)}</div>
    <footer inert={!visivel}><RodaSons itens={SONS_FOCO} figuras={FIG_SOM} valor={p.som} mudar={(s) => mudarFoco({ som: s })} rotulo="Ambiente" oculta={!visivel} />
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
