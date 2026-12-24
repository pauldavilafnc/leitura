# Contexto do projeto: aplicativo de leitura (Nanquim)

Este documento serve para outra IA ou pessoa entender o projeto e opinar sem precisar de explicação extra. Atualizado em 24/12/2026, versão 0.1.0.

## Links

- Site no ar: https://pauldavilafnc.github.io/leitura/
- Código: https://github.com/pauldavilafnc/leitura
- Código em ZIP: https://github.com/pauldavilafnc/leitura/archive/refs/heads/main.zip
- Testes e publicações: https://github.com/pauldavilafnc/leitura/actions
- Imagem das telas: https://github.com/pauldavilafnc/leitura/blob/main/docs/telas.jpg (os livros da imagem são exemplos de teste)

## O que é

Aplicativo pessoal de leitura em português, inspirado nas funções do Cabeceira e do ReadEra, com identidade visual própria. É um PWA: abre no navegador, pode ser instalado no Android e funciona sem internet. Não há servidor nem conta. Tudo fica no aparelho.

- Dono do projeto: Paul. É editor e designer, não programador.
- Aparelho principal: Motorola Moto G06. Também deve funcionar em tablets Xiaomi.
- "Nanquim" (aplicativo) e "Breu" (corvo) são nomes provisórios. Os dois mudam em um só lugar, `src/config.ts`.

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
| 3. Leitor digital | Não começou |
| 4. Notas, resumos, lembretes, metas semanais e estatísticas | Não começou (a meta diária já existe) |
| 5. Persistência e segurança | Prontos: banco local, backup JSON, senha, PWA e uso offline. Falta o pacote ZIP com os arquivos dos livros |
| 6. Refinamento nos aparelhos reais | Não começou |

## O que já funciona

- Introdução em cinco telas e configuração inicial: nome, tema, cor, senha opcional e restauração de backup.
- Início: livros em andamento, meta diária, sequência de dias, resumo, últimos adicionados, favoritos e atividade recente.
- Biblioteca em capas, lista ou estante, com busca sem acento, filtros por status, gênero e favorito, e seis ordenações.
- Cadastro completo de livros físicos e digitais. No formato digital, por enquanto, só os dados são cadastrados: não dá para importar o arquivo.
- Capa em JPG ou PNG com ajuste, ou capa desenhada automaticamente a partir do título.
- Progresso por página, com histórico, desfazer, tempo de leitura, ritmo e previsão de término.
- Nove cores, tema claro, escuro ou igual ao celular, três intensidades de vidro e opção de desligar animações e corvo.
- Backup JSON com capas. O arquivo é validado antes de qualquer mudança, e a restauração pode juntar ou substituir.
- Senha com código de recuperação.

## Decisões que devem ser mantidas

1. Nenhum botão sem função. Seções não prontas ficam fora do menu, controladas por `RECURSOS` em `src/config.ts`.
2. Nenhum dado inventado. Metas, sequência e ritmo saem dos registros reais de leitura.
3. Desempenho primeiro. O fundo é desenhado uma vez e vira imagem parada. O desfoque real só aparece na barra inferior, ou nos cartões se a pessoa escolher vidro intenso.
4. O corvo é um modelo 3D próprio, renderizado antes em quadros. No aparelho, só se troca a imagem visível.
5. O tinteiro que enche representa a meta diária e é o símbolo visual do aplicativo.
6. Fontes: Gelasio nos títulos e DM Sans na interface. As duas vão junto com o aplicativo.
7. As cores são calculadas para manter contraste de leitura WCAG AA.
8. O botão Voltar do Android fecha painéis antes de sair da tela.
9. O valor `idInterno` em `src/config.ts` não pode mudar, senão os livros salvos deixam de aparecer.

## Limitações conhecidas

- Ainda não há resultado de teste no Moto G06 nem no tablet Xiaomi. Os testes usam o Chrome com tela de 360 por 740 e tamanhos de 320 a 1280 pixels.
- A senha bloqueia a tela, mas não criptografa os dados. Ela não entra no backup.
- Cada aparelho tem seus próprios dados. A troca entre aparelhos é feita por backup.
- Limpar os dados do navegador apaga a biblioteca, por isso o backup é importante.

## Técnica

React 19, TypeScript, CSS próprio e esbuild. O esbuild entrou no lugar do Vite, que era só uma sugestão do pedido original. Os dados ficam no IndexedDB, com migrações, e a senha usa PBKDF2-SHA256 com sal.

| Arquivo ou pasta | Conteúdo |
| --- | --- |
| `src/config.ts` | nome, versão e seções prontas |
| `src/tipos/modelos.ts` | formato dos dados |
| `src/db/banco.ts` | banco local e migrações |
| `src/estado/loja.ts` | estado e todas as gravações |
| `src/servicos/` | backup, senha, imagens, cálculos e instalação |
| `src/temas/` | cores, contraste, fundo e corvo |
| `src/componentes/`, `src/paginas/`, `src/estilos/` | interface |
| `testes/` | 13 testes de cálculo e 26 de uso no navegador |

Cada envio à branch `main` roda os testes e só publica se todos passarem.

## Próximo passo: Etapa 3

Proposta ainda não aprovada por Paul: começar por EPUB, PDF e TXT, e deixar MOBI e AZW3 para depois.

O leitor precisa ter:

- tamanho e tipo de fonte, espaçamentos, margens, alinhamento, brilho e modos claro, escuro, sépia e papel;
- rolagem contínua, paginação simples, deslizamento e virada de página opcional;
- marcadores, destaques, comentários, busca, índice e retomada automática;
- posição ligada ao progresso da biblioteca e tempo de leitura registrado;
- efeitos de papel que possam ser desligados.

## Decisões pendentes

- Nome definitivo do aplicativo e do corvo.
- Ordem dos formatos na Etapa 3.
- Link de referência do ReadEra. O link enviado antes abre outro aplicativo, o eBoox.

## Onde o ChatGPT pode ajudar agora

1. Avaliar o visual pelas telas e pelo site: hierarquia, legibilidade e acabamento.
2. Sugerir nomes para o aplicativo e para o corvo, verificando se já existem aplicativos com o mesmo nome.
3. Propor a disposição dos controles do leitor no celular, sem poluir a tela.
4. Revisar os textos da interface em português.
5. Apontar riscos no código, citando o arquivo.
