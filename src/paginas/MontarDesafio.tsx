import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { avisar, mudarLivro, novoId, pegar, salvarDesafio, salvarLivro, tentar, useEstado } from '../estado/loja';
import { ir, rotaAtual, trocar, useRota, voltar } from '../nav/rota';
import { SELECAO, type Escolhido } from '../dados/selecao';
import { baixarCapa, detalhar, naBiblioteca, type Ficha } from '../servicos/catalogo';
import { emQueDia, horaDeLer, horaEscrita } from '../servicos/avisos';
import { diasEntre, hoje, nPaginas, num, tempoBonito } from '../servicos/datas';
import { abertos, ateOndeDa, diasDeLeitura, fimDe, minutosPara, minutosQueCabem, planejar, TIPOS, tipoDe, velocidade } from '../servicos/desafios';
import { DIAS, pedirPermissao, permissao } from '../servicos/lembretes';
import type { Desafio, Dia, ItemDesafio, Livro, TipoDesafio } from '../tipos/modelos';
import { Abas, Chave, Contador, Topo } from '../componentes/Pecas';
import { Capa } from '../componentes/Capa';
import { CapaEscolhida } from '../componentes/CapaWeb';
import { Icone } from '../componentes/Icone';
import { Ordenar } from '../componentes/Ordenar';
import { Trofeu } from '../componentes/Trofeu';

/** Um livro no rascunho do desafio: da estante, ou uma sugestão que só entra nela quando o desafio começa. */
interface Escolha { id: string; titulo: string; autor: string; paginas: number | null; /** Página atual. */ pos: number; de: number; /** Parar nesta página; nulo é o livro inteiro. */ ate: number | null; feito: Dia | null; novo?: Escolhido; ficha?: Ficha; buscando?: boolean }
const GENEROS: { id: string; nome: string; meus: RegExp }[] = [
  { id: 'gotico', nome: 'Gótico', meus: /g[oó]tic/i }, { id: 'misterio', nome: 'Mistério', meus: /mist[eé]r|polic|suspense|thriller|crime/i }, { id: 'fantasia', nome: 'Fantasia', meus: /fanta|fic[cç][aã]o cient|sci/i }, { id: 'assustar', nome: 'Terror', meus: /terror|horror/i },
  { id: 'emocionar', nome: 'Drama', meus: /drama|romance/i }, { id: 'rir', nome: 'Humor', meus: /humor|com[eé]d|s[aá]tira/i }, { id: 'brasil', nome: 'Clássicos brasileiros', meus: /cl[aá]ssic|brasil/i }, { id: 'hoje', nome: 'Brasil de hoje', meus: /contempor|nacional/i }, { id: 'pensar', nome: 'Para pensar', meus: /filos|dist[oó]p/i }, { id: 'sonhar', nome: 'Para sonhar', meus: /aventura|infant|juven/i },
  { id: 'aprender', nome: 'Não ficção', meus: /n[aã]o.?fic|hist[oó]ria|ci[eê]nc|biogr|neg[oó]c|autoajuda|psico/i }, { id: 'curtos', nome: 'Curtos', meus: /conto|novela|poe/i },
];
const doLivro = (l: Livro): Escolha => ({ id: l.id, titulo: l.titulo, autor: l.autor, paginas: l.paginas, pos: l.paginaAtual, de: l.paginaAtual, ate: null, feito: null });
const PASSOS = ['Troféu', 'Tempo', 'Livros', 'Plano'];
const embaralhar = <T,>(l: T[], n: number) => l.map((x, i) => ({ x, k: Math.imul(i + 1, 2654435761 ^ (n * 40503)) >>> 0 })).sort((a, b) => a.k - b.k).map((o) => o.x);

export function MontarDesafio() {
  const { consulta } = useRota(), { livros, sessoes, desafios } = useEstado(), dia = hoje(), velho = desafios.find((d) => d.id === consulta.get('id')), base = velho ?? desafios.find((d) => d.id === consulta.get('de'));
  const [tipo, setTipo] = useState<TipoDesafio>(() => velho?.tipo ?? TIPOS.find((t) => t.id === consulta.get('t'))?.id ?? base?.tipo ?? (['mes', 'semana', 'trimestre', 'semestre', 'ano'] as const).find((t) => !abertos(desafios, dia).some((d) => d.tipo === t)) ?? 'mes'), [min, setMin] = useState(base?.minutos ?? 30), [dias, setDias] = useState<number[]>(base?.dias ?? [0, 1, 2, 3, 4, 5, 6]);
  const [l, setL] = useState<Escolha[]>(() => (base?.itens ?? []).flatMap((i): Escolha[] => { const x = livros.find((y) => y.id === i.livroId); return velho && i.feito ? [{ id: i.livroId, titulo: i.titulo, autor: i.autor, paginas: x?.paginas ?? i.ate, pos: i.ate, de: i.de, ate: i.ate, feito: i.feito }] : !x || x.status === 'concluido' ? [] : [{ ...doLivro(x), de: velho ? i.de : x.paginaAtual, ate: i.ate < (x.paginas ?? 0) ? i.ate : null }]; }));
  const [lembrar, setLembrar] = useState(velho ? velho.lembrar : horaEscrita(horaDeLer(sessoes).min)), [indo, setIndo] = useState(false), primeiro = velho || consulta.get('t') ? 1 : 0, passo = Math.min(3, Math.max(primeiro, Number(consulta.get('p')) || 0));
  const inicio = velho?.inicio ?? dia, fim = velho?.fim ?? fimDe(tipo, dia), t = tipoDe(tipo), ocupados = abertos(desafios, dia).filter((d) => d.id !== velho?.id);
  const faltam = l.filter((x) => !x.feito), partes = faltam.map((x) => ({ id: x.id, de: x.pos, resta: Math.max(0, (x.ate ?? x.paginas ?? x.pos) - x.pos), porHora: velocidade(sessoes, x.novo ? undefined : x.id).porHora })), livre = diasDeLeitura(dia, fim, dias) * min, plano = planejar(partes, min, dias, dia), semPagina = faltam.some((x) => !x.paginas), v = velocidade(sessoes);
  const ate = (n: number) => { const q = new URLSearchParams(rotaAtual().consulta); q.set('p', String(n)); ir('/desafio/novo?' + q.toString()); scrollTo(0, 0); };
  const mudar = (id: string, p: Partial<Escolha>) => setL((a) => a.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const comecar = async () => {
    setIndo(true); let id = '';
    await tentar(async () => {
      const itens: ItemDesafio[] = [];
      for (const x of l) {
        if (x.novo && !pegar().livros.some((y) => y.id === x.id)) {
          const f = x.ficha, n: Livro = { id: x.id, titulo: x.titulo, autor: x.autor, descricao: f?.sinopse ?? '', genero: '', editora: (f?.editora ?? '').slice(0, 200), ano: f?.ano ?? null, paginas: x.paginas, paginaAtual: 0, inicio: null, fim: null, status: 'quero', avaliacao: 0, favorito: false, observacoes: '', tipo: 'fisico', capa: 0, criadoEm: Date.now(), atualizadoEm: 0, ...(f?.isbn && { isbn: f.isbn }), ...(f?.obra && { obra: f.obra }) };
          await salvarLivro(n, (f?.capa && (await baixarCapa(f.capa))) || undefined);
        } else { const y = pegar().livros.find((z) => z.id === x.id); if (y && !y.paginas && x.paginas) await mudarLivro(y.id, { paginas: x.paginas }); }
        itens.push({ livroId: x.id, titulo: x.titulo, autor: x.autor, de: x.de, ate: x.ate ?? x.paginas!, feito: x.feito });
      }
      const d: Desafio = { id: velho?.id ?? novoId(), tipo, inicio, fim, minutos: min, dias, itens, lembrar, criadoEm: velho?.criadoEm ?? Date.now(), ganhoEm: null, visto: false }; await salvarDesafio(d); id = d.id;
    });
    setIndo(false); if (!id) return; if (lembrar && permissao() === 'default') void pedirPermissao(); avisar(velho ? 'Desafio atualizado' : 'Desafio começou. Boa leitura!'); trocar(`/desafio/${id}`);
  };
  const pode = passo === 1 ? dias.length > 0 && min >= 5 : passo === 2 ? faltam.length > 0 && !semPagina && partes.some((p) => p.resta > 0) : true;
  return <main className="pagina montar"><Topo titulo={velho ? 'Ajustar desafio' : 'Novo desafio'} reserva="/desafios"><span className="losangos" role="img" aria-label={`Etapa ${passo + 1 - primeiro} de ${4 - primeiro}: ${PASSOS[passo]}`}>{PASSOS.slice(primeiro).map((p, i) => <i key={p} className={i + primeiro === passo ? 'atual' : i + primeiro < passo ? 'feito' : ''} />)}</span></Topo>
    {passo === 0 && <><h2 className="montar-titulo">Qual troféu você quer?</h2><div className="escolher-trofeu" role="radiogroup" aria-label="Troféu">{TIPOS.map((x) => { const o = ocupados.some((d) => d.tipo === x.id); return <button key={x.id} role="radio" aria-checked={tipo === x.id} disabled={o} className="cartao" onClick={() => setTipo(x.id)}><Trofeu tipo={x.id} parte={tipo === x.id && !o ? 1 : 0} tam={64} /><span><b>{x.trofeu}</b><small>{o ? 'Já em andamento' : `${x.nome}, ${x.prazo}`}</small></span>{tipo === x.id && !o && <Icone n="ok" />}</button>; })}</div></>}
    {passo === 1 && <><Cabeca tipo={tipo} titulo="Quanto tempo por dia?" texto={`De hoje até ${emQueDia(fim, dia).replace(/^(em|no|na) /, '')}.`} />
      <section className="cartao pilha"><Contador rotulo="Minutos por dia" valor={min} mudar={setMin} min={5} max={720} passos={[5]} /><div className="opcoes centro" role="group" aria-label="Sugestões de tempo">{[10, 15, 30, 45, 60].map((n) => <button key={n} aria-pressed={min === n} onClick={() => setMin(n)}>{n} min</button>)}</div>
        <div className="campo"><span>Dias em que você lê</span><div className="dias" role="group" aria-label="Dias da semana">{DIAS.map((d, i) => <button key={d} aria-pressed={dias.includes(i)} onClick={() => setDias(dias.includes(i) ? dias.filter((k) => k !== i) : [...dias, i].sort())}>{d}</button>)}</div></div></section>
      <p className="folha-texto centro">{dias.length ? <>São <b>{tempoBonito(livre)}</b> de leitura, perto de <b>{nPaginas(Math.round((livre / 60) * v.porHora))}</b>.</> : 'Escolha pelo menos um dia.'}<small className="explica">{v.base === 'padrao' ? `Conta com ${v.porHora} páginas por hora, até eu conhecer o seu ritmo.` : `Pelo seu ritmo, de ${num(v.porHora)} páginas por hora.`}</small></p></>}
    {passo === 2 && <Livros l={l} setL={setL} mudar={mudar} livre={livre} usado={plano.total} porHora={v.porHora} cabeca={<Cabeca tipo={tipo} titulo="O que você vai ler?" />} />}
    {passo === 3 && <><Cabeca tipo={tipo} titulo="Seu plano" texto={`${t.trofeu}, até ${emQueDia(fim, dia).replace(/^(em|no|na) /, '')}`} />
      <section className="cartao plano"><Ordenar itens={faltam.map((x) => x.id)} nome={(id) => l.find((x) => x.id === id)!.titulo} mudar={(o) => setL([...l.filter((x) => x.feito), ...o.map((id) => l.find((x) => x.id === id)!)])}>{(id) => { const x = l.find((y) => y.id === id)!, p = plano.linhas.find((y) => y.id === id), livro = livros.find((y) => y.id === id), tarde = !p || p.fim > fim; return <div className="linha"><span className="mini-capa"><Capa livro={livro ?? { id: '', capa: 0, titulo: x.titulo, autor: x.autor }} /></span><span className="linha-texto"><b>{x.titulo}</b><small className={tarde ? 'tarde' : ''}>{p ? `Termina ${emQueDia(p.fim, dia)}` : 'Fica fora do prazo'}{x.ate ? `, na página ${num(x.ate)}` : ''}</small></span></div>; }}</Ordenar></section>
      <Veredito fim={fim} dia={dia} plano={plano} livre={livre} min={min} dias={dias} partes={partes} ultimo={faltam[faltam.length - 1]} mudarMin={setMin} parar={(n) => mudar(faltam[faltam.length - 1].id, { ate: n })} mais={() => voltar('/desafios')} />
      <section className="cartao"><Chave nome="Lembrete diário" ajuda="Com as páginas do dia, nos dias em que você lê" valor={!!lembrar} mudar={(x) => setLembrar(x ? horaEscrita(horaDeLer(sessoes).min) : '')} />{lembrar && <label className="campo"><span>Horário</span><input type="time" className="hora" value={lembrar} onChange={(e) => { if (e.currentTarget.value) setLembrar(e.currentTarget.value); }} /></label>}</section></>}
    <div className="montar-pe">{passo < 3 ? <button className="botao cor" disabled={!pode || (passo === 0 && ocupados.some((d) => d.tipo === tipo))} onClick={() => ate(passo + 1)}>{passo === 2 && semPagina ? 'Falta o número de páginas' : 'Continuar'}</button> : <button className="botao cor" disabled={indo || !partes.some((p) => p.resta > 0) || semPagina} onClick={() => void comecar()}>{indo ? 'Preparando…' : velho ? 'Salvar' : 'Começar desafio'}</button>}</div>
  </main>;
}
const Cabeca = ({ tipo, titulo, texto }: { tipo: TipoDesafio; titulo: string; texto?: string }) => <header className="montar-topo"><Trofeu tipo={tipo} parte={0} tam={58} /><div><h2>{titulo}</h2>{texto && <p>{texto}</p>}</div></header>;

/** Diz se cabe e, quando não cabe, oferece as saídas prontas. */
function Veredito({ fim, dia, plano, livre, min, dias, partes, ultimo, mudarMin, parar, mais }: { fim: Dia; dia: Dia; plano: ReturnType<typeof planejar>; livre: number; min: number; dias: number[]; partes: { id: string; de: number; resta: number; porHora: number }[]; ultimo?: Escolha; mudarMin: (n: number) => void; parar: (n: number) => void; mais: () => void }) {
  if (!ultimo) return null;
  if (plano.fim && plano.fim <= fim) { const n = diasEntre(plano.fim, fim); return <section className="cartao veredito bom" role="status"><Icone n="ok" t={24} /><div><b>Cabe no prazo</b><p>{n > 1 ? `Você termina ${emQueDia(plano.fim, dia)}, ${n} dias antes do fim.` : `Você termina ${emQueDia(plano.fim, dia)}, na medida.`}</p>{plano.total < livre * .6 && <button className="botao texto" onClick={mais}>Sobra tempo. Escolher mais um livro</button>}</div></section>; }
  const preciso = minutosQueCabem(plano.total, dia, fim, dias), pg = ateOndeDa(partes, min, dia, fim, dias);
  return <section className="cartao veredito" role="status"><Icone n="relogio" t={24} /><div><b>Não cabe no prazo</b><p>{plano.fim ? `Com ${min} min por dia, você terminaria ${emQueDia(plano.fim, dia)}.` : `Com ${min} min por dia, levaria mais de três anos.`}</p><div className="opcoes">{preciso > min && preciso <= 240 && <button onClick={() => mudarMin(preciso)}>Ler {preciso} min por dia</button>}{pg && <button onClick={() => parar(pg)}>Parar na página {num(pg)} de “{ultimo.titulo.slice(0, 24)}{ultimo.titulo.length > 24 ? '…' : ''}”</button>}<button onClick={mais}>Trocar livros</button></div></div></section>;
}

function Livros({ l, setL, mudar, livre, usado, porHora, cabeca }: { l: Escolha[]; setL: (f: (a: Escolha[]) => Escolha[]) => void; mudar: (id: string, p: Partial<Escolha>) => void; livre: number; usado: number; porHora: number; cabeca: ReactNode }) {
  const { livros, sessoes } = useEstado(), meus = useMemo(() => livros.filter((x) => x.status !== 'concluido').sort((a, b) => ORDEM.indexOf(a.status) - ORDEM.indexOf(b.status) || b.atualizadoEm - a.atualizadoEm), [livros]);
  const [aba, setAba] = useState<'meus' | 'ideias'>(meus.length ? 'meus' : 'ideias'), [gen, setGen] = useState(''), [vez, setVez] = useState(1), [quantos, setQuantos] = useState(30), [montando, setMontando] = useState(false), vivo = useRef(true), atual = useRef(l); atual.current = l; useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  const g = GENEROS.find((x) => x.id === gen), tem = (id: string) => l.some((x) => x.id === id || x.novo?.id === id), tira = (id: string) => setL((a) => a.filter((x) => x.id !== id && x.novo?.id !== id));
  const ideias = useMemo(() => (gen ? embaralhar(SELECAO.filter((s) => s.tags.includes(gen) && !naBiblioteca(livros, { titulo: s.titulo, autor: s.autor })), vez) : []), [gen, vez, livros]), meusDoGenero = g ? meus.filter((x) => g.meus.test(x.genero)) : [];
  const procurar = async (s: Escolhido): Promise<Escolha> => { const e: Escolha = { id: novoId(), titulo: s.titulo, autor: s.autor, paginas: null, pos: 0, de: 0, ate: null, feito: null, novo: s, buscando: true }; try { const f = await detalhar(s.id, () => undefined); return { ...e, buscando: false, paginas: f?.paginas ?? null, ficha: f ?? undefined }; } catch { return { ...e, buscando: false }; } };
  const escolher = (s: Escolhido) => { if (tem(s.id)) { tira(s.id); return; } const id = novoId(); setL((a) => [...a, { id, titulo: s.titulo, autor: s.autor, paginas: null, pos: 0, de: 0, ate: null, feito: null, novo: s, buscando: true }]); void procurar(s).then((e) => { if (vivo.current) setL((a) => a.map((x) => (x.id === id ? { ...e, id, paginas: x.paginas ?? e.paginas } : x))); }); };
  const custo = (n: number, id?: string) => minutosPara(n, id ? velocidade(sessoes, id).porHora : porHora);
  /** Enche o tempo com o que cabe: primeiro o que já é da pessoa, depois sugestões do gênero. */
  const montar = async () => {
    setMontando(true); let sobra = livre - usado, menor: Escolha | null = null, entrou = 0; const por = (e: Escolha) => { entrou++; atual.current = [...atual.current, e]; setL((a) => (a.some((x) => x.id === e.id || (e.novo && x.novo?.id === e.novo.id)) ? a : [...a, e])); };
    const tentarEssa = (e: Escolha) => { if (!e.paginas || e.paginas <= e.pos) return; const c = custo(e.paginas - e.pos, e.novo ? undefined : e.id); if (c <= sobra) { sobra -= c; por(e); } else if (!menor || e.paginas - e.pos < menor.paginas! - menor.pos) menor = e; };
    for (const x of (aba === 'meus' ? meus : meusDoGenero).filter((x) => x.status !== 'abandonado')) if (!atual.current.some((y) => y.id === x.id) && entrou < 8) tentarEssa(doLivro(x));
    if (aba === 'ideias') for (const s of ideias.slice(0, 7)) { if (!vivo.current || entrou >= 5 || sobra < 60) break; if (!atual.current.some((y) => y.novo?.id === s.id)) tentarEssa(await procurar(s)); }
    // nada cabe inteiro: vai o mais curto, até onde der
    const m = menor as Escolha | null; if (!entrou && !atual.current.length && m) { const n = Math.floor((sobra / 60) * porHora); por({ ...m, ate: n >= 5 && m.pos + n < m.paginas! ? m.pos + n : null }); }
    if (!vivo.current) return; setMontando(false); if (!entrou) avisar(atual.current.length ? 'Nada mais cabe no tempo escolhido' : aba === 'ideias' ? 'Não consegui as páginas desses livros agora. Escolha um e digite o total.' : 'Informe as páginas dos seus livros para eu montar', 'erro');
  };
  const cheio = usado / Math.max(1, livre);
  return <>{cabeca}
    <section className={`cartao tanque${cheio > 1.005 ? ' passou' : ''}`} role="status"><span className="barra grossa" aria-hidden="true"><span style={{ transform: `scaleX(${Math.min(1, cheio)})` }} /></span><p>{l.length ? cheio > 1.005 ? <>Passou do tempo em <b>{tempoBonito(Math.round(usado - livre))}</b>. No próximo passo a gente resolve.</> : <><b>{tempoBonito(Math.round(usado))}</b> de {tempoBonito(livre)} ocupados</> : <>Você tem <b>{tempoBonito(livre)}</b> para preencher</>}</p></section>
    {l.length > 0 && <ul className="cartao escolhidos">{l.map((x) => <li key={x.id}><span className="linha-texto"><b>{x.titulo}</b>{x.feito ? <small>Já cumprido</small> : x.buscando ? <small>Procurando o número de páginas…</small> : x.paginas && !PEDIU.has(x.id) ? <small>{nPaginas((x.ate ?? x.paginas) - x.pos)}, cerca de {tempoBonito(Math.max(1, Math.round(custo((x.ate ?? x.paginas) - x.pos, x.novo ? undefined : x.id))))}</small> : <small>Quantas páginas ele tem?</small>}</span>{!x.feito && !x.buscando && (!x.paginas || PEDIU.has(x.id)) && <input className="paginas-dele" inputMode="numeric" aria-label={`Páginas de ${x.titulo}`} value={x.paginas ?? ''} placeholder="páginas" onChange={(e) => { PEDIU.add(x.id); mudar(x.id, { paginas: Number(e.currentTarget.value.replace(/\D/g, '').slice(0, 5)) || null }); }} />}{!x.feito && <button className="redondo pequeno" aria-label={`Tirar ${x.titulo}`} onClick={() => tira(x.id)}><Icone n="fechar" t={16} /></button>}</li>)}</ul>}
    <Abas rotulo="De onde" valor={aba} mudar={setAba} opcoes={[{ id: 'meus', nome: 'Minha estante' }, { id: 'ideias', nome: 'Sugestões' }]} />
    {aba === 'meus' ? meus.length ? <><button className="botao vidro" disabled={montando} onClick={() => void montar()}><Icone n="faisca" t={19} />Escolher por mim</button><ul className="cartao lista">{meus.slice(0, quantos).map((x) => <Item key={x.id} titulo={x.titulo} autor={x.autor} capa={<Capa livro={x} />} fim={x.paginas ? `Faltam ${nPaginas(Math.max(0, x.paginas - x.paginaAtual))}` : 'Sem total de páginas'} tem={tem(x.id)} tocar={() => (tem(x.id) ? tira(x.id) : setL((a) => [...a, doLivro(x)]))} />)}</ul>{meus.length > quantos && <button className="botao texto" onClick={() => setQuantos(quantos + 30)}>Ver mais</button>}</> : <div className="nada"><p>Nenhum livro por ler na estante. Veja as sugestões.</p></div>
      : <><div className="opcoes" role="group" aria-label="Gênero">{GENEROS.map((x) => <button key={x.id} aria-pressed={gen === x.id} onClick={() => { setGen(x.id); setVez(1); }}>{x.nome}</button>)}</div>
        {!g ? <p className="folha-texto centro">Do que você está com vontade?</p> : <><button className="botao vidro" disabled={montando} onClick={() => void montar()}><Icone n="faisca" t={19} />{montando ? 'Montando…' : 'Montar com este gênero'}</button>
          <ul className="cartao lista">{meusDoGenero.map((x) => <Item key={x.id} titulo={x.titulo} autor={x.autor} capa={<Capa livro={x} />} fim="Já está na sua estante" tem={tem(x.id)} tocar={() => (tem(x.id) ? tira(x.id) : setL((a) => [...a, doLivro(x)]))} />)}{ideias.slice(0, 6).map((s) => <Item key={s.id} titulo={s.titulo} autor={s.autor} capa={<CapaEscolhida livro={s} />} tem={tem(s.id)} tocar={() => escolher(s)} />)}</ul>
          {ideias.length > 6 && <button className="botao texto" onClick={() => setVez(vez + 1)}>Outras sugestões</button>}<p className="nota-conta">As sugestões entram na sua estante como “Quero ler”. O livro em si, em papel ou arquivo, fica por sua conta.</p></>}</>}</>;
}
/** Livros em que a pessoa está digitando o total: o campo não some no primeiro número. */
const PEDIU = new Set<string>();
const ORDEM = ['lendo', 'quero', 'pausado', 'abandonado'];
const Item = ({ titulo, autor, capa, fim, tem, tocar }: { titulo: string; autor: string; capa: ReactNode; fim?: string; tem: boolean; tocar: () => void }) => <li><button role="checkbox" aria-checked={tem} aria-label={`${titulo}${autor ? `, ${autor}` : ''}`} onClick={tocar}>{capa}<span className="lista-texto"><b>{titulo}</b><small>{autor}</small>{fim && <small>{fim}</small>}</span><i className={`caixa${tem ? ' sim' : ''}`} aria-hidden="true">{tem && <Icone n="ok" t={17} />}</i></button></li>;
