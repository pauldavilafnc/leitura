/** Escolher arquivo, pasta ou onde salvar tira o aplicativo da frente por um instante. Isso não é sair: a volta, em até dois minutos, não pede o PIN. */
const PRAZO = 120_000; let ate = 0;
export const saidaRapida = () => { ate = Date.now() + PRAZO; };
/** Vale uma vez só. */
export const voltouLogo = () => { const v = Date.now() < ate; ate = 0; return v; };
