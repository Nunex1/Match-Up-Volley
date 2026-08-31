# Quadra — histórico do desenvolvimento

Registro do que foi construído, por que cada decisão foi tomada, o que foi
efetivamente testado e o que ficou pendente.

Documento de referência do projeto. Para **usar** o app veja o
[README](README.md); para **conectar o banco** veja o [SUPABASE.md](SUPABASE.md);
para o **sistema visual** veja o [DESIGN.md](DESIGN.md).

**Estado atual:** aplicação completa e funcional, com fundação de dados em
PostgreSQL pronta e testada, aguardando apenas a criação do projeto Supabase.

| | |
|---|---|
| JavaScript | 7.637 linhas em 32 arquivos |
| SQL (migrations) | 770 linhas em 4 arquivos |
| CSS | 1.223 linhas |
| Documentação | 4 arquivos |
| Dependências com build | nenhuma |

---

## Etapa 1 — A aplicação

Construção do organizador completo: cadastro do grupo, check-in, sorteio
equilibrado, placar digital, histórico, calendário e estatísticas.

### Por que estático, sem framework

Três restrições da máquina e do uso decidiram a arquitetura:

- **Sem Node no PATH** — nada de npm, bundler ou etapa de build.
- **Publicação estática** (Netlify), como já é o hábito do projeto 1XI.
- **Uso na quadra**, muitas vezes com sinal ruim de ginásio.

Daí: scripts clássicos com namespace global `window.Q`, carregados em ordem
pelo `index.html`, e um service worker para o app abrir offline.

### Camadas

```
js/core/     regras de negócio  — não conhecem o DOM
js/ui/       componentes reutilizáveis
js/views/    telas, uma por arquivo
```

Regra que nunca foi quebrada: **nenhuma tela fala com o banco diretamente.**

### O algoritmo de sorteio

O ponto central do produto. Não é sorteio aleatório nem ordenação do melhor
para o pior:

1. **Quem joga** — se sobra gente, quem esperou antes entra primeiro.
2. **Centenas de combinações** por guloso aleatorizado + busca local por trocas.
3. **Função de custo** multi-critério, com os pesos na ordem de prioridade
   pedida:

   | Critério | Peso |
   |---|---|
   | Diferença entre o time mais forte e o mais fraco | 10,0 |
   | Desvio das forças em relação à média | 5,0 |
   | Concentração de jogadores PRO no mesmo time | 4,0 |
   | Concentração de iniciantes no mesmo time | 2,5 |
   | Repetição de companheiros recentes | 0,8 |

4. **Escolha entre as ~12% melhores**, não a matematicamente ótima — é isso
   que mantém variedade sem perder equilíbrio.

**Medições reais** (14 jogadores, 2 times de 6, centenas de execuções):

- diferença de força entre os times: **0 ou 1 ponto em 100%** dos sorteios
- **110 formações distintas** em 120 sorteios
- repetição de duplas recentes: cai de ~48% para **~39%**
- com 4 PROs em 3 times: **nunca** mais de 2 juntos (o mínimo matemático)
- rotação justa: quem esperou entrou em quadra em **20/20** sorteios seguintes

### Verificado nesta etapa

13 rotas renderizando sem erro; check-in atualizando sem re-render da lista;
vantagem de 2 pontos respeitada (25×24 não fecha, 26×24 fecha); toque longo
abrindo correção sem somar ponto; backup exportando e restaurando íntegro; e
**tudo sobrevivendo ao recarregamento**, inclusive partida em andamento.

### Correções feitas durante a verificação

- **Excluir jogador apagava o histórico dele.** Passaram a existir snapshots de
  nome e nível em `teams` e `checkIns`, e a exclusão só limpa dias sem sorteio
  confirmado.
- **Piscada de tema errado a cada abertura.** O IndexedDB é assíncrono demais
  para a primeira pintura; o tema passou a ser espelhado em `localStorage` e
  aplicado por script no `<head>`.

---

## Etapa 2 — Sistema visual "Areia Batida"

Aplicação do `DESIGN.md` ao app inteiro. O CSS foi reescrito do zero.

### O que mudou de fato

- **Paleta quente e clara** — fundo areia `#F6EFE4`, cards creme `#FFFDF9`,
  tinta marrom `#5C4A3A`. Tema claro virou o padrão; o escuro passou a ser
  conforto noturno na mesma família, não uma segunda identidade.
- **Poppins servida localmente** — subsets latin e latin-ext dos pesos
  400/600/700 (~40KB), com a licença SIL OFL junto. Sem dependência de rede.
- **Nível perdeu a escala de cor** — virou número tabular sobre areia. A barra
  de distribuição usa escada tonal da mesma matiz, sempre com rótulo.
- **Times perderam cor própria** — azul e amarelo ficaram exclusivos dos dois
  lados do placar.
- **Listas viraram bloco único com hairline**, em vez de um card por jogador.
- **Botões ganharam semântica** — areia para ação principal, azul-quadra para
  "sortear/iniciar", amarelo para ações reversíveis, terracota só para excluir.
- **Sorteio desigual deixou de ser vermelho** — perde o selo verde e vira texto
  neutro, porque não é erro.
- **O número do placar não anima mais** — a contagem precisa parecer instantânea.
- **Navegação virou seis abas**, com barra lateral no desktop.

### Verificado

**Os 16 pares de cor/fundo passam em WCAG AA** (o menor é 4,88:1). Placar
conferindo com os tokens: painéis `#6FA7D8` e `#E8C54D`, texto `#12293D`,
96px/700, raio 24px, sem animação, dígito duplo cabendo a 360px.

### Correções feitas durante a auditoria

- alvos de 40px em botões pequenos, segmentos e chips → **48px**;
- dias do calendário abaixo de 48px → card sangrando até a borda abaixo de 420px;
- **sombra preta neutra no tema escuro** → trocada por marrom escuro, já que o
  sistema proíbe preto neutro "em lugar nenhum".

### Duas contradições do DESIGN.md que exigiram decisão

1. O token `label-nav` pede peso **500**, mas a prosa proíbe 500 em dois
   lugares. Seguiu-se a prosa: aba inativa em 400, ativa em 600.
2. A prosa pede **seis abas**; a especificação original do produto listava
   cinco. Ficaram seis, com **Jogadores** promovido da gaveta.

---

## Etapa 3 — Ajustes de fluxo

### Check-in

Removido o campo **"Jogadores por time"**. A escolha do tamanho do time passou
a acontecer **exclusivamente na tela de sorteio**, depois do clique em
"Sortear times".

Os indicadores **Times** e **Aguardando** permaneceram, calculados a partir do
padrão salvo — sem exibir nem permitir editar o tamanho do time ali.

O botão "Sortear times" ganhou critério novo: libera com **8 presentes**, o
mínimo para existir algum sorteio possível, já que o menor time configurável é
4. A lista de tamanhos foi movida para `Draw.TEAM_SIZE_OPTIONS`, para as duas
telas não divergirem.

### Tela de partida

Removida a opção **"Excluir partida"**. Restaram "Reabrir partida" /
"Voltar ao placar" e "Alterar a data". A função `deleteMatch` continua no store
porque é usada ao excluir um sorteio ou um dia inteiro.

### Placar com 3 times

Cada confronto passou a ser **uma partida própria** no modelo de dados. Com 3
times ou mais, aparece um seletor (A×B, A×C, B×C) usando o mesmo componente
segmentado das outras telas. Com 2 times ele não é renderizado.

Trocar de confronto **navega para a partida daquele par** — por isso nomes,
pontuação, sets e estado vêm todos do registro certo, sem mistura possível.
Combinações inválidas são impossíveis por construção: as opções são pares, não
dois seletores independentes.

**Testado:** 5×3 em A×B, troca para A×C (abriu zerado), 0×2 ali, volta para
A×B — continuava 5×3. Sets também isolados. Selecionar um confronto já
encerrado pede confirmação para reabrir, em vez de corromper o resultado.

---

## Etapa 4 — Fundação de dados: PostgreSQL + Supabase

Migração da persistência para um banco de verdade, com o PostgreSQL como fonte
oficial.

### Os dois modos

O app roda em dois modos, e a tela de Configurações sempre diz em qual:

| Modo | Significado |
|---|---|
| 🟢 `remote` | PostgreSQL é a fonte oficial; dados em qualquer aparelho |
| 🟡 `degraded` | Configurado, mas o banco não respondeu; exibindo cache com aviso |
| ⚪ `local` | Sem configuração; IndexedDB como antes, sem sincronizar |

O modo local existe para **não quebrar o que já funcionava**. É degradação
consciente, não o modo de produção.

### O caminho dos dados

```
banco  →  serviços  →  repositório  →  store  →  tela
tela   →  store     →  repositório  →  serviços  →  banco  →  confirmação
```

**A ordem foi invertida.** Antes o store atualizava a memória e depois gravava.
Agora grava primeiro e só reflete na tela após a confirmação do banco. Se
falhar, o estado anterior permanece e o erro aparece.

### Estrutura criada

```
supabase/migrations/   4 arquivos, 770 linhas de SQL
js/data/               config, client, mapper, repo
js/services/           7 serviços, uma porta por assunto
vendor/supabase.js     SDK vendorizado (212KB, sem npm)
js/views/auth.js       tela de entrada
```

**12 tabelas:** `profiles` · `players` · `game_sessions` · `guests` ·
`attendance` · `draws` · `teams` · `team_players` · `matches` · `scores` ·
`app_settings` · `audit_log`

### Garantias que ficaram no banco, não no frontend

- **Presença é da sessão, não do cadastro.** O nível permanente vive só em
  `players.level` e nenhum sorteio o altera.
- **Snapshots preservam o histórico.** `team_players` e `attendance` guardam
  nome e nível do momento; a FK do jogador é `on delete set null`.
- **Sem registro órfão.** Presença sem jogador, time sem sessão, partida com
  time inexistente e placar sem partida são recusados por foreign key.
- **Um time não pode enfrentar a si mesmo** — check constraint.
- **`updated_at` é carimbado por trigger**, nunca informado pelo cliente.
- **Auditoria de nível** — quem mudou, de quanto para quanto, quando.
- **Sorteio é transacional** (`create_draw`): ou grava tudo, ou nada.
- **Ponto é somado dentro do banco** (`increment_score`), sobre o valor
  corrente da linha.
- **RLS ligado nas 12 tabelas**, com policies por operação. Exclusão só para
  `admin`. Nenhuma tabela foi liberada "para funcionar".

### Erro nunca vira lista vazia

Se o banco não responder, o app mostra a última cópia local **com aviso
explícito** e recusa gravações, em vez de fingir que salvou. O cache nunca
sobrescreve o banco.

### Como isso foi testado sem um projeto Supabase

Subiu-se um **PostgreSQL 16 real em Docker** e escreveu-se um emulador de
PostgREST em Python. O caminho testado foi completo:

```
navegador → supabase-js → HTTP → SQL de verdade
```

**Cenário obrigatório — 13 de 13.** Antes de cada recarga, o IndexedDB e o
localStorage foram **destruídos**, para provar que os dados vinham do banco:

| Verificação | Resultado |
|---|---|
| Gabriel no nível 3 | volta do banco automaticamente |
| Lucas no nível 4 | nível preservado |
| Presença na sessão | 12 presentes, íntegro |
| Times sorteados | composição e forças idênticas (19/20) |
| Placar 7×4 | preservado |

**19 testes de comportamento do schema**, direto no Postgres: duplicata
bloqueada, nível fora de 1–5 rejeitado, `updated_at` avançando sozinho,
auditoria registrando `3 → 4`, presença órfã barrada, **sorteio inválido com
rollback total**, time contra si mesmo bloqueado, histórico sobrevivendo à
exclusão do jogador.

**Concorrência:** 10 pontos disparados em paralelo → placar de 7 para 17,
**nenhum ponto perdido**. Um "ler-somar-gravar" ingênuo teria perdido pontos.

**Banco fora do ar:** servidor derrubado e app recarregado → 12 jogadores do
cache com aviso, e gravação falhando explicitamente sem apagar nada.

### Dois bugs reais que os testes pegaram

1. **Índice único parcial não funciona com upsert.** As constraints de presença
   eram `where player_id is not null`, e o `ON CONFLICT` não consegue usá-las.
   Trocadas por unique simples — funciona porque `NULL` nunca colide em
   PostgreSQL, então convidados continuam livres.
2. **`AbortError` classificado como "unknown".** Chega embrulhado no formato do
   PostgREST, sem `name`. Detecção corrigida, mais atalho para quando o
   navegador está offline.

### Decisões que valem registro

**Deduplicação com nome normalizado.** `" GABRIEL "` e `"gabriel"` são o mesmo
valor para o índice único. Se existir cadastro **inativo** com o mesmo nome, o
app oferece **reativar** em vez de duplicar. Dois jogadores ativos e
homônimos são recusados — a saída é diferenciar ("João P." / "João S.").
É uma escolha discutível, tomada porque dois nomes idênticos numa tela de
sorteio são indistinguíveis na prática.

**O log ponto-a-ponto ficou local.** É o buffer do "Desfazer" do placar, um
recurso do aparelho. O placar em si vive no PostgreSQL. Consequência: abrir em
outro celular no meio do set mostra o placar certo, mas sem histórico de
desfazer.

**A chave anon vai para o cliente — e tudo bem.** Ela é pública por natureza;
quem protege os dados é o RLS. O app tem salvaguarda: se detectar uma
`service_role` no config, recusa a conexão em vez de subir exposto.

---

## Etapa 5 — Tela de entrada (MatchUp Volley)

Implementação do design `MatchUp Volley Login v2` vindo do projeto do Claude
Design. A tela anterior era um formulário simples dentro do shell do app; a
nova é uma tela própria, com quatro estados no mesmo cartão.

### O que mudou

| Antes | Agora |
|---|---|
| Entrar e criar conta alternados por um botão de texto | Abas segmentadas, com o estado selecionado anunciado por `aria-selected` |
| Sem recuperação de senha | Fluxo completo: pedir link → confirmação de envio |
| Senha sempre oculta | Botão de mostrar/ocultar, alvo de 48×48 |
| Sem indicação de força da senha | Barra em quatro faixas, **sempre** com rótulo ao lado |
| Barra de título e navegação vazias aparecendo atrás | `body.auth-mode` esconde as duas e zera o recuo da lateral |
| Mínimo de 6 caracteres | Mínimo de 8, como diz o campo |

Trocar de painel preserva o que já foi digitado (`sync()` antes de cada
`render()`), e a senha nunca é escrita no HTML: os campos são preenchidos por
JavaScript depois da montagem.

### Onde o design e o DESIGN.md discordaram

O arquivo de design é mais novo, mas o sistema visual é a fonte da verdade do
projeto. A regra adotada: **o design decide estrutura, estados e movimento; o
DESIGN.md decide valor de cor, peso de fonte e as proibições estruturais.**

| Ponto | Design | Decisão |
|---|---|---|
| Rótulos de campo | peso 500 | 600 — o 500 é proibido e nem é baixado |
| Cartão | borda **e** sombra | só sombra (`--sh-modal`); as duas não coexistem no sistema |
| Botão principal | gradiente marrom próprio | gradiente `--sand-action → --primary`, os tokens que já existiam |
| Cores cruas (`#8A7767`, `#EAE0D1`…) | literais | mapeadas para tokens, para o tema escuro continuar funcionando |
| Nome do produto | "MatchUp Volley" | mantido como no design — **o resto do app ainda diz "Quadra"** |

Cinco pares de token nasceram aqui porque precisam de valor próprio no escuro,
onde não podem simplesmente acompanhar `--primary`: `--auth-sky-*` (a luz do
fundo), `--auth-seal-*` (o selo do logo, que precisa continuar escuro),
`--auth-cta-*` (a ação principal, que não pode clarear) e `--pw-*` (força da
senha).

### O truque do logo

O `assets/logo-bola.png` é preto sobre branco. Dentro do selo ele recebe
`filter: invert(1)` e `mix-blend-mode: screen`: invertido vira bola clara sobre
preto, e `screen` descarta o preto — sobra só a bola sobre o gradiente. O
`isolation: isolate` prende a mistura ao selo em vez de deixá-la vazar para a
página. Por isso o selo precisa ser escuro nos dois temas.

### Um bug antigo que apareceu aqui

A barra de força não saía do zero. A causa não estava na tela nova:

```css
@media (prefers-reduced-motion: reduce) { * { transition-duration: .01ms !important } }
```

Com uma duração quase-zero o Chrome registra a transição e nunca a executa — a
propriedade fica **congelada no valor inicial**. Valia para toda transição do
app, não só para a barra. Trocado por `0s`; nada no projeto escuta
`transitionend`, então desligar de vez é seguro.

### O que foi verificado

Medido no DOM, com o app rodando contra o Supabase real:

- os quatro painéis montam, e trocar de painel preserva e-mail, nome e senha;
- validação de campo vazio e de senha curta, e o recado some ao corrigir;
- medidor de força nas quatro faixas — 28% / 55% / 78% / 100%, cor e rótulo;
- mostrar/ocultar senha, com `aria-pressed` e rótulo acompanhando;
- `resetPasswordForEmail` de verdade → painel "Link enviado" com o e-mail;
- contraste AA nos dois temas (o pior par ficou em 5,15:1);
- alvos de toque: campos e abas em 56px, botão do olho em 48×48;
- sem rolagem horizontal em 360, 375 e 1280 de largura;
- nenhum erro no console.

Não verificado: aparência em pixels, pela mesma limitação de sempre — o painel
de navegador deste ambiente não compõe frames.

---

## Etapa 6 — Check-in: "Marcar todos" e "Limpar"

O pedido era deixar as duas ações mais rápidas. A análise mostrou que o
problema não era velocidade: **elas não funcionavam.**

### O bug que estava embaixo

A tela declara `skipAutoRefresh: true` para o store não re-renderizar a lista
inteira a cada presença marcada — o toque tem de ser instantâneo e a rolagem
não pode pular. Só que o roteador implementa isso assim:

```js
function refresh() {
  if (current.view.skipAutoRefresh) return;   // <- sai aqui
  render();
}
```

E a tela chamava `Router.refresh()` para as suas próprias repinturas
deliberadas. Resultado: **oito chamadas mortas** no mesmo arquivo. Medido no
navegador, com 12 jogadores:

| Ação | O que acontecia |
|---|---|
| Marcar todos | gravava as 12 presenças no banco e **a tela não mudava nada** — 0 marcados, "0 presentes" |
| Limpar | idem |
| Busca | digitar não filtrava a lista |
| Adicionar / editar / promover / remover convidado | idem |

Quem chama `refresh()` de fora (o store, via `app.js`) continua sendo ignorado
— era esse o objetivo. Quem repinta por vontade da tela agora usa uma função
própria, `rerender()`, que reconstrói só o `#view` e **preserva a rolagem**.

### As duas ações, agora

Uma mudança de estado, uma repintura, uma requisição:

| | Marcar todos | Limpar |
|---|---|---|
| Estado | `markAllPresent(dia, refs)` | `clearPresence(dia)` |
| Requisições | **1** `upsert` em lote | **1** `DELETE ... eq(session_id)` |
| Tela | pinta antes de chamar o banco | idem |
| Falha | estado anterior volta, aviso discreto | idem |
| Repetido | 0 requisições | 0 requisições |

O `DELETE` filtrado por sessão vale mais que apagar por lista de ids: some
também com linhas que este aparelho nunca conheceu — presença marcada de outro
celular, por exemplo.

### Otimista, mas sem atropelar

As duas são a única exceção à regra "persiste primeiro" do resto do store, e é
deliberada: marcar trinta presenças não pode fazer o dedo esperar a rede. O que
segura a exceção:

- **fila** — dois lotes nunca correm em paralelo sobre as mesmas linhas;
- **diferença de estado** — o lote que não muda nada não vira requisição, então
  cinco toques seguidos em "Marcar todos" fazem uma gravação só;
- **geração** — o desfazer de um lote que falhou só se aplica se ninguém pediu
  outra coisa nesse meio-tempo. Sem isso, um "Marcar todos" que falhasse depois
  de o usuário já ter limpado o dia ressuscitaria o que ele acabou de apagar;
- **chave (dia, tipo, referência)** — a reconciliação com o que o banco
  devolveu casa por essa chave, não por id. É o mesmo par único que o
  PostgreSQL já garante em `attendance_session_player_uniq` e
  `attendance_session_guest_uniq`, então duplicata não nasce nem no estado nem
  na tabela.

Uma trava de tela (`bulkBusy`) chegou a existir e **foi removida**: ela barrava
intenção diferente, não requisição repetida — "Limpar" logo depois de "Marcar
todos" se perdia. A fila e a diferença de estado resolvem melhor.

### Presença virou índice

`isPresent` varria `state.checkIns` inteiro a cada chamada. A tela chama a
função uma vez por linha **e duas vezes por comparação da ordenação** — trabalho
quadrático em grupo grande. Agora existe `presentSet(dia)`: um `Set` de
`'kind:refId'` memorizado por um carimbo de escrita.

É valor **derivado** de `state.checkIns`, que continua sendo a fonte única. Não
é um segundo estado guardado em paralelo — contador, checkboxes, distribuição
por nível, nível médio, número de times, quem aguarda e o mínimo para sortear
saem todos dali.

### O que foi verificado

Num harness local temporário (o app real exige login no Supabase), com 12
jogadores semeados:

- Marcar todos: tela completa em **5,6 ms**, 1 requisição, 12 linhas;
- Limpar: tela completa em **0,5 ms**, 1 requisição;
- contador, nível médio, distribuição por nível, times, aguardando e o botão de
  sortear mudam juntos, na mesma repintura;
- com "ana" na busca, "Marcar todos" marcou os **12**, não a 1 linha visível;
- 5 cliques seguidos em "Marcar todos": **0** requisições;
- banco recusando: estado anterior volta e aparece o aviso;
- persistiu através de recarga da página; 0 duplicatas;
- toggle individual e ordenação (presentes primeiro) intactos.

Não verificado: aparência em pixels — o painel de navegador deste ambiente não
compõe frames. O design da tela não foi tocado.

---

## Etapa 7 — Placar: o número muda no toque

### A causa exata do atraso

`addPoint` só pintava dentro do `.then`:

```js
S.point(...).then(function (res) { paint(cur); });   // o número esperava a rede
```

E `S.point` esperava, em sequência: criar o set (ida ao banco no primeiro
ponto), `increment_score` (RPC), e o log de desfazer no IndexedDB. Só depois o
número mudava.

Medido com 300 ms de latência simulada, do `pointerup` até o texto do número
mudar (MutationObserver):

| | Antes | Depois |
|---|---|---|
| Latência do toque | **539 ms** e **1009 ms** | **0 – 0,9 ms** |
| 41 toques seguidos | 41 requisições | **2** |

Com o banco desligado o mesmo caminho levava 0,7 ms — o custo era 100 % espera
de rede, não código.

### O que mudou

`point()` virou **síncrona de propósito** — não devolve mais Promise. O estado
muda, a view pinta, e a gravação sai depois por uma fila. Entre o dedo e o
número não existe mais nenhuma operação assíncrona.

A soma continua acontecendo **dentro do banco** (`increment_score`, sobre o
valor corrente da linha): é o que permite dois celulares apontarem o mesmo jogo
sem um sobrescrever o ponto do outro. O que mudou foi só quem espera.

Três peças seguram a exceção à regra "persiste primeiro" do resto do store:

- **fila** — as gravações saem em ordem, nunca em paralelo sobre a mesma linha;
- **soma** — toques que chegam com uma requisição no ar viram UMA requisição
  com o delta somado. Sem timer e sem debounce: o delta é acumulado no instante
  do toque e sai assim que o canal abre, então nenhum ponto se perde;
- **geração** — cada mudança local do set incrementa um contador; a resposta só
  é adotada se a geração ainda bater. É isso que impede uma resposta antiga de
  fazer o número voltar. Verificado: com quatro toques durante requisições em
  voo, a sequência pintada foi 1, 2, 3, 4 — nunca regrediu.

`closeSet`, `undoLastPoint`, `editSet` e `resetCurrentSet` passaram pela mesma
fila, senão brigariam com os pontos pendentes pela mesma linha. Desfazer é um
delta negativo; correção manual é valor absoluto e por isso **descarta** os
deltas ainda não enviados daquele set — somá-los por cima do número corrigido
daria total errado.

### Por que continua no `pointerup`

A tela já usava Pointer Events, não `onClick` — não havia atraso de 300 ms para
eliminar. Pontuar no `pointerdown` foi avaliado e **recusado**: o toque longo
(550 ms) abre o menu de correção, então pontuar na descida marcaria ponto
**e** abriria o menu. Verificado: segurar 900 ms abre o menu e não pontua.

Um toque real dispara `pointerdown` + `pointerup` + `click`. Como só o
`pointerup` pontua, não há contagem dupla — verificado com touch, mouse e
caneta. `pointercancel` (rolagem, gesto do sistema) não pontua.

O número nunca teve transição nem animação no CSS — o `DESIGN.md` já proíbe
("o número do placar não anima"). Nada a remover ali.

### Testes executados

Em harness local temporário, com banco simulado de 300 ms:

um toque no A · um toque no B · 10 toques rápidos no A · 10 no B · alternância
rápida A/B · mouse · caneta · touch · toque longo · `pointercancel` · desfazer
depois de vários toques · encerrar set pelo botão · set empatado recusado ·
fechamento automático em 25 · persistência após recarregar a página.

Em todos: tela = estado = banco ao fim da fila, nenhum toque perdido, nenhum
contado duas vezes, 42 registros de desfazer para 42 pontos. Regras de melhor
de 3, pontos por set, vantagem, nomes de time e layout não foram tocados.

---

## Etapa 8 — O ampulheta gigante do Sorteio

### O que era

Um ícone marrom enorme no card de sorteio confirmado, entre os times e a linha
"Esperando: …". Não era placeholder, container decorativo, background nem
pseudo-elemento: era **o próprio `<svg>` do ícone**, renderizado em
**311 × 311 px**.

`Q.Icon()` emite `<svg viewBox="0 0 24 24">` **sem `width` e sem `height`**. O
tamanho de cada ícone vem do CSS, por contexto — `.btn svg`, `.badge svg`,
`.iconbtn svg`, `.empty svg` e afins. Mas a linha usava o ícone solto dentro de
`<small class="dim">`, e **não existe regra para `svg` nesse contexto**. Sem
dimensão intrínseca, o navegador cai no padrão de elemento substituído: largura
100 % do container e altura pelo aspecto 1:1 do viewBox. Daí o quadrado. O
marrom é o `currentColor` herdado de `.dim` (`--secondary`, #6B5745) sobre o
creme do card.

### A remoção

Uma linha em `js/views/sorteio.js`:

```js
- '<div style="margin-top:10px"><small class="dim">' + Icon('hourglass') + ' Esperando: ' +
+ '<div style="margin-top:var(--s-md)"><small class="dim">Esperando: ' +
```

Nada mais segurava espaço — sem `height`, `min-height`, `padding`, `gap`,
`aspect-ratio` ou wrapper vazio. O `<div>` que sobrou tem exatamente a altura da
linha de texto. O `10px` virou `--s-md` (12px) só para o respiro cair na escala
4/8 do sistema, como o resto da tela.

| | Antes | Depois |
|---|---|---|
| Altura do card (celular) | 1237 px | **922 px** |
| Bloco "Esperando" | 341 px | **23 px** |
| SVG na linha | 311 × 311 px | não existe mais |

Medido em 375, 768 e 1440 px de largura: bloco sempre 23 px, respiro de 12 px
até os times e 16 px até o botão, sem rolagem horizontal. Times, níveis, forças
(18 × 17), nomes e o botão "Iniciar partida" (cria a partida e vai para o
placar) intactos.

### O mesmo defeito mora em mais dois lugares

Não foram tocados — estavam fora do pedido — mas são a mesma causa:

| Onde | Contexto | Tamanho |
|---|---|---|
| `sorteio.js` — card "Próximos" do preview | `Icon('hourglass')` dentro de `<h2>` | 97 px |
| `estatisticas.js` — 4 títulos de card | `Icon(icon)` dentro de `<h2>` | 159 a 241 px |

A correção de raiz seria uma regra de tamanho para ícone solto em texto (algo
como `.card h2 > svg, small > svg { width: 1em; height: 1em }`), ou dar
dimensão padrão no próprio `Q.Icon()`. Fica registrado para quando for pedido.

---

## Pendências e limitações conhecidas

| Item | Situação |
|---|---|
| **Criar o projeto Supabase** | Depende da sua conta. Ver [SUPABASE.md](SUPABASE.md) |
| **Realtime** | Implementado e ligado por padrão, **não testado** — o emulador não fala WebSocket. `realtime: false` desliga |
| **Policies RLS em execução** | Sintaxe validada (aplicaram sem erro), mas o comportamento real só aparece com o Supabase Auth de verdade |
| **Aparência em pixels** | Nunca verificada por captura de tela — o painel de navegador deste ambiente não compõe frames. Estrutura, contraste e alvos de toque foram medidos por DOM |
| **Supabase Storage** | Não usado ainda; a arquitetura permite quando houver imagens |

---

## Caminho até aqui, em ordem

1. **Aplicação completa** — check-in, sorteio equilibrado, placar, histórico,
   calendário, estatísticas, PWA offline.
2. **Sistema visual Areia Batida** — CSS reescrito, Poppins local, AA em todos
   os pares de cor.
3. **Ajustes de fluxo** — tamanho do time só no sorteio, exclusão de partida
   removida, seletor de confronto para 3 times.
4. **Fundação de dados** — PostgreSQL como fonte oficial, 12 tabelas, RLS,
   migrations versionadas, camada de serviços.
5. **Tela de entrada** — login, cadastro e recuperação de senha em quatro
   estados, sobre os tokens do sistema visual.
6. **Check-in em lote** — repintura consertada, "Marcar todos" e "Limpar"
   otimistas, uma requisição cada.
7. **Placar instantâneo** — ponto aplicado e pintado no mesmo toque, gravação
   em fila com soma de deltas e proteção contra resposta atrasada.
8. **Sorteio compacto** — removido o `<svg>` sem dimensão que ocupava 311 px no
   card de sorteio confirmado.

O objetivo declarado na etapa 4 não era apenas sobreviver ao refresh, e sim
deixar base para histórico por jogador, estatísticas, ranking, desempenho e
análise das partidas. As tabelas e os índices já suportam essas consultas.
