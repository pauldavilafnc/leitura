import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { iniciar, pegar } from './estado/loja';
import { ligarNuvem } from './servicos/nuvem';
import { android } from './servicos/nativo';
import { repintarDepoisDeMudar } from './temas/repintar';
import { aquecerCapas } from './servicos/capasWeb';
import { ligarGestos } from './servicos/animar';
import './estilos/tudo.css';

class Rede extends Component<{ children: ReactNode }, { erro: boolean }> {
  state = { erro: false };
  static getDerivedStateFromError() { return { erro: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() { return this.state.erro ? <main className="pagina"><div className="nada"><h2>Algo quebrou nesta tela</h2><p>Seus livros continuam salvos no aparelho.</p><button className="botao cor" onClick={() => { location.hash = '#/'; location.reload(); }}>Recarregar</button></div></main> : this.props.children; }
}
createRoot(document.getElementById('raiz')!).render(<Rede><App /></Rede>);
if (android) repintarDepoisDeMudar(document.getElementById('raiz')!);
ligarGestos();
void aquecerCapas(); void iniciar().then(() => { if (pegar().fase === 'pronto') void ligarNuvem(); });
