import { FOCO_PADRAO, type PrefsFoco } from './foco';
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
  /** Só em livros vindos do Explorar: servem para não repetir o mesmo livro. */
  isbn?: string; obra?: string;
  tipo: 'fisico' | 'digital';
  /** Muda a cada troca de capa; 0 = sem capa personalizada. */
  capa: number;
  /** Presente quando há um arquivo para ler no aplicativo. */
  arquivo?: { formato: Formato; nome: string; tamanho: number };
  /** Até quando a pessoa quer terminar. */
  prazo?: Dia | null;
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
export type NomeCor = 'roxo' | 'grafite' | 'vinho' | 'ouro' | 'musgo' | 'noite';
export type Vidro = 'leve' | 'equilibrado' | 'intenso';
export type FundoTela = 'cenario' | 'simples';
export type Visao = 'grade' | 'lista' | 'prateleira';
export type Ordem = 'adicao' | 'titulo' | 'autor' | 'genero' | 'progresso' | 'status';
export type Agrupar = 'status' | 'genero' | 'autor';

export type SecaoInicio = 'continuar' | 'foco' | 'trecho' | 'meta' | 'desafio' | 'resumo' | 'lembretes' | 'recentes' | 'favoritos' | 'atividade';
export const SECOES_INICIO: { id: SecaoInicio; nome: string }[] = [
  { id: 'continuar', nome: 'Continuar lendo' }, { id: 'foco', nome: 'Momento de foco' }, { id: 'trecho', nome: 'Trecho do dia' }, { id: 'meta', nome: 'Meta' }, { id: 'desafio', nome: 'Troféus' }, { id: 'resumo', nome: 'Resumo' }, { id: 'lembretes', nome: 'Lembrete' },
  { id: 'recentes', nome: 'Recentes' }, { id: 'favoritos', nome: 'Favoritos' }, { id: 'atividade', nome: 'Atividade' },
];

export type TipoNota = 'nota' | 'resumo' | 'frase' | 'opiniao';
export interface Nota {
  id: string; tipo: TipoNota; titulo: string; texto: string; livroId: string | null; pagina: number | null;
  tags: string[]; favorito: boolean; /** Fica no topo da lista. */ fixada?: boolean; /** Fora da lista, na aba Arquivo. */ arquivada?: boolean; /** Lugar escolhido ao arrastar; sem ele vale a data. */ ordem?: number; dia: Dia; criadoEm: number; atualizadoEm: number;
  fotos?: FotoNota[]; fundo?: FundoNota;
}
/** A imagem fica no depósito `fotos`; aqui vão só o endereço e as medidas. */
export interface FotoNota { id: string; l: number; a: number }
export interface Foto { id: string; cheia: Blob; mini: Blob }
export const FUNDOS_NOTA = [{ id: 'branco', nome: 'Branco' }, { id: 'creme', nome: 'Creme' }, { id: 'azul', nome: 'Azul' }, { id: 'verde', nome: 'Verde' }, { id: 'violeta', nome: 'Violeta' }, { id: 'cinza', nome: 'Cinza' }, { id: 'preto', nome: 'Preto' }] as const;
export type FundoNota = (typeof FUNDOS_NOTA)[number]['id'];
export const TIPOS_NOTA: { id: TipoNota; nome: string; plural: string }[] = [
  { id: 'nota', nome: 'Nota', plural: 'Notas' }, { id: 'resumo', nome: 'Resumo', plural: 'Resumos' }, { id: 'frase', nome: 'Frase', plural: 'Frases' }, { id: 'opiniao', nome: 'Opinião', plural: 'Opiniões' },
];

/** O que foi apagado espera aqui antes de sumir. O arquivo e a capa de um livro continuam no lugar deles até lá. */
export const DIAS_LIXEIRA = 30;
export interface Lixo { chave: string; quando: number; /** Quando o prazo foi visto vencido pela primeira vez. */ venceu?: number; livro?: Livro; /** Destaques e páginas marcadas que foram junto. */ marcas?: number; nota?: Nota }

export interface Lembrete {
  id: string; titulo: string; hora: string; /** 0 = domingo */ dias: number[]; ativo: boolean;
  /** Último dia em que já avisou, para não repetir. */
  avisadoEm: Dia | null; criadoEm: number;
}

export type TipoDesafio = 'semana' | 'mes' | 'trimestre' | 'semestre' | 'ano';
export interface ItemDesafio {
  livroId: string; /** Guardados aqui para o troféu continuar contando a história mesmo se o livro sair da estante. */ titulo: string; autor: string;
  /** Página em que o livro estava ao entrar no desafio e página a alcançar. */ de: number; ate: number;
  feito: Dia | null;
}
export interface Desafio {
  id: string; tipo: TipoDesafio; inicio: Dia; fim: Dia; /** Minutos por dia de leitura. */ minutos: number; /** Dias da semana em que a pessoa lê; 0 = domingo. */ dias: number[];
  itens: ItemDesafio[]; /** Horário do lembrete diário, ou vazio. */ lembrar: string; criadoEm: number;
  ganhoEm: Dia | null; /** A entrega do troféu já foi vista. */ visto: boolean;
}

/** Avisos automáticos do celular. */
export type TipoAviso = 'desafio' | 'hora' | 'volta' | 'sequencia' | 'quase' | 'marcos' | 'semana' | 'trecho' | 'backup';
export const TIPOS_AVISO: { id: TipoAviso; nome: string; ajuda: string }[] = [
  { id: 'desafio', nome: 'Semana e troféus', ajuda: 'Dia lido sem registro e semana quase valendo' },
  { id: 'hora', nome: 'Hora de ler', ajuda: 'No horário em que você costuma ler, se a meta não foi cumprida' },
  { id: 'volta', nome: 'Saudade de você', ajuda: 'Um recado amigo depois de uns dias sem ler' },
  { id: 'sequencia', nome: 'Sequência em risco', ajuda: 'Quando faltar ler para manter os dias seguidos' },
  { id: 'quase', nome: 'Reta final', ajuda: 'Quando um livro estiver quase acabando' },
  { id: 'marcos', nome: 'Conquistas', ajuda: '7, 14, 30 dias seguidos e além' },
  { id: 'semana', nome: 'Resumo da semana', ajuda: 'Domingo de manhã' },
  { id: 'trecho', nome: 'Trecho do dia', ajuda: 'Um destaque seu, às 9h' },
  { id: 'backup', nome: 'Backup atrasado', ajuda: 'Depois de um mês sem backup' },
];
export interface Avisos { ativos: boolean; tipos: Record<TipoAviso, boolean>; /** Dias sem ler até o primeiro recado. */ voltaDias: number }
export interface Ajustes {
  tema: Tema;
  cor: NomeCor;
  vidro: Vidro;
  /** Cenário desenhado ou cor lisa, mais leve para o aparelho. */
  fundo: FundoTela;
  movimento: boolean;
  /** Corvo e nome ao abrir o aplicativo. */
  intro: boolean;
  /** Da 2.21, quando o corvo fazia enigmas. Fica guardado, sem uso. */ enigmas?: Dia[];
  /** Melhor pontuação no jogo do corvo. */ corvoRecorde?: number;
  mascote: boolean;
  /** Botão redondo da IA por cima das telas. Só aparece com o assistente ligado. */
  botaoIA: boolean;
  metaDiaria: number;
  /** Páginas por semana; 0 = sem meta semanal. */
  metaSemanal: number;
  /** Metas antigas, para julgar cada dia pela meta que valia nele. */
  historicoMetas: { desde: Dia; diaria: number; semanal: number }[];
  visao: Visao;
  ordem: Ordem;
  agrupar: Agrupar;
  /** Minutos fora do app até pedir a senha de novo; -1 = só ao abrir. */
  bloquearApos: number;
  /** Ordem das seções da tela inicial, pronta para ser personalizada. */
  secoesInicio: SecaoInicio[];
  secoesOcultas: SecaoInicio[];
  /** Tutorial de abertura à espera: só para quem acabou de criar o perfil. */
  novato: boolean;
  /** Já viu a explicação sobre backup, na primeira visita aos Ajustes. */
  viuBackup: boolean;
  ultimoBackup: number;
  /** Backup automático: de quantos em quantos dias (0 = desligado), se leva os livros e quando foi o último. Valem só neste aparelho. */
  copiaCada: 0 | 1 | 7 | 30; copiaLivros: boolean; ultimaCopia: number;
  avisos: Avisos;
  leitor: PrefsLeitor;
  foco: PrefsFoco; /** Já viu a explicação do Momento de foco, ao abrir o primeiro livro. */ viuFoco?: boolean;
}

export interface Perfil { nome: string; foto: Blob | null; criadoEm: number }

export interface Seguranca {
  sal: string; hash: string; voltas: number;
  salCodigo: string; hashCodigo: string;
  /** PIN que abre o aplicativo. A senha fica para backup protegido e para quem esquecer o PIN. */
  pin?: { sal: string; hash: string; voltas: number; digitos: 4 | 6 };
  /** Impressão digital ligada; no navegador guarda a identificação da chave do aparelho. */
  digital?: string;
}

export const STATUS: { id: StatusLivro; nome: string; plural: string }[] = [
  { id: 'lendo', nome: 'Lendo', plural: 'Lendo agora' },
  { id: 'quero', nome: 'Quero ler', plural: 'Quero ler' },
  { id: 'pausado', nome: 'Pausado', plural: 'Pausados' },
  { id: 'concluido', nome: 'Concluído', plural: 'Concluídos' },
  { id: 'abandonado', nome: 'Abandonado', plural: 'Abandonados' },
];
export const nomeStatus = (s: StatusLivro) => STATUS.find((x) => x.id === s)!.nome;

/** Ordem escolhida pela pessoa mais as seções que surgiram depois, no lugar padrão. */
export function ordemInicio(a: Pick<Ajustes, 'secoesInicio'>): SecaoInicio[] {
  const todas = SECOES_INICIO.map((s) => s.id), o = [...new Set(a.secoesInicio)].filter((s) => todas.includes(s));
  todas.forEach((s, i) => { if (!o.includes(s)) { const antes = o.indexOf(todas[i - 1]); o.splice(antes + 1, 0, s); } });
  return o;
}

export const AJUSTES_PADRAO: Ajustes = {
  tema: 'sistema', cor: 'roxo', vidro: 'equilibrado', fundo: 'cenario', movimento: true, intro: true, mascote: true, botaoIA: true, metaDiaria: 20, metaSemanal: 0, historicoMetas: [],
  visao: 'grade', ordem: 'adicao', agrupar: 'status', bloquearApos: 5,
  secoesInicio: SECOES_INICIO.map((s) => s.id), secoesOcultas: [], novato: false, viuBackup: false, ultimoBackup: 0, copiaCada: 0, copiaLivros: true, ultimaCopia: 0,
  avisos: { ativos: true, tipos: { desafio: true, hora: true, volta: true, sequencia: true, quase: true, marcos: true, semana: true, trecho: false, backup: true }, voltaDias: 3 }, leitor: PREFS_PADRAO, foco: FOCO_PADRAO,
};
