---
ordem: 5
titulo: "inducao-faraday"
subtitulo: "Simulador interativo das Leis de Faraday e de Lenz em arquivo HTML único"
resumo: "Simulador didático 100% offline criado para seminário (3º ano do Ensino Médio, BNCC EM13CNT107). Combina bobina 2.5D com ímã arrastável em 1D/2D, galvanômetro, LEDs em antiparalelo, osciloscópio sincronizado, balanço energético, freio magnético RK4 e 5 desafios POE."
categoria: "seminario"
tipo: "Simulador HTML offline"
contexto: "Seminário · 3º ano EM"
estado: "pronto"
estadoRotulo: "Pronto · v2.0"
versao: "v2.0"
branchPadrao: "main"
publico: true
hasMath: true
repoUrl: "https://github.com/MKDV13/inducao-faraday"
downloadZipUrl: "https://github.com/MKDV13/inducao-faraday/archive/refs/heads/main.zip"
downloadZipRotulo: "Baixar simulador (.zip · main)"
demoUrl: "/demos/inducao-faraday/index.html"
demoOnlineUrl: "https://mkdv13.github.io/inducao-faraday/"
licenca: "MIT"
tecnologias:
  - "HTML5"
  - "CSS3"
  - "JavaScript ES6+"
  - "Canvas 2D HiDPI"
  - "Runge-Kutta 4 (RK4)"
filtros:
  - "HTML5 / Canvas"
capturaPrincipal:
  src: "../../assets/projetos/inducao-faraday-claro.png"
  alt: "Simulador de Indução Eletromagnética em tema Sala Clara, mostrando o ímã em barra entrando na bobina de cobre ligada a galvanômetro, resistor e LEDs em antiparalelo, com o osciloscópio sincronizado à direita"
  legenda: "Tema Sala Clara (calibrado para projetores 16:9), capturado durante o Pulso Didático com as curvas de fluxo magnético Φ_B(t) e fem induzida ε(t)."
galeria:
  - src: "../../assets/projetos/inducao-faraday-escuro.png"
    alt: "Simulador de Indução Eletromagnética em tema Escuro com a camada pedagógica da Lei de Lenz ativada, mostrando polos induzidos N e S, vetor B_ind e seta de repulsão"
    legenda: "Tema Escuro (tecla T) com a camada Lei de Lenz (tecla L) ligada, exibindo polos induzidos, vetor B_ind e força de repulsão."
comparador:
  titulo: "Sala Clara × Tema Escuro (Lei de Lenz)"
  legenda: "Arraste a divisória (ou use ← →, Home e End) para alternar entre o tema Sala Clara para projetores e o tema Escuro com a camada vetorial da Lei de Lenz."
  posicaoInicial: 50
  antes:
    src: "../../assets/projetos/inducao-faraday-claro.png"
    rotulo: "Sala Clara"
    alt: "Simulador de Indução Eletromagnética em tema Sala Clara com bobina, ímã em barra e osciloscópio sincronizado"
  depois:
    src: "../../assets/projetos/inducao-faraday-escuro.png"
    rotulo: "Tema Escuro · Lei de Lenz"
    alt: "Simulador de Indução Eletromagnética em tema Escuro com a camada pedagógica da Lei de Lenz ativada"
---

## Por que criei este simulador

Fiz o **inducao-faraday** para uma apresentação de seminário voltada ao 3º ano do Ensino Médio na **FCT/UNESP** (habilidade BNCC `EM13CNT107`). Na prática de sala de aula, alguns conceitos costumam gerar confusão imediata:

- Estudantes acham que *ter muito fluxo magnético* gera tensão — quando o ímã para no centro da bobina, o fluxo é máximo, mas a **fem** induzida cai a zero.
- Em circuito aberto ($R = \infty$), a tensão continua sendo induzida normalmente, mesmo com corrente $I = 0$ e sem força de frenagem.
- Para a mesma variação de fluxo $\Delta\Phi_B$, a **carga total transferida** $q = \int |I|\,dt$ não depende da velocidade com que o ímã atravessa a bobina.

O simulador reúne tudo isso em um único arquivo `index.html`, **100% offline** (sem CDNs, fontes externas nem etapa de build), pronto para projetor 16:9 ou acesso via celular por QR Code.

## Como funciona por dentro

O ímã em barra é modelado como um solenoide finito de meia-distância polar $a = 3{,}5\text{ cm}$ e raio efetivo da bobina $R_c = 2{,}7\text{ cm}$, com um fator transversal $f_{\text{trans}}(y_m)$ que inverte o sinal do fluxo quando o ímã passa **acima das espiras** ($|y_m| > R_c$) para representar as linhas de retorno externas:

$$
\Phi_B = \frac{1}{N}\sum_{k=0}^{N-1} \Phi_0 \left[ \frac{x_k - x_S}{\sqrt{(x_k - x_S)^2 + R_c^2}} - \frac{x_k - x_N}{\sqrt{(x_k - x_N)^2 + R_c^2}} \right] f_{\text{trans}}(y_m)
$$

Em vez de derivar numericamente com filtro passa-baixas (o que introduz atraso visível entre os picos de $\Phi_B$ e $\varepsilon$), o motor calcula as **derivadas parciais analíticas** em `computeFluxAndDerivatives()` e aplica a regra da cadeia diretamente:

$$
\frac{d\Phi_B}{dt} = \frac{\partial\Phi_B}{\partial x_m} v_x + \frac{\partial\Phi_B}{\partial y_m} v_y + \frac{\partial\Phi_B}{\partial\theta} \omega, \qquad \varepsilon = -N \frac{d\Phi_B}{dt}
$$

No modo **Freio Magnético de Lenz**, o movimento do ímã é integrado por **Runge-Kutta de 4ª ordem (RK4)** com *sub-stepping* adaptativo (mínimo de 8 sub-passos por frame), permitindo comparar queda livre ($R = \infty$, ~`2,77 s`) com frenagem intensa em circuito fechado ($N = 8$, $R = 10\ \Omega$, ~`6,6 s`):

$$
\frac{dv}{dt} = g_{\text{eff}} - \gamma(x)\,v, \qquad \gamma(x) = \frac{10\,N^2}{m_{\text{eff}}\,R}\left(\frac{\partial\Phi_B}{\partial x}\right)^2
$$

## Decisões técnicas e limites do modelo

- **Unidades coerentes escalonadas:** no código, `1 mWb/s = 1 mV`, `1 mV / 1 Ω = 1 mA`, `1 mA·s = 1 mC`, `1 mV·mA = 1 μW` e `1 μW·s = 1 μJ`. Isso evita fatores escondidos entre a física, o painel superior e o osciloscópio.
- **Saturação visível (`SAT`):** o galvanômetro analógico satura em `±15 mA` e exibe o selo `SAT` quando ultrapassado; os LEDs em antiparalelo e o brilho térmico do resistor usam curva logarítmica (`log1p`) para continuarem comparáveis entre `N = 4` e `N = 8`.
- **Acessibilidade e projetor:** alternância Sala Clara / Escuro (`T`), foco visível, indicador redundante de polaridade (`◀`, `•`, `▶`), modal de atalhos (`?`) e respeito a `prefers-reduced-motion`.
- **Limites simplificadores:** o circuito é puramente resistivo (sem autoindutância $L$ nem resistência interna dos fios), e as linhas de campo desenhadas representam apenas o campo do ímã isolado (sem superposição vetorial dinâmica de $\vec{B}_{\text{ind}}$).

## Como usar e rodar

Não precisa instalar nada:

1. **Testar direto aqui:** use o painel **"Demonstração interativa no navegador"** no topo desta página ou clique em **Testar no navegador**.
2. **Usar offline em sala:** baixe o `.zip` do branch `main`, extraia e dê duplo clique em `index.html` em qualquer navegador moderno.
3. **Atalhos rápidos para apresentar:** `Espaço` (pausar), `P` (Pulso Didático), `M` (Traço Fantasma), `L` (Lei de Lenz), `D` (resistência `10/25/50/∞ Ω`), `F` (inverter polos), `T` (tema) e `?` (tabela completa).

## Referências

- **Base Nacional Comum Curricular (BNCC):** [portal oficial do MEC](https://basenacionalcomum.mec.gov.br/) — habilidade `EM13CNT107` (análise de fenômenos eletromagnéticos e conservação de energia no Ensino Médio).
- **Estratégia pedagógica POE (*Predict–Observe–Explain*):** White, R.; Gunstone, R. *Probing Understanding*. Falmer Press (1992). [DOI: 10.4324/9780203761342](https://doi.org/10.4324/9780203761342).
