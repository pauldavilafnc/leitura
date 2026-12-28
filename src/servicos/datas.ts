import type { Dia } from '../tipos/modelos';
const dois = (n: number) => String(n).padStart(2, '0');
export const diaDe = (d: Date): Dia => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
export const hoje = (): Dia => diaDe(new Date());
export const paraData = (dia: Dia) => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const somarDias = (dia: Dia, n: number): Dia => { const d = paraData(dia); d.setDate(d.getDate() + n); return diaDe(d); };
export const diasEntre = (a: Dia, b: Dia) => Math.round((paraData(b).getTime() - paraData(a).getTime()) / 864e5);
export function diaBonito(dia: Dia): string {
  const n = diasEntre(dia, hoje());
  if (n === 0) return 'Hoje';
  if (n === 1) return 'Ontem';
  const d = paraData(dia);
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }).replace(/\./g, '');
}
export function tempoBonito(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
export const saudacao = (h = new Date().getHours()) => (h < 5 ? 'Boa madrugada' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite');
export const nPaginas = (n: number) => `${num(n)} ${n === 1 ? 'página' : 'páginas'}`;
export const num = (n: number, casas = 0) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas });
