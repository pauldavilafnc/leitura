import { PREFS_PADRAO, type Formato, type PrefsLeitor } from '../leitor/tipos';

export type StatusLivro = 'quero' | 'lendo' | 'pausado' | 'abandonado' | 'concluido';
export type Dia = string; // AAAA-MM-DD, no fuso do aparelho

export interface Livro {
  id: string;
  titulo: string;
  autor: string;
  descricao: string;
  genero: string;
  editora: string;
  ano: number | null;
  paginas: number | null;
  paginaAtual: number;
  inicio: Dia | null;
  fim: Dia | null;
  status: StatusLivro;
  avaliacao: number;
  favorito: boolean;
  observacoes: string;
  tipo: 'fisico' | 'digital';
  /** Muda a cada troca de capa; 0 = sem capa personalizada. */
  capa: number;
  /** Presente quando há um arquivo para ler no aplicativo. */
  arquivo?: { formato: Formato; nome: string; tamanho: number };
  criadoEm: number;
  atualizadoEm: number;
}

/** Cada atualização de página vira um registro; é daqui que saem metas, sequência e histórico. */
export interface Sessao {
  id: string;
  livroId: string;
  dia: Dia;
  quando: number;
  de: number;
  ate: number;
  minutos: number;
  statusAntes: StatusLivro;
}

export interface Capa { id: string; cheia: Blob; mini: Blob; original: Blob }

export type Tema = 'claro' | 'escuro' | 'sistema';
export type NomeCor = 'azul' | 'roxo' | 'rosa' | 'laranja' | 'verde' | 'vermelho' | 'ciano' | 'grafite' | 'dourado';
export type Vidro = 'leve' | 'equilibrado' | 'intenso';
export type Visao = 'grade' | 'lista' | 'prateleira';
export type Ordem = 'adicao' | 'titulo' | 'autor' | 'genero' | 'progresso' | 'status';
export type Agrupar = 'status' | 'genero' | 'autor';

export interface Ajustes {
  tema: Tema;
  cor: NomeCor;
  vidro: Vidro;
  movimento: boolean;
  mascote: boolean;
  metaDiaria: number;
  visao: Visao;
  ordem: Ordem;
  agrupar: Agrupar;
  /** Minutos fora do app até pedir a senha de novo; -1 = só ao abrir. */
  bloquearApos: number;
  /** Ordem das seções da tela inicial, pronta para ser personalizada. */
  secoesInicio: string[];
  ultimoBackup: number;
  leitor: PrefsLeitor;
}

export interface Perfil { nome: string; foto: Blob | null; criadoEm: number }

export interface Seguranca {
  sal: string; hash: string; voltas: number;
  salCodigo: string; hashCodigo: string;
}

export const STATUS: { id: StatusLivro; nome: string; plural: string }[] = [
  { id: 'lendo', nome: 'Lendo', plural: 'Lendo agora' },
  { id: 'quero', nome: 'Quero ler', plural: 'Quero ler' },
  { id: 'pausado', nome: 'Pausado', plural: 'Pausados' },
  { id: 'concluido', nome: 'Concluído', plural: 'Concluídos' },
  { id: 'abandonado', nome: 'Abandonado', plural: 'Abandonados' },
];
export const nomeStatus = (s: StatusLivro) => STATUS.find((x) => x.id === s)!.nome;

export const AJUSTES_PADRAO: Ajustes = {
  tema: 'sistema', cor: 'roxo', vidro: 'equilibrado', movimento: true, mascote: true, metaDiaria: 20,
  visao: 'grade', ordem: 'adicao', agrupar: 'status', bloquearApos: 5,
  secoesInicio: ['continuar', 'meta', 'resumo', 'recentes', 'favoritos', 'atividade'], ultimoBackup: 0, leitor: PREFS_PADRAO,
};
