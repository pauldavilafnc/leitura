/** Único lugar onde o nome e a identidade do aplicativo são definidos. */
export const CONFIG = {
  nome: 'Ravenhall',
  slogan: 'Um refúgio para leitores.',
  descricao: 'Um refúgio para leitores: sua biblioteca, seu progresso e suas anotações, guardados no seu aparelho.',
  versao: '2.31.0',
  autor: 'Paul D’Ávila',
  /** Vira sozinho à meia-noite de 1º de janeiro, pelo relógio do aparelho. Nunca mostra menos que o ano de criação. */
  anoDeCriacao: 2026,
  get ano() { return Math.max(2026, new Date().getFullYear()); },
  /** Identificador interno do banco e do backup. Não mude depois de ter dados salvos. */
  idInterno: 'app-leitura',
  /** Servidor da conta (Supabase). A chave é a pública: sem entrar com a senha, ela não lê nem grava nada. Receita em servidor/supabase.sql. */
  nuvem: { url: 'https://hqvknclwidynujeekbce.supabase.co', chave: 'sb_publishable_Edzp3-eid6AsAU3KAVG0Zg_vwdP5tOF' },
} as const;

/** Seções que já funcionam. As demais só entram na navegação quando estiverem prontas de verdade. */
export const RECURSOS = {
  leitor: true,
  notas: true,
  lembretes: true,
  estatisticas: true,
} as const;
