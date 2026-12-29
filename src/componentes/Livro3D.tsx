import { Capa, sementeCapa } from './Capa';
import { CapaWeb } from './CapaWeb';
import { useCapa } from '../servicos/capas';
import { daqui } from '../servicos/capasWeb';
import type { Livro } from '../tipos/modelos';
type Dados = Pick<Livro, 'id' | 'capa' | 'titulo' | 'autor'>;
/** Livro em pé, virado de lado: capa, lombada e sombra no chão. A lombada usa a borda da própria capa. */
export function Livro3D({ livro, web }: { livro: Dados; web?: string }) {
  const guardada = useCapa(livro, 'mini'), borda = web ? daqui(web) : guardada;
  return (
    <span className="livro3d"><span className="livro3d-chao" aria-hidden="true" />
      <span className="livro3d-corpo">
        <span className="lombada" aria-hidden="true" data-paleta={paletaDe(livro)}>{borda && <img src={borda} alt="" referrerPolicy="no-referrer" draggable={false} />}<b>{livro.titulo}</b></span>
        {web !== undefined ? <CapaWeb tam="cheia" url={web} titulo={livro.titulo} autor={livro.autor} /> : <Capa livro={livro} tam="cheia" />}
      </span></span>);
}
const paletaDe = (l: Dados) => sementeCapa(l) % 6;
