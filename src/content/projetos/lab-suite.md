---
ordem: 2
titulo: "lab-suite"
subtitulo: "Suíte modular em Streamlit para análise quantitativa e gráficos estilo OriginPro"
resumo: "Aplicação web local que lê arquivos de instrumentos como Keithley, Solartron e Cary 100 WinUV (além de planilhas CSV/TXT/XLS/XLSX), realiza ajustes científicos em Ciência de Materiais e exporta figuras prontas para publicação."
categoria: "principal"
tipo: "Web local (Streamlit)"
estado: "pronto"
estadoRotulo: "Pronto · v1.0.0"
versao: "v1.0.0"
branchPadrao: "main"
publico: true
hasMath: true
repoUrl: "https://github.com/MKDV13/lab-suite"
releaseTag: "v1.0.0"
releaseUrl: "https://github.com/MKDV13/lab-suite/releases/tag/v1.0.0"
downloadZipUrl: "https://github.com/MKDV13/lab-suite/archive/refs/tags/v1.0.0.zip"
downloadZipRotulo: "Baixar v1.0.0 (.zip)"
licenca: "MIT"
tecnologias:
  - "Python"
  - "Streamlit"
  - "NumPy"
  - "Pandas"
  - "SciPy"
  - "Matplotlib"
  - "xlrd"
  - "Pytest"
filtros:
  - "Python"
  - "Streamlit"
  - "SciPy"
coautoria: "Módulo opcional da comunidade (community_addons/addon_egt_transferencia.py, análise de transistores EGTs) contribuído por Artur Novaes Gouveia (@oOmoringa)."
capturaPrincipal:
  src: "../../assets/projetos/lab-suite-eis-origin.png"
  alt: "Diagrama de Nyquist com dados sintéticos de impedância gerado pelo núcleo EIS do lab-suite, com ticks internos, paleta Okabe-Ito e curvas de ajuste CNLS Randles-CPE"
  legenda: "Saída real gerada por core/eis_core.py usando espectro sintético de circuito Randles-CPE (0,0 V e 0,5 V) com paleta acessível Okabe-Ito e vírgula decimal."
galeria:
  - src: "../../assets/projetos/lab-suite-bode-origin.png"
    alt: "Diagrama de Bode comparativo (módulo de impedância e fase versus frequência em escala logarítmica) gerado pelo lab-suite com dados sintéticos"
    legenda: "Diagrama de Bode comparativo (|Z| e −Fase vs. frequência) gerado pela mesma análise sintética em core/eis_core.py."
esquema: "labsuite"
---

## O problema que resolve

No laboratório de Ciência de Materiais, cada equipamento salva dados de um jeito: um usa vírgula decimal, outro usa ponto; um vem em `UTF-16`, outro em `CP1252`; alguns colocam palavras como `OFLO` ou `OVLD` no meio das colunas numéricas. Acabar escrevendo um script descartável para cada arquivo vira perda de tempo e fonte de erro.

O **lab-suite** resolve isso rodando localmente no navegador (`http://localhost:8501`): você joga os arquivos exportados pelo **Keithley**, **Solartron / SMaRT / ZPlot** ou **Cary 100 WinUV** (ou tabelas genéricas), ajusta as curvas em abas isoladas e baixa tabelas CSV (padrão internacional ou Excel BR), figuras (`PNG`, `PDF`, `SVG`, `TIFF`) e pacotes `.zip` gerados em memória.

## Módulos incluídos

O carregador em `app.py` descobre automaticamente as abas oficiais em `addons/` (ordenadas por `ORDER`) e envolve cada uma em `@st.fragment` — assim, mexer num slider em UV-Vis não recalcula seus gráficos de impedância:

| Módulo | Técnica / Finalidade |
| :--- | :--- |
| `addon_iv_dc.py` | Curvas `I × V` DC: Modo Sensores (regime ôhmico, `dI/dV`, retificação, histerese) e Modo OPVs (`Jsc`, `Voc`, `FF`, eficiência `η`, `MPP`, `Rs`, `Rsh`). |
| `addon_it_transiente.py` | Transientes `I × t`: deriva, sensibilidade `ΔI/I0`, `t90`, `trec90` e ciclos de fotoresposta ON/OFF. |
| `addon_eis_solartron.py` | Gráficos de Bode e Nyquist para espectros de impedância (EIS), com compartilhamento entre abas. |
| `addon_zview_preditor.py` | Validação Kramers–Kronig (Lin-KK), ranking AIC/BIC, sugestão de circuito equivalente e exportação `.z`. |
| `addon_uvvis.py` | UV-Vis: normalização, derivada `dA/dλ`, Beer–Lambert, Tauc Plot (clássico e Makuła) e modelo de Spano (`W`). |
| `addon_eis_quantitativo.py` | Ajuste CNLS (`randles_c`, `randles_cpe`, `two_arcs_cpe`) e capacitâncias efetivas (Hsu–Mansfeld e Brug). |
| `addon_impedancia_solartron.py` | Admitância (`Y`, `σ_AC`), capacitância complexa (`C'`, `C''`, `tan δ`), permissividade (`ε'`, `ε''`) e normalização geométrica. |
| `addon_lote_amostras.py` | Processamento em lote descobrindo técnicas automaticamente via `get_batch_spec()`. |
| `addon_relatorio_consolidado.py` | Tabela única cruzando métricas entre técnicas + extensões em `report_extensions/`. |
| `addon_montador_paineis.py` | Montagem de grades de figuras capturadas durante a sessão para artigos e slides. |

Além das 10 abas oficiais, há a **Biblioteca da Comunidade** (desativada por padrão, ativável pela barra lateral), onde vive o módulo `addon_egt_transferencia.py` contribuído por Artur Novaes Gouveia (`@oOmoringa`) para leitura nativa `.xls` do Keithley 4200 em transistores EGTs.

## Como funciona por dentro

A arquitetura separa estritamente cálculo científico de interface em **duas camadas**:

<div class="diagram-box">
  <svg viewBox="0 0 720 124" role="img" aria-label="Arquitetura em duas camadas do lab-suite: arquivos experimentais entram nos parsers multi-dialeto e núcleos matemáticos headless da Camada 1, que alimentam as abas isoladas em Streamlit da Camada 2 e a exportação em estilo OriginPro">
  <g font-family="Consolas, monospace" text-anchor="middle">
  <rect x="8" y="16" width="146" height="82" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.2" />
  <text x="81" y="38" font-size="10.5" font-weight="700" fill="var(--ink)">Dados brutos</text>
  <text x="81" y="55" font-size="9" fill="var(--ink-muted)">Keithley · Solartron</text>
  <text x="81" y="69" font-size="9" fill="var(--ink-muted)">Cary WinUV · CSV/XLS</text>
  <text x="81" y="83" font-size="8.5" fill="var(--ink-soft)">OFLO · CP1252 · vírgula</text>
  <line x1="154" y1="57" x2="180" y2="57" stroke="var(--ink)" stroke-width="1.3" />
  <polygon points="180,57 173,53 173,61" fill="var(--ink)" />
  <rect x="182" y="16" width="178" height="82" fill="var(--plot-blue-soft)" stroke="var(--plot-blue)" stroke-width="1.3" />
  <text x="271" y="38" font-size="10.5" font-weight="700" fill="var(--plot-blue)">Camada 1 · core/ (headless)</text>
  <text x="271" y="55" font-size="9" fill="var(--ink-muted)">parsers · iv · it · eis · uvvis</text>
  <text x="271" y="69" font-size="9" fill="var(--ink-muted)">estilo · lote · upload_store</text>
  <text x="271" y="83" font-size="8.5" fill="var(--ok)">zero chamadas st.* (pytest)</text>
  <line x1="360" y1="57" x2="386" y2="57" stroke="var(--ink)" stroke-width="1.3" />
  <polygon points="386,57 379,53 379,61" fill="var(--ink)" />
  <rect x="388" y="16" width="156" height="82" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.3" />
  <text x="466" y="38" font-size="10.5" font-weight="700" fill="var(--accent)">Camada 2 · UI</text>
  <text x="466" y="55" font-size="9" fill="var(--ink-muted)">app.py + addons/</text>
  <text x="466" y="69" font-size="9" fill="var(--ink-muted)">@st.fragment por aba</text>
  <text x="466" y="83" font-size="8.5" fill="var(--ink-soft)">memória entre abas</text>
  <line x1="544" y1="57" x2="570" y2="57" stroke="var(--ink)" stroke-width="1.3" />
  <polygon points="570,57 563,53 563,61" fill="var(--ink)" />
  <rect x="572" y="16" width="140" height="82" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.3" />
  <text x="642" y="38" font-size="10.5" font-weight="700" fill="var(--ink)">Exportação</text>
  <text x="642" y="55" font-size="9" fill="var(--ink-muted)">PNG / PDF / SVG / TIFF</text>
  <text x="642" y="69" font-size="9" fill="var(--ink-muted)">CSV Intl / Excel BR</text>
  <text x="642" y="83" font-size="8.5" fill="var(--ink-soft)">.zip em memória</text>
  <text x="360" y="114" font-size="9" fill="var(--ink-soft)">39 arquivos de teste pytest · validação AST contra st.sidebar em add-ons</text>
  </g>
  </svg>
  <p class="diagram-caption">Separação entre o núcleo científico puro (Camada 1) e a interface Streamlit (Camada 2).</p>
</div>

Alguns dos modelos implementados nos núcleos puros (`core/`) e add-ons científicos (`addons/`):

- **EIS — Capacitâncias efetivas e frequência característica (`core/eis_core.py`):** após validar causalidade com o teste linear **Kramers–Kronig** (**Lin-KK**, que verifica se a impedância medida respeita linearidade e estabilidade antes de tentar ajustar um circuito) e rodar o ajuste **CNLS** (*Complex Nonlinear Least Squares* — mínimos quadrados não lineares sobre números complexos), o módulo calcula as capacitâncias de **Hsu–Mansfeld**, **Brug** e a frequência de relaxação:

  $$
  f_c = \frac{1}{2\pi (RQ)^{1/n}}
  $$

- **UV-Vis — Largura de banda de éxcitons pelo modelo de Spano (`addons/addon_uvvis.py`):** a partir da razão vibrônica $A_{0\text{-}0}/A_{0\text{-}1}$ (com fator de Huang–Rhys $S = 1{,}0$), o programa estima a largura de banda $W$ (em `meV`):

  $$
  \frac{A_{0\text{-}0}}{A_{0\text{-}1}} = \left(\frac{1 - 0{,}24\,W/E_p}{1 + 0{,}073\,W/E_p}\right)^2
  $$

## Decisões técnicas e pontos de atenção

- **Testável sem subir servidor web:** o teste `test_headless_core.py` bloqueia `streamlit` (`sys.modules["streamlit"] = None`) para garantir que `core/*_core.py`, `core/parsers.py`, `core/estilo.py` e `core/lote.py` possam ser importados direto em scripts Python comuns.
- **Regras de add-on verificadas por AST:** `test_addon_contract.py` lê o código dos add-ons antes de rodar para cobrar `TITLE`, `ICON`, `ORDER` e `render(cfg_plot)` e impedir `st.sidebar` dentro de módulos isolados.
- **Persistência sem quebrar no hot-reload:** como `app.py` recarrega `core` ao editar arquivos, `upload_store.py` guarda apenas tipos primitivos e `bytes` em `st.session_state` (com teto de `50 MB/slot` e `150 MB` globais).
- **Observação sobre `.xlsx`:** planilhas `.xls` binárias funcionam direto com `xlrd` (já em `requirements.txt`); arquivos `.xlsx` usam `openpyxl`, que é opcional e exibe aviso caso não esteja instalado.

## Como instalar e rodar

### Windows (com atalhos prontos)

Baixe o `.zip` da release `v1.0.0` (ou clone com `git clone https://github.com/MKDV13/lab-suite.git`), extraia e dê duplo clique em **`Preparar_LabSuite.bat`** (mantendo `Preparar_LabSuite.ps1` na mesma pasta). Ele verifica Git/Python `3.10+`, cria o `.venv`, instala as dependências e cria atalhos para iniciar, parar e atualizar a suíte.

### Terminal (Windows CMD)

```bat
git clone https://github.com/MKDV13/lab-suite.git
cd lab-suite
python -m venv .venv
.venv\Scripts\python.exe -m pip install --upgrade pip
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m streamlit run app.py
```

Suporte opcional a arquivos `.xlsx` (Windows):

```bat
.venv\Scripts\python.exe -m pip install openpyxl
```

### Linux / macOS

```bash
git clone https://github.com/MKDV13/lab-suite.git
cd lab-suite
python3 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m streamlit run app.py
```

Suporte opcional a arquivos `.xlsx` (Linux / macOS):

```bash
.venv/bin/python -m pip install openpyxl
```

### Uso rápido do núcleo sem navegador (Python headless)

```python
from pathlib import Path
from core.eis_core import analisar_espectro_eis, ler_csv_eis

espectro = ler_csv_eis(Path("espectro_eis.csv").read_bytes(), nome_arquivo="espectro_eis.csv")
analise = analisar_espectro_eis(espectro, modelo="randles_cpe", tolerancia_kk_pct=2.0, modo_peso="modulus")
print("KK valido:", analise.kk.valido, "| RMS (%):", round(analise.kk.rms_total_pct, 3))
```

## Referências

- **Modelo de Spano (UV-Vis):** Clark, J.; Silva, C.; Friend, R. H.; Spano, F. C. *Role of Intermolecular Coupling in the Photophysics of Disordered Organic Semiconductors: Aggregate Emission in Regioregular Polythiophene*. *Physical Review Letters*, 98, 206406 (2007) — usado em `addons/addon_uvvis.py` com $S = 1{,}0$ e $E_p = 0{,}180\text{ eV}$. [DOI: 10.1103/PhysRevLett.98.206406](https://doi.org/10.1103/PhysRevLett.98.206406).
- **Tauc Plot com correção sub-gap:** Makuła, P.; Pacia, M.; Macyk, W. *How To Correctly Determine the Band Gap Energy of Modified Semiconductor Photocatalysts Based on UV–Vis Spectra*. *J. Phys. Chem. Lett.*, 9(23), 6814–6817 (2018) — usado em `addons/addon_uvvis.py`. [DOI: 10.1021/acs.jpclett.8b02892](https://doi.org/10.1021/acs.jpclett.8b02892).
- **Teste Linear Kramers–Kronig (Lin-KK) e critério $\mu$:** Boukamp, B. A. *A Linear Kronig-Kramers Transform Test for Immittance Data Validation*. *J. Electrochem. Soc.*, 142(6), 1885–1894 (1995), [DOI: 10.1149/1.2044210](https://doi.org/10.1149/1.2044210); Schönleber, M.; Klotz, D.; Ivers-Tiffée, E. *A Method for Improving the Robustness of linear Kramers-Kronig Validity Tests*. *Electrochimica Acta*, 131, 20–27 (2014), [DOI: 10.1016/j.electacta.2014.01.034](https://doi.org/10.1016/j.electacta.2014.01.034) — usados em `core/eis_core.py` e `addons/addon_zview_preditor.py`.
- **Capacitâncias efetivas de CPE:** Hsu, C. H.; Mansfeld, F. *Corrosion*, 57(9), 747–748 (2001), [DOI: 10.5006/1.3280607](https://doi.org/10.5006/1.3280607); Brug, G. J.; van den Eeden, A. L. G.; Sluyters-Rehbach, M.; Sluyters, J. H. *J. Electroanal. Chem.*, 176(1–2), 275–295 (1984), [DOI: 10.1016/S0022-0728(84)80324-1](https://doi.org/10.1016/S0022-0728(84)80324-1) — usados em `core/eis_core.py` e `addons/addon_zview_preditor.py`.
