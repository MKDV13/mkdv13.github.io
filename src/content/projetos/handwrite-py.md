---
ordem: 1
titulo: "handwrite-py"
subtitulo: "Texto digitado, LaTeX, artbooks e quadrinhos em páginas manuscritas com a própria caligrafia"
resumo: "Aplicação desktop para Windows e CLI que transforma texto UTF-8 e fórmulas em LaTeX Nível 3 em páginas manuscritas com variações reais da própria letra, além de preencher PDFs, montar livretos/artbooks e letreirar quadrinhos com exportação PDF, PNG e CBZ."
categoria: "principal"
tipo: "Desktop Windows + CLI"
estado: "pronto"
estadoRotulo: "Pronto · v1.4.2"
versao: "v1.4.2"
branchPadrao: "main"
publico: true
hasMath: true
repoUrl: "https://github.com/MKDV13/handwrite-py"
releaseTag: "v1.4.2"
releaseUrl: "https://github.com/MKDV13/handwrite-py/releases/tag/v1.4.2"
releaseAssetUrl: "https://github.com/MKDV13/handwrite-py/releases/download/v1.4.2/HandwritePy.exe"
releaseAssetNome: "HandwritePy.exe"
releaseAssetTamanho: "~138 MB"
releaseAssetSha256: "160a37cff592fadc863d093d715bfe5728b104c7a97ab86692ba1843e46c6f71"
downloadZipUrl: "https://github.com/MKDV13/handwrite-py/archive/refs/tags/v1.4.2.zip"
downloadZipRotulo: "Baixar código (.zip)"
downloadExtraUrl: "https://github.com/MKDV13/handwrite-py/releases/download/v1.4.2/SHA256SUMS.txt"
downloadExtraRotulo: "↓ SHA256SUMS.txt"
avisoDownload: "Aviso do Windows SmartScreen: o HandwritePy.exe não tem assinatura digital paga (Authenticode), então o Windows pode exibir alerta na primeira abertura. Cada release publica o arquivo SHA256SUMS.txt para conferência."
licenca: "MIT"
tecnologias:
  - "Python"
  - "pywebview"
  - "OpenCV"
  - "Pillow"
  - "NumPy"
  - "ReportLab"
  - "PyMuPDF"
  - "LaTeX"
  - "HTML / CSS / JS"
filtros:
  - "Python"
  - "OpenCV"
  - "LaTeX"
capturaPrincipal:
  src: "../../assets/projetos/handwrite-pagina-renderizada.png"
  alt: "Página A4 manuscrita gerada pelo handwrite-py com o perfil Demo, mostrando pauta de 7 mm, texto em português, fração, integral dentro de caixa boxed, sistema de equações, raiz quadrada e destaque amarelo"
  legenda: "Saída real gerada pelo motor com o perfil sintético Demo (267 caracteres), pauta de 7 mm, LaTeX Nível 3, marcação [hl]/[u] e acabamento de folha escaneada."
galeria:
  - src: "../../assets/projetos/handwrite-interface.png"
    alt: "Interface desktop do handwrite-py aberta na aba Escrever, mostrando o editor de texto e botões de LaTeX à esquerda, controles de papel e microvariação no centro e área de prévia A4 à direita"
    legenda: "Interface principal em pywebview (HTML/CSS/JS local), com suporte a 5 idiomas (PT-BR, EN, ES, RU e FR) e temas claro, escuro ou do sistema."
  - src: "../../assets/projetos/handwrite-folha-guia.png"
    alt: "Folha-guia A4 gerada pelo handwrite-py com quatro quadrados pretos fiduciais nos cantos, barra binária OMR de 14 células no topo e grade de células com linha de base tracejada"
    legenda: "Folha-guia A4 gerada automaticamente por gerar_folha.py: preserve os 4 quadrados nos cantos e a barra OMR no topo ao escanear."
---

## O problema que resolve

Quando alguém tenta gerar texto manuscrito no computador com uma fonte comum, o resultado parece mecânico logo de cara: toda letra `a` sai exatamente igual, o ritmo da linha é rígido e equações matemáticas com frações, integrais ou matrizes não encaixam direito sobre a pauta.

Eu criei o **handwrite-py** para transformar texto em UTF-8 e fórmulas em **LaTeX** (linguagem usada para escrever matemática estruturada) em páginas A4 em PDF ou PNG com **múltiplas variações reais da minha própria caligrafia**. Ele também traz um modo para desenhar áreas sobre um PDF existente (**PDF Regions**) e preencher cada campo com texto manuscrito, o **Digital Pad** para capturar caracteres direto com mouse, toque ou caneta e, desde a série **`v1.4.0`–`v1.4.2`**, ferramentas de tamanho físico de página, imposição de livretos/artbooks e estúdio de quadrinhos.

## Como funciona por dentro

O fluxo completo tem quatro etapas encadeadas — todas também acessíveis via terminal pelos wrappers `gerar_folha.py`, `extrair_glifos.py` e `renderizar_texto.py`:

<div class="diagram-box">
  <svg viewBox="0 0 720 118" role="img" aria-label="Pipeline de quatro etapas do handwrite-py: folha-guia A4 com fiduciais e OMR, extração OpenCV com homografia e RGBA, parser LaTeX Nível 3 com microvariação e composição final em PDF ou PNG">
  <g font-family="var(--font-mono)" text-anchor="middle">
  <rect x="8" y="18" width="154" height="74" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.2" />
  <text x="85" y="42" font-size="11" font-weight="700" fill="var(--ink)">1. Folha-guia A4</text>
  <text x="85" y="59" font-size="9.5" fill="var(--ink-muted)">4 fiduciais nos cantos</text>
  <text x="85" y="74" font-size="9.5" fill="var(--accent)">barra OMR (14 bits)</text>
  <line x1="162" y1="55" x2="188" y2="55" stroke="var(--ink)" stroke-width="1.3" />
  <polygon points="188,55 181,51 181,59" fill="var(--ink)" />
  <rect x="190" y="18" width="154" height="74" fill="var(--surface)" stroke="var(--plot-blue)" stroke-width="1.3" />
  <text x="267" y="42" font-size="11" font-weight="700" fill="var(--plot-blue)">2. Extração OpenCV</text>
  <text x="267" y="59" font-size="9.5" fill="var(--ink-muted)">normalização + homografia</text>
  <text x="267" y="74" font-size="9.5" fill="var(--ink-soft)">glifos RGBA + baseline</text>
  <line x1="344" y1="55" x2="370" y2="55" stroke="var(--ink)" stroke-width="1.3" />
  <polygon points="370,55 363,51 363,59" fill="var(--ink)" />
  <rect x="372" y="18" width="154" height="74" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.3" />
  <text x="449" y="42" font-size="11" font-weight="700" fill="var(--accent)">3. LaTeX + Variação</text>
  <text x="449" y="59" font-size="9.5" fill="var(--ink-muted)">árvore 2D (Nível 3)</text>
  <text x="449" y="74" font-size="9.5" fill="var(--ink-soft)">jitter e ritmo humano</text>
  <line x1="526" y1="55" x2="552" y2="55" stroke="var(--ink)" stroke-width="1.3" />
  <polygon points="552,55 545,51 545,59" fill="var(--ink)" />
  <rect x="554" y="18" width="158" height="74" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.3" />
  <text x="633" y="42" font-size="11" font-weight="700" fill="var(--ink)">4. Composição / Export</text>
  <text x="633" y="59" font-size="9.5" fill="var(--ink-muted)">pauta, livreto, HQ</text>
  <text x="633" y="74" font-size="9.5" fill="var(--ink-soft)">PDF, PNG ou CBZ</text>
  <text x="360" y="109" font-size="9" fill="var(--ink-soft)">2480 × 3508 px canônicos · escrita atômica em metadados.json · projetos .hwpy</text>
  </g>
  </svg>
  <p class="diagram-caption">Pipeline interno de extração e renderização do handwrite-py.</p>
</div>

1. **Folha-guia A4 com fiduciais e barra OMR (`sheets.py`):** gera grades de `9 × 12` células (`210 × 297 mm`, `2480 × 3508 px` em 300 DPI) com linha de base tracejada para português, inglês, espanhol, russo, francês e matemática. Nos cantos há quatro quadrados pretos chamados **marcadores fiduciais** (âncoras usadas para localizar o papel na foto). No topo vai uma barra **OMR** (*Optical Mark Recognition* — leitura óptica de marcas, no estilo de cartão-resposta) com `14` células: `1` preta de calibração + `4` bits de tipo/idioma + `4` bits de página + `4` bits de verificação por `XOR 0xA` + `1` branca. Mesmo se você escanear as páginas fora de ordem, o extrator identifica cada folha sozinho.
2. **Normalização de iluminação e retificação (`extractor.py`):** fotos de celular quase sempre têm sombra de um lado. Para igualar o papel, o código estima o fundo claro local $B(x, y)$ (reduzindo a imagem, dilatando e aplicando desfoque gaussiano) e divide a foto original $I(x, y)$ por ele:

   $$
   I_{\text{norm}}(x, y) = \operatorname{clip}\!\left(\frac{I(x, y)}{\max(B(x, y),\, 1)} \cdot 255,\; 0,\; 255\right)
   $$

   Depois, uma **homografia projetiva** (transformação geométrica 3×3 que desfaz a perspectiva) mapeia os 4 fiduciais para o retângulo A4 exato. Cada caractere é recortado com fundo transparente (**RGBA**, onde o canal alfa guarda a opacidade da tinta) junto com o deslocamento em relação à linha tracejada.
3. **Parser LaTeX Nível 3 e microvariação procedural (`latex.py` e `renderer.py`):** lê marcações inline (`[hl]...[/hl]`, `[u]...[/u]`, `[s]...[/s]`), blocos de figura (`[img:nome|...]`) e comandos LaTeX — frações (`\frac`), raízes (`\sqrt`), integrais, somatórios, produtórios, matrizes, sistemas (`cases`), ambientes `align`/`align*` e caixas `\boxed` — montando uma estrutura 2D com largura e altura de cada sub-expressão. Na escolha de cada letra, o motor evita repetir a mesma variação imediatamente em seguida e aplica **microvariação procedural** (pequenos ajustes de rotação até `±1,8°`, escala, inclinação e pressão).
4. **Reforço de tinta e acabamento (`renderer.py` e `scanner.py`):** como a tinta de fotos costuma ficar clara, o canal alfa $\alpha$ passa pela tabela de ganho `ALPHA_GAIN_LUT`:

   $$
   \alpha' = \min\!\left(255,\; \operatorname{round}\!\left(255 \cdot 1{,}15 \cdot \left(\frac{\alpha}{255}\right)^{0{,}78}\right)\right)
   $$

   Os elementos são compostos sobre pautas embutidas (`6`, `7`, `8` ou `10 mm`), sobre uma folha personalizada em PDF/imagem (com detecção automática de linhas e margens) ou dentro de regiões desenhadas sobre um PDF, com opção de acabamento visual de folha escaneada (papel off-white, textura e micro-rotação).

## Artbooks, livretos e estúdio de quadrinhos (v1.4.0 – v1.4.2)

- **Formatos físicos de página (`v1.4.0`, `paper.py`):** presets `Original`, `A4`, `A5`, `B5` (`176 × 250 mm`), `Quadrinho US` (`170 × 260 mm`), `Quadrado 21 × 21 cm`, `A3`, `Carta`, `Ofício` ou dimensões personalizadas (`50` a `600 mm`), com orientação retrato/paisagem e ajuste `contain`/`cover`/`stretch`. Em **PDF Regions**, agora é possível anexar mais PDFs ou imagens, reordenar e remover páginas.
- **Qualidade de exportação, livreto e limpeza de scan (`v1.4.1`, `artbook.py`):** quatro perfis (`lossless` vetorial via PyMuPDF, `print_600` em `600 DPI`, `standard_300` em `300 DPI` e `web` em `200 DPI`), escolha de escopo do modo escaneado (`ink_only` preservando a arte ou `full_page`), imposição de livreto 2-up (`LTR` ocidental ou `RTL` mangá, folhas `Auto`, `A4`, `A3` ou `Carta` paisagem e marcas sutis de dobra), ajustes não-destrutivos por página (rotação `0°/90°/180°/270°`, recorte de bordas, ponto branco/preto, escala de cinza e remoção de ruído claro) e faixa de miniaturas arrastável.
- **Estúdio de quadrinhos e exportação PNG/CBZ (`v1.4.2`, `comics.py`):** formas de região `rect`, `rounded` e `ellipse` (balões ovais com quebra elíptica), padding interno (`0–25%`), auto-ajuste de escala para caber na caixa, rotação livre (`-180°` a `+180°`), contorno/halo colorido (`0–12 px`) sobre arte escura, `4` presets integrados mais até `32` presets personalizados salvos no `.hwpy` e exportação em sequência numerada de PNGs ou arquivo `.cbz`.

## Decisões técnicas (e um limite honesto)

- **Centro dos fiduciais pelo cruzamento das diagonais:** sob perspectiva inclinada, a média simples dos pixels de um quadrado desloca levemente o centro. Por isso `_centro_projetivo` extrai os 4 vértices do contorno e calcula a interseção das diagonais, que permanece correta mesmo com a folha inclinada na foto.
- **Glifos isolados (limite real):** o projeto trabalha com um caractere recortado por vez. O resultado fica natural em **letra de forma (bastão) ou semi-cursiva**, mas **não** em caligrafia cursiva totalmente emendada, porque ligar uma letra na outra exigiria modelar combinações de pares vizinhos.
- **Janela desktop via `pywebview` com filtro de portas:** a interface HTML/JS roda num servidor HTTP em `127.0.0.1`. Em `main.py`, `escolher_porta_segura_localhost` sorteia uma porta livre evitando toda a lista `PORTAS_RESTRITAS_CHROMIUM` (portas que o motor WebView2/Chromium bloqueia por segurança).
- **Persistência segura e auto-atualizador:** gravações de perfil usam arquivo temporário + `os.replace` para não corromper `metadados.json`. No Windows, o atualizador embutido confere o hash em `SHA256SUMS.txt`, espera os dois processos do PyInstaller `onefile` encerrarem e só então troca o executável por um script externo com rollback.
- **Qualidade e CI:** suíte automatizada com **24** arquivos `test_*.py` (`pytest`), além de `ruff check`, `python scripts/bump_version.py --check` e checagem de sintaxe JavaScript com `node --check` em `ui/js/*.js`.
- **Privacidade:** glifos pessoais, fotos, PDFs exportados e projetos `.hwpy` ficam ignorados no `.gitignore`. No modo executável, os dados vão para `%LOCALAPPDATA%\HandwritePy` (ou ficam na pasta do `.exe` em modo portátil).

## Como instalar e rodar

### 1. Windows (sem instalar Python)

1. Baixe `HandwritePy.exe` na release `v1.4.2` (botão no topo desta página).
2. *(Recomendado)* Confira o hash SHA-256 contra `SHA256SUMS.txt` da release (`160a37cff592fadc863d093d715bfe5728b104c7a97ab86692ba1843e46c6f71`).
3. Abra o arquivo. Se aparecer o aviso do **Windows SmartScreen**, clique em **Mais informações → Executar assim mesmo**.
4. O perfil **Demo** (`267` caracteres, `534` variações) já vem embutido para você testar texto, pauta e LaTeX imediatamente.

### 2. Pelo código-fonte (Windows, Linux ou macOS)

Pré-requisitos: **Python 3.10+** e, no Windows, **Microsoft Edge WebView2 Runtime** (necessário para o `pywebview`; normalmente já vem pré-instalado no Windows 10/11).

```bash
git clone https://github.com/MKDV13/handwrite-py.git
cd handwrite-py
python -m venv .venv
# Windows:
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe main.py

# Linux / macOS:
source .venv/bin/activate
pip install -r requirements.txt
python main.py
```

### 3. Pelo terminal (CLI)

```bash
python gerar_folha.py --tipo pt --variacoes 3 --pdf saida/folha_pt.pdf --layout saida/layout_pt.json
python extrair_glifos.py --imagens fotos/pagina1.png fotos/pagina2.png --layout saida/layout_pt.json --saida glifos
python renderizar_texto.py --texto entrada.txt --glifos assets/demo_profile --pauta --pauta-mm 7 --latex --escaneado --saida saida/documento.pdf
```
