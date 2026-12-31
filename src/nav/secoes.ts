import type { NomeSolido } from '../componentes/IconeSolido';
import { RECURSOS } from '../config';
/** Seções da navegação. Uma seção só aparece quando `pronta` for verdadeira: nada de botão que não faz nada. */
export interface Secao { id: string; caminho: string; nome: string; icone: NomeSolido; pronta: boolean; barra: boolean }
export const SECOES: Secao[] = [
  { id: 'inicio', caminho: '/', nome: 'Início', icone: 'inicio', pronta: true, barra: true },
  { id: 'biblioteca', caminho: '/biblioteca', nome: 'Biblioteca', icone: 'livros', pronta: true, barra: true },
  { id: 'explorar', caminho: '/explorar', nome: 'Explorar', icone: 'explorar', pronta: true, barra: true },
  { id: 'notas', caminho: '/notas', nome: 'Notas', icone: 'notas', pronta: RECURSOS.notas, barra: true },
  { id: 'desafios', caminho: '/desafios', nome: 'Troféus', icone: 'desafios', pronta: true, barra: false },
  { id: 'lembretes', caminho: '/lembretes', nome: 'Avisos', icone: 'lembretes', pronta: RECURSOS.lembretes, barra: false },
  { id: 'estatisticas', caminho: '/estatisticas', nome: 'Estatísticas', icone: 'estatisticas', pronta: RECURSOS.estatisticas, barra: true },
  { id: 'adicionar', caminho: '/adicionar', nome: 'Adicionar', icone: 'mais', pronta: true, barra: false },
  { id: 'ajustes', caminho: '/ajustes', nome: 'Ajustes', icone: 'ajustes', pronta: true, barra: false },
];
