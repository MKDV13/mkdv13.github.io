---
ordem: 4
titulo: "biblioteca-vazio"
subtitulo: "Biblioteca pessoal 3D procedural em Godot 4.8 (OpenGL 3.3) com leitura e post-its"
resumo: "Ambiente 3D/2D em primeira pessoa feito para organizar, ler e anotar arquivos pessoais (PDFs, documentos Office, scans, CSV e exports do Notion) sem alterar os originais, projetado para manter 60 FPS mesmo em placas integradas antigas como Intel HD Graphics 4000."
categoria: "principal"
tipo: "3D Procedural (Godot 4.8)"
estado: "em-andamento"
estadoRotulo: "Em andamento · Lote 24/26"
branchPadrao: "master"
publico: false
tecnologias:
  - "Godot 4.8"
  - "GDScript"
  - "OpenGL 3.3"
  - "Python"
  - "pypdfium2"
  - "SQLite FTS5"
  - "Jolt Physics"
filtros:
  - "Python"
  - "Godot / GDScript"
capturaPrincipal:
  src: "../../assets/projetos/biblioteca-vazio-cena.png"
  alt: "Cena 3D do biblioteca-vazio renderizada em Godot 4.8 (OpenGL 3.3), mostrando mesa de madeira iluminada por luminária quente, cinco pilhas coloridas de post-its, duas estantes escuras ao fundo com títulos e barra HUD inferior"
  legenda: "Captura real da cena no Godot 4.8 (gl_compatibility): malhas, texturas de madeira, partículas de poeira e rótulos das estantes gerados por código."
esquema: "biblioteca"
---

## O problema que resolve

Pastas comuns de computador acumulam cadernos escaneados, PDFs de livros, planilhas e notas exportadas do Notion sem oferecer um jeito confortável de revisitar conexões entre eles. Ao mesmo tempo, muitos apps de "segundo cérebro" ou experiências 3D exigem placas de vídeo dedicadas ou modificam seus arquivos originais.

O **biblioteca-vazio** propõe um espaço silencioso e focado: uma sala escura em primeira pessoa com uma mesa iluminada por uma luminária quente, onde cada arquivo ou pasta vira um livro físico numa estante dinâmica e suas anotações viram **post-its espaciais** presos à página exata — mantendo os arquivos de origem intactos.

## Como funciona por dentro

Os dados são separados em **três camadas desacopladas** (`core/` estende apenas `RefCounted` e não conhece cenas 3D nem interface):

<div class="diagram-box">
  <svg viewBox="0 0 720 124" role="img" aria-label="Arquitetura em três camadas do biblioteca-vazio: sources imutáveis de origem, anchors com post-its e tags apontando por source_id e locator, e estantes 3D projetadas dinamicamente com MultiMeshInstance3D">
  <g font-family="Consolas, monospace" text-anchor="middle">
  <rect x="10" y="18" width="206" height="76" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.2" />
  <text x="113" y="42" font-size="11" font-weight="700" fill="var(--ink)">Camada 1 · sources</text>
  <text x="113" y="59" font-size="9.2" fill="var(--ink-muted)">PDF · DOCX/XLSX/PPTX</text>
  <text x="113" y="74" font-size="9" fill="var(--ink-soft)">scans · CSV · ZIP Notion</text>
  <line x1="216" y1="56" x2="254" y2="56" stroke="var(--ink)" stroke-width="1.3" />
  <polygon points="254,56 247,52 247,60" fill="var(--ink)" />
  <rect x="256" y="18" width="206" height="76" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.3" />
  <text x="359" y="42" font-size="11" font-weight="700" fill="var(--accent)">Camada 2 · anchors</text>
  <text x="359" y="59" font-size="9.2" fill="var(--ink-muted)">post-its · #tags · meta</text>
  <text x="359" y="74" font-size="9" fill="var(--ink-soft)">source_id + locator exato</text>
  <line x1="462" y1="56" x2="500" y2="56" stroke="var(--ink)" stroke-width="1.3" />
  <polygon points="500,56 493,52 493,60" fill="var(--ink)" />
  <rect x="502" y="18" width="208" height="76" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="1.3" />
  <text x="606" y="42" font-size="11" font-weight="700" fill="var(--ok)">Camada 3 · estantes 3D</text>
  <text x="606" y="59" font-size="9.2" fill="var(--ink-muted)">MultiMesh · SpineLabelAtlas</text>
  <text x="606" y="74" font-size="9" fill="var(--ink-soft)">projeção pura sem duplicar</text>
  <text x="360" y="112" font-size="9" fill="var(--ink-soft)">Sidecar Python (TCP loopback · pypdfium2 + Office) · zero assets externos</text>
  </g>
  </svg>
  <p class="diagram-caption">Os livros nas estantes são projeções puras sobre sources e anchors, preservando os originais.</p>
</div>

- **100% procedural (zero assets externos):** as malhas chanfradas dos livros e estantes, as texturas de madeira/couro/linho, o atlas de títulos das lombadas (`SpineLabelAtlas`), a composição de páginas vivas sobre o livro aberto na mesa e até o áudio 3D polifônico (passos, madeira, folhear) são sintetizados por código.
- **Orçamento rígido de hardware (`gl_compatibility` / OpenGL 3.3):** proíbe Vulkan, `Forward+`, `SSAO`, `SDFGI`, névoa volumétrica e múltiplas luzes dinâmicas. Usa `MultiMeshInstance3D` para desenhar centenas de livros com pouquíssimos *draw calls*, `1` luz dinâmica quente na mesa e carregamento de mídia sob demanda (ao abrir um livro, carrega apenas a página atual e no máximo 1 vizinha antes/depois).
- **Sidecar Python para documentos pesados:** um daemon local em `sidecar/extract_doc.py` usa `pypdfium2`, `python-docx`, `openpyxl` e `python-pptx` para renderizar páginas de PDF e extrair texto de documentos Office sem travar a interface do Godot.

## Estado atual e próximos passos do projeto

O repositório está **privado no momento** e em desenvolvimento ativo (concluído até o **Lote 24** — etapas sequenciais internas de desenvolvimento —, com **32** suítes de testes *headless* em GDScript + `pytest`).

- Os módulos novos dos **Lotes 19 a 24** (`ReadingStateStore`, `UserSettings`, `CatalogSearch`, `LibraryManagerPanel`, `AsyncImportWorker`, `FolderSync`, `DeskRecentBooksStack` e `CameraMicroPhysics`) já existem e passam em testes unitários, mas ainda precisam ser plugados na cena principal `library_void_scene.gd` (**Lote 25**).
- O catálogo de exemplo (`data/sample_library.json`) aponta para arquivos de demonstração que ainda não foram gravados em disco, então abrir o livro de exemplo no leitor 2D hoje exibe aviso de arquivo ausente.
- O empacotamento portátil Windows (`.exe` + runtime Python embutido) está planejado para o **Lote 26**.

## Como rodar (quando for publicado)

Por estar privado no momento, **não há botão de download público** nesta página. Quando eu tornar o repositório público, o projeto exigirá o **Godot Engine `4.8`** (sem `.NET`) e um ambiente virtual Python em `sidecar/.venv`:

```bat
python -m venv sidecar\.venv
sidecar\.venv\Scripts\python.exe -m pip install -r sidecar\requirements.txt
godot --headless --path . --import
godot --headless --path . --script res://tests/test_runner.gd
```
