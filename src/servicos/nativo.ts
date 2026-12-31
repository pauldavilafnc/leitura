import { CONFIG } from '../config';
import type { Estado } from '../estado/loja';
import { montarAgenda } from './avisos';
import { paginasPorDia } from './calculos';
import { hoje } from './datas';
import { saidaRapida } from './saida';
/** Conversa com o aplicativo Android (android/). No navegador, `android` é indefinido e tudo segue pelas funções da web. */
interface Ponte {
  versao(): string; tema(r: number, g: number, b: number, escuro: boolean): void; emTelaCheia(): boolean; telaCheia(v: boolean): void; telaAcesa(v: boolean): void; orientacao(o: string): void; vibrar(ms: number): void;
  arquivoInicio(): boolean; arquivoParte(b64: string): boolean; arquivoFim(nome: string, tipo: string): boolean;
  avisos(): NotificationPermission; pedirAvisos(): void; notificar(titulo: string, texto: string): boolean; lembretes(json: string): void; atualizar(versao: string): boolean;
  /** Do APK 2.4 em diante. */
  teclasVolume(ligar: boolean): void; digitalDisponivel(): boolean; pedirDigital(): void; widgets(json: string): void; widgetCapa(id: string, b64: string): void; porWidget(nome: string): boolean;
  /** Do APK 2.7 em diante. */
  buscar?(id: string, url: string, max: number): void; compartilhar?(titulo: string, texto: string): void;
  /** Do APK 2.9 em diante. */
  recebido?(): string; recebidoFeito?(n: number): void; padraoDeLivros?(): string; ajustesDe?(pacote: string): void;
  /** Do APK 2.10 em diante. */
  vozes?(): string; vozFalar?(id: number, texto: string, ritmo: number, voz: string): void; vozParar?(): void; ajustesDeVoz?(): void; traduzir?(texto: string): boolean; compartilharImagem?(nome: string, b64: string): boolean;
  /** Do APK 2.12 em diante: backup automático. */
  pastaCopia?(): string; escolherPasta?(): boolean; arquivoNaPasta?(nome: string, tipo: string): boolean; esquecerCopias?(): void;
  /** Do APK 2.13 em diante: pasta vigiada. */
  pastaLivros?(): string; escolherPastaLivros?(): boolean; largarPastaLivros?(): void; procurarLivros?(): void;
  /** Do APK 2.25 em diante: economia de bateria do celular. */
  economia?(): boolean;
  /** Do APK 2.26 em diante: retângulo, em pixels da página, onde o gesto de voltar da beirada não vale. Tudo zero desfaz. */
  semGesto?(e: number, c: number, d: number, b: number): void;
}
declare global { interface Window { RavenhallAndroid?: Ponte } }
export const android = window.RavenhallAndroid;
/** Espera uma resposta do Android, que chega como evento. */
export const resposta = (nome: string) => new Promise<string>((ok) => { if (['pasta', 'salvo', 'avisos'].includes(nome)) saidaRapida(); addEventListener(`android-${nome}`, (e) => ok((e as CustomEvent<{ estado: string }>).detail.estado), { once: true }); });

// o rascunho no Android é um só: uma gravação espera a outra terminar
let fila: Promise<unknown> = Promise.resolve();
const naFila = <T,>(f: () => Promise<T>): Promise<T> => { const r = fila.then(f, f); fila = r.catch(() => 0); return r; };
const falhou = () => new Error('Não consegui salvar o arquivo. Veja se há espaço no celular.');
async function rascunho(p: Ponte, dados: Blob) {
  if (!p.arquivoInicio()) throw falhou();
  // em pedaços múltiplos de 3 bytes, para um pacote grande não ocupar a memória toda
  for (let i = 0, n = 3 * 262_144; i < dados.size; i += n) {
    const url = await new Promise<string>((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => erro(r.error); r.readAsDataURL(dados.slice(i, i + n)); });
    if (!p.arquivoParte(url.slice(url.indexOf(',') + 1))) throw falhou();
  }
}
export const salvarNoAndroid = (p: Ponte, nome: string, dados: Blob): Promise<boolean> => naFila(async () => {
  await rascunho(p, dados); const r = resposta('salvo'); if (!p.arquivoFim(nome, dados.type)) throw falhou();
  const e = await r; if (e === 'erro') throw falhou(); return e === 'salvo';
});
/** Grava direto na pasta do backup automático, sem perguntar nada. */
export const copiarNaPasta = (p: Ponte, nome: string, dados: Blob): Promise<void> => naFila(async () => {
  if (!p.pastaCopia?.()) throw new Error('A pasta do backup não foi encontrada. Escolha outra.');
  await rascunho(p, dados); const r = resposta('copia'); if (!p.arquivoNaPasta!(nome, dados.type) || (await r) !== 'salvo') throw new Error('Não consegui salvar a cópia. Veja se há espaço no celular.');
});
/** Entrega os lembretes ao despertador do Android. */
let ultimo = '';
export function sincronizarLembretes(e: Estado) {
  const { lembretes: lista, sessoes, ajustes: a } = e;
  if (!android) return;
  const dia = hoje(), json = JSON.stringify({ lista: lista.map(({ titulo, hora, dias, ativo }) => ({ titulo, hora, dias, ativo })), cumprida: (paginasPorDia(sessoes).get(dia) ?? 0) >= a.metaDiaria ? dia : '', agenda: montarAgenda(e) });
  if (json !== ultimo) { ultimo = json; android.lembretes(json); }
}

/* ---------- versão publicada ---------- */
export interface Apk { versao: string; codigo: number; bytes: number }
const PUBLICADO = 'https://pauldavilafnc.github.io/leitura/';
export const instalada: { nome: string; codigo: number } | null = android ? JSON.parse(android.versao()) : null;
/** O APK que está no site agora. Sem internet, ou antes do primeiro APK, devolve null. */
export async function apkPublicado(): Promise<Apk | null> {
  try { const r = await fetch(`${android ? PUBLICADO : './'}apk.json`, { cache: 'no-store' }); if (!r.ok) return null; const j = (await r.json()) as Apk; return j.codigo > 0 && typeof j.versao === 'string' ? j : null; } catch { return null; }
}
/** "2.25.1.50" é a 2.25.1: o último número só conta as montagens do APK e confundia com outra versão. */
export const versaoCurta = (v: string) => v.split('.').slice(0, 3).join('.');
export const versaoAtual = versaoCurta(instalada?.nome ?? CONFIG.versao);
const maior = (a: string, b: string) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
/** O site aberto ainda é a cópia antiga guardada no aparelho. */
export const siteVelho = (a: Apk | null): a is Apk => !android && !!a && maior(versaoCurta(a.versao), versaoAtual);
export const temNova = (a: Apk | null): a is Apk => !!a && !!instalada && a.codigo > instalada.codigo;
