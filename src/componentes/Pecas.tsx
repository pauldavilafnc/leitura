import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icone, type NomeIcone } from './Icone';
import { fecharFolha, useRota, voltar } from '../nav/rota';
import { dispensar, useEstado } from '../estado/loja';
import { porcentagem, textoPorcentagem } from '../servicos/calculos';
import type { Livro } from '../tipos/modelos';
import { useUrl } from '../servicos/capas';

export function Topo({ titulo, reserva = '/', children }: { titulo: string; reserva?: string; children?: ReactNode }) {
  return <header className="topo"><button className="redondo" onClick={() => voltar(reserva)} aria-label="Voltar"><Icone n="voltar" /></button><h1>{titulo}</h1><div className="topo-acoes">{children}</div></header>;
}
export function Barra({ livro, grossa }: { livro: Pick<Livro, 'paginas' | 'paginaAtual' | 'titulo'>; grossa?: boolean }) {
  const p = porcentagem(livro);
  return <div className={`barra${grossa ? ' grossa' : ''}`} role="progressbar" aria-label={`Progresso de ${livro.titulo}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(p ?? 0)} aria-valuetext={textoPorcentagem(livro)}><span style={{ transform: `scaleX(${(p ?? 0) / 100})` }} /></div>;
}
/** Painel que sobe da borda inferior. A rota diz se está aberto; Voltar e Esc fecham. */
export function Folha({ nome, titulo, children, className = '' }: { nome: string; titulo: string; children: ReactNode; className?: string }) {
  return useRota().folha === nome ? <FolhaAberta titulo={titulo} className={className}>{children}</FolhaAberta> : null;
}
function FolhaAberta({ titulo, children, className }: { titulo: string; children: ReactNode; className: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} className={`folha ${className}`} aria-label={titulo} onCancel={(e) => { e.preventDefault(); fecharFolha(); }} onClick={(e) => { if (e.target === e.currentTarget) fecharFolha(); }}>
      <div className="folha-corpo"><div className="folha-topo"><h2>{titulo}</h2><button className="redondo pequeno" onClick={fecharFolha} aria-label="Fechar"><Icone n="fechar" t={18} /></button></div>{children}</div>
    </dialog>
  );
}
export function Confirmar({ nome, titulo, texto, botao, fazer }: { nome: string; titulo: string; texto: ReactNode; botao: string; fazer: () => void }) {
  return <Folha nome={nome} titulo={titulo}><p className="folha-texto">{texto}</p><div className="lado-a-lado"><button className="botao vidro" onClick={fecharFolha}>Cancelar</button><button className="botao perigo" onClick={fazer}>{botao}</button></div></Folha>;
}
export function Segmentos<T extends string>({ opcoes, valor, mudar, rotulo }: { opcoes: { id: T; nome: string; icone?: NomeIcone }[]; valor: T; mudar: (v: T) => void; rotulo: string }) {
  const i = Math.max(0, opcoes.findIndex((o) => o.id === valor));
  return (
    <div className="segmentos" role="radiogroup" aria-label={rotulo} style={{ '--n': opcoes.length, '--i': i } as never}>
      <span className="segmentos-marca" aria-hidden="true" />
      {opcoes.map((o) => <button key={o.id} role="radio" aria-checked={o.id === valor} onClick={() => mudar(o.id)}>{o.icone && <Icone n={o.icone} t={18} />}<span>{o.nome}</span></button>)}
    </div>
  );
}
/** Título da página com ações em ícone. A busca é uma lupa e só vira campo quando é usada. */
/** `antes` fica ao lado da lupa; `troca` ocupa o lugar de todos os botões enquanto existir. */
export function Cabeca({ titulo, busca, antes, troca, children }: { titulo: string; busca?: { rotulo: string; valor: string; mudar: (v: string) => void; aberta?: boolean }; antes?: ReactNode; troca?: ReactNode; children?: ReactNode }) {
  const [aberta, setAberta] = useState(!!busca?.valor || !!busca?.aberta), foco = useRef(!!busca?.aberta);
  if (busca && aberta) return <header className="cabeca"><h1 className="so-leitor">{titulo}</h1><label className="busca"><Icone n="busca" t={20} /><input autoFocus={foco.current} type="search" placeholder="Buscar" aria-label={busca.rotulo} value={busca.valor} onChange={(e) => busca.mudar(e.currentTarget.value)} /><button onClick={() => { busca.mudar(''); setAberta(false); }} aria-label="Fechar busca"><Icone n="fechar" t={18} /></button></label>{children}</header>;
  return <header className="cabeca"><h1 className="titulo-pagina">{titulo}</h1>{troca || <>{antes}{busca && <button className="solto" aria-label={busca.rotulo} onClick={() => { foco.current = true; setAberta(true); }}><Icone n="busca" /></button>}{children}</>}</header>;
}
/** Escolha em texto simples, com um traço sob o item atual. */
export function Abas<T extends string>({ rotulo, valor, mudar, opcoes, className = '' }: { rotulo: string; valor: T; mudar: (v: T) => void; opcoes: { id: T; nome: string; icone?: NomeIcone }[]; className?: string }) {
  const e = useRef<HTMLDivElement>(null);
  // a aba atual pode estar fora da tela, à direita
  useEffect(() => { const f = e.current!, b = f.querySelector<HTMLElement>('[aria-pressed=true]'); if (!b) return; const x = b.getBoundingClientRect(), y = f.getBoundingClientRect(); if (x.right > y.right || x.left < y.left) f.scrollLeft += x.left - y.left - (y.width - x.width) / 2; }, [valor]);
  return <div className={`abas ${className}`} role="group" aria-label={rotulo} ref={e}>{opcoes.map((o) => <button key={o.id} aria-pressed={o.id === valor} onClick={() => mudar(o.id)}>{o.icone && <Icone n={o.icone} t={18} cheio={o.id === valor} />}{o.nome}</button>)}</div>;
}
/** Informação secundária, guardada até alguém pedir. */
export const Mais = ({ titulo, aberto, children }: { titulo: string; aberto?: boolean; children: ReactNode }) => <details className="mais" open={aberto}><summary>{titulo}<Icone n="abaixo" t={18} /></summary><div className="mais-corpo">{children}</div></details>;
export function Chave({ nome, ajuda, valor, mudar }: { nome: string; ajuda?: string; valor: boolean; mudar: (v: boolean) => void }) {
  return <button className="linha" role="switch" aria-checked={valor} onClick={() => mudar(!valor)}><span className="linha-texto"><b>{nome}</b>{ajuda && <small>{ajuda}</small>}</span><span className="chave" aria-hidden="true" /></button>;
}
export function Linha({ icone, nome, ajuda, fazer, perigo, fim }: { icone?: NomeIcone; nome: string; ajuda?: ReactNode; fazer: () => void; perigo?: boolean; fim?: ReactNode }) {
  return <button className={`linha${perigo ? ' perigosa' : ''}`} onClick={fazer}>{icone && <span className="linha-icone"><Icone n={icone} t={20} /></span>}<span className="linha-texto"><b>{nome}</b>{ajuda && <small>{ajuda}</small>}</span>{fim ?? <Icone n="seta" t={18} />}</button>;
}
/** Um toque muda uma vez; segurar continua mudando, cada vez mais depressa. */
function BotaoRepete({ fazer, parado, rotulo, children }: { fazer: () => void; parado: boolean; rotulo: string; children: ReactNode }) {
  const t = useRef(0), segurou = useRef(false), f = useRef(fazer); f.current = fazer;
  const soltar = () => { clearTimeout(t.current); t.current = 0; }; useEffect(() => soltar, []); useEffect(() => { if (parado) soltar(); }, [parado]);
  return <button type="button" disabled={parado} aria-label={rotulo} onContextMenu={(e) => e.preventDefault()} onClick={() => { if (segurou.current) segurou.current = false; else f.current(); }} onPointerUp={soltar} onPointerCancel={soltar} onPointerLeave={soltar}
    onPointerDown={() => { segurou.current = false; let ms = 190; const mais = () => { segurou.current = true; f.current(); ms = Math.max(45, ms * .9); t.current = window.setTimeout(mais, ms); }; t.current = window.setTimeout(mais, 420); }}>{children}</button>;
}
export function Contador({ valor, mudar, min = 0, max = 99999, rotulo, passos = [1] }: { valor: number; mudar: (n: number) => void; min?: number; max?: number; rotulo: string; passos?: number[] }) {
  const atual = useRef(valor), so = passos.length === 1; atual.current = valor;
  const por = (n: number) => { atual.current = Math.min(max, Math.max(min, n)); mudar(atual.current); };
  return (
    <div className={`contador${so ? ' simples' : ''}`}>
      {[...passos].reverse().map((p) => <BotaoRepete key={-p} fazer={() => por(atual.current - p)} parado={valor <= min} rotulo={so ? 'Diminuir' : `Diminuir ${p}`}>{so ? '−' : `−${p}`}</BotaoRepete>)}
      <input inputMode="numeric" aria-label={rotulo} value={valor} onFocus={(e) => e.currentTarget.select()} onChange={(e) => por(Number(e.currentTarget.value.replace(/\D/g, '').slice(0, 5)) || 0)} />
      {passos.map((p) => <BotaoRepete key={p} fazer={() => por(atual.current + p)} parado={valor >= max} rotulo={so ? 'Aumentar' : `Aumentar ${p}`}>{so ? '+' : `+${p}`}</BotaoRepete>)}
    </div>
  );
}
export function Estrelas({ valor, mudar }: { valor: number; mudar?: (n: number) => void }) {
  return <div className="estrelas" role={mudar ? 'radiogroup' : 'img'} aria-label={mudar ? 'Avaliação' : `Nota ${valor} de 5`}>{[1, 2, 3, 4, 5].map((n) => mudar
    ? <button key={n} type="button" role="radio" aria-checked={n === valor} aria-label={`${n} de 5`} className={n <= valor ? 'acesa' : ''} onClick={() => mudar(n === valor ? 0 : n)}><Icone n="estrela" t={28} cheio={n <= valor} /></button>
    : <span key={n} className={n <= valor ? 'acesa' : ''}><Icone n="estrela" t={14} cheio={n <= valor} /></span>)}</div>;
}
export function Avatar({ tam = 46 }: { tam?: number }) {
  const { perfil } = useEstado(); const url = useUrl(perfil?.foto);
  return <span className="avatar" style={{ width: tam, height: tam, fontSize: tam * .42 }}>{url ? <img src={url} alt="" /> : perfil?.nome ? perfil.nome.trim()[0].toUpperCase() : <Icone n="pessoa" />}</span>;
}
export function Avisos() {
  const { avisos } = useEstado();
  return <div className="avisos" role="status" aria-live="polite">{avisos.map((a) => <div key={a.id} className={`aviso ${a.tipo}`}><Icone n={a.tipo === 'ok' ? 'ok' : 'fechar'} t={18} /><span>{a.texto}</span>{a.acao && <button onClick={() => { a.acao!.fazer(); dispensar(a.id); }}>{a.acao.nome}</button>}</div>)}</div>;
}
