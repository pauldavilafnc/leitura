import { useEstado } from '../estado/loja';
import { conversar, PEDIR_INDICACAO, type Lendo } from '../servicos/ia';
import { guardarResposta } from './Assistente';
import { Conversa } from './Conversa';
import { Folha } from './Pecas';

/** Conversa livre. Sabe qual livro está na tela; a estante só vai junto quando a pessoa pede uma indicação. */
export function FolhaConversa({ livroId, lendo }: { livroId?: string; lendo?: Partial<Lendo> }) {
  const { livros } = useEstado(), l = livros.find((x) => x.id === livroId), ctx: Lendo | null = l ? { titulo: l.titulo, autor: l.autor, pagina: l.paginaAtual, paginas: l.paginas, terminou: l.status === 'concluido', ...lendo } : null;
  const ideias = l ? [{ nome: 'Sobre o que é este livro?', texto: 'Sobre o que é este livro? Conte sem spoilers.' }, { nome: 'Quem escreveu?', texto: 'Quem escreveu este livro e em que época?' }, { nome: 'O que ler depois dele?', texto: 'Que livros parecidos com este eu posso ler depois?' }] : [...(livros.length ? [{ nome: 'Indique um livro pela minha estante', texto: PEDIR_INDICACAO }] : []), { nome: 'Como ler mais todos os dias?', texto: 'Como criar o hábito de ler mais todos os dias?' }, { nome: 'Por qual clássico começar?', texto: 'Quero começar a ler clássicos. Por qual começar e por quê?' }];
  return <Folha nome="conversa" titulo="Assistente"><Conversa key={l?.id ?? 'geral'} id={l?.id ?? 'geral'} emLista topo={l && <p className="ia-livro">{l.titulo}</p>} sugestoes={ideias} pedir={(f, vivo, sinal, trocou) => conversar(ctx, livros, f, vivo, sinal, trocou)} guardar={(r, p) => guardarResposta(p || l?.titulo || 'conversa', r, l?.id ?? null, lendo?.pagina || null)} aviso={l || !livros.length ? 'A conversa vai para o Google Gemini. A IA pode errar.' : 'Vai para o Google Gemini; a estante, só ao pedir indicação. A IA pode errar.'} /></Folha>;
}
