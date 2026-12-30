import { avisar, novoId, salvarNota, tentar } from '../estado/loja';
import { hoje } from '../servicos/datas';
import { limparResposta, PEDIDOS, perguntar, type Contexto } from '../servicos/ia';
import { Conversa } from './Conversa';

/** Trecho de livro numa linha só, sem hífen escondido nem aspas repetidas em volta. */
const emLinha = (s: string) => s.replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim().replace(/^[“"«](.*)[”"»]$/, '$1');
export const guardarResposta = (titulo: string, texto: string, livroId: string | null, pagina: number | null) => void tentar(async () => { const t = emLinha(titulo).replace(/\*/g, ''); await salvarNota({ id: novoId(), tipo: 'nota', titulo: `IA: ${t.slice(0, 48)}${t.length > 48 ? '…' : ''}`, texto: limparResposta(texto), livroId, pagina, tags: [], favorito: false, dia: hoje(), criadoEm: Date.now(), atualizadoEm: Date.now() }); avisar('Guardada em Notas'); });
/** Conversa sobre um trecho do livro. */
export const Assistente = ({ contexto, livroId, pagina }: { contexto: Contexto; livroId: string; pagina: number }) => <Conversa topo={<blockquote className="trecho tinta-nada ia-trecho">{contexto.trecho}</blockquote>} sugestoes={[{ nome: 'Explicar', texto: PEDIDOS.explicar }, { nome: 'Resumir', texto: PEDIDOS.resumir }]}
  pedir={(f, vivo, sinal, trocou) => perguntar(contexto, f, vivo, sinal, trocou)} guardar={(r) => guardarResposta(contexto.trecho, `“${emLinha(contexto.trecho)}”\n\n${r}`, livroId, pagina)} aviso="O trecho vai para o Google Gemini. A IA pode errar." />;
