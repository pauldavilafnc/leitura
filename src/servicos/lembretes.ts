import type { Lembrete } from '../tipos/modelos';
import { avisar, pegar, salvarLembrete, tentar } from '../estado/loja';
import { ir } from '../nav/rota';
import { CONFIG } from '../config';
import { paginasPorDia } from './calculos';
import { diaDe, hoje } from './datas';
import { montarAgenda, type Aviso } from './avisos';
import { preencher, VOLTA } from './recados';
import { android, resposta } from './nativo';
/**
 * Avisos de leitura. Com o aplicativo aberto (mesmo em segundo plano), o relógio daqui resolve.
 * No aplicativo Android quem toca é o despertador do sistema (nativo.ts).
 * Fechado, um site não tem como acordar o celular na hora certa: por isso existe a opção de pôr na agenda.
 */
export const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export function proxima(l: Lembrete, agora = new Date()): Date | null {
  if (!l.ativo || !l.dias.length) return null; const [h, m] = l.hora.split(':').map(Number);
  for (let i = 0; i < 8; i++) { const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i, h, m); if (d > agora && l.dias.includes(d.getDay())) return d; } return null;
}
export function quando(d: Date): string { const h = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), n = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(new Date().setHours(0, 0, 0, 0)).getTime()) / 864e5); return `${n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : d.toLocaleDateString('pt-BR', { weekday: 'long' }).replace(/^./, (c) => c.toUpperCase())}, ${h}`; }
export const resumoDias = (d: number[]) => (d.length === 7 ? 'Todos os dias' : d.join() === '1,2,3,4,5' ? 'Segunda a sexta' : d.join() === '0,6' ? 'Fim de semana' : d.map((x) => DIAS[x]).join(', '));

/** Já passou da hora hoje, há menos de 3 horas, e ainda não avisou. */
export function vencido(l: Lembrete, agora = new Date()): boolean {
  const [h, m] = l.hora.split(':').map(Number), min = agora.getHours() * 60 + agora.getMinutes() - h * 60 - m; return l.ativo && l.dias.includes(agora.getDay()) && l.avisadoEm !== diaDe(agora) && min >= 0 && min < 180;
}
export const permissao = (): NotificationPermission | 'sem' => (android ? android.avisos() : 'Notification' in window ? Notification.permission : 'sem');
export async function pedirPermissao(): Promise<NotificationPermission> {
  if (android) { if (android.avisos() !== 'default') { android.pedirAvisos(); return android.avisos(); } const r = resposta('avisos'); android.pedirAvisos(); return (await r) as NotificationPermission; } const p = await Notification.requestPermission(); if (p === 'granted') void registrarFundo(); return p; }
async function notificar(titulo: string, corpo: string): Promise<boolean> {
  if (permissao() !== 'granted') return false;
  if (android) return android.notificar(titulo, corpo);
  try { const r = await navigator.serviceWorker?.getRegistration(); if (!r) return false; await r.showNotification(titulo, { body: corpo, icon: './icone-192.png', badge: './icone-192.png', tag: 'leitura' }); return true; } catch { return false; }
}
/** Mostra um recado de verdade, com o livro atual. */
export const testar = () => { const e = pegar(), l = e.livros.find((x) => x.status === 'lendo'), g = VOLTA[0]; return notificar(...preencher(l ? g.com[0] : g.sem[1], { n: e.perfil?.nome.split(/\s+/)[0] ?? '', l: l?.titulo ?? '', p: String(l?.paginaAtual ?? 0) })); };
/** O Chrome pode acordar o aplicativo instalado algumas vezes por dia. É um reforço, sem hora garantida. */
async function registrarFundo() { if (android) return; try { const r = (await navigator.serviceWorker.ready) as unknown as { periodicSync?: { register(t: string, o: { minInterval: number }): Promise<void> } }; await r.periodicSync?.register('lembretes', { minInterval: 3_600_000 }); } catch { /* só funciona instalado e em alguns navegadores */ } }

export function vigiarLembretes(): () => void {
  // no site, com a aba em segundo plano, quem confere a agenda automática é este relógio
  let agenda: Aviso[] = []; const automaticos = async () => { const agora = Date.now(), v = agenda.filter((x) => x.quando <= agora && agora - x.quando < 3 * 3_600_000); agenda = montarAgenda(pegar()); if (document.hidden) for (const x of v) await notificar(x.titulo, x.texto); };
  const olhar = async () => {
    const e = pegar(); if (e.fase !== 'pronto' || !e.perfil) return;
    if (android && permissao() === 'granted') return; // o despertador do Android já cuida disso
    if (!android) await automaticos();
    for (const l of e.lembretes.filter((x) => vencido(x))) {
      await tentar(() => salvarLembrete({ ...l, avisadoEm: hoje() })); const lidas = paginasPorDia(e.sessoes).get(hoje()) ?? 0; if (lidas >= e.ajustes.metaDiaria) continue;
      const falta = e.ajustes.metaDiaria - lidas, corpo = `Faltam ${falta} ${falta === 1 ? 'página' : 'páginas'} para a meta de hoje.`;
      if (document.visibilityState === 'visible' || !(await notificar(l.titulo, corpo))) avisar(`${l.titulo}. ${corpo}`, 'ok', { nome: 'Ler', fazer: () => { const x = e.livros.find((y) => y.status === 'lendo'); ir(x ? (x.arquivo ? `/ler/${x.id}` : `/livro/${x.id}`) : '/biblioteca'); } }, 20_000);
    }
  };
  void olhar(); if (permissao() === 'granted') void registrarFundo();
  const t = setInterval(() => void olhar(), 20_000), v = () => { if (!document.hidden) void olhar(); }; document.addEventListener('visibilitychange', v);
  return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); };
}

/* ---------- agenda do celular ---------- */
const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], dois = (n: number) => String(n).padStart(2, '0');
const local = (d: Date) => `${d.getFullYear()}${dois(d.getMonth() + 1)}${dois(d.getDate())}T${dois(d.getHours())}${dois(d.getMinutes())}00`;
const regra = (l: Lembrete) => `RRULE:FREQ=WEEKLY;BYDAY=${l.dias.map((d) => BY[d]).join(',')}`;
const inicioFim = (l: Lembrete) => { const i = proxima({ ...l, ativo: true })!; return [i, new Date(i.getTime() + 30 * 60_000)]; };
export function linkAgenda(l: Lembrete): string { const [i, f] = inicioFim(l); return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: l.titulo, dates: `${local(i)}/${local(f)}`, ctz: Intl.DateTimeFormat().resolvedOptions().timeZone, recur: regra(l) }).toString(); }
export function arquivoAgenda(l: Lembrete): Blob {
  const [i, f] = inicioFim(l), t = l.titulo.replace(/[\\;,]/g, '\\$&').replace(/\n/g, ' ');
  return new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${CONFIG.nome}//PT`, 'BEGIN:VEVENT', `UID:${l.id}@${CONFIG.idInterno}`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${local(i)}`, `DTEND:${local(f)}`, regra(l), `SUMMARY:${t}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')], { type: 'text/calendar' });
}
