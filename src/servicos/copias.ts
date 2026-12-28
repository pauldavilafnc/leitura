import { CONFIG } from '../config';
import { ler } from '../db/banco';
import { ajustar, avisar, pegar } from '../estado/loja';
import type { ArquivoLivro } from '../leitor/tipos';
import { ir } from '../nav/rota';
import type { Ajustes } from '../tipos/modelos';
import { salvarArquivo } from './aparelho';
import { gerarBackup, gerarPacote } from './backup';
import { hoje } from './datas';
import { android, copiarNaPasta, resposta } from './nativo';
/**
 * Backup automático. No Android a cópia vai sozinha para a pasta escolhida, com o aplicativo aberto e fora do leitor.
 * O navegador não deixa gravar sem a pessoa: lá, na data, aparece um aviso que salva com um toque.
 */
const DIA = 86_400_000;
export const pastaDaCopia = () => android?.pastaCopia?.() ?? '';
export async function escolherPasta(): Promise<boolean> { const r = resposta('pasta'); if (!android!.escolherPasta!()) throw new Error('Este celular não abriu a escolha de pasta.'); const e = await r; if (e === 'erro') throw new Error('O Android não liberou essa pasta. Escolha outra.'); return e === 'ok'; }
/** Já passou da data? Duas horas de folga, para o horário não ir escorregando a cada dia. */
export const naHora = (a: Pick<Ajustes, 'copiaCada' | 'ultimaCopia'>, agora: number) => a.copiaCada > 0 && (agora - a.ultimaCopia >= a.copiaCada * DIA - 2 * 3_600_000 || a.ultimaCopia > agora + DIA);

let indo: Promise<void> | null = null;
export const copiar = () => (indo ??= fazer().finally(() => { indo = null; }));
async function fazer() {
  const e = pegar(), agora = new Date(), zip = e.ajustes.copiaLivros && e.livros.some((l) => l.arquivo), hora = `${agora.getHours()}`.padStart(2, '0') + `${agora.getMinutes()}`.padStart(2, '0');
  const json = await gerarBackup(e.perfil, { ...e.ajustes, ultimaCopia: agora.getTime() }, e.livros, e.sessoes, e.marcas), dados = zip ? await gerarPacote(json, e.livros, (id) => ler<ArquivoLivro>('arquivos', id)) : json, nome = `${CONFIG.nome.toLowerCase()}-automatico-${hoje()}-${hora}.${zip ? 'zip' : 'json'}`;
  if (android) await copiarNaPasta(android, nome, dados); else if (!(await salvarArquivo(nome, dados))) return;
  await ajustar({ ultimaCopia: agora.getTime() });
}
let avisou = false;
/** Confere a data pouco depois de abrir e cada vez que a pessoa volta ao aplicativo. */
export function vigiarCopias() {
  let t = 0; const ver = () => {
    const e = pegar(); if (document.hidden || !e.perfil || e.bloqueado || (!e.livros.length && !e.notas.length) || !naHora(e.ajustes, Date.now())) return;
    if (!android) { if (!avisou && (avisou = true)) avisar('Hora do backup', 'ok', { nome: 'Salvar', fazer: () => void copiar().then(() => avisar('Backup salvo'), () => avisar('Não consegui montar o backup', 'erro')) }, 15_000); return; }
    void copiar().catch((x) => { console.warn(x); if (!avisou && (avisou = true)) avisar('O backup automático não conseguiu salvar', 'erro', { nome: 'Ver', fazer: () => ir('/ajustes/dados') }, 12_000); });
  }, armar = () => { clearTimeout(t); t = window.setTimeout(ver, 8000); };
  armar(); document.addEventListener('visibilitychange', armar); return () => { clearTimeout(t); document.removeEventListener('visibilitychange', armar); };
}
