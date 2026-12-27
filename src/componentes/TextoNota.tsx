import { Fragment, useMemo, useState } from 'react';
import { lerTexto, nomeCurto, type Linha, type Parte } from '../servicos/textoNota';
import { useElo } from '../servicos/elos';
import { Icone } from './Icone';

export function LogoSite({ url, t = 20 }: { url: string; t?: number }) {
  const e = useElo(url), [ruim, setRuim] = useState('');
  return e?.i && ruim !== e.i ? <img className="logo-site" src={e.i} alt="" width={t} height={t} referrerPolicy="no-referrer" onError={() => setRuim(e.i)} /> : <Icone n="mundo" t={t} />;
}
export function useNomeElo(p: Pick<Parte, 's' | 'url'>) { const e = useElo(p.url!); return p.s || e?.t || nomeCurto(p.url!); }
function Elo({ p, tocar }: { p: Parte; tocar?: (p: Parte) => void }) {
  const nome = useNomeElo(p), dentro = <><LogoSite url={p.url!} t={19} /><span>{nome}</span></>;
  return tocar ? <a className="elo" href={p.url} rel="noopener noreferrer" onClick={(e) => { e.preventDefault(); e.stopPropagation(); tocar(p); }}>{dentro}</a> : <span className="elo">{dentro}</span>;
}
/** Nota pronta para ler: links com logo e nome, tarefas de marcar, listas e negrito. Sem as funções, é só leitura. */
export function TextoNota({ texto, semElos, tocarElo, marcar, tocarLinha }: { texto: string; /** Mostra endereços como texto, sem consultar site nenhum. */ semElos?: boolean; tocarElo?: (p: Parte) => void; marcar?: (l: Linha) => void; tocarLinha?: (l: Linha) => void }) {
  const linhas = useMemo(() => lerTexto(texto), [texto]);
  return <>{linhas.map((l, i) => {
    const partes = l.partes.map((p, k) => <Fragment key={k}>{p.t === 'elo' && semElos ? p.s || p.url : p.t === 'elo' ? <Elo p={p} tocar={tocarElo} /> : p.t === 'forte' ? <strong>{p.s}</strong> : p.s}</Fragment>), caixa = l.t === 'tarefa' || l.t === 'feita';
    return <span key={i} className={`ln ln-${l.t}`} onClick={tocarLinha && ((e) => { e.stopPropagation(); tocarLinha(l); })}>{caixa && (marcar ? <button type="button" className="marca" role="checkbox" aria-checked={l.t === 'feita'} aria-label={texto.slice(l.ini, l.fim).replace(/^.*?\] /, '') || 'Tarefa'} onClick={(e) => { e.stopPropagation(); marcar(l); }}><i>{l.t === 'feita' && <Icone n="ok" t={15} />}</i></button> : <i className="marca">{l.t === 'feita' && <Icone n="ok" t={12} />}</i>)}{l.t === 'item' && <i className="ponto" />}<span>{partes.length ? partes : '\u200b'}</span></span>;
  })}</>;
}
