# Nanquim (nome provisório)

Aplicativo de leitura pessoal em React e TypeScript. Tudo fica no aparelho, em IndexedDB.

## Publicar

Cada envio para a branch `main` roda os testes e, se todos passarem, publica o site no GitHub Pages sozinho (`.github/workflows/site.yml`). Isso exige o repositório público e, em Settings, Pages, a opção Source em "GitHub Actions".

## Desenvolver

- `npm install`
- `npm run dev` abre em http://localhost:5173
- `npm run build` gera `dist`
- `npm run tipos` confere o TypeScript
- `npx playwright install chromium`, `npm run build` e `npm run teste` rodam os testes

## Trocar o nome

Só em `src/config.ts` (nome, slogan e nome do corvo). Não mude `idInterno` depois de ter livros salvos.

## Onde fica cada coisa

| Pasta | Conteúdo |
| --- | --- |
| `src/config.ts` | nome, versão e quais seções já estão prontas |
| `src/db` | banco local e migrações |
| `src/estado` | dados em memória e todas as gravações |
| `src/servicos` | backup, senha, imagens, cálculos, instalação |
| `src/temas` | nove cores, contraste e fundo |
| `src/nav` | rotas e seções |
| `src/leitor` | motor de leitura (`motor.ts`), busca, importação e um arquivo por formato em `formatos/` |
| `src/componentes`, `src/paginas`, `src/estilos` | interface |
| `ferramentas/corvo` | modelo 3D do corvo (`gcc -O3 -march=native -ffast-math -fopenmp corvo.c -o corvo -lm`, depois `python3 quadros.py`) |
| `testes` | testes de cálculo e de uso no navegador |

## Etapas

1. Estrutura e identidade: pronta
2. Gerenciamento de livros: pronta
3. Leitor digital: EPUB, PDF e TXT prontos; faltam MOBI e AZW3
4. Notas, lembretes, metas semanais e estatísticas
5. Persistência e segurança: pronta (banco local, backup JSON, pacote ZIP, senha, PWA e uso offline)
6. Refinamento nos aparelhos reais

Fontes Gelasio, DM Sans, Lora, Crimson Text, Bitter e Source Sans 3, licença SIL OFL. Leitura de PDF com PDF.js, licença Apache 2.0.
