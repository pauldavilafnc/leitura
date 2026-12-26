/** Único lugar onde o nome e a identidade do aplicativo são definidos. */
export const CONFIG = {
  nome: 'Ravenhall',
  slogan: 'Um refúgio para leitores.',
  descricao: 'Um refúgio para leitores: sua biblioteca, seu progresso e suas anotações, guardados no seu aparelho.',
  versao: '2.6.0',
  autor: 'Paul D’Ávila',
  ano: 2026,
  /** Identificador interno do banco e do backup. Não mude depois de ter dados salvos. */
  idInterno: 'app-leitura',
} as const;

/** Seções que já funcionam. As demais só entram na navegação quando estiverem prontas de verdade. */
export const RECURSOS = {
  leitor: true,
  notas: true,
  lembretes: true,
  estatisticas: true,
} as const;
