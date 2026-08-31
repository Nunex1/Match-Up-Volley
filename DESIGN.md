---
version: alpha
name: Quadra — Areia Batida
description: Sistema visual do Quadra, app de vôlei recreativo (check-in, sorteio, placar e histórico) usado no celular, em pé, sob sol forte.

colors:
  primary: "#5C4A3A"
  secondary: "#6B5745"
  tertiary: "#35719F"
  sand-action: "#7E6852"
  neutral: "#D9C3A3"
  surface: "#F6EFE4"
  surface-raised: "#FFFDF9"
  surface-sunken: "#EADCC8"
  on-surface: "#4A3B2E"
  ink-night: "#12293D"
  accent-blue: "#6FA7D8"
  accent-blue-soft: "#AFC8E8"
  accent-yellow: "#E8C54D"
  success: "#4F7A52"
  error: "#A33F2E"

typography:
  score-display:
    fontFamily: Poppins
    fontSize: 96px
    fontWeight: 700
    lineHeight: 1.0
    letterSpacing: -0.04em
    fontFeature: "'tnum' 1, 'lnum' 1"
  score-label:
    fontFamily: Poppins
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.1em
  headline-lg:
    fontFamily: Poppins
    fontSize: 26px
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Poppins
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Poppins
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Poppins
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.6
  body-md:
    fontFamily: Poppins
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: Poppins
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.45
  numeric-md:
    fontFamily: Poppins
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0em
    fontFeature: "'tnum' 1, 'lnum' 1"
  label-caps:
    fontFamily: Poppins
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0.12em
  label-action:
    fontFamily: Poppins
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.01em
  label-nav:
    fontFamily: Poppins
    fontSize: 11px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0.02em

rounded:
  none: 0px
  sm: 12px
  md: 16px
  lg: 24px
  full: 9999px

spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
  container: 1200px
  tap: 48px
  nav: 62px

components:
  page:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
  card:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.lg}"
  card-sunken:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.sm}"
    padding: "{spacing.md}"
  button-primary:
    backgroundColor: "{colors.sand-action}"
    textColor: "{colors.surface-raised}"
    typography: "{typography.label-action}"
    rounded: "{rounded.sm}"
    padding: "{spacing.lg}"
    height: "{spacing.tap}"
  button-primary-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface-raised}"
  button-secondary:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.primary}"
    typography: "{typography.label-action}"
    rounded: "{rounded.sm}"
    padding: "{spacing.lg}"
    height: "{spacing.tap}"
  button-live:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.surface-raised}"
    typography: "{typography.label-action}"
    rounded: "{rounded.sm}"
    padding: "{spacing.lg}"
    height: "{spacing.tap}"
  button-warning:
    backgroundColor: "{colors.accent-yellow}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-action}"
    rounded: "{rounded.sm}"
    padding: "{spacing.lg}"
  button-danger:
    backgroundColor: "{colors.error}"
    textColor: "{colors.surface-raised}"
    typography: "{typography.label-action}"
    rounded: "{rounded.sm}"
    padding: "{spacing.lg}"
  chip-level:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
    typography: "{typography.numeric-md}"
    rounded: "{rounded.full}"
    padding: "{spacing.sm}"
  chip-present:
    backgroundColor: "{colors.accent-blue-soft}"
    textColor: "{colors.primary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
    padding: "{spacing.sm}"
  chip-absent:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
    padding: "{spacing.sm}"
  badge-balance:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.success}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
    padding: "{spacing.sm}"
  scoreboard-team-a:
    backgroundColor: "{colors.accent-blue}"
    textColor: "{colors.ink-night}"
    typography: "{typography.score-display}"
    rounded: "{rounded.lg}"
    padding: "{spacing.xl}"
  scoreboard-team-b:
    backgroundColor: "{colors.accent-yellow}"
    textColor: "{colors.ink-night}"
    typography: "{typography.score-display}"
    rounded: "{rounded.lg}"
    padding: "{spacing.xl}"
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.sm}"
    padding: "{spacing.md}"
    height: "{spacing.tap}"
  input-error:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.error}"
    typography: "{typography.body-sm}"
  nav-bottom:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-nav}"
    height: "{spacing.nav}"
  nav-bottom-active:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.tertiary}"
    typography: "{typography.label-nav}"
  tooltip:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface-raised}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.md}"

---
# Quadra — Areia Batida

## Overview

O Quadra é usado em pé, na beira da quadra, com uma mão só, no meio de um grupo conversando. Quase nunca é lido com calma: alguém confirma presença, olha o sorteio, marca um ponto e guarda o celular. Todas as decisões visuais aqui partem disso — alvo grande, hierarquia curta, nada que precise de leitura atenta.

A direção é **areia batida**: o tom da areia molhada e pisada da manhã seguinte, não o amarelo de cartão-postal. É um registro *esportivo sóbrio* — a leveza vem do espaço e da luz do fundo, não de decoração. Nenhum ícone de coqueiro, prancha, sol ou onda entra neste sistema; a única referência literal de praia permitida é a bola do símbolo (branca, azul e amarela).

O que esta direção abre mão, conscientemente:

- **Densidade.** Cabem menos coisas por tela do que caberiam num app escuro e compacto. Em troca, o toque errado é raro e a tela é legível sob sol.
- **Contraste dramático.** Nada aqui grita. Ênfase se faz com peso tipográfico, tamanho e espaço — não com cor forte.
- **Modo escuro como igual.** O sistema é desenhado claro primeiro. Se houver tema escuro, ele é uma adaptação de conforto noturno, não uma segunda identidade.

Também há uma tensão declarada: **Poppins é a fonte mais usada do mundo em produtos "amigáveis"** e, sozinha, tende a soar genérica. A escolha é do produto e foi mantida — mas o sistema compensa restringindo pesos (400/600/700, sem 500 no corpo), usando *tracking* óptico por tamanho e reservando algarismos tabulares para tudo que é número. É isso que separa Poppins usada com intenção de Poppins usada por padrão.

## Colors

A paleta vem de uma referência concreta: **areia de quadra ao meio-dia, com pouca saturação** — a faixa que vai da areia seca e clara na borda até a areia pisada e úmida embaixo da rede. Por isso todo neutro do sistema é quente: não existe cinza puro (R=G=B) em lugar nenhum, e não existe branco `#FFFFFF` nem preto `#000000`. O branco mais claro do sistema já tem um traço de creme.

Do símbolo da bola vêm exatamente duas cores de apoio — azul e amarelo — e elas têm **um único trabalho estrutural**: separar os dois lados do placar. Fora do placar, o azul aparece apenas como estado "ao vivo / presente" e o amarelo apenas como alerta reversível.

- **Primary (#5C4A3A):** marrom areia profundo — títulos, texto de botão secundário, superfície de tooltip. É a "tinta" da marca.
- **On-surface (#4A3B2E):** areia queimada — texto corrido. Um passo mais escuro que o marrom da marca, porque o app é lido sob luz direta e o corpo de texto não pode desmaiar.
- **Secondary (#6B5745):** taupe arenoso — metadados, legendas, abas inativas. Foi escurecido em relação ao taupe original do brief, que reprovava em AA sobre o fundo areia.
- **Sand-action (#7E6852):** areia pisada — fundo do botão primário. Ação principal é sóbria, não colorida.
- **Tertiary (#35719F):** azul quadra — o único acento interativo. Aba ativa, "partida em andamento", botão de sortear. Menos de 5% da superfície, sempre.
- **Accent-blue (#6FA7D8) e accent-yellow (#E8C54D):** as cores da bola. Lado A e lado B do placar; nada mais.
- **Ink-night (#12293D):** azul-noite quase preto — único texto permitido sobre os painéis de placar, onde marrom sujaria a cor da bola.
- **Neutral (#D9C3A3):** areia média — bordas de 1px e selo de nível.
- **Surface (#F6EFE4) / surface-raised (#FFFDF9) / surface-sunken (#EADCC8):** a escada de profundidade inteira. Fundo, card, e faixa recuada (cabeçalho de data no histórico).
- **Success (#4F7A52):** verde-oliva empoeirado — indicador de times equilibrados. Derivado da família quente, não do verde de framework.
- **Error (#A33F2E):** terracota queimada — erro e ação destrutiva. É um vermelho de barro, não um vermelho de alerta de sistema.

Cada par fundo/texto definido em `components` passa em WCAG AA (≥4.5:1) sob luz forte.

## Typography

Uma família só, **Poppins**, com uma pilha de fallback que preserva a métrica geométrica: `Poppins, "Century Gothic", "Segoe UI", system-ui, sans-serif`. Poppins é SIL Open Font License, servida localmente junto ao app — o produto é estático e precisa funcionar sem rede.

Três pesos, distantes: **400** para corpo, **600** para títulos e rótulos de ação, **700** exclusivamente para o placar. O peso 500 é proibido: entre 400 e 600 ele não lê como decisão, lê como indecisão.

A hierarquia não é feita só por tamanho:

- **Placar (`score-display`)** é a única coisa em 96px/700, tracking −0.04em (Poppins tem espacejamento desenhado para texto e precisa apertar muito nesse corpo). Deve caber num dígito duplo sem quebrar em tela de 360px.
- **Números fora do placar** — nível, média do time, contagem de presentes, resultado no histórico — usam `numeric-md` com algarismos tabulares. É o que faz colunas de nível ficarem alinhadas e placares antigos não dançarem na lista.
- **Rótulos em caixa alta** (`label-caps`, `score-label`) só existem com tracking ≥0.1em. Poppins em caixa alta e espacejamento normal parece defeito.
- **Entrelinha varia por corpo**: 1.0 no placar, 1.15–1.3 nos títulos, 1.55–1.6 no corpo.

Nome de jogador é o dado mais frequente da tela e nunca fica abaixo de `body-md` (15px). Nunca centralize texto corrido — só o placar é centralizado.

## Layout

Mobile-first e de coluna única até 768px; acima disso, coluna central com máximo de 1200px e o mesmo ritmo, apenas com mais respiro lateral. No desktop a navegação migra para o lado esquerdo; no celular fica embaixo, com 62px de altura mais a safe-area.

A escala de espaçamento é base 4/8 (4, 8, 12, 16, 24, 32). Não invente valores fora dela.

Densidade é **variada de propósito**: listas de jogadores e check-in são densas (linhas de 48px, separadas por hairline, sem card por item); a Home e o Sorteio são esparsos (poucos blocos grandes, 24px de respiro entre eles). Essa diferença é a hierarquia — não use a mesma folga em toda tela.

Regra de toque: **qualquer alvo tem no mínimo 48×48px**. No placar, a área de toque é o painel inteiro do time, não um botão dentro dele.

Card é para objeto discreto e comparável — time sorteado, partida no histórico, resumo da última partida. Lista de jogadores **não** é card por jogador: é lista com hairline.

## Elevation & Depth

Profundidade é feita por **camadas tonais e hairlines**, não por sombra. A escada é: fundo areia (`surface`) → faixa recuada (`surface-sunken`) → card creme (`surface-raised`), separados quando necessário por 1px de `neutral`.

Sombra existe em exatamente dois lugares, e sempre quente — nunca preto neutro:

- **Card em repouso:** `0 1px 2px rgba(92,74,58,.06)`. Quase invisível, só desgruda o creme do areia.
- **Elementos realmente flutuantes:** barra de navegação inferior `0 -2px 12px rgba(92,74,58,.10)`; modal `0 8px 32px rgba(92,74,58,.14)`. Luz sempre vindo de cima.

Nada além disso recebe sombra. Um card parado não está flutuando.

## Shapes

O raio é **hierárquico**, e a hierarquia comunica escala: quanto maior a superfície, mais macio o canto.

- **12px** — botões, campos, itens de lista tocáveis.
- **16px** — cards (jogador, time, partida).
- **24px** — painéis de placar e áreas de tela cheia.
- **full** — selos de nível, chips de presença, avatares.

Borda é sempre 1px em `neutral`, nunca mais grossa. Borda e sombra não coexistem no mesmo elemento: card usa sombra mínima, campo e chip usam borda. Foco de teclado é um contorno de 2px em `tertiary` com 2px de deslocamento — visível, e a única outra aparição do azul fora do estado "ao vivo".

## Components

**Botões.** Primário (areia pisada) é a ação óbvia da tela e existe no máximo um por tela. Secundário é creme com borda e texto marrom. `button-live` (azul quadra) é reservado para começar ou continuar algo em andamento — Sortear, Iniciar partida — e nunca aparece na mesma linha que o primário. `button-warning` (amarelo) é para ação reversível com consequência: refazer sorteio, zerar placar. `button-danger` (terracota) só para exclusão definitiva, e sempre com confirmação.

**Chips e selos.** Nível é chip circular com número em algarismo tabular sobre areia média — discreto, sem escala de cor por nível. Presença usa dois chips: presente (azul pastel) e ausente (areia recuada); o estado nunca é comunicado apenas por cor, sempre também por rótulo ou ícone de check.

**Sorteio.** Cada time é um card com nome, jogadores com nível individual, média do time em `numeric-md` e o selo de equilíbrio (`badge-balance`, verde-oliva) quando a diferença entre médias está dentro da tolerância. Fora da tolerância, o selo vira texto em `secondary` — não vira vermelho: um sorteio desigual não é um erro.

**Placar.** Dois painéis do mesmo tamanho, azul e amarelo, ocupando a tela; toque no painel soma ponto; desfazer fica fora dos painéis, como botão secundário. Nome do time em `score-label` em caixa alta acima do número.

**Histórico.** Agrupado por data, com o cabeçalho de data em `card-sunken` grudado no topo ao rolar. Cada partida é um card com times, resultado em algarismo tabular, participantes e observação quando houver.

**Navegação inferior.** Seis abas, rótulo sempre visível em `label-nav` (nunca só ícone), aba ativa em `tertiary` com o rótulo em 600.

**Movimento.** Uma duração para mudança de estado (150ms) e uma para transição de tela e modal (220ms), com `cubic-bezier(.2,.8,.3,1)` ao entrar e `ease-in` ao sair. **O que não anima:** listas ao rolar, cards ao aparecer, e o número do placar — a contagem precisa ser instantânea para o toque parecer rápido. Respeite `prefers-reduced-motion`.

## Do's and Don'ts

- Do usar `sand-action` para a ação principal e reservar o azul `tertiary` para "em andamento / ativo".
- Don't colorir mais de um elemento por tela com azul; se duas coisas parecem merecer, nenhuma merece.
- Do comunicar presença, nível e equilíbrio com cor **mais** rótulo — o app é usado sob sol e por daltônicos.
- Don't usar o azul e o amarelo da bola fora do placar, exceto azul como estado ativo e amarelo como alerta reversível.
- Do manter algarismos tabulares em todo número: placar, nível, média, contagem.
- Don't introduzir o peso 500 do Poppins nem um quarto peso; a hierarquia é 400/600/700.
- Do usar hairline de 1px em `neutral` para separar itens de lista, em vez de transformar cada item em card.
- Don't aplicar sombra em card parado, nem sombra preta neutra em lugar nenhum — sombra é sempre `rgba(92,74,58,…)`.
- Do respeitar o alvo mínimo de 48px e usar o painel inteiro como área de toque no placar.
- Don't centralizar texto corrido; só o placar é centralizado.
- Do escurecer o texto antes de aumentar a saturação quando algo parecer fraco — a paleta é pastel por decisão.
- Don't usar `#FFFFFF`, `#000000` ou qualquer cinza com R=G=B; todo neutro deste sistema é quente.
- Don't adicionar ícones ou ilustrações de praia (onda, coqueiro, sol, prancha); a única referência literal é a bola do símbolo.
