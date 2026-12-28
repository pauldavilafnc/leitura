import { useEffect, useMemo, useState } from 'react';
import { avisar, tentar, useEstado } from '../estado/loja';
import { desenharCartao } from '../servicos/cartao';
import { fatosDoLivro, nomeDaImagem, trechosDoLivro } from '../servicos/trechos';
import { enviarImagem, podeEnviarImagem } from '../servicos/enviar';
import { salvarArquivo } from '../servicos/aparelho';
import type { Livro } from '../tipos/modelos';
/** O livro terminado numa imagem só. */
export function ResumoLivro({ livro }: { livro: Livro }) {
  const { sessoes, marcas, ajustes } = useEstado(), [vez, setVez] = useState(0), [img, setImg] = useState<{ b: Blob; url: string } | null>(null), [erro, setErro] = useState(false);
  const trechos = useMemo(() => trechosDoLivro(livro.id, marcas), [livro.id, marcas]), fatos = useMemo(() => fatosDoLivro(livro, sessoes), [livro, sessoes]);
  useEffect(() => {
    let vivo = true, url = ''; setErro(false); const i = trechos.length > 2 ? (vez * 2) % trechos.length : 0, meus = trechos.length > 2 ? [trechos[i], trechos[(i + 1) % trechos.length]] : trechos;
    void desenharCartao(livro, fatos, meus, ajustes.mascote).then((b) => { if (vivo) { url = URL.createObjectURL(b); setImg({ b, url }); } }).catch((e) => { console.error(e); if (vivo) setErro(true); });
    return () => { vivo = false; if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); };
  }, [livro, fatos, trechos, vez, ajustes.mascote]);
  const nome = nomeDaImagem(livro.titulo), envia = podeEnviarImagem(), salvar = () => void tentar(async () => { if (img && await salvarArquivo(nome, img.b)) avisar('Imagem salva'); });
  if (erro) return <p className="folha-texto">Não consegui montar a imagem deste livro.</p>;
  return <div className="pilha resumo-livro"><div className="resumo-imagem">{img ? <img src={img.url} alt={`Resumo de ${livro.titulo}: ${fatos.map((f) => `${f.valor} ${f.nome}`).join(', ')}`} /> : <span role="status">Montando a imagem…</span>}</div>
    {trechos.length > 2 && <button className="botao texto" onClick={() => setVez(vez + 1)}>Trocar trechos</button>}
    <div className="lado-a-lado">{envia && <button className="botao vidro" disabled={!img} onClick={salvar}>Salvar</button>}<button className="botao cor" disabled={!img} onClick={() => (envia ? void tentar(() => enviarImagem(nome, img!.b)) : salvar())}>{envia ? 'Compartilhar' : 'Salvar imagem'}</button></div></div>;
}
