# Ravenhall

Um refúgio para leitores.

Aplicativo de leitura pessoal em React e TypeScript. Tudo fica no aparelho, em IndexedDB. Só o Explorar consulta a internet: envia o que foi buscado à Open Library e à BrasilAPI.

## Aplicativo Android

[**Baixar o APK**](https://github.com/pauldavilafnc/leitura/releases/latest/download/ravenhall.apk) (também em Ajustes, Aplicativo, no site).

O aplicativo tem todos os arquivos dentro dele e não usa o navegador. O código nativo fica em `android/` e é montado por `android/montar.sh`, só com as ferramentas do Android SDK. A cada publicação do site, um APK novo é montado, assinado e publicado; o aplicativo instalado avisa e se atualiza.

A assinatura vem do segredo `CHAVE_APK` (Settings, Secrets and variables, Actions). Sem ele, o site é publicado sem APK. **Nunca troque nem perca essa chave**: com outra, o Android não aceita atualizar por cima.

`testes/apk.mjs` instala e usa o aplicativo em um Android 15 virtual; roda no ramo `android` ou pelo botão em Actions.

## Publicar

Cada envio para a branch `main` roda os testes e, se todos passarem, publica o site no GitHub Pages sozinho (`.github/workflows/site.yml`). Isso exige o repositório público e, em Settings, Pages, a opção Source em "GitHub Actions".

## Desenvolver

- `npm install`
- `npm run dev` abre em http://localhost:5173
- `npm run build` gera `dist`
- `npm run tipos` confere o TypeScript
- `npx playwright install chromium`, `npm run build` e `npm run teste` rodam os testes

## Trocar o nome

Só em `src/config.ts` (nome e slogan). O letreiro é uma arte à parte, em `src/temas/letreiro.ts`. Não mude `idInterno` depois de ter livros salvos.

## Onde fica cada coisa

| Pasta | Conteúdo |
| --- | --- |
| `src/config.ts` | nome, versão e quais seções já estão prontas |
| `src/db` | banco local e migrações |
| `src/estado` | dados em memória e todas as gravações |
| `src/servicos` | backup, senha, imagens, cálculos, instalação |
| `src/servicos/catalogo.ts` | de onde vêm os livros do Explorar (trocar aqui antes de ir para a Play Store) |
| `src/servicos/isbn.ts` | leitura do código de barras |
| `src/dados/selecao.ts` | livros das vitrines |
| `src/servicos/som.ts` | som de página e música de fundo |
| `src/servicos/widgets.ts`, `android/java/.../Widgets.java` | widgets da tela inicial |
| `src/temas` | seis cores, contraste, cenário de fundo e mascote |
| `src/intro.css`, `build.mjs` | introdução, que faz parte da própria página |
| `src/nav` | rotas e seções |
| `src/leitor` | motor de leitura (`motor.ts`), busca, importação e um arquivo por formato em `formatos/` |
| `src/componentes`, `src/paginas`, `src/estilos` | interface |
| `ferramentas/ravenhall.py` | gera letreiro, mascote em camadas e ícones a partir das artes originais |
| `testes/amostras` | MOBI e AZW3 gerados pelo Calibre a partir de `testes/gerar-amostras.mjs` |
| `testes` | testes de cálculo e de uso no navegador |

## Etapas

As etapas 1 a 5 estão prontas. A etapa 6, de refinamento, segue conforme o uso nos aparelhos reais.

Músicas e sons em domínio público (CC0): lista em `public/sons/CREDITOS.txt`.

Fontes Manrope, Gelasio, DM Sans, Lora, Crimson Text, Bitter e Source Sans 3, licença SIL OFL. Leitura de PDF com PDF.js, licença Apache 2.0.
