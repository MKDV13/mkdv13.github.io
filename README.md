# Matheus Kennedy — Central de Projetos (`mkdv13.github.io`)

Site estático feito em **Astro 5** para reunir meus projetos em um só lugar, explicar de forma clara o que cada um faz, por que existe e como funciona, e facilitar o download direto sem depender da leitura de cada README no GitHub.

- **Sem backend:** todo o site compila para HTML, CSS, JavaScript leve e imagens otimizadas em `dist/`.
- **Matemática offline:** equações em LaTeX são renderizadas no build com **KaTeX** e o CSS/fontes `.woff2` são carregados somente nas páginas que têm fórmulas (`hasMath: true`).
- **Imagens otimizadas + lightbox em alta resolução:** miniaturas da home e das galerias são geradas em **WebP** com `width`/`height` explícitos (`astro:assets`), enquanto clicar numa captura abre a versão em resolução nativa (**PNG/JPEG**) sob demanda em um `<dialog>` nativo.
- **Tema claro e escuro:** alternância persistida em `localStorage` (`mk-tema`), respeitando `prefers-color-scheme` no primeiro acesso.
- **Simuladores interativos:** os arquivos HTML únicos e offline de `inducao-faraday` e `simulador-gnomon` ficam em `public/demos/` e carregam sob clique dentro da página do projeto ou em tela cheia.

## Estrutura principal

```text
.
├── .github/workflows/deploy.yml   # Publicação automática no GitHub Pages (branch main)
├── public/
│   ├── demos/                     # Simuladores HTML offline + kit_gnomon_fablab.zip sanitizado
│   ├── vendor/katex/              # CSS e fontes .woff2 do KaTeX (font-display: swap)
│   ├── favicon.ico / favicon.svg  # Ícones do site
│   ├── og-home.png                # Imagem de prévia social da página inicial (1200×630)
│   └── robots.txt                 # Diretivas de indexação + URL do sitemap
├── src/
│   ├── assets/projetos/           # Capturas originais em PNG/JPEG (processadas pelo Astro)
│   ├── components/                # DownloadActions.astro (regras de download e privacidade)
│   ├── content/projetos/          # Um arquivo Markdown por projeto
│   ├── content.config.ts          # Schema Zod da coleção de projetos
│   ├── layouts/BaseLayout.astro   # Cabeçalho, rodapé, SEO/OG, tema e toast
│   ├── pages/
│   │   ├── index.astro            # Página inicial + filtros com ?tech= na URL
│   │   ├── projetos/[slug].astro  # Página individual com TOC sticky, lightbox e código
│   │   ├── 404.astro              # Página de erro no estilo do site
│   │   └── sitemap.xml.ts         # Geração estática do sitemap.xml
│   └── styles/global.css          # Sistema visual ("Caderno de Bancada & Folha Técnica")
├── astro.config.mjs               # Configuração Astro, remark-math/rehype-katex e Shiki
├── package.json
└── tsconfig.json
```

## Como rodar localmente

Requisito: **Node.js 22+** (com `npm`).

```bash
npm ci
npm run dev
```

O servidor local sobe normalmente em `http://localhost:4321/`.

Para gerar o build estático de produção e conferi-lo localmente:

```bash
npm run build
npm run preview
```

Se quiser desabilitar a telemetria do Astro no terminal:

- **Windows (PowerShell):** `$env:ASTRO_TELEMETRY_DISABLED='1'; npm run build`
- **Linux / macOS:** `ASTRO_TELEMETRY_DISABLED=1 npm run build`

## Como adicionar um novo projeto

1. **Salve as capturas** em `src/assets/projetos/` (ex.: `meu-projeto-tela.png`).
2. **Crie um arquivo Markdown** em `src/content/projetos/<slug>.md` (o nome do arquivo define a URL `/projetos/<slug>/`).
3. **Preencha o frontmatter** seguindo o schema de `src/content.config.ts`:

```markdown
---
ordem: 7
titulo: "meu-projeto"
subtitulo: "Resumo técnico em uma linha"
resumo: "Descrição curta para os cards, tabela inicial e prévia social."
categoria: "principal"          # "principal" ou "seminario"
tipo: "CLI / Desktop / Web"
estado: "pronto"                # "pronto" ou "em-andamento"
estadoRotulo: "Pronto · v1.0.0"
versao: "v1.0.0"                # opcional
branchPadrao: "main"
publico: true                   # se false, nenhum botão de download ou link de repo é exibido
hasMath: false                  # defina true se o Markdown tiver equações $...$ ou $$...$$
repoUrl: "https://github.com/MKDV13/meu-projeto"
releaseTag: "v1.0.0"            # opcional
releaseUrl: "https://github.com/MKDV13/meu-projeto/releases/tag/v1.0.0"
releaseAssetUrl: ""             # opcional: link direto de instalador (.exe, etc.)
releaseAssetNome: ""            # opcional
releaseAssetTamanho: ""         # opcional (ex.: "~12 MB")
downloadZipUrl: "https://github.com/MKDV13/meu-projeto/archive/refs/tags/v1.0.0.zip"
downloadZipRotulo: "Baixar v1.0.0 (.zip)"
avisoDownload: ""               # opcional (ex.: aviso de SmartScreen)
demoUrl: ""                     # opcional (ex.: "/demos/meu-projeto/index.html")
demoOnlineUrl: ""               # opcional (ex.: link externo no GitHub Pages)
licenca: ""                     # opcional (ex.: "MIT")
tecnologias:
  - "Python"
filtros:
  - "Python"
capturaPrincipal:
  src: "../../assets/projetos/meu-projeto-tela.png"
  alt: "Descrição objetiva do que aparece na captura"
  legenda: "Legenda exibida abaixo da figura e no lightbox."
galeria: []
esquema: "handwrite"            # enum atual em src/content.config.ts
---

## O problema que resolve

Explique o motivo real de ter criado o projeto.

## Como funciona por dentro

Detalhe arquitetura, fluxos, fórmulas (lembre de ativar `hasMath: true`) e decisões técnicas.
```

> **Observações úteis:**
> - **Equações em bloco (`$$`):** escreva sempre em **3 linhas** (`$$` / fórmula / `$$`), indentadas se estiverem dentro de listas (`2` espaços em `-`, `3` espaços em `1.`), para ativar `.katex-display` com rolagem horizontal no celular.
> - **Diagramas SVG inline:** mantenha **sem linhas em branco** e com indentação máxima de `2` espaços dentro de `<div class="diagram-box">...</div>` para que o parser Markdown não transforme trechos do SVG em bloco de código.
> - **Projeto privado → público:** quando um repositório privado ficar público, mude `publico: true`, preencha `repoUrl` e `downloadZipUrl` (ou os campos de `release*`) no `.md` correspondente e rode `npm run build` para conferir.
> - **Novo filtro de tecnologia:** adicione o rótulo em `filtros:` no `.md` e inclua o mesmo nome em `filterOrder` em `src/pages/index.astro`.

## Como publicar no GitHub Pages (`mkdv13.github.io`)

Este repositório é **autocontido** (não depende de nenhum arquivo fora desta pasta). Para publicar:

1. Crie no GitHub um repositório público chamado **`mkdv13.github.io`** na conta **`MKDV13`**.
2. Em **Settings → Pages → Build and deployment**, selecione **Source: GitHub Actions**.
3. Mova esta pasta para onde preferir (as pastas temporárias como `_tmp/`, `node_modules/`, `dist/` e `.astro/` já estão ignoradas no `.gitignore`).
4. Conecte o remoto e envie o branch `main`:

```bash
git remote add origin https://github.com/MKDV13/mkdv13.github.io.git
git push -u origin main
```

A partir daí, cada `push` no branch `main` dispara `.github/workflows/deploy.yml`, gera `dist/` com `npm ci` + `npm run build` e publica o site em `https://mkdv13.github.io/`.
