/** O que o Ravenhall diz nas notificações. Tom leve, nunca de cobrança. {n} é o primeiro nome, {l} o livro e {p} a página. */
export type Recado = [titulo: string, texto: string];
/** Dias sem ler: do primeiro empurrãozinho ao último recado. */
export const VOLTA: { ate: number; com: Recado[]; sem: Recado[] }[] = [
  { ate: 6, com: [
    ['{n}, o corvo guardou seu lugar 🐦‍⬛', 'Página {p} de “{l}”, do jeitinho que você deixou. Bora só uma?'],
    ['Psiu, {n}! Tem livro com saudade', '“{l}” parou na página {p}. Cinco minutinhos e a história anda.'],
    ['Ei, {n}! O marcador está com câimbra', 'Faz uns dias que ele segura a página {p} de “{l}”. Dá uma folga pra ele?'],
    ['Hoje é um ótimo dia para uma página', 'Ou duas. Ou dez, sem perceber. “{l}” topa.'],
  ], sem: [['Psiu, {n}! Sua estante chamou', 'Que tal escolher um livro e ler só a primeira página?'], ['O corvo separou uma cadeira pra você 🐦‍⬛', 'Falta só escolher o livro. Dá uma espiada na estante?']] },
  { ate: 13, com: [
    ['Uma semana, {n}! O corvo já fez até chá ☕', 'Senta aqui: “{l}” continua na página {p}.'],
    ['Os personagens perguntaram de você', 'Todo mundo parado na página {p} de “{l}”, esperando a deixa.'],
    ['Semana corrida? Acontece com todo mundo', 'Uma página antes de dormir já conta. “{l}” está te esperando.'],
  ], sem: [['Uma semana sem histórias, {n}?', 'Escolhe uma curtinha. O corvo promete não julgar a capa.']] },
  { ate: 29, com: [
    ['{n}, a poeira está quase lendo por você', 'Resgata “{l}” na página {p}? Pode ser só um parágrafo.'],
    ['Plano infalível: abrir, ler uma página, fechar', '“{l}”, página {p}. Se der vontade de continuar, a culpa é do livro.'],
  ], sem: [['O corvo leu a estante inteira te esperando', 'Agora é a sua vez, {n}. Por qual você começa?']] },
  { ate: 59, com: [['Um mês! O corvo aprendeu a usar o marcador', 'Mas ele prefere que você volte, {n}. “{l}”, página {p}. Sem pressa e sem culpa.']], sem: [['Faz um mês, {n}. Bora recomeçar?', 'Do zero, sem culpa: um livro novo e uma página.']] },
  { ate: 9999, com: [['Prometo não insistir mais, {n}', 'Quando der vontade, “{l}” está na página {p}, te esperando. O corvo também. 🖤']], sem: [['Prometo não insistir mais, {n}', 'Quando der vontade, sua estante está aqui. O corvo também. 🖤']] },
];
export const LER: Recado[] = [
  ['Sua hora de ler chegou 📖', '“{l}” está na página {p}.'],
  ['{n}, bora uma página?', '“{l}” parou justo na página {p}.'],
  ['O corvo já acendeu a luminária', 'Falta você e “{l}”.'],
  ['Pausa merecida, {n}', 'Uns minutinhos com “{l}” caem bem agora.'],
];
export const LER_SEM: Recado[] = [['Sua hora de ler chegou 📖', 'Sua estante está aberta. Qual vai ser hoje?']];
export const SEQUENCIA: Recado[] = [
  ['{d} dias seguidos! Não deixa cair hoje 🔥', 'Uma página já mantém a sequência viva.'],
  ['O corvo está contando: {d} dias', 'Hoje vira {e}. É só abrir o livro.'],
];
/** A semana que está para valer. {t} é "a Lua de Prata", {f} os dias que faltam e {w} quando fecha. */
export const SEMANA: { decide: Recado[]; decideTrofeu: Recado[]; perto: Recado[] } = {
  decide: [
    ['Hoje decide a sua semana 🐦‍⬛', 'Uma página já conta. Faltam {f} e ela fecha {w}.'],
    ['{n}, não deixa a semana escapar', 'Lendo hoje, ela ainda vale. Faltam {f}, até {x}.'],
  ],
  decideTrofeu: [['{t} está por um fio ✨', 'Faltam {f} de leitura e ela fecha {w}. Uma página já conta.']],
  perto: [
    ['Faltam {f} para a semana valer', 'Ela fecha {w}. Cinco minutos hoje já ajudam.'],
    ['O corvo está contando os dias 🐦‍⬛', 'Só mais {f} de leitura até {x} e a semana é sua.'],
  ],
};
/** Plano de leitura, para quem montou um. {g} as páginas do dia, {r} o que resta e {q} os dias. */
export const PLANO: { dia: Recado[]; meio: Recado[]; reta: Recado[]; ultimo: Recado[]; fim: Recado[] } = {
  dia: [
    ['No seu plano, hoje são {g}', '“{l}” está na página {p}.'],
    ['O corvo já separou o livro 🐦‍⬛', '“{l}”, {g} hoje. Faltam {q} dias no plano.'],
  ],
  meio: [['Metade do prazo, {n}!', 'Você já fez {c}% do plano. Ainda faltam {r}.']],
  reta: [['Faltam {q} dias no seu plano', 'Só mais {r}. O corvo está torcendo.']],
  ultimo: [['Último dia do seu plano 🏁', 'Faltam {r}. Bora fechar hoje?']],
  fim: [['O prazo acabou, as páginas ficam', 'Você leu {k} neste plano. Quer continuar de onde parou?']],
};
export const QUASE: Recado[] = [
  ['Faltam só {f} para terminar!', '“{l}” está na reta final. Vai deixar o final esperando?'],
  ['{n}, o final está logo ali', 'Só mais {f} de “{l}”.'],
];
export const MARCO: Recado[] = [['{d} dias seguidos, {n}! 🏆', 'O corvo bateu asas de orgulho. Que tal começar o próximo hoje?']];
export const BACKUP: Recado[] = [['Faz um mês do seu último backup', 'Um toque e seus livros e notas ficam guardados.']];
export const preencher = (r: Recado, v: Record<string, string>): Recado => r.map((t) => { const x = t.replace(/\{(\w)\}/g, (_, k: string) => v[k] ?? ''); return x.charAt(0).toUpperCase() + x.slice(1); }) as Recado;
