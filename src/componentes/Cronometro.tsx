import { useEffect, useState } from 'react';
import { useEstado } from '../estado/loja';
import { ir, useRota } from '../nav/rota';
import { encerrar, pausar, relogio, retomar, segundos, useCronometro } from '../servicos/cronometro';
import { Icone } from './Icone';
/** Aparece em qualquer tela enquanto uma sessão de leitura está correndo. */
export function FaixaCronometro() {
  const c = useCronometro(), { livros } = useEstado(), { caminho, folha } = useRota(), [, bater] = useState(0), l = livros.find((x) => x.id === c?.livroId);
  useEffect(() => { if (!c?.desde) return; const t = setInterval(() => bater((n) => n + 1), 1000); return () => clearInterval(t); }, [c?.desde]);
  if (!c || !l || folha) return null; const s = segundos(c);
  return <section className="faixa-cronometro" aria-label="Sessão de leitura"><button className="faixa-titulo" onClick={() => ir(`/livro/${l.id}`)}><small>{l.titulo}</small><strong role="timer">{relogio(s)}</strong></button><button className="redondo" onClick={c.desde ? pausar : retomar} aria-label={c.desde ? 'Pausar' : 'Retomar'}><Icone n={c.desde ? 'pausa' : 'play'} /></button><button className="botao cor" onClick={() => { pausar(); if (s < 30) { encerrar(); return; } ir(`${caminho}?f=progresso&livro=${l.id}&min=${Math.max(1, Math.round(s / 60))}`); }}>{s < 30 ? 'Cancelar' : 'Terminar'}</button></section>;
}
