import { ajustar, useEstado } from '../estado/loja';
import { CORES, paleta } from '../temas/cores';
import { ehEscuro } from '../temas/aplicar';
import { CASTELO, JANELAS, ogiva, VOO } from '../temas/castelo';
import type { Tema } from '../tipos/modelos';
import { Icone } from './Icone';
const rgb = (c: number[]) => `rgb(${c.join(' ')})`;

/** Noite no castelo de um lado, manhã no salão do outro. O medalhão mostra qual está valendo. */
export function EscolherTema() {
  const { ajustes } = useEstado(), escuro = ehEscuro(ajustes), por = (tema: Tema) => ajustar({ tema });
  return (
    <div className="tema" role="radiogroup" aria-label="Tema">
      <div className="tema-pista" data-noite={escuro}>
        <svg viewBox="0 0 320 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs><linearGradient id="t-dia" x2="0" y2="1"><stop stopColor="#fbeedd" /><stop offset=".55" stopColor="#dcc8e4" /><stop offset="1" stopColor="#a98abf" /></linearGradient><linearGradient id="t-noite" x2="0" y2="1"><stop stopColor="#1e1c2f" /><stop offset=".6" stopColor="#3e0866" /><stop offset="1" stopColor="#501a5e" /></linearGradient></defs>
          <g className="cena-dia"><rect width="320" height="104" fill="url(#t-dia)" /><circle cx="92" cy="44" r="19" fill="#fffaf0" /><circle cx="92" cy="44" r="32" fill="#fffaf0" opacity=".35" /><g fill="#6d4a86"><path transform="translate(20 30) scale(.28)" d={CASTELO} opacity=".55" /><path transform="translate(130 40) scale(.55)" d={VOO} /><path transform="translate(158 26) scale(.38)" d={VOO} /></g><g fill="none" stroke="#fffaf0" strokeWidth="2.500" opacity=".75">{[0, 1, 2].map((i) => <path key={i} d={ogiva(196 + i * 42, 16, 34, 100)} />)}</g></g>
          <g className="cena-noite"><rect width="320" height="104" fill="url(#t-noite)" /><path d="M268 18a15 15 0 1 0 13 24 12.500 12.500 0 0 1-13-24z" fill="#f4eefc" /><g fill="#e9defa">{[[150, 20], [186, 34], [226, 16], [240, 52], [168, 58], [296, 58]].map(([x, y]) => <path key={x} d={`M${x} ${y - 3}l1 2 2 1-2 1-1 2-1-2-2-1 2-1z`} />)}</g><g transform="translate(150 16) scale(.27)"><path d={CASTELO} fill="#150f22" /><path d={JANELAS} fill="#e6b877" /></g><path d="M100 92c60-14 150-12 220-4v20H100z" fill="#150f22" opacity=".8" /></g>
        </svg>
        <span className="tema-medalhao" aria-hidden="true"><i /></span>
        <button role="radio" aria-checked={ajustes.tema === 'escuro'} aria-label="Escuro" onClick={() => por('escuro')} /><button role="radio" aria-checked={ajustes.tema === 'claro'} aria-label="Claro" onClick={() => por('claro')} />
      </div>
      <div className="tema-nomes"><span aria-hidden="true" className={escuro ? 'vale' : ''}>Escuro</span><button role="radio" aria-checked={ajustes.tema === 'sistema'} aria-label="Celular" onClick={() => por(ajustes.tema === 'sistema' ? (escuro ? 'escuro' : 'claro') : 'sistema')}><Icone n={ajustes.tema === 'sistema' ? 'ok' : 'celular'} t={18} />Igual ao celular</button><span aria-hidden="true" className={escuro ? '' : 'vale'}>Claro</span></div>
    </div>);
}
export function EscolherCor() {
  const { ajustes } = useEstado(), escuro = ehEscuro(ajustes);
  return <div className="cores" role="radiogroup" aria-label="Cor principal">{CORES.map((c) => { const p = paleta(c.id, escuro); return <button key={c.id} role="radio" aria-checked={ajustes.cor === c.id} onClick={() => ajustar({ cor: c.id })}><span className="cor-gota" style={{ background: `linear-gradient(135deg, rgb(255 255 255 / .38), transparent 42%), linear-gradient(150deg, ${rgb(p.cor)}, ${rgb(p.cor2)})`, color: rgb(p.sobre) }}>{ajustes.cor === c.id && <Icone n="ok" />}</span>{c.nome}</button>; })}</div>;
}
