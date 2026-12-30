import { Fragment, useMemo, useState } from 'react';
import { lerTexto, nomeCurto, type Linha, type Parte } from '../servicos/textoNota';
import { useElo } from '../servicos/elos';
import { useEstado } from '../estado/loja';
import { desenhoIcone, ICONES_NOTA } from '../dados/iconesNota';
import { Capa } from './Capa';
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
/** Miniatura de um livro da estante no meio do texto. Sem ação, é só figura. */
export function MiniLivro({ id, titulo, tocar }: { id: string; titulo: string; tocar?: () => void }) {
  const l = useEstado().livros.find((x) => x.id === id), dentro = <><span className="mini-capa"><Capa livro={l ?? { id: '', capa: 0, titulo, autor: '' }} /></span><b>{l?.titulo ?? titulo}</b></>;
  return tocar && l ? <button type="button" className="mini-livro" aria-label={`Abrir ${l.titulo}`} onClick={(e) => { e.stopPropagation(); tocar(); }}>{dentro}</button> : <span className="mini-livro">{dentro}</span>;
}
/** Nota pronta para ler: links com logo e nome, tarefas de marcar, listas e negrito. Sem as funções, é só leitura. */
export function TextoNota({ texto, semElos, tocarElo, tocarLivro, marcar, tocarLinha }: { texto: string; /** Mostra endereços como texto, sem consultar site nenhum. */ semElos?: boolean; tocarElo?: (p: Parte) => void; tocarLivro?: (id: string) => void; marcar?: (l: Linha) => void; tocarLinha?: (l: Linha) => void }) {
  const linhas = useMemo(() => lerTexto(texto), [texto]);
  return <>{linhas.map((l, i) => {
    const partes = l.partes.map((p, k) => <Fragment key={k}>{p.t === 'icone' ? <span className="icone-nota" role="img" aria-label={ICONES_NOTA[p.icone!].nome} dangerouslySetInnerHTML={{ __html: desenhoIcone(p.icone!) }} /> : p.t === 'livro' ? <MiniLivro id={p.livro!} titulo={p.s} tocar={tocarLivro && (() => tocarLivro(p.livro!))} /> : p.t === 'elo' && semElos ? p.s || p.url : p.t === 'elo' ? <Elo p={p} tocar={tocarElo} /> : p.t === 'forte' ? <strong>{p.s}</strong> : p.s}</Fragment>), caixa = l.t === 'tarefa' || l.t === 'feita';
    return <span key={i} className={`ln ln-${l.t}${l.tam ? ` t-${l.tam}` : ''}${l.cor ? ` c-${l.cor}` : ''}`} onClick={tocarLinha && ((e) => { e.stopPropagation(); tocarLinha(l); })}>{caixa && (marcar ? <button type="button" className="marca" role="checkbox" aria-checked={l.t === 'feita'} aria-label={l.partes.map((p) => p.s || p.url).join('') || 'Tarefa'} onClick={(e) => { e.stopPropagation(); marcar(l); }}><i>{l.t === 'feita' && <Icone n="ok" t={15} />}</i></button> : <i className="marca">{l.t === 'feita' && <Icone n="ok" t={12} />}</i>)}{l.t === 'item' && <i className="ponto" />}<span>{partes.length ? partes : '\u200b'}</span></span>;
  })}</>;
}
