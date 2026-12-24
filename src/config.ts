/** Único lugar onde o nome e a identidade do aplicativo são definidos. */
export const CONFIG = {
  nome: 'Nanquim',
  slogan: 'Sua leitura, página por página.',
  descricao: 'Biblioteca pessoal, progresso de leitura e metas, tudo guardado no seu aparelho.',
  mascote: 'Breu',
  versao: '0.2.0',
  etapa: 'Etapas 1, 2 e 3',
  /** Identificador interno do banco e do backup. Não mude depois de ter dados salvos. */
  idInterno: 'app-leitura',
} as const;

/** Seções que já funcionam. As demais só entram na navegação quando estiverem prontas de verdade. */
export const RECURSOS = {
  leitor: true,
  notas: false,
  lembretes: false,
  estatisticas: false,
} as const;
