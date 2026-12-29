---
ordem: 3
titulo: "biblioteca-vazio"
subtitulo: "Biblioteca 3D tátil e diegética em Godot 4.8 (OpenGL 3.3) com leitura local, Esponja de Menger, áudio PCM e 10 idiomas"
resumo: "Ambiente 3D/2D em primeira pessoa para organizar, ler e anotar acervos locais (.txt, .md, .csv, .json, imagens, Notion .zip e PDF/Office via sidecar Python) sem alterar os originais, com renderização procedural OpenGL 3.3 (Intel HD 4000), síntese PCM em tempo real e 10 idiomas."
categoria: "principal"
tipo: "Desktop Windows 3D (Godot 4.8)"
estado: "pronto"
estadoRotulo: "Pronto · v1.0.0"
versao: "v1.0.0"
branchPadrao: "master"
publico: true
repoUrl: "https://github.com/MKDV13/biblioteca-vazio"
releaseTag: "v1.0.0"
releaseUrl: "https://github.com/MKDV13/biblioteca-vazio/releases/tag/v1.0.0"
releaseAssetUrl: "https://github.com/MKDV13/biblioteca-vazio/releases/download/v1.0.0/BibliotecaDoVazio-v1.0.0-win64.zip"
releaseAssetNome: "BibliotecaDoVazio-v1.0.0-win64.zip"
releaseAssetTamanho: "~37,5 MB"
releaseAssetSha256: "08e47d84e62da669c43e8574199bc54a285f3c9e466f9e25a6f31e151b8c3f5b"
downloadZipUrl: "https://github.com/MKDV13/biblioteca-vazio/archive/refs/tags/v1.0.0.zip"
downloadZipRotulo: "Baixar código (.zip)"
downloadExtraUrl: "https://github.com/MKDV13/biblioteca-vazio/releases/download/v1.0.0/SHA256SUMS.txt"
downloadExtraRotulo: "↓ SHA256SUMS.txt"
avisoDownload: "Aviso do Windows SmartScreen: BibliotecaDoVazio.exe (v1.0.0) não possui assinatura digital paga, então o Windows pode exibir alerta na primeira abertura. Confira o hash SHA-256 de BibliotecaDoVazio-v1.0.0-win64.zip no arquivo SHA256SUMS.txt da release."
licenca: "MIT"
tecnologias:
  - "Godot 4.8"
  - "GDScript"
  - "OpenGL 3.3"
  - "Shaders GLSL"
  - "Áudio PCM"
  - "Jolt Physics"
  - "Python"
  - "pypdfium2"
filtros:
  - "Python"
  - "Godot / GDScript"
capturaPrincipal:
  src: "../../assets/projetos/biblioteca-vazio-taygeta.png"
  alt: "Mesa iluminada pelo abajur com estantes circulares e galeria Taygeta ao fundo no biblioteca-vazio"
  legenda: "Galeria Taygeta (v1.0.0): mesa iluminada pelo abajur com estantes em planta circular e progressão arquitetônica ao redor, tudo gerado por código em OpenGL 3.3."
galeria:
  - src: "../../assets/projetos/biblioteca-vazio-vazio.png"
    alt: "Mesa iluminada pelo abajur com estantes emergindo no modo Vazio Puro"
    legenda: "Modo Vazio: mesa iluminada pelo abajur com estantes emergindo no vazio puro."
  - src: "../../assets/projetos/biblioteca-vazio-leitura.png"
    alt: "Livro apócrifo aberto sobre a mesa com texto editorial e diagrama procedural"
    legenda: "Leitura 3D na mesa: páginas procedurais com tipografia bitmap, ilustrações e post-its físicos."
  - src: "../../assets/projetos/biblioteca-vazio-relogio.png"
    alt: "Relógio de tambor em latão com pergaminho retrátil de estatísticas aberto"
    legenda: "Relógio de tambor em latão (DeskClockRig): hora real do sistema com pergaminho retrátil de estatísticas."
comparador:
  titulo: "Modo Vazio × Galeria Taygeta"
  legenda: "Arraste a divisória (ou use ← →, Home e End) para comparar o mesmo enquadramento no Modo Vazio e na Galeria Taygeta."
  posicaoInicial: 50
  antes:
    src: "../../assets/projetos/biblioteca-vazio-vazio.png"
    rotulo: "Modo Vazio"
    alt: "Mesa iluminada pelo abajur com estantes emergindo no modo Vazio Puro"
  depois:
    src: "../../assets/projetos/biblioteca-vazio-taygeta.png"
    rotulo: "Galeria Taygeta"
    alt: "Mesa iluminada pelo abajur com estantes circulares e galeria Taygeta ao fundo no biblioteca-vazio"
---

## O problema que resolve

Pastas comuns de computador acumulam arquivos de texto, cadernos escaneados, PDFs de livros, planilhas e notas exportadas do Notion sem oferecer um jeito focado de revisitar conexões entre eles. Ao mesmo tempo, muitos apps de "segundo cérebro" ou experiências 3D exigem placas de vídeo dedicadas ou modificam seus arquivos originais.

O **biblioteca-vazio** propõe um espaço silencioso e tátil: uma sala escura em primeira pessoa com uma mesa iluminada por um abajur quente, onde cada arquivo ou pasta vira um livro físico numa estante circular e suas anotações viram **post-its espaciais** presos à página exata. Suporta nativamente `.txt`, `.md`, `.csv`, `.json`, imagens (`.png`, `.jpg`, `.jpeg`, `.webp`) e pacotes `.zip` do Notion — além de extração opcional de `.pdf`, `.docx`, `.xlsx`, `.xlsm` e `.pptx` via sidecar Python local —, mantendo os arquivos de origem intactos.

## Como funciona por dentro

Os dados são separados em **três camadas desacopladas** (`core/` estende apenas `RefCounted` e não referencia `Node`, `SceneTree` nem UI):

<div class="diagram-box">
  <svg viewBox="0 0 720 124" role="img" aria-label="Arquitetura em três camadas do biblioteca-vazio: sources com arquivos locais, anchors com post-its e tags em schema 1.0.0, e estantes 3D projetadas em planta circular via MultiMeshInstance3D">
  <g font-family="var(--font-mono)" text-anchor="middle">
  <rect x="10" y="18" width="206" height="76" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.2" />
  <text x="113" y="42" font-size="11" font-weight="700" fill="var(--ink)">Camada 1 · sources</text>
  <text x="113" y="59" font-size="9" fill="var(--ink-muted)">.txt/.md/.csv/.json · imgs</text>
  <text x="113" y="74" font-size="9" fill="var(--ink-soft)">Notion .zip · PDF/Office</text>
  <line x1="216" y1="56" x2="254" y2="56" stroke="var(--ink)" stroke-width="1.3" />
  <polygon points="254,56 247,52 247,60" fill="var(--ink)" />
  <rect x="256" y="18" width="206" height="76" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.3" />
  <text x="359" y="42" font-size="11" font-weight="700" fill="var(--accent)">Camada 2 · anchors</text>
  <text x="359" y="59" font-size="9" fill="var(--ink-muted)">post-its · #tags · meta</text>
  <text x="359" y="74" font-size="9" fill="var(--ink-soft)">schema 1.0.0 (atômico)</text>
  <line x1="462" y1="56" x2="500" y2="56" stroke="var(--ink)" stroke-width="1.3" />
  <polygon points="500,56 493,52 493,60" fill="var(--ink)" />
  <rect x="502" y="18" width="208" height="76" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="1.3" />
  <text x="606" y="42" font-size="11" font-weight="700" fill="var(--ok)">Camada 3 · estantes 3D</text>
  <text x="606" y="59" font-size="9" fill="var(--ink-muted)">MultiMesh · planta circular</text>
  <text x="606" y="74" font-size="9" fill="var(--ink-soft)">Taygeta · zero duplicação</text>
  <text x="360" y="112" font-size="9" fill="var(--ink-soft)">Sidecar Python opcional (pypdfium2 + Office) · zero assets externos · 414/414 testes</text>
  </g>
  </svg>
  <p class="diagram-caption">Os livros nas estantes são projeções dinâmicas puras sobre sources e anchors, preservando os originais.</p>
</div>

- **100% procedural e áudio PCM em tempo real:** ~1 MB em código e recursos, sem fontes TTF externas (tipografia 3D bitmap em `ProceduralPageComposer` / `BitmapTypography`) nem bancos `.wav`/`.ogg`. Toda a sonorização é sintetizada em tempo real por `VoidAudioPlayer` (`MIX_RATE = 22050`) com filtragem TPT SVF, passa-baixa anti-fadiga de 2 polos, ganho de compensação `+6.0 dB` (`MASTER_GAIN_BOOST_DB`) e `AudioEffectLimiter` no barramento master — incluindo 3 humores atmosféricos (*Vigília Âmbar*, *Chuva Fria* e *Silêncio Puro*), foley de páginas, passos 3D, diapasão de latão e tique-taque espacial do relógio.
- **Engenharia OpenGL 3.3 / Intel HD Graphics 4000:** renderizador obrigatório `gl_compatibility` (sem Vulkan, `Forward+`, `Mobile`, `SDFGI`, `SSAO`, `SSIL`, `SSR` ou névoa volumétrica). Usa exatamente `1` `OmniLight3D` dinâmica (com inércia térmica do filamento no abajur), `MultiMeshInstance3D` para livros, lombadas, abas e arquitetura, e sombras analíticas em `shaders/shadows/` (disco de Vogel com 8 amostras, Contact AO barata e até `MAX_SMALL_DESK_CASTERS = 20` objetos pequenos sobre o tampo).
- **Leitura 3D, Leitor 2D e relógio diegético:** na mesa há livros encadernados e fichas em modo folha solta 3D (frente/verso com troca animada), atril articulado, chave física Texto/Imagem, blocos de post-it arrastáveis, pilha de recentes e um **relógio de tambor em latão** (`DeskClockRig`) que acompanha a hora real do sistema e desenrola um pergaminho retrátil com estatísticas (`LibraryStatsStore`). O **Leitor 2D** (`BookReaderPanel`) oferece 3 temas (*Papel Marfim*, *Sépia Noturno* e *Alto Contraste*), modo foco, foley de virada de página e exportação de post-its em `.md`. A progressão arquitetônica vai de *Vazio Puro* até a *Biblioteca de Taygeta* (2, 5 e 10 andares).
- **Esponja de Menger, apócrifos e 10 idiomas:** modo exploratório procedural (`MengerSpongeRig`) com pulso acústico, 5 tipos de anomalia e 8 relíquias (5 fichas soltas, diapasão de latão, lupa âmbar e códice do sub-acervo). Há também 16 volumes apócrifos (8 embutidos + 8 em `data/apocrypha_dreams.json`) com ilustrações procedurais, 3 níveis de intensidade psicológica e 8 filtros individuais de fobias/gatilhos. Troca de idioma ao vivo entre **10 idiomas**: `pt_br`, `en`, `es`, `de`, `fr`, `it`, `pl`, `ru`, `tr` e `uk`.
- **Persistência atômica e sidecar Python opcional:** `CatalogRepository.write_text_file_atomic()` grava em `.tmp`, executa `flush()`, rotaciona backup `.bak` e promove o arquivo final em `user://library.json`, com recuperação automática contra JSON vazio ou corrompido. Para documentos `.pdf`, `.docx`, `.xlsx`, `.xlsm` e `.pptx`, `core/adapters/sidecar_runner.gd` aciona o daemon local `sidecar/extract_doc.py` sob demanda (carregando apenas a página atual e ±1 vizinha).

## Validação e decisões técnicas (v1.0.0)

- **Suíte automatizada:** **414/414 testes** *headless* em GDScript (`res://tests/test_runner.gd`) mais testes do sidecar em `pytest sidecar\tests`, acompanhados de smoke test em OpenGL 3.3 verificando `[BOOT_OK]` e ausência de erros críticos.
- **Acervo inicial somente leitura:** o primeiro boot abre `res://data/sample_library.json` (com fontes reais em `data/sample_sources/`), enquanto alterações do usuário são salvas em `user://library.json`.
- **Segurança em release e atualizações:** o painel de depuração (`F9`) fica bloqueado em builds de release (habilitado apenas em debug, no editor ou com `-- --admin-panel`). O serviço `UpdateChecker` consulta a API de releases do GitHub.

## Como instalar e rodar

### 1. Windows x64 (pacote portátil v1.0.0)

1. Baixe `BibliotecaDoVazio-v1.0.0-win64.zip` (`~37,5 MB`) e `SHA256SUMS.txt` na release **`v1.0.0`** (botões no topo desta página).
2. *(Recomendado)* Confira a integridade do `.zip` no Windows CMD antes de abrir:

   ```cmd
   certutil -hashfile BibliotecaDoVazio-v1.0.0-win64.zip SHA256
   type SHA256SUMS.txt
   ```

   Hash esperado: `08e47d84e62da669c43e8574199bc54a285f3c9e466f9e25a6f31e151b8c3f5b`.
3. Extraia o `.zip` mantendo `BibliotecaDoVazio.exe` e `BibliotecaDoVazio.pck` na mesma pasta e execute `BibliotecaDoVazio.exe`. Se aparecer o aviso do **Windows SmartScreen**, clique em **Mais informações → Executar assim mesmo**.
4. *(Opcional — PDF e Office)* Para importar `.pdf`, `.docx`, `.xlsx`, `.xlsm` e `.pptx`, mantenha a pasta `sidecar\` junto ao executável com Python 3 e instale `pypdfium2`, `python-docx`, `openpyxl` e `python-pptx`:

   ```cmd
   pip install -r sidecar\requirements.txt
   ```

### 2. Pelo código-fonte (Godot 4.8.stable)

```cmd
git clone https://github.com/MKDV13/biblioteca-vazio.git
cd biblioteca-vazio
set "GODOT_BIN=C:\caminho\para\Godot_v4.8-stable_win64_console.exe"
"%GODOT_BIN%" --headless --path . --import
"%GODOT_BIN%" --headless --path . --script res://tests/test_runner.gd
pytest sidecar\tests
```
