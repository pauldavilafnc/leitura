import { useState } from 'react';
import { apagarDoLixo, avisar, diasNoLixo, tentar, tirarDoLixo, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir } from '../nav/rota';
import { DIAS_LIXEIRA, TIPOS_NOTA, type Lixo } from '../tipos/modelos';
import { textoLimpo } from '../servicos/textoNota';
import { Capa } from './Capa';
import { Icone } from './Icone';
import { Selo } from './Ornamentos';
import { Abas, Confirmar } from './Pecas';
const nomeDe = (x: Lixo) => x.livro?.titulo ?? (x.nota!.titulo.trim() || textoLimpo(x.nota!.texto).trim().split('\n')[0].slice(0, 80) || (x.nota!.fotos?.length ? 'Nota com foto' : 'Nota'));
/** Livros e notas apagados nos últimos 30 dias. Daqui voltam inteiros ou somem de vez. */
export function Lixeira() {
  const { lixeira } = useEstado(), [so, setSo] = useState<'tudo' | 'livros' | 'notas'>('tudo'), [alvo, setAlvo] = useState<Lixo | null>(null), temLivro = lixeira.some((x) => x.livro), temNota = lixeira.some((x) => x.nota), aba = temLivro && temNota ? so : 'tudo';
  const vistos = lixeira.filter((x) => aba === 'tudo' || (aba === 'livros' ? x.livro : x.nota));
  const voltar = (x: Lixo) => void tentar(async () => { await tirarDoLixo([x.chave]); avisar(x.livro ? 'Livro de volta à estante' : 'Nota de volta à lista', 'ok', { nome: 'Abrir', fazer: () => ir(x.livro ? `/livro/${x.livro.id}` : '/notas') }); });
  if (!lixeira.length) return <div className="nada"><Selo /><h2>Lixeira vazia</h2><p>Livros e notas apagados ficam aqui por {DIAS_LIXEIRA} dias.</p></div>;
  return <>{temLivro && temNota && <Abas rotulo="Mostrar" valor={so} mudar={setSo} opcoes={[{ id: 'tudo', nome: 'Tudo' }, { id: 'livros', nome: 'Livros' }, { id: 'notas', nome: 'Notas' }]} />}
    <ul className="cartao lixeira">{vistos.map((x) => { const d = diasNoLixo(x), nome = nomeDe(x); return <li key={x.chave}>{x.livro ? <span className="mini-capa"><Capa livro={x.livro} /></span> : <span className="linha-icone"><Icone n="lapis" t={20} /></span>}
      <span className="linha-texto"><b>{nome}</b><small className={d <= 3 ? 'alerta' : ''}>{x.livro ? x.livro.autor || 'Livro' : TIPOS_NOTA.find((t) => t.id === x.nota!.tipo)?.nome}, some em {d} {d === 1 ? 'dia' : 'dias'}</small></span>
      <button className="redondo" aria-label={`Restaurar ${nome}`} onClick={() => voltar(x)}><Icone n="desfazer" t={20} /></button><button className="redondo perigosa" aria-label={`Apagar ${nome} de vez`} onClick={() => { setAlvo(x); abrirFolha('apagar-item'); }}><Icone n="lixo" t={20} /></button></li>; })}</ul>
    <div className="lado-a-lado"><button className="botao vidro perigosa" onClick={() => abrirFolha('esvaziar')}>Esvaziar</button>{vistos.length > 1 && <button className="botao vidro" onClick={() => void tentar(async () => { await tirarDoLixo(vistos.map((x) => x.chave)); avisar('Tudo de volta ao lugar'); })}>Restaurar tudo</button>}</div>
    <Confirmar nome="apagar-item" titulo="Apagar de vez?" texto={alvo ? `“${nomeDe(alvo)}” some deste aparelho. Não dá para desfazer.` : ''} botao="Apagar" fazer={() => void tentar(async () => { if (alvo) await apagarDoLixo([alvo.chave]); fecharFolha(); })} />
    <Confirmar nome="esvaziar" titulo="Esvaziar a lixeira?" texto={`${lixeira.length === 1 ? 'O item some' : `Os ${lixeira.length} itens somem`} deste aparelho. Não dá para desfazer.`} botao="Esvaziar" fazer={() => void tentar(async () => { await apagarDoLixo(lixeira.map((x) => x.chave)); fecharFolha(); avisar('Lixeira vazia'); })} /></>;
}
