declare global { interface Window { carga?: (nivel: number) => void } }
/** Enche o pote da tela de carregamento, que já vem na página (build.mjs). Nível de 0 a 1; em 1 ela sai. */
export const encher = (nivel: number) => window.carga?.(nivel);
