import { useEffect, useRef, useState, type ReactNode } from 'react';
import { aoMudarStatus, avisar, novoId, salvarLivro, tentar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, trocar, useRota } from '../nav/rota';
import { STATUS, type Capa as TCapa, type Livro } from '../tipos/modelos';
import { hoje } from '../servicos/datas';
import { montarCapa, prepararImagem, TIPOS_IMAGEM } from '../servicos/imagem';
import { ler } from '../db/banco';
import { useUrl } from '../servicos/capas';
import { vibrar } from '../servicos/aparelho';
import { Confirmar, Estrelas, Folha, Segmentos, Topo, Chave } from '../componentes/Pecas';
import { Capa } from '../componentes/Capa';
import { Recorte } from '../componentes/Recorte';
import { Importar } from '../componentes/Importar';
import { Icone } from '../componentes/Icone';

const GENEROS = ['Romance', 'Fantasia', 'Ficção científica', 'Suspense', 'Terror', 'Policial', 'Aventura', 'Biografia', 'História', 'Autoajuda', 'Negócios', 'Religião', 'Poesia', 'HQ e mangá', 'Clássico', 'Técnico'];
const RASCUNHO = 'rascunho-livro';
const novo = (): Livro => ({ id: novoId(), titulo: '', autor: '', descricao: '', genero: '', editora: '', ano: null, paginas: null, paginaAtual: 0, inicio: null, fim: null, status: 'quero', avaliacao: 0, favorito: false, observacoes: '', tipo: 'fisico', capa: 0, criadoEm: Date.now(), atualizadoEm: 0 });
const guardar = (l: Livro | null) => { try { if (l) sessionStorage.setItem(RASCUNHO, JSON.stringify(l)); else sessionStorage.removeItem(RASCUNHO); } catch { /* rascunho é só conforto */ } };
function rascunho(): Livro { try { const r = JSON.parse(sessionStorage.getItem(RASCUNHO) ?? 'null') as Livro | null; if (r?.id) return { ...novo(), ...r, capa: 0 }; } catch { /* ignora rascunho inválido */ } return novo(); }

export function FormLivro({ id }: { id?: string }) {
  const { livros } = useEstado(), { folha } = useRota();
  const existente = livros.find((l) => l.id === id);
  const [l, setL] = useState<Livro>(() => (existente ? { ...existente } : rascunho()));
  const [capa, setCapa] = useState<Omit<TCapa, 'id'> | null | undefined>(undefined), [bruta, setBruta] = useState<Blob | null>(null), [erros, setErros] = useState<Record<string, string>>({}), [indo, setIndo] = useState(false);
  const arq = useRef<HTMLInputElement>(null), url = useUrl(capa?.cheia);
  const por = (p: Partial<Livro>) => { setL((a) => ({ ...a, ...p })); setErros({}); };
  useEffect(() => { if (!id) guardar(l); }, [l, id]);
  const temCapa = capa === undefined ? !!l.capa : !!capa;
  const escolher = async (f?: File) => { if (f) await tentar(async () => { setBruta(await prepararImagem(f)); if (folha !== 'recorte') abrirFolha('recorte'); }); };
  const ajustarAtual = () => tentar(async () => { const o = capa?.original ?? (await ler<TCapa>('capas', l.id))?.original; if (!o) throw new Error('A imagem original não foi encontrada.'); setBruta(o); abrirFolha('recorte'); });
  const texto = (k: 'titulo' | 'autor' | 'editora' | 'genero', rotulo: string, extra: Record<string, unknown> = {}) => <Campo rotulo={rotulo} erro={erros[k]}><input value={l[k]} maxLength={300} onChange={(e) => por({ [k]: e.currentTarget.value })} aria-invalid={!!erros[k]} {...extra} /></Campo>;
  const inteiro = (k: 'ano' | 'paginas' | 'paginaAtual', rotulo: string, max: number) => <Campo rotulo={rotulo} erro={erros[k]}><input inputMode="numeric" value={l[k] || ''} aria-invalid={!!erros[k]} onChange={(e) => { const n = Number(e.currentTarget.value.replace(/\D/g, '').slice(0, max)) || 0; por({ [k]: k === 'paginaAtual' ? n : n || null }); }} /></Campo>;
  const data = (k: 'inicio' | 'fim', rotulo: string) => <Campo rotulo={rotulo} erro={erros[k]}><input type="date" max={hoje()} value={l[k] ?? ''} aria-invalid={!!erros[k]} onChange={(e) => por({ [k]: e.currentTarget.value || null })} /></Campo>;

  const salvar = async () => {
    const e: Record<string, string> = {}, s = { ...l, titulo: l.titulo.trim(), autor: l.autor.trim(), genero: l.genero.trim(), editora: l.editora.trim() };
    if (!s.titulo) e.titulo = 'Digite o nome do livro.';
    if (s.paginas && s.paginaAtual > s.paginas) e.paginaAtual = 'Maior que o total de páginas.';
    if (s.ano && s.ano > new Date().getFullYear() + 2) e.ano = 'Confira o ano.';
    if (s.inicio && s.fim && s.fim < s.inicio) e.fim = 'Antes da data de início.';
    if (Object.keys(e).length) { setErros(e); requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()); return; }
    if (s.status === 'concluido' && s.paginas) s.paginaAtual = s.paginas;
    if (s.status === 'quero' && !id) { s.paginaAtual = 0; s.inicio = null; }
    setIndo(true);
    if (await tentar(() => salvarLivro(s, capa))) { vibrar(); if (!id) guardar(null); avisar(id ? 'Alterações salvas' : `“${s.titulo}” entrou na estante`); trocar(`/livro/${s.id}`); }
    setIndo(false);
  };
  if (id && !existente) return <main className="pagina"><Topo titulo="Editar livro" reserva="/biblioteca" /><p className="folha-texto">Esse livro não está mais na biblioteca.</p></main>;
  const lido = l.status !== 'quero';
  return (
    <main className="pagina form"><Topo titulo={id ? 'Editar livro' : 'Adicionar livro'} reserva="/biblioteca">{!id && l.titulo && <button className="botao texto" onClick={() => abrirFolha('limpar')}>Limpar</button>}</Topo>
      {!id && <><Importar /><h2 className="ou">Ou cadastre à mão</h2></>}
      <form onSubmit={(e) => { e.preventDefault(); void salvar(); }}>
        <section className="form-capa cartao">
          {capa ? <span className="capa">{url && <img src={url} alt="Capa escolhida" />}</span> : <Capa tam="cheia" livro={{ ...l, titulo: l.titulo || 'Nome do livro', autor: l.autor, capa: capa === null ? 0 : l.capa }} />}
          <div><h2>Capa</h2><p>{temCapa ? 'A imagem fica guardada no aparelho.' : 'Sem foto, eu desenho uma capa com o título.'}</p>
            <button type="button" className="botao vidro" onClick={() => arq.current?.click()}><Icone n="foto" t={18} />{temCapa ? 'Trocar' : 'Escolher imagem'}</button>
            {temCapa && <div className="lado-a-lado"><button type="button" className="botao vidro" onClick={ajustarAtual}>Ajustar</button><button type="button" className="botao vidro perigosa" onClick={() => setCapa(null)}>Remover</button></div>}
            <input ref={arq} type="file" accept={TIPOS_IMAGEM} hidden aria-label="Arquivo da capa" onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; void escolher(f); }} /></div></section>
        <section className="cartao pilha">{texto('titulo', 'Nome do livro', { autoCapitalize: 'sentences' })}{texto('autor', 'Autor', { autoCapitalize: 'words' })}
          {texto('genero', 'Gênero', { list: 'generos', maxLength: 80 })}<datalist id="generos">{[...new Set([...livros.map((x) => x.genero).filter(Boolean), ...GENEROS])].map((g) => <option key={g} value={g} />)}</datalist>
          <Segmentos rotulo="Formato" valor={l.tipo} mudar={(tipo) => por({ tipo })} opcoes={[{ id: 'fisico', nome: 'Físico', icone: 'livro' }, { id: 'digital', nome: 'Digital', icone: 'celular' }]} /></section>
        <section className="cartao pilha"><h2>Leitura</h2><div className="opcoes" role="group" aria-label="Status de leitura">{STATUS.map((s) => <button type="button" key={s.id} aria-pressed={l.status === s.id} onClick={() => por(aoMudarStatus(l, s.id))}>{s.nome}</button>)}</div>
          <div className="dupla-campos">{inteiro('paginas', 'Total de páginas', 5)}{lido && l.status !== 'concluido' && inteiro('paginaAtual', 'Página atual', 5)}</div>
          {lido && <div className="dupla-campos">{data('inicio', 'Início')}{l.status === 'concluido' && data('fim', 'Conclusão')}</div>}
          {lido && <div className="campo"><span>Sua avaliação</span><Estrelas valor={l.avaliacao} mudar={(avaliacao) => por({ avaliacao })} /></div>}
          <Chave nome="Favorito" valor={l.favorito} mudar={(favorito) => por({ favorito })} /></section>
        <section className="cartao pilha"><h2>Detalhes</h2><div className="dupla-campos">{texto('editora', 'Editora')}{inteiro('ano', 'Ano', 4)}</div>
          <Campo rotulo="Descrição"><textarea rows={4} value={l.descricao} onChange={(e) => por({ descricao: e.currentTarget.value })} /></Campo><Campo rotulo="Observações"><textarea rows={3} value={l.observacoes} onChange={(e) => por({ observacoes: e.currentTarget.value })} /></Campo></section>
        <div className="salvar"><button className="botao cor" disabled={indo}>{indo ? 'Salvando…' : id ? 'Salvar alterações' : 'Adicionar à estante'}</button></div>
      </form>
      <Folha nome="recorte" titulo="Ajustar capa">{bruta ? <Recorte imagem={bruta} proporcao={2 / 3} usar={async (c) => { await tentar(async () => { setCapa(await montarCapa(bruta, c)); fecharFolha(); }); }} /> : <p className="folha-texto">Escolha uma imagem primeiro.</p>}</Folha>
      <Confirmar nome="limpar" titulo="Limpar o formulário?" texto="O que você digitou neste cadastro será descartado." botao="Limpar" fazer={() => { guardar(null); setL(novo()); setCapa(undefined); fecharFolha(); }} />
    </main>);
}
const Campo = ({ rotulo, erro, children }: { rotulo: string; erro?: string; children: ReactNode }) => <div className="campo-caixa"><label className="campo"><span>{rotulo}</span>{children}</label>{erro && <em role="alert">{erro}</em>}</div>;
