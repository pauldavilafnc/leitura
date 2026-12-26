import { FONTES, PAPEIS, type Formato, type Papel, type PrefsLeitor } from '../leitor/tipos';
import { MUSICAS, somDePagina } from '../servicos/som';
import { Chave, Mais, Segmentos } from './Pecas';

const Deslizante = ({ nome, valor, min, max, passo, mudar, mostrar }: { nome: string; valor: number; min: number; max: number; passo: number; mudar: (n: number) => void; mostrar: string }) =>
  <label className="deslizante"><span>{nome}</span><input type="range" min={min} max={max} step={passo} value={valor} aria-valuetext={mostrar} onChange={(e) => mudar(Number(e.currentTarget.value))} /><output>{mostrar}</output></label>;

/** Todas as opções de leitura. O mesmo painel serve ao leitor e aos padrões em Ajustes. */
export function PainelLeitor({ prefs: p, mudar, formato }: { prefs: PrefsLeitor; mudar: (m: Partial<PrefsLeitor>) => void; formato?: Formato }) {
  const texto = formato !== 'pdf';
  return (
    <div className="pilha painel-leitor">
      {texto && <div className="tamanho"><button aria-label="Diminuir a letra" onClick={() => mudar({ tamanho: Math.max(13, p.tamanho - 1) })}><span style={{ fontSize: 16 }}>A</span></button><output aria-label="Tamanho da letra">{p.tamanho}</output><button aria-label="Aumentar a letra" onClick={() => mudar({ tamanho: Math.min(40, p.tamanho + 1) })}><span style={{ fontSize: 26 }}>A</span></button></div>}
      <div className="papeis" role="radiogroup" aria-label="Cor da página">{(Object.entries(PAPEIS) as [Papel, { nome: string; fundo: string; tinta: string }][]).concat([['proprio', { nome: 'Minha', fundo: p.fundo, tinta: p.tinta }]]).map(([id, x]) => <button key={id} role="radio" aria-checked={p.papel === id} aria-label={x.nome} onClick={() => mudar({ papel: id })}><span style={{ background: x.fundo, color: x.tinta }}>Aa</span></button>)}</div>
      {p.papel === 'proprio' && <div className="dupla-campos"><label className="campo cor-propria"><span>Fundo</span><input type="color" value={p.fundo} onChange={(e) => mudar({ fundo: e.currentTarget.value })} /></label><label className="campo cor-propria"><span>Texto</span><input type="color" value={p.tinta} onChange={(e) => mudar({ tinta: e.currentTarget.value })} /></label></div>}
      <Deslizante nome="Brilho" valor={p.brilho} min={20} max={100} passo={5} mostrar={`${p.brilho}%`} mudar={(brilho) => mudar({ brilho })} />
      <div className="campo"><span>Virar a página</span><div className="opcoes" role="group" aria-label="Virar a página">{([['deslizar', 'Deslizar'], ['folhear', 'Folhear'], ['simples', 'Sem efeito'], ['rolagem', 'Rolagem']] as const).map(([id, n]) => <button key={id} aria-pressed={p.virada === id} onClick={() => mudar({ virada: id })}>{n}</button>)}</div></div>
      {texto && <>
        <div className="campo"><span>Fonte</span><div className="opcoes" role="group" aria-label="Fonte">{FONTES.map((f) => <button key={f.id} style={{ fontFamily: f.css }} aria-pressed={p.fonte === f.id} onClick={() => mudar({ fonte: f.id })}>{f.nome}</button>)}</div></div>
        <Segmentos rotulo="Alinhamento" valor={p.alinhar} mudar={(alinhar) => mudar({ alinhar })} opcoes={[{ id: 'esquerda', nome: 'À esquerda' }, { id: 'justificado', nome: 'Justificado' }]} />
        <Deslizante nome="Linhas" valor={p.linhas} min={1.1} max={2.4} passo={.1} mostrar={p.linhas.toFixed(1).replace('.', ',')} mudar={(linhas) => mudar({ linhas })} />
        <Deslizante nome="Parágrafos" valor={p.paragrafos} min={0} max={2} passo={.1} mostrar={p.paragrafos.toFixed(1).replace('.', ',')} mudar={(paragrafos) => mudar({ paragrafos })} />
        <Deslizante nome="Margens" valor={p.margem} min={8} max={64} passo={4} mostrar={String(p.margem)} mudar={(margem) => mudar({ margem })} /></>}
      <div className="campo"><span>Música de fundo</span><div className="opcoes" role="group" aria-label="Música de fundo">{MUSICAS.map((m) => <button key={m.id} aria-pressed={p.musica === m.id} onClick={() => mudar({ musica: m.id })}>{m.nome}</button>)}</div></div>
      {p.musica !== 'nenhuma' && <Deslizante nome="Volume" valor={p.volume} min={5} max={100} passo={5} mostrar={`${p.volume}%`} mudar={(volume) => mudar({ volume })} />}
      {p.virada !== 'rolagem' && <Chave nome="Som ao virar a página" valor={p.somPagina} mudar={(somPagina) => { if (somPagina) void somDePagina(); mudar({ somPagina }); }} />}
      <Mais titulo="Efeitos de papel">
        <Chave nome="Textura de papel" valor={p.textura} mudar={(textura) => mudar({ textura })} /><Chave nome="Granulado" valor={p.grao} mudar={(grao) => mudar({ grao })} /><Chave nome="Sombra nas bordas" valor={p.sombra} mudar={(sombra) => mudar({ sombra })} /><Chave nome="Fundo amarelado" valor={p.amarelado} mudar={(amarelado) => mudar({ amarelado })} /><Chave nome="Folhas empilhadas" valor={p.folhas} mudar={(folhas) => mudar({ folhas })} /></Mais>
      <div className="campo"><span>Tela</span><Segmentos rotulo="Orientação" valor={p.orientacao} mudar={(orientacao) => mudar({ orientacao })} opcoes={[{ id: 'auto', nome: 'Livre' }, { id: 'vertical', nome: 'Vertical' }, { id: 'horizontal', nome: 'Horizontal' }]} /></div>
      <Chave nome="Manter a tela acesa" valor={p.telaAcesa} mudar={(telaAcesa) => mudar({ telaAcesa })} />
    </div>);
}
