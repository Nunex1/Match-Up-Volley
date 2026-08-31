# Quadra — organizador de vôlei recreativo

App web para organizar o jogo de vôlei do grupo: quem chegou, sorteio de times
equilibrados, placar durante a partida e histórico completo.

Feito para ser aberto no celular, na beira da quadra, **em pé e sob sol forte** —
daí o visual claro, os alvos grandes e o placar enorme. Funciona offline e pode
ser instalado como aplicativo.

---

## Como rodar

**Teste local** (na pasta do projeto):

```bash
python -m http.server 8123
```

Depois abra `http://localhost:8123`. Um servidor é necessário — abrir o
`index.html` direto pelo `file://` faz o Chrome bloquear o banco de dados.

**Publicar** (Netlify, GitHub Pages, qualquer host estático): suba a pasta
inteira. Não há build, dependências nem back-end.

**Usar no celular**: abra o endereço publicado no navegador e escolha
"Adicionar à tela de início". O app passa a abrir em tela cheia e funciona sem
internet — útil em ginásio com sinal ruim.

---

## Arquitetura

Três camadas separadas, sem framework e sem etapa de build:

```
index.html            shell + ordem de carregamento
css/app.css           sistema visual Areia Batida (tokens, componentes, temas)
fonts/                Poppins 400/600/700 (SIL OFL) servida localmente
assets/logo-bola.png  símbolo da marca, usado na tela de entrada
vendor/supabase.js    SDK do Supabase (sem npm, sem build)
DESIGN.md             o sistema visual em si — fonte da verdade do design
SUPABASE.md           como conectar o banco (passo a passo)
MULTITENANT.md        arquitetura multiusuário: grupos, papéis e RLS

supabase/migrations/  esquema do PostgreSQL versionado em SQL

js/data/              CONEXÃO COM O BANCO
  config.js           URL e chave anon (nunca a service_role)
  client.js           cliente Supabase, auth, tradução de erros
  workspace.js        grupo ativo, papéis e troca de grupo
  mapper.js           snake_case do banco  <->  camelCase do app
  repo.js             decide entre banco (oficial) e cache local

js/services/          UMA PORTA POR ASSUNTO
  playerService · sessionService · attendanceService
  drawService   · matchService   · scoreService · settingsService

js/core/              REGRAS DE NEGÓCIO — não conhecem o DOM
  db.js               IndexedDB (cache quando há banco; banco quando não há)
  store.js            estado em memória, repositórios e mutações
  draw.js             algoritmo de sorteio equilibrado
  stats.js            estatísticas derivadas do histórico
  levels.js           catálogo dos níveis técnicos
  format.js           datas, números, texto

js/ui/                COMPONENTES REUTILIZÁVEIS
  router.js           navegação por hash, shell, delegação de eventos
  ui.js               folhas modais, formulários, cards, toasts
  icons.js            ícones SVG
  pwa.js              instalação na tela de início e service worker

js/views/             TELAS (uma por arquivo)
  auth                  entrar, criar conta e recuperar senha
  workspaces            escolher e trocar de grupo
  home, checkin, sorteio, placar, historico, calendario,
  estatisticas, players, config

sw.js                 service worker (funcionamento offline)
manifest.webmanifest  instalação como app
icons/                ícone do app (o de 180 é o do iPhone, sem transparência)
```

Regra de ouro: **nenhuma tela fala com o banco diretamente.** O caminho é
sempre o mesmo, nos dois sentidos:

```
banco  →  serviços  →  repositório  →  store  →  tela
tela   →  store     →  repositório  →  serviços  →  banco  →  confirmação
```

A gravação só é refletida na tela **depois** que o banco confirma. Se falhar, o
estado anterior permanece e o erro aparece — nada é mostrado como salvo antes
da hora.

---

## Dados

O app roda em **dois modos**, e a tela de Configurações sempre diz em qual:

**Modo banco (produção)** — com o Supabase configurado, o **PostgreSQL é a
fonte oficial**. Tudo é gravado lá e carregado de lá ao abrir o app, em
qualquer aparelho. O IndexedDB vira só um espelho, para o app abrir offline.
Veja [SUPABASE.md](SUPABASE.md).

**Modo local (degradação)** — sem configuração, o IndexedDB continua sendo o
banco, como antes. Tudo funciona, mas os dados não saem do navegador.

Tabelas no PostgreSQL:

`platform_settings` · `profiles` · `workspaces` · `workspace_members` ·
`workspace_invites` · `players` · `game_sessions` · `guests` · `attendance` ·
`draws` · `teams` · `team_players` · `matches` · `scores` · `app_settings` ·
`audit_log`

Quatro garantias que estão no banco, não no frontend:

- **Cada grupo é um universo fechado.** Toda linha de dado carrega o
  `workspace_id` do grupo a que pertence, e o Row Level Security do PostgreSQL
  recusa qualquer leitura ou escrita fora dos grupos da conta. Não é um filtro
  de tela: uma requisição feita à mão contra a API volta vazia. Ver
  [MULTITENANT.md](MULTITENANT.md).

- **Presença é da sessão, não do cadastro.** `attendance` referencia
  `game_sessions` e `players`; o nível permanente vive só em `players.level` e
  não é tocado por sorteio nenhum.
- **Snapshots preservam o histórico.** `team_players` e `attendance` guardam
  nome e nível do momento, e a FK do jogador é `on delete set null`. Excluir ou
  renivelar alguém não reescreve o passado.
- **Sem registro órfão, e sem mistura entre grupos.** Presença sem jogador,
  time sem sessão, partida com time inexistente e placar sem partida são
  recusados por foreign key. Um time não pode enfrentar a si mesmo (check
  constraint). E as chaves estrangeiras incluem `workspace_id` nos dois lados:
  um jogador do Grupo A não entra num time do Grupo B nem por SQL direto.

**Erro nunca vira lista vazia.** Se o banco não responder, o app mostra a
última cópia local com aviso explícito — e recusa gravações em vez de fingir
que salvou.

Backup em **Administração → Exportar backup** (arquivo `.json`), além do
backup automático do próprio Supabase.

---

## O algoritmo de sorteio

Não é aleatório puro nem uma ordenação do melhor para o pior. O processo:

1. **Quem joga** — se sobra gente, quem ficou esperando antes tem prioridade
   para entrar (rotação justa).
2. **Centenas de combinações** são geradas com um guloso aleatorizado
   (embaralha dentro de cada nível e distribui para o time mais fraco), seguido
   de busca local por trocas que reduzam o desequilíbrio.
3. **Função de custo** pontua cada combinação:

   | Critério | Peso |
   |---|---|
   | Diferença entre o time mais forte e o mais fraco | 10,0 |
   | Desvio das forças em relação à média | 5,0 |
   | Concentração de jogadores PRO no mesmo time | 4,0 |
   | Concentração de iniciantes no mesmo time | 2,5 |
   | Repetição de companheiros recentes | 0,8 |

4. **Escolha entre as melhores** — sorteia entre as ~12% melhores combinações,
   não a matematicamente ótima. É isso que mantém variedade sem perder
   equilíbrio.

Resultados medidos com 14 jogadores em 2 times de 6:

- diferença de força entre os times: **0 ou 1 ponto** em 100% dos sorteios
- **110 formações diferentes** em 120 sorteios
- repetição de duplas recentes cai de ~48% para **~39%**
- com 4 PROs em 3 times, **nunca** mais de 2 no mesmo time (o mínimo possível)

O nível de cada jogador vale de 1 a 5:

| Nível | Pontos |
|---|---|
| Iniciante | 1 |
| Básico | 2 |
| Intermediário | 3 |
| Avançado | 4 |
| PRO | 5 |

---

## O fluxo na quadra

```
Check-in  →  Sortear  →  Confirmar  →  Iniciar partida
                                            ↓
Histórico  ←  Finalizar  ←  Placar (toque = ponto)
```

Cada etapa alimenta a seguinte: o check-in define quem entra no sorteio, o
sorteio abre o placar já com os times, e o placar salva no histórico, que
alimenta o calendário e as estatísticas.

**Placar:** toque simples adiciona ponto; **segure para corrigir** (remover
ponto, editar, zerar, reabrir o set anterior). A área que responde ao toque é
configurável: tela inteira do time, apenas o número, ou um botão dedicado.
Zerar e finalizar sempre pedem confirmação.

---

## Entrar no app

Com o Supabase configurado, o app abre na tela de entrada — a única sem barra
de título e sem navegação, porque antes de entrar não existe para onde ir.
São quatro estados no mesmo cartão, sem recarregar a página:

| Estado | O que faz |
|---|---|
| **Entrar** | e-mail e senha |
| **Criar conta** | nome, e-mail e senha, com medidor de força (mínimo de 8 caracteres) |
| **Recuperar acesso** | envia o link de nova senha para o e-mail informado |
| **Link enviado** | confirmação, também usada quando o projeto exige confirmar o e-mail no cadastro |

Trocar de estado preserva o que já foi digitado. A senha vai direto do campo
para o Supabase Auth: não é guardada, não entra em log e não é espelhada em
cache — o medidor de força é calculado no próprio campo.

A recuperação responde igual para e-mail cadastrado e não cadastrado, de
propósito: a tela não pode virar um verificador de quem tem conta no grupo.

Sem Supabase configurado não há tela de entrada — o app abre direto no modo
local.

---

## Sistema visual — Areia Batida

O visual segue o `DESIGN.md` da raiz do projeto. O resumo do que isso impõe ao
código:

- **Tema claro é o padrão.** O escuro existe como conforto noturno, na mesma
  família quente — não é uma segunda identidade.
- **Nenhum cinza puro, nenhum `#FFF`/`#000`.** Todo neutro é quente. Se algo
  parecer fraco, escureça o texto em vez de saturar a cor.
- **Três pesos: 400, 600, 700.** O peso 500 não é usado (ver ressalva abaixo).
- **Azul e amarelo são do placar.** Fora dele, azul só como "ao vivo/ativo" e
  amarelo só como alerta reversível.
- **Nível não tem escala de cor** — é número tabular sobre areia média. A barra
  de distribuição usa uma escada tonal da mesma matiz, sempre com rótulo.
- **Times não têm cor própria** nos cards; a distinção é a letra.
- **Sombra só em elemento flutuante** (nav e modal) e sempre quente,
  `rgba(92,74,58,…)`. Card parado não flutua.
- **Alvo mínimo de 48×48px** em tudo. No placar, o painel inteiro é o alvo.
- **O número do placar não anima** — a contagem precisa parecer instantânea.
- **Listas são um bloco só com hairlines**, não um card por jogador.

Duas contradições internas do `DESIGN.md` que precisaram de decisão:

1. O token `label-nav` pede `fontWeight: 500`, mas a prosa proíbe o peso 500 em
   dois lugares ("a hierarquia é 400/600/700"). Seguimos a prosa: rótulo de aba
   inativa em 400, ativa em 600. Só esses três pesos são baixados.
2. A prosa pede "seis abas" na navegação inferior, enquanto a especificação
   original do produto listava cinco. Ficaram seis, com **Jogadores** promovido
   da gaveta para a barra.

## Notas

- Quem registra o service worker é `js/ui/pwa.js`, e só em `http://` ou
  `https://` — nunca em `file://`.
- Ao publicar uma nova versão, altere `CACHE` no `sw.js` (hoje `quadra-v9`)
  para que os aparelhos já instalados busquem os arquivos novos. Ao abrir, o
  app percebe a troca, recarrega uma vez e passa a rodar a versão nova —
  exceto se o placar estiver em tela cheia, quando ele espera o fim da partida.
- Arquivo novo no app é arquivo novo em `ASSETS`, no `sw.js`: a lista é
  pré-carregada de uma vez só, e um caminho errado ali derruba o cache inteiro.
- O ícone do iPhone (`icons/icon-180.png`) não pode ter transparência: o iOS
  compõe o que for transparente sobre preto, e o canto do ícone fica sujo.
- A Poppins é redistribuída sob a SIL Open Font License 1.1 — a licença está em
  `fonts/OFL.txt` e precisa acompanhar o app onde ele for publicado.
