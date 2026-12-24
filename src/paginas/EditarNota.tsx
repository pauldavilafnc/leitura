import { useEffect, useRef, useState } from 'react';
import { avisar, excluirNota, guardarPendente, pegar, salvarNota, tentar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, rotaAtual, trocar, voltar } from '../nav/rota';
import { TIPOS_NOTA, type Nota, type TipoNota } from '../tipos/modelos';
import { hoje } from '../servicos/datas';
import { Confirmar, Folha, Topo } from '../componentes/Pecas';
import { Capa } from '../componentes/Capa';
import { Icone } from '../componentes/Icone';
const DICA: Record<TipoNota, string> = { nota: 'Escreva aqui…', resumo: 'O que aconteceu neste capítulo?', frase: 'A frase, do jeito que está no livro', opiniao: 'O que você achou?' };
const vazia = (n: Nota) => !n.titulo.trim() && !n.texto.trim();

export function EditarNota({ id }: { id: string }) {
  const { livros, notas } = useEstado();
  const [n, setN] = useState<Nota>(() => { const x = pegar().notas.find((y) => y.id === id); if (x) return x; const q = rotaAtual().consulta, l = pegar().livros.find((y) => y.id === q.get('livro')); return { id, tipo: (TIPOS_NOTA.find((t) => t.id === q.get('tipo'))?.id ?? 'nota'), titulo: '', texto: '', livroId: l?.id ?? null, pagina: l && l.paginaAtual ? l.paginaAtual : null, tags: [], favorito: false, dia: hoje(), criadoEm: Date.now(), atualizadoEm: 0 }; });
  const [estado, setEstado] = useState<'' | 'salvando' | 'salva' | 'erro'>(''), [etiqueta, setEtiqueta] = useState(''), ref = useRef(n), suja = useRef(false), t = useRef(0), area = useRef<HTMLTextAreaElement>(null), apagada = useRef(false);
  const gravar = async () => {
    clearTimeout(t.current); if (!suja.current || apagada.current) return; suja.current = false; const x = ref.current; const limpar = () => { if (!suja.current) guardarPendente(null); };
    if (vazia(x)) { if (pegar().notas.some((y) => y.id === x.id)) await tentar(() => excluirNota(x.id)); limpar(); setEstado(''); return; }
    const ok = await tentar(() => salvarNota({ ...x, atualizadoEm: Date.now() })); if (!ok) suja.current = true; else limpar(); setEstado(ok ? 'salva' : 'erro');
  };
  const por = (p: Partial<Nota>) => { const x = { ...ref.current, ...p }; ref.current = x; setN(x); suja.current = true; guardarPendente(x); setEstado('salvando'); clearTimeout(t.current); t.current = window.setTimeout(() => void gravar(), 450); };
  useEffect(() => { const s = () => { if (document.hidden) void gravar(); }, p = () => void gravar(); document.addEventListener('visibilitychange', s); addEventListener('pagehide', p); return () => { document.removeEventListener('visibilitychange', s); removeEventListener('pagehide', p); void gravar(); }; }, []);
  // a área cresce com o texto, sem rolagem dentro da rolagem
  useEffect(() => { const a = area.current!; a.style.height = 'auto'; a.style.height = `${a.scrollHeight + 4}px`; }, [n.texto]);
  const livro = livros.find((l) => l.id === n.livroId), juntar = () => { const novas = etiqueta.split(',').map((x) => x.trim().replace(/^#/, '')).filter(Boolean); if (novas.length) por({ tags: [...new Set([...ref.current.tags, ...novas])].slice(0, 30) }); setEtiqueta(''); };
  const todas = [...new Set(notas.flatMap((x) => x.tags))].filter((x) => !n.tags.includes(x));
  return (
    <main className="pagina editar-nota"><Topo titulo="" reserva="/notas"><span className="nota-estado" role="status">{estado === 'salva' ? 'Salva' : estado === 'salvando' ? 'Salvando…' : estado === 'erro' ? 'Não salvou' : ''}</span><button className={`redondo${n.favorito ? ' aceso' : ''}`} aria-pressed={n.favorito} aria-label="Favorita" onClick={() => por({ favorito: !n.favorito })}><Icone n="coracao" cheio={n.favorito} /></button><button className="redondo" aria-label="Excluir nota" onClick={() => (vazia(n) ? voltar('/notas') : abrirFolha('excluir'))}><Icone n="lixo" /></button></Topo>
      <div className="trilho fichas" role="group" aria-label="Tipo">{TIPOS_NOTA.map((x) => <button key={x.id} aria-pressed={n.tipo === x.id} onClick={() => por({ tipo: x.id })}>{x.nome}</button>)}</div>
      <section className="cartao papel-nota"><input className="nota-titulo" aria-label="Título" placeholder="Título" value={n.titulo} maxLength={300} autoCapitalize="sentences" onChange={(e) => por({ titulo: e.currentTarget.value })} /><textarea ref={area} aria-label="Texto da nota" placeholder={DICA[n.tipo]} value={n.texto} autoCapitalize="sentences" rows={9} onChange={(e) => por({ texto: e.currentTarget.value })} /></section>
      <section className="cartao pilha">
        <button className="linha" onClick={() => abrirFolha('livro')}>{livro ? <span className="mini-capa"><Capa livro={livro} /></span> : <span className="linha-icone"><Icone n="livro" t={20} /></span>}<span className="linha-texto"><b>{livro?.titulo ?? 'Ligar a um livro'}</b>{livro && <small>{livro.autor}</small>}</span><Icone n="seta" t={18} /></button>
        <div className="dupla-campos">{livro && <label className="campo"><span>Página</span><input inputMode="numeric" value={n.pagina ?? ''} onChange={(e) => por({ pagina: Number(e.currentTarget.value.replace(/\D/g, '').slice(0, 5)) || null })} /></label>}<label className="campo"><span>Data</span><input type="date" value={n.dia} onChange={(e) => { if (e.currentTarget.value) por({ dia: e.currentTarget.value }); }} /></label></div>
        <form className="campo" onSubmit={(e) => { e.preventDefault(); juntar(); }}><span><label htmlFor="etiqueta">Etiquetas</label></span><div className="etiquetas">{n.tags.map((x) => <button type="button" key={x} aria-label={`Tirar ${x}`} onClick={() => por({ tags: n.tags.filter((y) => y !== x) })}>{x}<Icone n="fechar" t={14} /></button>)}</div><input id="etiqueta" list="etiquetas" value={etiqueta} maxLength={40} enterKeyHint="done" placeholder="Digite e confirme" onChange={(e) => { setEtiqueta(e.currentTarget.value); if (e.currentTarget.value.includes(',')) { const v = e.currentTarget.value; por({ tags: [...new Set([...ref.current.tags, ...v.split(',').map((x) => x.trim()).filter(Boolean)])] }); setEtiqueta(''); } }} onBlur={juntar} /><datalist id="etiquetas">{todas.map((x) => <option key={x} value={x} />)}</datalist></form></section>
      <Folha nome="livro" titulo="Ligar a um livro"><div className="pilha escolha"><button className="linha" aria-pressed={!n.livroId} onClick={() => { por({ livroId: null, pagina: null }); fecharFolha(); }}><span className="linha-texto"><b>Nenhum livro</b></span>{!n.livroId && <Icone n="ok" />}</button>{[...livros].sort((a, b) => Number(b.status === 'lendo') - Number(a.status === 'lendo') || a.titulo.localeCompare(b.titulo, 'pt-BR')).map((l) => <button key={l.id} className="linha" aria-pressed={l.id === n.livroId} onClick={() => { por({ livroId: l.id, pagina: l.id === n.livroId ? n.pagina : l.paginaAtual || null }); fecharFolha(); }}><span className="mini-capa"><Capa livro={l} /></span><span className="linha-texto"><b>{l.titulo}</b><small>{l.autor}</small></span>{l.id === n.livroId && <Icone n="ok" />}</button>)}</div></Folha>
      <Confirmar nome="excluir" titulo="Excluir esta nota?" texto="Dá para desfazer logo depois." botao="Excluir" fazer={() => { const x = { ...ref.current }; apagada.current = true; guardarPendente(null); clearTimeout(t.current); void tentar(async () => { await excluirNota(id); trocar('/notas'); avisar('Nota excluída', 'ok', { nome: 'Desfazer', fazer: () => void tentar(() => salvarNota({ ...x, atualizadoEm: Date.now() })) }); }); }} />
    </main>);
}
