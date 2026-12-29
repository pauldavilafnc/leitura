import type { Dia, Livro, Sessao } from '../tipos/modelos';
import { paginasPorDia } from './calculos';
import { diaBonito, nPaginas, num } from './datas';
import type { NomeIcone } from '../componentes/Icone';
/** Os enigmas do corvo. Um por dia; a resposta é sempre um dos sinais riscados na parede. */
export const SINAIS: Partial<Record<NomeIcone, string>> = { livro: 'Livro', chama: 'Fogo', lua: 'Lua', gota: 'Tinta', relogio: 'Tempo', sino: 'Sino', cadeado: 'Cadeado', sol: 'Sol', coroa: 'Coroa' };
export const ENIGMAS: { frase: string; certo: NomeIcone }[] = [
  { frase: 'Tenho folhas e não sou árvore. Falo com você, mas não tenho voz.', certo: 'livro' },
  { frase: 'Quanto mais me dão, mais eu cresço. Se me derem água, eu morro.', certo: 'chama' },
  { frase: 'Fico cheia sem comer nada. Sumo todo mês e nunca vou embora.', certo: 'lua' },
  { frase: 'Presa no vidro, sou só uma poça escura. Solta no papel, viro palavra.', certo: 'gota' },
  { frase: 'Ando sem pernas. Todos me perdem, ninguém me acha.', certo: 'relogio' },
  { frase: 'Tenho língua e não falo. Só grito quando me batem.', certo: 'sino' },
  { frase: 'Guardo o que não é meu. Só me abro para quem tem dentes.', certo: 'cadeado' },
];
/** Cinco sinais, com a resposta entre eles, sempre os mesmos para o mesmo enigma. */
export function sinaisDe(i: number): NomeIcone[] { const todos = Object.keys(SINAIS) as NomeIcone[], certo = ENIGMAS[i].certo, outros = todos.filter((s) => s !== certo), l = [0, 2, 5, 7].map((k) => outros[(i * 3 + k) % outros.length]); l.splice((i * 2 + 1) % 5, 0, certo); return l; }
const HORAS = ['de madrugada', 'de manhã', 'à tarde', 'à noite'];
/** O que ele conta depois da resposta certa. Sai só do que está registrado no aparelho: o corvo não inventa. */
export function segredos(livros: Livro[], sessoes: Sessao[]): string[] {
  const lidas = sessoes.filter((s) => s.ate > s.de), dias = paginasPorDia(sessoes), l: string[] = [];
  if (!lidas.length) return ['Ainda não vi você ler uma página. Não tenho pressa. Eu espero.'];
  const [dia, n] = [...dias].sort((a, b) => b[1] - a[1])[0]; if (n > 0) l.push(`Eu estava na janela. ${diaBonito(dia as Dia)}, ${nPaginas(n)}. Foi o seu maior dia.`);
  const h = [0, 0, 0, 0]; for (const s of lidas) h[Math.floor(new Date(s.quando).getHours() / 6)]++; l.push(`Você volta sempre ${HORAS[h.indexOf(Math.max(...h))]}. Eu já deixo a vela acesa.`);
  const total = [...dias.values()].reduce((a, b) => a + b, 0); if (total > 1) l.push(`Eu contei cada uma: ${num(total)} páginas. Ouvi todas virarem.`);
  const p = [...lidas].sort((a, b) => a.quando - b.quando)[0], pl = livros.find((x) => x.id === p.livroId); if (pl) l.push(`Tudo começou com “${pl.titulo}”. Você talvez tenha esquecido. Eu não.`);
  const parado = livros.filter((x) => (x.status === 'lendo' || x.status === 'pausado') && x.paginaAtual > 0).sort((a, b) => a.atualizadoEm - b.atualizadoEm)[0]; if (parado) l.push(`“${parado.titulo}” ficou aberto na página ${num(parado.paginaAtual)}. Alguém lá dentro ainda espera você.`);
  const fim = livros.filter((x) => x.status === 'concluido').length; if (fim) l.push(fim === 1 ? 'Uma história você levou até o fim. Ela ainda mora aqui.' : `${num(fim)} histórias você levou até o fim. Todas ainda moram aqui.`);
  return l;
}
