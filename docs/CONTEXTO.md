# Contexto do projeto: aplicativo de leitura (Ravenhall)

Este documento serve para outra IA ou pessoa entender o projeto e opinar sem precisar de explicação extra. As seções do fim são as mais novas e valem mais que as do começo.

## Links

- Site no ar: https://pauldavilafnc.github.io/leitura/
- Código: https://github.com/pauldavilafnc/leitura
- Código em ZIP: https://github.com/pauldavilafnc/leitura/archive/refs/heads/main.zip
- Testes e publicações: https://github.com/pauldavilafnc/leitura/actions
- Imagem das telas: https://github.com/pauldavilafnc/leitura/blob/main/docs/telas-ravenhall.jpg (os livros da imagem são exemplos de teste)

## O que é

Aplicativo pessoal de leitura em português, inspirado nas funções do Cabeceira e do ReadEra, com identidade visual própria. É um PWA: abre no navegador, pode ser instalado no Android e funciona sem internet. Tudo fica no aparelho; desde a 2.27 há uma conta opcional na nuvem.

- Dono do projeto: Paul. É editor e designer, não programador.
- Aparelho principal: Motorola Moto G06. Também deve funcionar em tablets Xiaomi.
- Nome: Ravenhall (com h, nunca "Ravenball"). Slogan: "Um refúgio para leitores."

## Como a equipe trabalha

- Paul decide o que entra e aprova o visual.
- Claude escreve o código, testa e envia ao repositório.
- ChatGPT acompanha, revisa, critica e propõe ideias, textos e prompts.

Para não haver conflito, só o Claude altera o repositório. As sugestões do ChatGPT funcionam melhor neste formato: tela ou arquivo, problema observado, mudança proposta e motivo.

## Situação das etapas

| Etapa | Situação |
| --- | --- |
| 1. Estrutura, identidade, temas, corvo, introdução, navegação, início e biblioteca | Pronta |
| 2. Cadastro, capas, status, progresso, favoritos, busca e filtros | Pronta |
| 3. Leitor digital | Pronta: EPUB, PDF, MOBI, AZW3 e TXT |
| 4. Notas, resumos, lembretes, metas semanais e estatísticas | Pronta |
| 5. Persistência e segurança | Pronta: banco local, backup JSON, pacote ZIP com os livros, senha, PWA e uso offline |
| Identidade Ravenhall (versão 2.0) | Pronta |
| Explorar: catálogo e leitura de ISBN pela câmera (versão 2.3) | Pronta; falta conferir com as bases reais no aparelho |
| 6. Refinamento nos aparelhos reais | Em andamento. Paul confirmou no aparelho que a virada de página está lisa |

## O que já funciona

- Versão 2.5: folha de papel que acompanha o dedo nos dois eixos (dobra na mediatriz entre a ponta e a mão, em `motor.ts`), página pelos botões de volume (só no aplicativo), hifenização, prévia da página ao segurar uma opção do leitor, metas com − e +, tela inicial organizada arrastando.
- Versão 2.4: seis widgets para a tela inicial do Android (três livros, um livro, continuar, meta, sequência, trecho), atalhos ao segurar o ícone, PIN de 4 ou 6 números, impressão digital, backup com senha, som de página, seis fundos sonoros, livro em 3D, fundo simples e fonte Manrope.
- Notificações automáticas (2.13): `servicos/avisos.ts` monta a agenda dos próximos dois meses (hora de ler pelo hábito, saudade, sequência, reta final, conquistas, semana, trecho, backup) supondo que ninguém leia; é refeita a cada mudança e entregue a `Lembretes.java`, que só confere a hora. Um aviso por dia, fora o trecho. Textos em `recados.ts`, leves e nunca de cobrança. Botões em Ajustes, Notificações. No site só funcionam com a aba em segundo plano.
- Livros novos (2.13): `servicos/estante.ts` e `Estante.java` olham a pasta escolhida, só leitura, ao abrir. O Android não permite escolher a raiz de Download. O que foi importado ou dispensado fica em `chaves/arquivosVistos`.
- Previsão (2.13): `prever` usa as últimas duas semanas do livro; `prazo` no livro guarda a data desejada.
- Backup automático (2.12): `servicos/copias.ts` confere a data 8 s depois de abrir e a cada volta, nunca com o leitor aberto. No APK, `Copias.java` grava na pasta escolhida (permissão guardada pelo Android) e mantém as três últimas que ele mesmo criou; limpar, excluir ou substituir os dados recomeça essa contagem, para as cópias boas não serem apagadas. No site só aparece um aviso com o botão Salvar. As cópias não têm senha. O agendamento não vai no backup.
- Botão flutuante da IA (2.11): `componentes/BotaoIA.tsx`, só com o assistente ligado. Arrasta, encosta no lado e lembra o lugar (localStorage). No leitor aparece apenas com o menu aberto. A conversa livre (`conversar` em `ia.ts`) sabe o livro da tela; a estante só é enviada quando a pessoa pede indicação. As conversas ficam na memória e somem ao fechar. Pode ser desligado em Ajustes, Assistente de IA.
- Ouvir o livro (2.10): botão Ouvir no menu do leitor, ou Mais, Ouvir em um trecho. `leitor/frases.ts` corta em frases com posição, `servicos/voz.ts` (`Narrador`) conduz e `Voz.java` fala pelo TextToSpeech do Android; no site usa `speechSynthesis`. A frase fica realçada (`l-voz`) e a página acompanha. Velocidade, voz e hora de parar. Pausa ao sair do aplicativo ou apagar a tela, porque não há serviço em segundo plano.
- Barra do trecho (2.10): cores, Copiar, Traduzir, Dicionário (até três palavras), Mais (Comentar, Ouvir, Buscar, Enviar) e Excluir quando já há destaque ali. O dicionário é o Wikcionário (`servicos/dicionario.ts`, grátis, CC BY-SA, só a palavra sai do aparelho). Com a IA ligada a tradução aparece no próprio livro; sem ela abre o Google Tradutor.
- Trecho do dia (2.10): um destaque ou frase da pessoa na tela inicial, o mesmo o dia todo (`servicos/trechos.ts`). Pode ser escondido em Ajustes, Tela inicial.
- Resumo em imagem (2.10): ao concluir um livro e na página dele. `servicos/cartao.ts` desenha 1080 por 1350 só com dados registrados; no APK o envio passa por `Imagens.java`. A retrospectiva do ano ficou para depois e pode reutilizar esse desenho.
- Abrir com o Ravenhall (2.9, só no APK): EPUB, PDF, TXT, MOBI e AZW tocados no gerenciador de arquivos. `Principal.receber` copia o arquivo para o cache, a página busca em `/recebido/n`, importa (ou reconhece pelo nome e tamanho) e abre no leitor. Ajustes, Aplicativo mostra quem é o padrão de hoje; o Android só deixa a pessoa trocar.
- Assistente de IA (2.8): opcional, desligado até a pessoa colar a própria chave do Google Gemini em Ajustes. Seleção no leitor, botão IA: explicar, resumir, perguntar, guardar em Notas. `servicos/ia.ts` fala direto com o Gemini, com Flash-Lite primeiro (o Flash novo vive sobrecarregado no plano grátis), 12 s de espera por modelo e troca automática; a chave fica em `chaves/ia`, fora do backup e do repositório. Nunca embutir uma chave no aplicativo. Para a Play Store será preciso rever: os termos do Gemini proíbem uso por menores de 18 e, no Espaço Econômico Europeu, Suíça e Reino Unido, o plano grátis.
- Versão 2.7.1: a folha que vira usa só camadas prontas (`will-change` em `leitor.css`); antes o texto era redesenhado a cada quadro. A página de baixo é aquecida ao encostar o dedo (`aquecer`), a duração segue o embalo do gesto e `repintar.ts` espera a virada acabar.
- Notas (2.7): texto simples com marcas (`textoNota.ts`), lido em `TextoNota.tsx` e escrito na área de texto. Links mostram nome e logo, consultados no próprio site e guardados em `chaves/links` (`elos.ts`); no aplicativo a leitura é feita pela ponte `buscar`. Tarefas, listas, negrito, fixar, compartilhar e copiar.
- Quadrados coloridos no Moto G06 (2.7): surgem no redesenho parcial, ao tocar. `temas/repintar.ts` pede desenho completo quando a tela sossega; fundo e capas têm camada própria. Não aconteceu no Android virtual em `testes/blocos.mjs`; depende de confirmação no aparelho.
- Versão 2.7: logo com mais respiro, apresentação que passa sozinha, Ajustes sem a barra de baixo (só no celular), ano dos direitos pelo relógio do aparelho e nenhum desfoque de fundo no aplicativo, nem no vidro Forte (causa provável dos blocos coloridos no Moto G06).
- Versão 2.6: logo nova (`ferramentas/icones.py`), tutorial de abertura para quem chega agora e explicação do backup na primeira visita aos Ajustes (`Tutorial.tsx`, campos `novato` e `viuBackup`), Ajustes em grupos, Nossos outros apps, Sobre, cenário escuro sem lua e cenário claro com fileiras de livros.
- Introdução de cerca de 2,5 segundos ao abrir: só a cabeça do corvo se mexe e pisca, letras paradas (animar as letras travava no aplicativo). Um toque pula. Não toca ao trocar de tela nem ao recarregar.
- Boas-vindas em três telas e configuração inicial: nome, tema, senha opcional e restauração de backup. A cor fica só em Ajustes.
- Ajustes em três grupos: Do seu jeito (Aparência, Leitura, Tela inicial), Seus dados (Backup, Segurança) e Ravenhall (Aplicativo, Nossos outros apps, Sobre).
- Início: livros em andamento, meta diária, sequência de dias, resumo, últimos adicionados, favoritos e atividade recente.
- Explorar: vitrines e climas de seleção própria, busca por título, autor ou ISBN, leitura do código de barras pela câmera, página do livro com sinopse, ficha e edições em português, e entrada na biblioteca com o status escolhido. Só registra a leitura: não traz o texto do livro.
- Biblioteca em capas, lista ou estante, com busca sem acento, filtros por status, gênero e favorito, e seis ordenações.
- Cadastro completo de livros físicos e digitais. Arquivos EPUB, PDF, MOBI, AZW3 e TXT são importados com capa, título e autor, ou anexados a um livro já cadastrado.
- Capa em JPG ou PNG com ajuste, ou capa desenhada automaticamente a partir do título.
- Progresso por página, com histórico, desfazer, tempo de leitura, ritmo e previsão de término.
- Seis cores (roxo Ravenhall, azul, verde, vermelho, rosa e grafite), em quadrados sem nome, tema claro, escuro ou igual ao celular, três intensidades de vidro e opção de desligar animações e corvo.
- Backup JSON com capas. O arquivo é validado antes de qualquer mudança, e a restauração pode juntar ou substituir.
- PIN para entrar, com impressão digital opcional. A senha serve para trocar um PIN esquecido e para abrir backup protegido. O código recupera a senha. Depois de cinco erros há uma espera que cresce.
- Leitor com seis fontes, tamanho por botão ou pinça, espaçamentos, margens, alinhamento, seis cores de página, brilho, cinco efeitos de papel e quatro formas de virar a página (deslizar, folhear, sem efeito e rolagem contínua).
- No leitor: índice, busca sem acento, marcadores, destaques em quatro cores com comentário, retomada automática e preferências por livro.
- Notas em quatro tipos (nota, resumo, frase, opinião), com livro, página, data, etiquetas, favorita, busca e gravação automática. Os trechos destacados no leitor aparecem na mesma tela.
- Metas diária e semanal, lembretes por dia e horário, notificações e envio para a agenda do celular.
- Cronômetro de leitura para livros de papel.
- Estatísticas por período: páginas, tempo, média, metas, evolução, calendário e gêneros.
- Ordem e seções da tela inicial podem ser escolhidas em Ajustes.
- O leitor registra sozinho página e tempo. Pular pelo índice, pela busca ou pelo controle não conta como leitura.

## Aplicativo Android

- APK próprio em `android/` (Java, sem bibliotecas), com o aplicativo inteiro dentro dele. A tela é desenhada pelo componente WebView do Android; não abre Chrome nem depende do site.
- Partes nativas: lembretes pelo despertador (tocam com o aplicativo fechado), escolha e gravação de arquivos, tela cheia, tela acesa, rotação, vibração, notificações e atualização.
- Atualiza junto com o site: `.github/workflows/site.yml` monta, assina e publica no site (`ravenhall.apk`, `apk.json`) e em Releases.
- Os dados do APK são separados dos do navegador. A passagem é por backup.
- Moto G06 (GPU Mali-G52): o APK mostrou blocos de pixels errados que o site não mostra. Reproduzido no Android virtual: sombra desfocada e moldura em SVG faziam pedaços da tela se perderem. A animação de entrada da página e o surgimento da capa causavam o mesmo. No aplicativo, `src/temas/leve.ts` troca as sombras e a moldura por versões nítidas, essas duas animações ficam desligadas e o nível Médio do vidro não desfoca. Não usar sombra desfocada, máscara ou SVG como fundo no aplicativo sem rodar `testes/apk.mjs`.
- `src/servicos/nativo.ts` é a única porta entre a interface e o Android.

## Decisões que devem ser mantidas

1. Nenhum botão sem função. Seções não prontas ficam fora do menu, controladas por `RECURSOS` em `src/config.ts`.
2. Nenhum dado inventado. Metas, sequência e ritmo saem dos registros reais de leitura.
3. Desempenho primeiro. O fundo é desenhado uma vez e vira imagem parada. O desfoque real só aparece na barra inferior, ou nos cartões se a pessoa escolher vidro intenso.
4. O corvo é a arte enviada pelo Paul e não deve ser redesenhado. Ele foi separado em camadas (corpo, cabeça, pupilas, pálpebras) que se movem com transformações leves. Aparece só na introdução, boas-vindas, início, biblioteca vazia, comemorações e senha.
   Minimalismo: ações frequentes em ícone, texto só quando o ícone não basta, informação secundária em gavetas fechadas ("Detalhes", "Histórico"). Paul pediu menos informação sem mudar o estilo.
5. O tinteiro que enche representa a meta diária e é o símbolo visual do aplicativo.
6. Paleta base: #1E1C2F, #3E0866, #2D1E36 e #501A5E, com lavanda e prata. Desde a 2.4 as cores são mais vivas (roxo #7C3AED e #4C1D95) e a fonte é Manrope em toda a interface, a pedido do Paul. As duas vão junto com o aplicativo.
7. As cores são calculadas para manter contraste de leitura WCAG AA.
8. No EPUB e no TXT, 1500 letras valem uma página. Assim o total não muda quando a letra aumenta.
9. O conteúdo dos livros é recriado a partir de uma lista de elementos permitidos. Scripts e endereços externos nunca entram.
10. O botão Voltar do Android fecha painéis antes de sair da tela.
11. O valor `idInterno` em `src/config.ts` não pode mudar, senão os livros salvos deixam de aparecer.

## Limitações conhecidas

- O Explorar depende da Open Library e da BrasilAPI, que são gratuitas e incompletas: há livros brasileiros sem capa ou sinopse. Os testes usam respostas simuladas. Só a busca precisa de internet; livro adicionado funciona sem ela.
- A Open Library não é para uso comercial intenso. Antes de publicar na Play Store, trocar a fonte em `src/servicos/catalogo.ts`.
- Ainda não há resultado de teste no Moto G06 nem no tablet Xiaomi. Os testes usam o Chrome com tela de 360 por 740 e tamanhos de 320 a 1280 pixels.
- Com o aplicativo fechado, um site não consegue garantir a notificação na hora certa. Por isso existe a opção de pôr o lembrete na agenda do celular.
- MOBI e AZW3 são convertidos para EPUB no próprio aparelho. KFX e MOBI com compactação HUFF/CDIC não abrem.
- Livros com DRM e PDFs com senha não abrem, e o aplicativo explica o motivo.
- PDF não tem troca de fonte nem de margens, só cor de página e ampliação.
- A trava de rotação depende do navegador: costuma exigir tela cheia ou aplicativo instalado.
- O PIN bloqueia a tela, mas não criptografa os dados guardados no aparelho. O backup só é criptografado quando a pessoa liga "Proteger com senha", e os arquivos dos livros dentro do pacote ZIP não são.
- Os widgets mostram título, capa e progresso na tela inicial mesmo com o PIN ligado. Existem só no aplicativo Android.
- Cada aparelho tem seus próprios dados. A troca entre aparelhos é feita por backup.
- Limpar os dados do navegador apaga a biblioteca, por isso o backup é importante.

## Técnica

React 19, TypeScript, CSS próprio, esbuild e PDF.js. A leitura de EPUB e de ZIP é código próprio. O esbuild entrou no lugar do Vite, que era só uma sugestão do pedido original. Os dados ficam no IndexedDB, com migrações, e a senha usa PBKDF2-SHA256 com sal.

| Arquivo ou pasta | Conteúdo |
| --- | --- |
| `src/config.ts` | nome, versão e seções prontas |
| `src/tipos/modelos.ts` | formato dos dados |
| `src/db/banco.ts` | banco local e migrações |
| `src/estado/loja.ts` | estado e todas as gravações |
| `src/servicos/` | backup, senha, imagens, cálculos e instalação |
| `src/temas/` | cores, contraste, fundo e corvo |
| `src/leitor/` | motor de leitura, busca, importação e formatos |
| `src/componentes/`, `src/paginas/`, `src/estilos/` | interface |
| `testes/` | 20 testes de cálculo, 31 de uso geral, 34 do leitor e 19 de notas, metas e estatísticas |

Cada envio à branch `main` roda os testes e só publica se todos passarem.

## Próximo passo

Usar no Moto G06 e no tablet Xiaomi e corrigir o que aparecer.

## Decisões pendentes

- Base de livros a usar quando o aplicativo for para a Play Store.
- Link de referência do ReadEra. O link enviado antes abre outro aplicativo, o eBoox.

## Onde o ChatGPT pode ajudar agora

1. Avaliar o visual pelas telas e pelo site: hierarquia, legibilidade e acabamento.
2. Avaliar os controles do leitor e as telas de notas, metas e estatísticas no celular e apontar o que sobra ou falta.
3. Revisar os textos da interface em português.
4. Apontar riscos no código, citando o arquivo.

## 2.13.1: auditoria de 28/12/2026
Tudo foi relido (dados, backup, leitor, telas, Android) e varrido com 600 livros em três larguras. Corrigido, com teste em `testes/auditoria.mjs`:
- A abertura não falha mais quando a nota pendente não pode ser gravada (armazenamento cheio).
- Juntar backup: devolve arquivos que faltam e nunca solta um arquivo que já está no aparelho. Aplicativo vazio recebe também perfil e ajustes; quem só tem notas pode escolher.
- `servicos/saida.ts`: escolher arquivo ou pasta não conta como sair (até 2 min), então o PIN não tranca no meio.
- `virarDia()` refaz o que depende de "hoje" quando o dia muda com o aplicativo aberto.
- Limpar biblioteca, substituir e apagar tudo limpam os livros já vistos, o cronômetro, a pasta vigiada e a posição do botão da IA.
- Android: se o motor da tela cair, os botões de volume, a voz, a tela acesa e a rotação voltam ao normal; filas fechadas ao sair; a busca de links também recusa endereços IPv6 locais.
- Acessibilidade: espaço aciona o botão em foco no leitor; campo de total de páginas tem nome; "1 página" no singular.

## 2.14: desafios de leitura e conquistas
- **Dados:** `chaves/desafios` (lista de `Desafio`) e `chaves/conquistas` (`{ 'livros-1': dia }`). Sem mudança na versão do banco. Vão no backup; juntar une por id e nunca tira conquista.
- **Regras:** `servicos/desafios.ts`, sem tela nem banco. Prazo (`fimDe`), velocidade (do livro, geral ou 40 páginas por hora), plano (`planejar`), saídas quando não cabe (`minutosQueCabem`, `ateOndeDa`), `andamento` e `conferir`. O troféu é ganho quando todos os itens são cumpridos no prazo; no mesmo dia dá para desfazer, depois é para sempre. Um desafio aberto por tipo.
- **Conferência:** `conferirConquistas()` na loja, chamada pelo App a cada mudança de livros, leituras, marcas e notas. A novidade só aparece fora do leitor.
- **Telas:** `/desafios` (troféus e conquistas), `/desafio/novo` (troféu, tempo, livros, plano; `t` tipo, `id` ajustar, `de` repetir, `p` etapa), `/desafio/ID`, seção `desafio` na tela inicial. Sugestões vêm de `dados/selecao.ts` e só entram na estante quando o desafio começa.
- **Troféus:** esculpidos por `ferramentas/trofeus.c` (metal, pedra e 12 quadros de luz). O metal sobe sobre a pedra conforme a leitura. Só animam posição e opacidade.
- **Avisos:** tipo `desafio`. Lembrete no horário escolhido com as páginas do dia, metade do prazo, reta final, último dia e fim do prazo. No dia em que ele toca, os avisos comuns de leitura não tocam.
- Testes em `testes/desafios.mjs` e `testes/unidade.mjs`.

## 2.15: troféus automáticos por semanas de leitura
O desafio que precisava ser montado (2.14) pedia informação demais. Agora ninguém inicia nada.
- **Regra (`servicos/jornada.ts`):** uma semana são 7 dias a partir de um dia com leitura; vale com 4 dias lidos. Troféus em 1, 4, 13, 26 e 52 semanas; depois da Coroa a contagem recomeça e somam ×2. Semana ruim não soma, nada zera.
- **Dados:** `chaves/jornada` = `{ semanas: [{ inicio, feita }], visto }`. Semana guardada não se perde nem se o livro for excluído; só a que passou a valer hoje pode ser desfeita. `visto` é quantas semanas já foram comemoradas. Vai no backup; juntar une sem sobrepor.
- **Urgência sem castigo:** dia em que a semana fecha, data prevista do próximo troféu (anda se uma semana falhar) e avisos `desafio`: um dia antes e no dia que decide. Quando já vale ou não dá mais, silêncio. No dia do recado de saudade, só o que decide fala.
- **Conquistas:** entraram `perfeita` e `constante`; saíram `colecao` e `folga`.
- **Plano de leitura:** o antigo desafio, em Metas (`/plano/novo`, `/plano/ID`), sem troféu. Os dados continuam em `chaves/desafios`, com o aviso próprio `plano`.
- A seção da tela inicial continua com o id `desafio` e a rota dos troféus com `/desafios`.

## 2.16: segurar a capa abre o livro
- `componentes/LivroAberto.tsx` (`CapaViva` na página do livro). Segurar 420 ms abre `?f=sinopse`: o livro sai de cima da capa, gira 393 graus com curva de Bézier (devagar, rápido, devagar), a capa e duas folhas abrem e sobra a página. Voltar faz o caminho inverso. Teclado: Enter e Esc. Sem animações, a página aparece direto.
- A curva é amostrada em 48 passos para o giro e a sombra de cada face andarem juntos. Só `transform` e `opacity`. O livro é montado no tamanho final e começa reduzido, para o texto ficar nítido.
- `servicos/sinopse.ts`: sinopse da ficha (40 letras ou mais); sem ela, o começo do livro (`recortar.ts` pula ficha técnica e sumário); sem arquivo, botão para procurar nas bases do Explorar, que guarda na ficha quando é em português.
- No espaço 3D, faces invisíveis ficam na frente e pegam o toque: só `.lv-pagina` recebe toque. Testes em `testes/sinopse.mjs`.
- 2.16.1: livro em 100% e ainda "Lendo" pergunta "Terminou o livro?" ao sair do leitor ou ao abrir a página dele (`usePerguntaFim` em `Progresso.tsx`). Quem responde "ainda não" não é perguntado de novo (localStorage `ainda-nao`), mas o botão "Terminei o livro" fica na página do livro.

## 2.17: gestos dos ícones
`servicos/animar.ts`: um ouvinte só, um gesto por toque, escolhido pelo nome do ícone (`data-i`; os da navegação começam com `n-`). Usa `translate`, `rotate` e `scale` para somar com os `transform` do estilo. Novo toque recomeça. Nada roda com `movimentoLigado()` falso (Ajustes > Aparência > Animações, ou o ajuste do aparelho). O PIN fica de fora de propósito.

## 2.17: vida nos elementos
`estilos/vida.css` e `TinteiroVivo`: bolhas, reflexo e faíscas no tinteiro (Início e Metas); no troféu pela metade a luz passa mais fraca e as faíscas saem de onde a pedra vira metal; os dias lidos chegam pulando; a estrela da IA cintila. Só `transform` e `opacity`. O tinteiro do leitor continua sem isso, para não distrair. Tudo some com Animações desligadas.

## 2.18: um toque, folhas que se curvam e sinopse em páginas (substitui o gesto da 2.16)
- Um toque na capa abre o livro (segurar também, porque no Android o dedo parado vira menu de contexto). Vale na biblioteca (`CapaDaEstante`) e no catálogo (`CapaViva` direto em `Catalogado.tsx`, com a capa da internet em `web`).
- `servicos/folha3d.ts`: a folha é um canvas. `arco()` dá o ângulo de cada uma das 40 tiras (a ponta sai antes da lombada; embaixo anda um pouco antes de cima), `desenharFolha()` pinta sombra na página de baixo, luz na folha e depois as tiras em perspectiva. `imprimir()` copia o texto da página para o canvas no mesmo lugar, para a troca não ser percebida. A perspectiva do canvas é a mesma do CSS (`--P`).
- O texto corre em colunas do tamanho da folha (`.lv-texto`), sem rolagem. "Continua" e "1 de 3" só aparecem com mais de uma folha, e a ponta levanta uma vez como dica. Vira com arrasto (acompanha o dedo), toque nas bordas, botões e setas do teclado.
- No fim da última folha, `Comecar`: ebook com arquivo abre o leitor; livro de papel vira "Lendo" com a data de hoje; no catálogo, entra na biblioteca como "Lendo" ou "Quero ler".
- Sem animações: páginas trocam direto. O som de página segue o ajuste do leitor.

## 2.19: Biblioteca refinada
`estilos/biblioteca.css`: filtros em pílulas com ícone (`Abas` com `className="pilulas"`), botões do topo em círculo com anel violeta, seletor de exibição em cápsula e placa com o nome sob cada capa (serifa Gelasio, até duas linhas). Mesmas colunas, ordem e funções. Só sombra, borda e gradiente, por causa do bug de pixels no Moto G06. No filtro, `concluido` aparece como "Lidos".
- Capas do catálogo: `servicos/capasWeb.ts` guarda as pequenas no Cache `capas-catalogo` (até 160) e lê tudo ao abrir o app, então aparecem na hora nas próximas vezes. `CapaWeb` mostra a pequena enquanto a grande não chega.
- Na animação da sinopse, `.lv-frente .capa-web` precisa de `inset: 0`; sem isso a capa do catálogo ficava com altura zero e o texto aparecia por baixo.

## 2.20: registro do dia, notas novas e ajustes
- **Registro do dia** (tomou o lugar do plano com prazo, que saiu da tela; os dados antigos em `chaves/desafios` continuam guardados e no backup): `jornada.registro = { desde, dias }`. O botão (`componentes/Registro.tsx`) só libera depois de ler no app ou anotar leitura de livro de papel. Só dia registrado conta para a semana; antes de `desde`, bastava ler. A leitura de ontem ainda pode ser registrada hoje. `FaixaRegistro` convida uma vez por dia, acima da barra, e comemora. Troféu `dia` (Gota de Tinta), esculpido pela mesma ferramenta (`./t 5`). Conquista `presenca`. Aviso às 21h para quem leu e não registrou.
- **Notas:** `EditorNota.tsx` é um `contentEditable` que lê e desenha o mesmo texto simples de `textoNota.ts`. Tamanho e cor da linha são caracteres invisíveis no começo dela (U+2061/2062 e U+FE00 a FE04); livro é `[[livro:id|título]]`. Nunca redesenhar durante a composição do teclado. Fotos no depósito `fotos` (banco versão 4), até 30 por nota; as sem dono saem na abertura seguinte. `data-papel` é o fundo da nota.
- **Biblioteca:** um botão de exibição ao lado da lupa; os três modos entram no lugar dos botões do topo (`troca` em `Cabeca`).
- Introdução opcional (`ajustes.intro`, espelhada em localStorage `sem-intro` porque ela roda antes do aplicativo). Cor Rosa saiu, e o fundo do tema Ravenhall trocou púrpura por índigo. "Voltar à página" do leitor some em 4 segundos.

## 2.21: segurar notas, tema na Aparência e o corvo
- **Tema** (Claro, Escuro, Celular) agora é um `Segmentos` em Aparência. O interruptor do canto das outras telas não mudou.
- **Notas:** `ListaNotas.tsx` cuida de segurar (380 ms), selecionar e arrastar. A seleção é a folha `selecao` na rota, então o Voltar a desfaz. `Nota.arquivada` tira da lista, dos trechos do dia e dos widgets, e aparece na aba Arquivo; a busca acha as arquivadas. `Nota.ordem` só existe depois do primeiro arraste (`servicos/ordemNotas.ts`): redistribui os lugares entre as notas visíveis e fixa o das outras. Mudar de lugar, fixar e arquivar não mexem em `atualizadoEm`.
- **Corvo:** `ferramentas/corvo-camadas.py` recorta da arte original a asa e o branco dos olhos; nada é redesenhado. Com `vivo` (só no Início), `servicos/corvoVivo.ts` sorteia atos curtos; parado entre eles, com a tela apagada ou fora da vista. À noite ele cochila mais; com a meta cumprida, pula mais.
- **Segredo:** `SalaDoCorvo.tsx`. A janela no fim dos Ajustes abre com três batidas e um silêncio. Um enigma por dia (`ajustes.enigmas` guarda os dias, vai no backup); a resposta certa conta algo tirado dos registros reais (`servicos/enigmas.ts`). Conquista `segredo`, que só aparece depois de ganha. O escuro é um elemento só, movido por `transform`.
- **Barra do celular (2.21.2):** o nome aparece só no item ativo, dentro do arco, fora do fluxo (`position: absolute`), para os vizinhos não se mexerem. Todos os inativos têm a mesma cor; o destaque do Explorar ficou só no menu lateral do PC.

## 2.22: jogo do corvo, vitral, cores góticas
- **Jogo (`src/jogo/`):** entrou no lugar dos enigmas, pela mesma janela dos Ajustes. `labirinto.ts` são as regras, sem tela (labirinto sorteado pelo número da noite, espelhado, sem beco); `desenho.ts` pinta em 240 x 368 pixels e o CSS amplia, então pesa pouco; `sons.ts` gera os bipes na hora. Bonecos e nomes são próprios. Recorde em `ajustes.corvoRecorde` (vai no backup); `ajustes.enigmas` da 2.21 fica guardado, sem uso. A conquista `segredo` agora é por pontos.
- **Vitral de Bronze:** troféu de um dia, no lugar da Gota de Tinta (tipo 5 em `ferramentas/trofeus.c`). O id continua `dia`; ninguém perde o que já ganhou.
- **Cores:** `roxo` e `grafite` ficaram; entraram `vinho`, `ouro`, `musgo` e `noite`. `COR_NOVA` leva quem usava azul, verde e vermelho. `papel` evita que o vinho clareado vire rosa.
- **Início:** taça no topo e botão "Prêmios e conquistas" no cartão da semana, os dois para `/desafios`.

## 2.23: música no leitor, índice, corvo que recita e telas com seta
- **Leitor:** "Música" (`PainelSom.tsx`: música, volume e som ao virar) fica na barra de baixo; "Ouvir" subiu para o lado da lupa. `Sumario.tsx` é o índice: cartão "Você está em", partes que abrem e fecham (abertas de cara até 16 itens) e ponto de lido, atual ou por ler.
- **Assistente:** `limparResposta` e `semItalico` (`ia.ts`) tiram itálico, crases e asteriscos soltos e mantêm o negrito. `limparNotasDaIA` corrige na abertura as notas "IA: " antigas. A nota guarda a página do trecho.
- **Corvo:** um toque e `CorvoFalante` mostra uma frase de `dados/frases.ts` (só autores em domínio público, com tradução nossa; conferir a obra antes de pôr outra). Zanga com 7 toques rápidos.
- **Jogo:** capa em pixels sem o mascote. A partida é uma entrada a mais no histórico (`corvo-jogo`), então X e Voltar perguntam antes de sair.
- **Navegação:** Metas (`/lembretes`) e Troféus (`/desafios`) escondem a barra (`sem-barra`) e usam a seta do `Topo`. O convite para registrar o dia só aparece no Início, na Biblioteca e no livro.
- **Explorar:** só a `.agulha` da bússola gira.
- **Estatísticas:** Semana, Mês e Ano são os do calendário atual, mais Tudo. `servicos/calor.ts`: cinco cores fixas, iguais em todos os temas; amarelo é a meta batida.
- **Perfil:** `dados/avatares.ts` são desenhos próprios, gravados como foto comum. Boas-vindas com quatro telas.

## 2.24: música da pessoa, barra do trecho móvel, ícones nas notas e modo estudo
- **Música:** nove opções. "Sombria" é nova (CC0). "Adicionar" (vira "Minhas") guarda até 30 áudios do celular ou um link (`minhasMusicas.ts`, `chaves/minhasMusicas`); não vai para o backup, pelo peso. `Fundo` toca as faixas em ordem e pula a que o aparelho não abre.
- **YouTube:** `VideoFundo.tsx` usa o tocador oficial, sempre à vista e com 200 px no mínimo, como as regras do YouTube pedem: não esconder nem tocar só o som. **Spotify:** só abre o aplicativo dele; o tocador embutido do Spotify dá trechos de 30 segundos para quem não entrou na conta.
- **Trecho escolhido:** some o menu do leitor (`menu && !sel`) e `BarraMovel` pode ser arrastada; o lugar fica em `localStorage/barra-trecho`.
- **Corvo:** só `.corvo-toque`, recortado na silhueta, recebe o toque. Um toque mostra a frase, o seguinte esconde, e tocar fora também.
- **Bússola:** disco cheio com a agulha em vão; gira inteiro, mas só se vê a agulha andar.
- **Ícones nas notas:** `dados/iconesNota.ts` (72, desenho próprio), guardados como `[[icone:nome]]`. Nunca renomear um que já saiu. Ao copiar ou enviar, viram emoji.
- **Modo estudo:** `useEstudo` em `EditarNota.tsx`. Liga ao deitar o celular ou pelo botão, que também deita a tela. A nota esconde a barra inferior.

## 2.25: lixeira
- Livros e notas apagados vão para `/ajustes/lixeira` e somem sozinhos depois de `DIAS_LIXEIRA` (30). A conta é feita ao abrir o aplicativo e na virada do dia (`vencerLixeira`).
- A lista fica em `chaves/lixeira`; o que sai com o livro (sessões, marcas, lugar da leitura, notas ligadas), em `chaves/lixo:<chave>`. **Arquivo, capa e fotos não se mexem** até o item vencer: nada de copiar arquivos grandes. Por isso quem limpa esses depósitos precisa poupar o que está na lixeira (`limparMenos`, `comLixeira`).
- `jogarFora`, `tirarDoLixo` e `apagarDoLixo` andam em fila (`naVez`). Os botões Desfazer usam `tirarDoLixo`. Restaurar nunca troca o que já existe.
- "Limpar biblioteca" também passa pela lixeira; "Excluir todos os dados" apaga a lixeira junto. A lixeira não vai no backup. Nota que a pessoa esvaziou, com mais de 15 letras, também é guardada.

### Auditoria da 2.25
- **Bateria:** `servicos/descanso.ts` para os enfeites depois de 30 s sem toque (`data-descanso`); `acesaLendo` solta a tela acesa após 10 min parada no leitor; o som da página suspende o áudio depois de tocar; widgets sem `updatePeriodMillis`, redesenhados ao ler e na virada do dia com alarme que não acorda o aparelho (`Lembretes.VIRAR`).
- **Ajustes do celular:** letra do sistema (`textZoom`, de 0,85 a 1,3, exposta em `--escala`), economia de bateria (`economia()`: só encurta de 30 s para 10 s o descanso dos enfeites; até a 2.25.0 desligava todas as animações e o dono reclamou, não repetir), vibração ao toque, tema e "remover animações". Peça de medida fixa divide a fonte por `--escala`; a letra do livro também, porque ela tem controle próprio.
- **Celular deitado:** menu só com as cinco abas em ícones (`max-height: 520px`); o do computador não muda.
- **Lixeira:** o vencimento precisa ser visto duas vezes, com uma hora de intervalo, para um relógio errado não apagar nada.
- Telas de editar e adicionar livro sem a barra inferior, com a seta.
- **Versão na tela** (2.25.1): só três números, com "é a mais nova" quando confere com o `apk.json`. O quarto número é a montagem do APK e fazia parecer que o site estava atrasado. Site com cópia antiga guardada mostra Atualizar (`siteVelho`, `atualizarSite`).

## 2.26: sino, taça e a aba de atalhos

- **Sino (`paginas/Lembretes.tsx`, rota `/lembretes`):** só lembretes e avisos automáticos. `/ajustes/avisos` leva para lá. O dono reclamou que o sino e a taça eram quase iguais: a semana e o registro do dia ficam **só** nos Troféus (e no cartão do Início). As metas moram no cartão do Início, que agora mostra também a semana, e em Ajustes > Leitura.
- **Vitral de Bronze:** virou uma janelinha ogival lisa, menor que todos (tipo 5 em `ferramentas/trofeus.c`). É o primeiro troféu e não pode parecer melhor que os outros. O id continua `dia`.
- **Aba de atalhos (`componentes/BotaoLateral.tsx`, `v226.css`):** grudada na beirada, solta ao arrastar, volta para o lado mais perto. Abre IA, nota rápida, continuar lendo e anotar leitura (`?f=atalhos`, então o Voltar fecha). No leitor, só com o menu aberto. Não aparece no sino, porque tampava as chaves. Liga e desliga em Aparência e em Assistente de IA (`ajustes.botaoIA`, nome antigo mantido por causa dos backups). Sem calculadora: o dono pediu para não ter.
- **Nota rápida (`FolhaRapida`):** nota comum, sem título, gravada sozinha; no leitor já leva livro e página. Vazia não fica.
- **Android:** `semGesto` tira o gesto de voltar só do retângulo da aba.
- **Símbolo da aba (2.26.1):** um livro aberto cujas páginas são as asas do corvo, com uma estrela nascendo delas (`LivroAsas`). O dono não quis os quatro iconezinhos nem o botão estreito: é um ícone só, em 58 × 62 px. Tudo que flutua sobre o leitor precisa declarar a própria `color`, porque `.leitor` usa a cor da página do livro.

## 2.27: conta na nuvem
- Opcional. Sem entrar, nada sai do aparelho e nada mudou. Servidor: Supabase grátis, receita em `servidor/supabase.sql` (pode rodar de novo). Aceita uma conta só; quem cria o login é o dono, no painel. Endereço e chave pública em `CONFIG.nuvem`; chave secreta nunca entra aqui.
- `src/servicos/nuvem.ts`: `chaves/nuvem` (sombra) guarda a impressão de cada item no último acerto. Diferente da sombra = mudou aqui e sobe. O que tem `versao` maior no servidor desce. Nenhuma tela precisa avisar; `transacao` avisa por `ouvirGravacoes`. Tipo novo de dado: acrescente em `colher` e em `receber` (loja).
- Por item, vale a mudança mais nova, mesmo que chegue depois. Sem internet, a hora da mudança fica anotada. Ajustes são um item por campo.
- Entrar em aparelho com dados junta, nunca apaga. Perfil e ajustes passam a ser os da conta. Sair deixa tudo no aparelho.
- Nunca sobem: PIN e senha local (`seguranca`), chave do Gemini (`ia`), ajustes só daqui (`SO_AQUI`) e o "já avisou hoje" dos lembretes. A senha da conta não é guardada.
- Capas, fotos e livros vão para o balde `ravenhall`, com nome igual ao SHA-256. Capas e fotos descem sozinhas; livro desce ao abrir ou em "Baixar todos". Limites: 50 MB por arquivo, 1 GB no total (paramos em 950 MB).
- Lixeira é a mesma nos aparelhos; o arquivo só sai da conta um dia depois de ficar sem dono.
- Ordem de envio: lixeira, depois o resto, apagados por último, e só então os arquivos. Mudar essa ordem deixa o outro aparelho ver livro sem dono.
- `.github/workflows/cutucao.yml` chama `cutucar()` todo dia para o projeto não hibernar.
- Teste: `testes/nuvem.mjs`, com servidor de mentira (`nuvem-falsa.mjs`) de mesmas regras. Ele monta o site apontado para o servidor de mentira e refaz no fim.

## 2.28: Momento de foco
- Respiração de 1, 3 ou 5 minutos antes de ler. Rotas `#/foco` (escolher) e `#/foco/agora` (respirar); `?livro=ID` diz qual livro abrir depois. Entradas: cartão no Início (seção `foco`, pode ser escondida), atalhos da aba lateral e "Respirar antes de ler" na página do livro. Nunca abre sozinho.
- `tipos/foco.ts` tem as escolhas e a conta do tempo. Tela, voz, sino e vibração saem de `instante(t)`, então não descompassam. `componentes/Respiro.tsx` tem as figuras: a rosácea (círculo) e a pena (gráfico). Elas só recebem `transform` e `opacity`.
- Ritmos sem prender o ar, soltando mais longo do que puxando. Não colocar retenção, nota por desempenho, sequência nem promessa de resultado. O texto de "Por que respirar antes?" cita só estudos conferidos.
- Som em `servicos/somFoco.ts`: guia (voz ou sino), música e ambiente com volumes separados. A voz fala no começo, lembra de voltar a atenção a cada cinco respirações e termina a sessão.
- Vozes: `public/sons/voz/f` e `/m`, criadas por `ferramentas/vozes/`: o Qwen3-TTS humaniza a partir de uma voz brasileira do Kokoro (os dois Apache 2.0). Descrever a voz direto no Qwen deu sotaque de Portugal; não repetir. Para trocar, gere os 12 arquivos com os mesmos nomes.
- As escolhas ficam em `ajustes.foco`: entram no backup e na conta. Teste: `testes/foco.mjs`.

## 2.29: Momento de foco, segunda versão
- Dois tipos de respiração: contínua (padrão) e com pausas (`suave` 4-2-6-2 e `quadrado` 4-4-4-4), em `RITMOS`. A pausa nunca vem ligada de fábrica; `Por que respirar antes?` diz quem deve evitar.
- `arEm` é reta com dobras arredondadas: flor, ponto, contagem e barra saem dela. A figura `pena` virou a linha com ponto de luz; o nome guardado continua `pena`.
- Um toque na tela esconde ou mostra os botões, e fica como a pessoa deixou. `RodaSons` gira com o dedo e dá a volta.
- `toque`: som da virada, sintetizado na hora em `somFoco.ts` (`virada`, uma nota por fase, e `magia` no fim). Sem corvo na sessão.
- Voz com poucas palavras: `relaxe`, `foque`, `inspire`, `expire`, `segure1`, `segure`, `bem`. `FALAS` lista as que já têm arquivo nas duas pastas; ao pôr uma nova, acrescente ali.
- `AntesDoLivro` aparece uma vez, ao abrir o primeiro livro (`ajustes.viuFoco`, mais `foco-visto` no aparelho). Slide novo nas boas-vindas.

## 2.30: Momento de foco só com sons
- As vozes saíram. `FALAS` está vazia, então `TEM_VOZ` é falso e nenhuma opção de voz aparece. Para ligar: arquivos em `public/sons/voz/f` e `/m`, nomes de `Fala`, final `.webm`, e listar em `FALAS` os que existem nas duas pastas.
- Som da respiração (`sopro`): `SomFoco.respirar` leva ruído ou notas até o nível do fim de cada fase, com rampa do tamanho dela. Junto com `toque`, usa `volToque` e passa por um eco gerado na hora.
- Ritmos em `RITMOS`, mais `meu` (tempos livres em `foco.meu`). O suspiro tem a fase `mais`, a segunda puxada. `ciclos` maior que zero vale no lugar dos minutos.
- A linha é um canvas: traço chapado, sem sombra, máscara nem brilho. Paul achou a versão anterior com cara de "png falso"; não voltar a halos e degradês com borda na linha.

## 2.31: as vozes voltam, agora do ElevenLabs
- Três vozes (`f`, `f2`, `m`), 15 falas cada, em `public/sons/voz`. Cortadas e igualadas por `ferramentas/vozes.py`; os originais ficam com Paul. Substitui o que as seções 2.28 a 2.30 dizem sobre voz.
- O roteiro é `falasDe` em `tipos/foco.ts`. Frases maiores aparecem uma vez só e só onde cabem no tempo de soltar o ar. A unidade confere que nada se atropela.
- As falas são marcadas no relógio do AudioContext, então param junto com a pausa.
- Licença: geradas no plano grátis do ElevenLabs, sem uso comercial e com crédito obrigatório no título (por isso "Voz · elevenlabs.io"). Antes de ganhar dinheiro com o aplicativo, gerar de novo em plano pago.
