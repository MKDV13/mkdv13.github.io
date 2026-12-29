---
ordem: 4
titulo: "kenthy"
subtitulo: "Workbench desktop poliglota em Tauri v2, Rust, React e motor Python"
resumo: "Evolução desktop nativa do lab-suite para análise em Ciência de Materiais (I×V, I×t, EIS e UV-Vis). Separa a interface React/TypeScript, o shell nativo em Rust e um motor científico Python isolado via stdin/stdout, salvando tudo em arquivos .kenthy."
categoria: "principal"
tipo: "Desktop nativo (em andamento)"
estado: "em-andamento"
estadoRotulo: "Em andamento · 0.1.0 → 0.2.0"
versao: "0.1.0"
branchPadrao: "main"
publico: true
repoUrl: "https://github.com/MKDV13/kenthy"
downloadZipUrl: "https://github.com/MKDV13/kenthy/archive/refs/heads/main.zip"
downloadZipRotulo: "Baixar código (.zip · main)"
avisoDownload: "Ainda não há instalador publicado em Releases. Para rodar a partir do código-fonte é preciso ter Rust/Cargo, Node.js 22 e Python 3.10+ instalados."
licenca: "MIT"
tecnologias:
  - "Rust"
  - "Tauri v2"
  - "React 19"
  - "TypeScript"
  - "Zustand"
  - "Python"
  - "JSON Schema"
  - "PyInstaller"
filtros:
  - "Python"
  - "Rust / Tauri"
  - "React / TypeScript"
capturaPrincipal:
  src: "../../assets/projetos/kenthy-workbench.png"
  alt: "Interface desktop do Kenthy em tema escuro com barra lateral de plugins, explorador de arquivos, área central de trabalho e painel inspetor à direita"
  legenda: "Interface React + TypeScript do Kenthy (captura no navegador sem o processo desktop Tauri ativo; por isso o estado do motor aparece offline no rodapé)."
esquema: "kenthy"
---

## O problema que resolve

O `lab-suite` resolve bem o trabalho do dia a dia, mas roda como um servidor Streamlit no navegador — o que traz limitações quando eu quero um programa desktop de verdade: abrir e salvar projetos completos em um único arquivo, controlar processos em segundo plano, cancelar um ajuste pesado na hora e distribuir um instalador nativo para Windows sem precisar abrir terminal.

O **kenthy** é essa evolução: um **workbench** (bancada de trabalho desktop) onde a interface fica em **React + TypeScript**, o controle de janelas/arquivos/processos fica em **Rust (Tauri v2)** e o cálculo científico continua em **Python**.

## Como funciona por dentro

A regra mais importante do projeto é que **Rust e Python nunca abrem portas locais (TCP/HTTP)** para conversar entre si. Toda a comunicação acontece por **NDJSON** (um objeto JSON por linha) em **JSON-RPC 2.0** trafegando direto pelos canais padrão `stdin` e `stdout`:

<div class="diagram-box">
  <svg viewBox="0 0 720 128" role="img" aria-label="Arquitetura poliglota do kenthy: interface React e TypeScript no WebView conversa via comandos Tauri com o shell Rust, que gerencia um sidecar Python via JSON-RPC NDJSON em stdin e stdout, ambos governados por contratos JSON Schema">
  <g font-family="Consolas, monospace" text-anchor="middle">
  <rect x="12" y="18" width="186" height="72" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.2" />
  <text x="105" y="42" font-size="11" font-weight="700" fill="var(--ink)">ui/ · Frontend</text>
  <text x="105" y="59" font-size="9.5" fill="var(--ink-muted)">React 19 · TypeScript · Vite</text>
  <text x="105" y="74" font-size="9" fill="var(--ink-soft)">Zustand · plugins isolados</text>
  <line x1="198" y1="54" x2="256" y2="54" stroke="var(--ink)" stroke-width="1.3" />
  <polygon points="256,54 249,50 249,58" fill="var(--ink)" />
  <polygon points="198,54 205,50 205,58" fill="var(--ink)" />
  <text x="227" y="45" font-size="8.2" fill="var(--ink-soft)">Tauri IPC</text>
  <rect x="258" y="18" width="194" height="72" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.3" />
  <text x="355" y="42" font-size="11" font-weight="700" fill="var(--accent)">src-tauri/ · Host Rust</text>
  <text x="355" y="59" font-size="9.5" fill="var(--ink-muted)">janelas · logs · arquivos .kenthy</text>
  <text x="355" y="74" font-size="9" fill="var(--ink-soft)">Windows Job Objects</text>
  <line x1="452" y1="54" x2="514" y2="54" stroke="var(--plot-blue)" stroke-width="1.3" />
  <polygon points="514,54 507,50 507,58" fill="var(--plot-blue)" />
  <polygon points="452,54 459,50 459,58" fill="var(--plot-blue)" />
  <text x="483" y="40" font-size="8" fill="var(--plot-blue)">NDJSON</text>
  <text x="483" y="68" font-size="7.8" fill="var(--plot-blue)">stdin/stdout</text>
  <rect x="516" y="18" width="192" height="72" fill="var(--plot-blue-soft)" stroke="var(--plot-blue)" stroke-width="1.3" />
  <text x="612" y="42" font-size="11" font-weight="700" fill="var(--plot-blue)">engine/ · Sidecar Python</text>
  <text x="612" y="59" font-size="9.5" fill="var(--ink-muted)">iv_dc · i_t · eis · uv_vis</text>
  <text x="612" y="74" font-size="9" fill="var(--ink-soft)">allow_nan=False · lazy imports</text>
  <rect x="130" y="99" width="460" height="22" fill="var(--surface-alt)" stroke="var(--rule-strong)" stroke-width="1" />
  <text x="360" y="114" font-size="9" fill="var(--ink-muted)">Contratos únicos em schemas/*.schema.json (JSON Schema Draft 2020-12)</text>
  </g>
  </svg>
  <p class="diagram-caption">Três processos acoplados por contrato, sem abrir nenhuma porta de rede local.</p>
</div>

- **Plugins isolados (*lone-wolf*):** cada técnica científica (`iv_dc`, `i_t`, `eis`, `uv_vis`) mora em sua própria pasta em `engine/plugins/<slug>/` e `ui/src/plugins/<slug>/`, sem importar código de outro plugin. Se um plugin falhar ao carregar, o erro aparece em `plugin_errors` sem derrubar os demais.
- **Saída `stdout` reservada:** em Python, qualquer `print()`, warning ou log vai estritamente para `stderr` e para arquivo rotativo — nunca para `stdout`, evitando corromper o fluxo JSON-RPC. Além disso, o serializador usa `allow_nan=False`, porque `NaN` e `Infinity` não são JSON válido.
- **Arquivos `.kenthy`:** projetos são salvos como pacotes ZIP com metadados, estado de cada plugin e configurações globais de gráfico.
- **Verificação numérica contra oráculo:** o script `scripts/oracle_compare.py` compara resultados numéricos do motor do Kenthy contra os cálculos já validados do `lab-suite` dentro de tolerância configurável.

## Decisões técnicas e estado atual

- **Por que está marcado como *Em andamento*:** o projeto continua em `0.1.0` nos 4 manifestos (`src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `ui/package.json` e `engine/__init__.py`) rumo à `0.2.0`, ainda sem `README.md` e sem instalador publicado em Releases. Na branch `main`, já foram consolidados os helpers compartilhados em `engine/core/` (`tabular`, `plotting`, `style`, `export_bundle`, `batch`, `json_safe`), os 4 plugins (`iv_dc` com resíduos lineares e resumo OPV, `i_t` com transiente/fotoresposta, `eis` com validação Lin-KK, ajuste CNLS e suporte ZPlot/tabular, e `uv_vis` com análise espectral), além de `tauri-plugin-updater` e `scripts/check_versions.py`, `scripts/audit_plugin.py` e `scripts/oracle_compare.py`. A cobertura atual soma `15` arquivos de teste em `pytest`, além de `vitest`, `cargo test` e `cargo clippy`.
- **Prevenção de processos órfãos no Windows:** o shell Rust usa **Windows Job Objects** (`windows-sys`), garantindo que se o aplicativo fechar ou travar, o sidecar Python encerra junto automaticamente.
- **Imports tardios (*lazy imports*):** bibliotecas pesadas (`numpy`, `pandas`, `scipy`, `matplotlib`, `xlrd`) não entram no topo dos módulos para manter o boot rápido e permitir descoberta instantânea dos plugins.

## Como instalar e rodar (a partir do código-fonte)

O Kenthy ainda não tem instalador `.exe`/`.msi` publicado em Releases. Para rodar em modo desenvolvimento no Windows (CMD), você precisa de **Python 3.10+**, **Node.js 22** e **Rust/Cargo**:

```bat
git clone https://github.com/MKDV13/kenthy.git
cd kenthy
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
npm --prefix ui ci
ui\node_modules\.bin\tauri.cmd dev
```

Comandos de validação usados no repositório:

```bat
.venv\Scripts\python.exe scripts\audit_plugin.py
.venv\Scripts\ruff.exe check engine scripts tests
.venv\Scripts\python.exe -m pytest tests -q
npm --prefix ui run typecheck
npm --prefix ui test
npm --prefix ui run build
cargo test --manifest-path src-tauri\Cargo.toml
cargo clippy --manifest-path src-tauri\Cargo.toml --all-targets -- -D warnings
```
