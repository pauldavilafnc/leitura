import { useId } from 'react';
import type { Conquista, IdConquista } from '../servicos/desafios';
import { Icone, type NomeIcone } from './Icone';
const ICONES: Record<IdConquista, NomeIcone> = { paginas: 'livros', livros: 'livro', sequencia: 'chama', horas: 'relogio', trechos: 'marcador', generos: 'mundo', trofeus: 'trofeu', perfeita: 'coroa', constante: 'agenda', maratona: 'faisca', presenca: 'gota', coruja: 'lua', madrugador: 'sol', palavras: 'lapis', segredo: 'faisca' };
// claro, meio e escuro de cada metal
const METAIS = [['#8f8a9c', '#6d687c', '#4c4859'], ['#f3b98c', '#b8693a', '#6b3517'], ['#ffffff', '#b9bccd', '#6f7288'], ['#fff0b0', '#e3aa35', '#8c5a0c'], ['#e9c8ff', '#9a4fe0', '#4a1580']];
/** Brasão da conquista. O metal sobe com o nível; quem tem um nível só já começa em ouro. */
export function Medalha({ c, nivel, tam = 74 }: { c: Conquista; nivel: number; tam?: number }) {
  const id = useId(), [a, b, d] = METAIS[!nivel ? 0 : c.niveis.length === 1 ? 3 : c.niveis.length === 3 ? nivel + 1 : nivel];
  return <span className={`medalha${nivel ? '' : ' fechada'}`} style={{ width: tam, height: tam * 1.1 }} aria-hidden="true"><svg viewBox="0 0 80 88" width={tam} height={tam * 1.1}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor={a} /><stop offset=".5" stopColor={b} /><stop offset="1" stopColor={d} /></linearGradient><linearGradient id={`${id}b`} x1="1" y1="1" x2="0" y2="0"><stop stopColor={a} /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={d} /></linearGradient></defs>
    <path d="M40 2 74 14v32c0 19-13 32-34 40C19 78 6 65 6 46V14z" fill={`url(#${id})`} /><path d="M40 9 67.500 18.700V46c0 15.500-10.300 26.300-27.500 33.200C22.800 72.300 12.500 61.500 12.500 46V18.700z" fill={`url(#${id}b)`} /><path d="M40 13 64 21.500V46c0 13.500-9 23-24 29.200C25 69 16 59.500 16 46V21.500z" fill={nivel ? '#241539' : '#3b3747'} />
    {nivel > 0 && <path d="M40 13 64 21.500V30C52 28 30 36 16 50V21.500z" fill="#fff" opacity=".10" />}</svg><i style={{ color: nivel ? a : '#a8a3b5' }}><Icone n={ICONES[c.id]} t={tam * .4} /></i></span>;
}
