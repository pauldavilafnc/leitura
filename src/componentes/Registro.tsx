import { useEffect, useRef, useState } from 'react';
import { registrarDia, tentar, useEstado } from '../estado/loja';
import { useRota } from '../nav/rota';
import { vibrar } from '../servicos/aparelho';
import { hoje, num } from '../servicos/datas';
import { contarSemanas, diasContados, proximo, ritmoDaSemana, seguidos, semRegistro } from '../servicos/jornada';
import { Icone } from './Icone';
import { Trofeu } from './Trofeu';

/** O que falta para o registro de hoje: ler, apertar o botão ou nada. */
export function useRegistro() { const { sessoes, jornada: j } = useEstado(), dia = hoje(), falta = semRegistro(sessoes, j.registro, dia), feito = !!j.registro?.dias.includes(dia); return { falta, feito, total: j.registro?.dias.length ?? 0, seguidos: seguidos(diasContados(sessoes, j.registro), dia), dia }; }
const registrar = () => void tentar(async () => { const n = await registrarDia(); if (n) { vibrar(30); dispatchEvent(new CustomEvent('dia-registrado')); } });
/** Trancado até a pessoa ler um pouco. */
export function BotaoRegistro() {
  const r = useRegistro();
  if (r.falta.length) return <button className="botao cor registrar pronto" onClick={registrar}><Icone n="gota" t={19} cheio />{r.falta.includes(r.dia) ? 'Registrar o dia' : 'Registrar a leitura de ontem'}</button>;
  return r.feito ? <p className="registrar feito" role="status"><Icone n="ok" t={19} />Dia registrado</p> : <button className="botao vidro registrar" disabled><Icone n="cadeado" t={18} />Leia um pouco para registrar</button>;
}
const VISTO = 'convite-dia', jaVi = () => { try { return localStorage.getItem(VISTO) === hoje(); } catch { return false; } }, vi = () => { try { localStorage.setItem(VISTO, hoje()); } catch { /* aparece de novo */ } };
/**
 * Faixa acima da barra de navegação. Convida a registrar uma vez por dia, quando a pessoa sai do livro ou anota a leitura de um livro de papel,
 * e comemora o registro feito de qualquer lugar. Some sozinha e não bloqueia nada.
 */
export function FaixaRegistro() {
  const rota = useRota(), { sessoes, jornada } = useEstado(), r = useRegistro(), [fase, setFase] = useState<'' | 'convite' | 'feito'>(''), t = useRef(0), pode = r.falta.includes(r.dia) && !rota.folha && ['', 'biblioteca', 'livro', 'desafios', 'lembretes', 'notas', 'explorar', 'estatisticas'].includes(rota.partes[0] ?? '');
  const fechar = (ms: number) => { clearTimeout(t.current); t.current = window.setTimeout(() => setFase(''), ms); };
  useEffect(() => { if (!pode || fase || jaVi()) return; const a = setTimeout(() => { if (document.querySelector('dialog[open]')) return; vi(); setFase('convite'); fechar(12_000); }, 900); return () => clearTimeout(a); }, [pode, rota.caminho, fase]);
  useEffect(() => { const f = () => { vi(); setFase('feito'); fechar(5200); }; addEventListener('dia-registrado', f); return () => { removeEventListener('dia-registrado', f); clearTimeout(t.current); }; }, []);
  useEffect(() => { if (fase === 'convite' && !r.falta.length) setFase(''); }, [r.falta.length]);
  if (!fase) return null; const feito = fase === 'feito';
  const s = contarSemanas(diasContados(sessoes, jornada.registro), jornada.semanas, r.dia), w = s.atual && ritmoDaSemana(s.atual, r.dia), p = proximo(s.semanas, s.atual, r.dia);
  const frase = !feito ? 'Registre e ganhe a gota de tinta de hoje.' : w && w.falta > 0 && w.possivel ? `${w.falta === 1 ? 'Falta 1 dia' : `Faltam ${w.falta} dias`} para esta semana valer.` : `${p.faltam === 1 ? 'Falta 1 semana' : `Faltam ${p.faltam} semanas`} para ${p.t.artigo} ${p.t.trofeu}.`;
  return <aside className={`faixa-dia${feito ? ' acesa' : ''}`} role={feito ? 'status' : 'region'} aria-label="Registro do dia">
    <span className="faixa-trofeu"><Trofeu tipo="dia" parte={feito ? 1 : 0} tam={54} brilho />{feito && Array.from({ length: 10 }, (_, i) => <i key={i} className="confete" style={{ '--a': `${i * 36 + (i % 3) * 7}deg`, '--d': `${46 + (i * 37) % 34}px`, '--c': ['#ffd66b', '#fff', '#c58bff', '#8ad0ff'][i % 4], animationDelay: `${.25 + (i % 4) * .05}s` } as never} />)}</span>
    <span className="faixa-texto"><b>{!feito ? 'Você leu hoje!' : r.seguidos > 1 ? `${num(r.seguidos)} dias seguidos!` : 'Dia registrado!'}</b><small>{frase}</small>{!feito && <button className="botao cor" onClick={registrar}>Registrar o dia</button>}</span>
    <button className="solto" aria-label="Fechar" onClick={() => setFase('')}><Icone n="fechar" t={18} /></button></aside>;
}
