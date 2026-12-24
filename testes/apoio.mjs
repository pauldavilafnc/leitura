// Passos repetidos pelos testes de navegador.
/** Faz a página se comportar como em uma recarga, para a introdução não atrasar cada teste. Os testes da própria introdução não usam isto. */
export const semIntro = async (contexto) => { await contexto.addInitScript(() => { const r = performance.getEntriesByType.bind(performance); performance.getEntriesByType = (t) => (t === 'navigation' ? [{ type: 'reload' }] : r(t)); try { sessionStorage.setItem('intro', '1'); } catch { /* página em branco */ } }); return contexto; };
const bt = (p, name) => p.getByRole('button', { name, exact: true });
export const primeiroAcesso = async (p) => { await bt(p, 'Começar').click(); await bt(p, 'Pular').click(); await p.getByRole('textbox', { name: 'Seu nome' }).fill('Paul'); await bt(p, 'Continuar').click(); await bt(p, 'Continuar').click(); await bt(p, 'Entrar sem senha').click(); await p.getByRole('heading', { name: 'Paul' }).waitFor(); };
