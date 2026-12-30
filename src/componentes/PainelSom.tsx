import { useRef, useState } from 'react';
import type { PrefsLeitor } from '../leitor/tipos';
import { avisar, tentar } from '../estado/loja';
import { MUSICAS, somDePagina } from '../servicos/som';
import { lerLink, LIMITE, porFaixas, porLink, tirarFaixa, useMinhas } from '../servicos/minhasMusicas';
import { useNomeElo } from './TextoNota';
import { Deslizante } from './PainelLeitor';
import { Icone, type NomeIcone } from './Icone';
import { Chave } from './Pecas';
const FIGURAS: Record<string, NomeIcone> = { nenhuma: 'mudo', medieval: 'coroa', classica: 'musica', piano: 'piano', relaxante: 'lua', chuva: 'gota', lareira: 'chama', sombria: 'castelo' };
type Mudar = (m: Partial<PrefsLeitor>) => void;
const abrirFora = (u: string) => window.open(u, '_blank', 'noopener,noreferrer');

function LinkGuardado({ link, toca, mudar }: { link: string; toca: boolean; mudar: Mudar }) {
  const l = lerLink(link)!, url = l.de === 'spotify' ? l.url : link, nome = useNomeElo({ s: '', url }).replace(/ - YouTube$/, '');
  return <div className="minha"><button aria-pressed={l.de === 'youtube' ? toca : undefined} onClick={() => { if (l.de === 'youtube') mudar({ musica: toca ? 'nenhuma' : 'link' }); else { mudar({ musica: 'nenhuma' }); abrirFora(l.url); } }}><Icone n={toca ? 'pausa' : 'play'} t={20} /><span><b>{nome}</b><small>{l.de === 'youtube' ? 'YouTube' : 'Abre no Spotify'}</small></span></button><button className="redondo" aria-label="Tirar o link" onClick={() => void tentar(async () => { if (toca) mudar({ musica: 'nenhuma' }); await porLink(''); })}><Icone n="fechar" t={18} /></button></div>;
}
/** O que a pessoa trouxe: áudios do celular e um link. */
function Minhas({ musica, mudar }: { musica: string; mudar: Mudar }) {
  const m = useMinhas(), [url, setUrl] = useState(''), [pondo, setPondo] = useState(false), campo = useRef<HTMLInputElement>(null), certo = lerLink(url); if (!m) return null; const toca = musica === 'arquivo';
  const por = async (fs: File[]) => { if (!fs.length) return; setPondo(true); await tentar(async () => { const r = await porFaixas(fs); if (r.entraram) mudar({ musica: 'arquivo' }); if (r.fora) avisar(r.entraram ? `${r.fora} ${r.fora === 1 ? 'arquivo ficou' : 'arquivos ficaram'} de fora` : m.faixas.length >= LIMITE ? `Já são ${LIMITE} músicas, o máximo` : 'Escolha arquivos de áudio de até 80 MB', 'erro'); }); setPondo(false); };
  return <div className="minhas pilha">
    {m.faixas.length > 0 && <><button className="botao vidro" aria-pressed={toca} onClick={() => mudar({ musica: toca ? 'nenhuma' : 'arquivo' })}><Icone n={toca ? 'pausa' : 'play'} t={20} />{toca ? 'Parar minhas músicas' : 'Tocar minhas músicas'}</button>
      <ul>{m.faixas.map((f) => <li key={f.id}><span>{f.nome}</span><button className="redondo" aria-label={`Tirar ${f.nome}`} onClick={() => void tentar(async () => { if (toca && m.faixas.length === 1) mudar({ musica: 'nenhuma' }); await tirarFaixa(f.id); })}><Icone n="fechar" t={18} /></button></li>)}</ul></>}
    <button className="botao vidro" disabled={pondo} onClick={() => campo.current?.click()}><Icone n="celular" t={20} />{pondo ? 'Guardando…' : 'Escolher do celular'}</button><input ref={campo} hidden type="file" accept="audio/*" multiple aria-label="Músicas do celular" onChange={(e) => { const fs = [...(e.currentTarget.files ?? [])]; e.currentTarget.value = ''; void por(fs); }} />
    {m.link && lerLink(m.link) ? <LinkGuardado link={m.link} toca={musica === 'link'} mudar={mudar} />
      : <form onSubmit={(e) => { e.preventDefault(); if (!certo) return; void tentar(async () => { await porLink(url.trim()); setUrl(''); if (certo.de === 'youtube') mudar({ musica: 'link' }); }); }}><input value={url} inputMode="url" autoCapitalize="none" autoComplete="off" aria-label="Link do YouTube ou Spotify" placeholder="Link do YouTube ou Spotify" onChange={(e) => setUrl(e.currentTarget.value)} /><button className="botao cor" disabled={!certo}>Usar</button></form>}
    {!!url.trim() && !certo && <p className="folha-texto">Cole um link do YouTube ou do Spotify.</p>}</div>;
}
/** Música de fundo e som da página. Fica no leitor e nos padrões de leitura dos Ajustes. */
export function PainelSom({ prefs: p, mudar }: { prefs: PrefsLeitor; mudar: Mudar }) {
  const dela = p.musica === 'arquivo' || p.musica === 'link', [aberta, setAberta] = useState(dela), m = useMinhas(), tem = !!m && (m.faixas.length > 0 || !!m.link);
  return <div className="pilha painel-som"><div className="campo"><span>Música de fundo</span><div className="musicas" role="group" aria-label="Música de fundo">{MUSICAS.map((x) => <button key={x.id} aria-pressed={p.musica === x.id} onClick={() => { setAberta(false); mudar({ musica: x.id }); }}><Icone n={FIGURAS[x.id]} t={21} />{x.nome}</button>)}
    <button aria-pressed={dela} aria-expanded={aberta} onClick={() => setAberta(!aberta)}><Icone n={tem ? 'coracao' : 'mais'} t={21} />{tem ? 'Minhas' : 'Adicionar'}</button></div></div>
    {aberta && <Minhas musica={p.musica} mudar={mudar} />}
    {p.musica !== 'nenhuma' && <Deslizante nome="Volume" valor={p.volume} min={5} max={100} passo={5} mostrar={`${p.volume}%`} mudar={(volume) => mudar({ volume })} />}
    <Chave nome="Som ao virar a página" ajuda={p.virada === 'rolagem' ? 'Não toca na leitura por rolagem' : undefined} valor={p.somPagina} mudar={(somPagina) => { if (somPagina) void somDePagina(); mudar({ somPagina }); }} /></div>;
}
