import { ajustar, useEstado } from '../estado/loja';
import { CORES, paleta } from '../temas/cores';
import { ehEscuro } from '../temas/aplicar';
import { Segmentos } from './Pecas';
import { Icone } from './Icone';
const rgb = (c: number[]) => `rgb(${c.join(' ')})`;
export function EscolherTema() {
  const { ajustes } = useEstado();
  return <Segmentos rotulo="Tema" valor={ajustes.tema} mudar={(tema) => ajustar({ tema })} opcoes={[{ id: 'claro', nome: 'Claro', icone: 'sol' }, { id: 'escuro', nome: 'Escuro', icone: 'lua' }, { id: 'sistema', nome: 'Celular', icone: 'celular' }]} />;
}
export function EscolherCor() {
  const { ajustes } = useEstado(), escuro = ehEscuro(ajustes);
  return (
    <div className="cores" role="radiogroup" aria-label="Cor principal">
      {CORES.map((c) => { const p = paleta(c.id, escuro); return (
        <button key={c.id} role="radio" aria-checked={ajustes.cor === c.id} onClick={() => ajustar({ cor: c.id })}>
          <span className="cor-gota" style={{ background: `radial-gradient(circle at 32% 26%, rgb(255 255 255 / .75) 0 6%, transparent 26%), linear-gradient(140deg, ${rgb(p.fitas[2])}, ${rgb(p.cor)} 48%, ${rgb(p.cor2)})`, color: rgb(p.sobre) }}>{ajustes.cor === c.id && <Icone n="ok" />}</span>
          {c.nome}
        </button>); })}
    </div>
  );
}
