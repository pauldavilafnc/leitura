import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ajustar } from '../estado/loja';
import { ir } from '../nav/rota';
import { Icone, type NomeIcone } from './Icone';

interface Passo { icone: NomeIcone; titulo: string; texto: string; /** O que fica aceso na tela enquanto o passo é explicado. */ alvo?: string; acao?: { nome: string; fazer: () => void } }
/** Passeio curto: escurece a tela, acende a parte de que está falando e explica em um cartão. */
function Passeio({ passos, nome, fim }: { passos: Passo[]; nome: string; fim: () => void }) {
  const [i, setI] = useState(0), [foco, setFoco] = useState<{ x: number; y: number; l: number; a: number } | null>(null), ref = useRef<HTMLDialogElement>(null), p = passos[i], ultimo = i === passos.length - 1;
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); const antes = scrollY; document.documentElement.style.overflow = 'hidden'; return () => { d.close(); document.documentElement.style.overflow = ''; scrollTo(0, antes); }; }, []);
  useLayoutEffect(() => {
    const medir = () => { const e = p.alvo ? [...document.querySelectorAll<HTMLElement>(p.alvo)].find((x) => x.getClientRects().length) : null; if (!e) { setFoco(null); return; } let r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight * .55 && !e.closest('.nav')) { const alvo = scrollY + r.top - 90, max = document.documentElement.scrollHeight - innerHeight; /* rolar só um pedaço deixaria a parte acesa no meio, debaixo do cartão */ scrollTo(0, alvo <= max || r.bottom > innerHeight ? alvo : 0); r = e.getBoundingClientRect(); } const m = 6; setFoco({ x: r.left - m, y: r.top - m, l: r.width + 2 * m, a: r.height + 2 * m }); };
    medir(); const t = setTimeout(medir, 350); addEventListener('resize', medir); ref.current?.querySelector<HTMLElement>('[data-seguir]')?.focus(); return () => { clearTimeout(t); removeEventListener('resize', medir); };
  }, [i]);
  const alto = !!foco && foco.y > innerHeight - foco.y - foco.a;
  return (
    <dialog ref={ref} className="passeio" aria-label={nome} onCancel={(e) => { e.preventDefault(); if (i) setI(i - 1); else fim(); }}>
      {foco ? <span className="passeio-foco" aria-hidden="true" style={{ transform: `translate(${foco.x}px,${foco.y}px)`, width: foco.l, height: foco.a }} /> : <span className="passeio-foco nenhum" aria-hidden="true" />}
      <div className={`passeio-cartao ${!foco ? 'meio' : 'embaixo'}`} style={alto ? { bottom: innerHeight - foco!.y + 14 } : undefined}><div className="passeio-corpo" key={i} aria-live="polite"><span className="menu-icone grande"><Icone n={p.icone} t={26} /></span><h2>{p.titulo}</h2><p>{p.texto}</p></div>
        {p.acao && <button className="botao cor" onClick={() => { fim(); p.acao!.fazer(); }}>{p.acao.nome}</button>}
        <div className="passeio-pe"><button className="botao texto" onClick={() => (i ? setI(i - 1) : fim())}>{i ? 'Voltar' : 'Pular'}</button><span className="passeio-pontos" role="img" aria-label={`${i + 1} de ${passos.length}`}>{passos.map((x, k) => <i key={x.titulo} className={k === i ? 'atual' : ''} />)}</span><button className={`botao ${p.acao ? 'texto' : 'cor'}`} data-seguir onClick={() => (ultimo ? fim() : setI(i + 1))}>{ultimo ? (p.acao ? 'Depois' : 'Começar') : 'Avançar'}</button></div>
        {i > 0 && !ultimo && <button className="passeio-pular" onClick={fim}>Pular tutorial</button>}</div>
    </dialog>);
}
const INICIO: Passo[] = [
  { icone: 'livros', titulo: 'Bem-vindo ao Ravenhall', texto: 'Um lugar para ler seus livros digitais e acompanhar os de papel. Veja o principal em menos de um minuto.' },
  { icone: 'busca', titulo: 'Encontre um livro', texto: 'No Explorar, busque por título ou autor, ou aponte a câmera para o código de barras. No + você importa seus arquivos.', alvo: '.nav-mais' },
  { icone: 'livro', titulo: 'Leia do seu jeito', texto: 'Seus livros ficam na Biblioteca. Dentro de um livro, toque no meio da página para mudar letra, cor, virada e som.', alvo: '.nav button:nth-of-type(2)' },
  { icone: 'gota', titulo: 'Encha o tinteiro', texto: 'Cada página lida enche o tinteiro da sua meta do dia. Toque nele para mudar a meta.', alvo: 'button.meta' },
  { icone: 'lapis', titulo: 'Guarde o que marcou você', texto: 'Trechos destacados, frases e resumos ficam em Notas.', alvo: '.nav button:nth-of-type(4)' },
  { icone: 'pincel', titulo: 'Sua foto abre os Ajustes', texto: 'Cores, PIN, backup e tudo mais ficam ali.', alvo: '.ola-avatar' },
];
export const TutorialInicio = () => <Passeio nome="Tutorial" passos={INICIO} fim={() => void ajustar({ novato: false })} />;

const BACKUP: Passo[] = [
  { icone: 'celular', titulo: 'Tudo fica só neste celular', texto: 'Sem uma conta, seus livros, notas e progresso não saem daqui. É mais privado, mas ninguém consegue recuperar por você.' },
  { icone: 'cofre', titulo: 'O backup é a sua cópia', texto: 'Se o celular quebrar, for trocado ou o aplicativo for apagado, só o backup traz seus livros de volta.', alvo: '[data-area=dados]' },
  { icone: 'escudo', titulo: 'Guarde fora do celular', texto: 'Salve o arquivo no Google Drive ou envie para você mesmo, de vez em quando. Dá para proteger com senha.', acao: { nome: 'Ir para o backup', fazer: () => ir('/ajustes/dados') } },
];
export const TutorialBackup = () => <Passeio nome="Sobre o backup" passos={BACKUP} fim={() => void ajustar({ viuBackup: true })} />;
