---
ordem: 6
titulo: "simulador-gnomon"
subtitulo: "Simulador astronômico 2D/3D (100% offline) + Kit Gnômon 3D do FabLab"
resumo: "Simulador interativo de Gnômon, Linha Meridiana (Método Indiano) e Declinação Magnética em arquivo HTML único, feito para o seminário de Astronomia Básica na FCT/UNESP em conjunto com o kit físico impresso em 3D no FabLab."
categoria: "seminario"
tipo: "Simulador HTML + Kit 3D"
contexto: "Astronomia Básica · FCT/UNESP"
estado: "pronto"
estadoRotulo: "Pronto · v2.0"
versao: "v2.0"
branchPadrao: "main"
publico: true
hasMath: true
repoUrl: "https://github.com/MKDV13/simulador-gnomon"
downloadZipUrl: "https://github.com/MKDV13/simulador-gnomon/archive/refs/heads/main.zip"
downloadZipRotulo: "Baixar projeto (.zip · main)"
downloadExtraUrl: "/demos/simulador-gnomon/kit_gnomon_fablab.zip"
downloadExtraRotulo: "↓ Kit 3D (.STL / .STEP)"
demoUrl: "/demos/simulador-gnomon/index.html"
demoOnlineUrl: "https://mkdv13.github.io/simulador-gnomon/"
coautoria: "Trabalho em grupo da disciplina de Astronomia Básica (Prof. Fernando Carlos Rodrigues Pinto, FCT/UNESP): eu foquei no desenvolvimento do simulador web, enquanto Artur Novaes Gouveia (@oOmoringa) cuidou do projeto/modelagem 3D do Kit Gnômon impresso no FabLab."
tecnologias:
  - "HTML5"
  - "CSS3"
  - "JavaScript ES6+"
  - "Canvas 2D / Projeção 3D"
  - "NOAA / Meeus"
  - "CAD 3D (.STL / .STEP)"
filtros:
  - "HTML5 / Canvas"
capturaPrincipal:
  src: "../../assets/projetos/simulador-gnomon-2d.png"
  alt: "Simulador de Gnômon na visão Prancha 2D em tema escuro, exibindo círculos concêntricos do Método Indiano, Linha Meridiana Norte-Sul e bússola sobreposta com declinação magnética de -20,1 graus Oeste em Presidente Prudente"
  legenda: "Prancha 2D com o Método Indiano completo (Etapa 5) e bússola sobreposta mostrando a declinação magnética de Presidente Prudente/SP em 2026 (−20,1° W)."
galeria:
  - src: "../../assets/projetos/simulador-gnomon-3d.png"
    alt: "Domo Celeste 3D interativo do simulador de gnômon mostrando horizonte graduado, Zênite, arco solar diurno e raio luminoso até a ponta da haste"
    legenda: "Domo Celeste 3D arrastável em Canvas 2D puro (tecla V), com céu dinâmico reagindo à altura solar."
  - src: "../../assets/projetos/gnomon-aparato-completo.jpeg"
    alt: "Fotografia do kit físico de gnômon impresso em 3D no FabLab da FCT/UNESP, exibindo base circular graduada, hastes e disco pinhole"
    legenda: "Kit Gnômon 3D físico projetado por Artur Novaes Gouveia e impresso no FabLab da FCT/UNESP (PLA/PETG não ferromagnético)."
  - src: "../../assets/projetos/gnomon-base-bussola.jpeg"
    alt: "Fotografia da base circular giratória impressa em 3D com uma bússola encaixada no berço-guia"
    legenda: "Base circular graduada com berço-guia dedicado para alinhar a bússola escolar sem interferência metálica."
esquema: "gnomon"
---

## Por que criei este simulador

Este projeto nasceu para o seminário da disciplina de **Astronomia Básica** do curso de Licenciatura em Física da **FCT/UNESP (Presidente Prudente)**, alinhado às habilidades `EM13CNT204`, `EM13CNT301` e `EM13CNT302` da BNCC.

No grupo do seminário, **eu desenvolvi o simulador interativo web** e **Artur Novaes Gouveia** (`@oOmoringa`) desenvolveu o **projeto/modelagem 3D do Kit Gnômon** impresso no FabLab da FCT/UNESP. O simulador permite conduzir demonstrações mesmo em dias nublados, aulas noturnas ou EJA, além de preparar o aluno antes da prática no pátio.

## Como funciona por dentro

O motor `window.GnomonPhysics` roda inteiro no navegador (arquivo único `index.html`, sem bibliotecas externas) e implementa:

- **Efemérides solares (NOAA / Jean Meeus):** a partir da Data Juliana (`JD`), calcula declinação solar $\delta_{\text{sol}}$, Equação do Tempo ($\text{EoT}$), altura solar, azimute e horários de nascer/pôr do Sol com refração atmosférica média padrão de `-0,833°` e penumbra solar de `≈ 0,53°`.
- **Tempo Civil vs. Tempo Solar Verdadeiro:** mostra explicitamente por que o meio-dia solar não cai às `12:00` do relógio. Em Presidente Prudente ($\lambda = -51{,}41^\circ\text{ W}$ contra o meridiano do fuso $\lambda_0 = -45^\circ\text{ W}$), a correção longitudinal sozinha desloca o relógio em `+25,6 min`:

  $$
  \Delta t_{\text{long}} = 4(\lambda_0 - \lambda), \qquad t_{\text{meio-dia}} = 720 + \Delta t_{\text{long}} - \text{EoT}
  $$

- **Haste fora do prumo ($\theta$):** demonstra no corte lateral trigonométrico o erro sistemático ao inclinar a haste em até `±5°` e por que o encaixe rígido a `90°` do kit 3D importa na prática:

  $$
  S_{\text{med}} = H\operatorname{sen}\theta + \frac{H\cos\theta}{\tan h}, \qquad \text{erro} = \arctan\!\left(\frac{H}{S_{\text{med}}}\right) - h
  $$

- **Declinação magnética e erro no relógio de sol:** aplica $\text{Az}_{\text{geo}} = \text{Az}_{\text{mag}} + \delta$ para 5 cidades de referência (`Pres. Prudente/SP`, `Salvador/BA`, `Rio Branco/AC`, `Macapá/AP` e `Lisboa`) mais coordenadas personalizadas. Na demonstração aqui do site, **Presidente Prudente** interpola linearmente entre pontos do **IGRF** (`1950: −9,0°`, `1975: −12,9°`, `2000: −16,6°`, `2026: −20,1°`, e `−0,11°/ano` após `2026`), alinhada à marca de `20,1° O` (`339,9°`) gravada na base física do kit 3D; as demais cidades usam deriva secular linear local (`WMM2025`). Sem corrigir os `−20,1° W` em Presidente Prudente, alinhar um relógio de sol apenas pela bússola gera erro de **cerca de `1h20min`** (`15°/h`).

## Recursos e divisão com o Kit 3D

- **Prancha 2D + Método Indiano (`1 → 5`, tecla `M`):** construção guiada da Linha Meridiana Norte–Sul pelos círculos concêntricos (`R = 12, 15, 18 cm`), marcando `P₁` (manhã), `S_mín` (meio-dia), `P₂` (tarde), ponto médio e mediatriz.
- **Domo Celeste 3D (`V`), 3 Estações e Analema 12h:** abóbada arrastável em Canvas 2D puro, inversão sazonal da sombra nos trópicos (`08/01` e `03/12` como passagens pelo Zênite em Presidente Prudente) e 5 missões **POE** (*Prever → Observar → Explicar*) com progresso em `localStorage`.
- **Detalhe sobre a altura da haste:** o simulador abre com padrão `H = 15,0 cm` (ajustável de `10` a `30 cm`), enquanto a peça física `02_gnomon_vertical.stl` no pacote `kit_gnomon_fablab.zip` tem **`100 mm` (`10,0 cm`) de altura útil acima da base**. O pacote `.zip` inclui os arquivos `.STL` prontos para fatiar, os modelos `.STEP` editáveis e o script Python gerador paramétrico.

## Limites do modelo

Todo modelo simplifica o pátio real: o simulador assume **horizonte plano ideal** (sem prédios ou árvores), **refração atmosférica média padrão (`-0,833°`)**, **interpolação linear por trechos (IGRF) para Presidente Prudente** e **taxa linear local (WMM2025) para as demais cidades**, além de **haste fina ideal**.

## Como usar e rodar

1. **Testar direto aqui:** use o painel **"Demonstração interativa no navegador"** no topo desta página ou clique em **Testar no navegador**.
2. **Offline no computador ou celular:** baixe o `.zip` do branch `main` e abra `index.html` com duplo clique.
3. **Imprimir o kit físico:** baixe **`kit_gnomon_fablab.zip`**, extraia os arquivos `.STL` da pasta `out_gnomon_prudente/` e fatie em PLA ou PETG (materiais não ferromagnéticos).
4. **Atalhos rápidos:** `Espaço` (play/pause), `N` (Meio-Dia Solar), `M` (Método Indiano), `B` (Bússola), `E` (Erro Relógio de Sol), `V` (2D ↔ 3D), `T` (Claro ↔ Escuro) e `1`–`5` (datas canônicas).

## Referências

- **Efemérides solares:** NOAA Global Monitoring Laboratory ([Solar Calculation Details](https://gml.noaa.gov/grad/solcalc/calcdetails.html)) e Meeus, J. *Astronomical Algorithms* (2ª ed., Willmann-Bell, 1998, ISBN `978-0943396613`).
- **Declinação magnética:** NOAA/NCEI — [International Geomagnetic Reference Field (IGRF)](https://www.ncei.noaa.gov/products/international-geomagnetic-reference-field) e [World Magnetic Model 2025 (WMM2025)](https://www.ncei.noaa.gov/products/world-magnetic-model).
- **Base Nacional Comum Curricular (BNCC):** [portal oficial do MEC](https://basenacionalcomum.mec.gov.br/) — habilidades `EM13CNT204`, `EM13CNT301` e `EM13CNT302`.
