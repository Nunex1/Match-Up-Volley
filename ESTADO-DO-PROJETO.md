# Quadra — andamento do projeto

Onde o site está em **27/08/2026**: o que já funciona, o que foi construído em
cada etapa, o que está pronto mas ainda não provado, e o que falta.

Documento de acompanhamento. Para o detalhe de cada etapa veja
[HISTORICO.md](HISTORICO.md); para o multiusuário, [MULTITENANT.md](MULTITENANT.md);
para conectar o banco, [SUPABASE.md](SUPABASE.md); para o visual,
[DESIGN.md](DESIGN.md); para usar o app, [README.md](README.md).

---

## Resumo do andamento

| Frente | Situação |
|---|---|
| **Aplicação (11 telas)** | ✅ Completa e funcional |
| **Sistema visual Areia Batida** | ✅ Aplicado em todo o app |
| **Instalação e offline (PWA)** | ✅ Registro, faixa de instalação e atualização automática |
| **Camada de dados (PostgreSQL)** | ✅ Escrita e revisada — ⏳ nunca executada no Supabase real |
| **Multiusuário (workspaces + RLS)** | ✅ Escrito e revisado — ⏳ isolamento não provado em execução |
| **Realtime** | ⏳ Implementado e ligado, **não testado** |
| **Convites, membros, planos** | ❌ Banco pronto, telas não existem |

Em uma frase: **o app está pronto e o banco está escrito; o que separa o
projeto de estar no ar é aplicar as migrations no seu Supabase e rodar os oito
cenários de teste.**

| | |
|---|---|
| JavaScript | 9.002 linhas em 34 arquivos |
| SQL (migrations) | 2.494 linhas em 8 arquivos (+ 4 de rollback) |
| CSS | 1.346 linhas |
| Documentação | 6 arquivos |
| Dependências com build | nenhuma |

---

## O que o site já faz

```
Check-in  →  Sortear  →  Confirmar  →  Iniciar partida
                                            ↓
Histórico  ←  Finalizar  ←  Placar (toque = ponto)
```

Onze telas: **entrada** (login, cadastro, recuperação de senha), **escolha de
grupo**, home, check-in, sorteio, placar, histórico, calendário, estatísticas,
jogadores e configurações.

**Sorteio equilibrado** — guloso aleatorizado + busca local, com função de custo
de cinco critérios (diferença de força 10,0 · desvio 5,0 · concentração de PRO
4,0 · de iniciantes 2,5 · repetição de duplas 0,8) e escolha sorteada entre as
~12% melhores combinações. Medido com 14 jogadores em 2 times: diferença de 0 ou
1 ponto em 100% dos sorteios, 110 formações distintas em 120 execuções.

**Placar** — toque simples soma ponto, com repintura no mesmo toque e gravação em
fila; segurar abre as correções (remover ponto, editar, zerar, reabrir set).

**Instalável e offline** — abre pelo ícone, em tela cheia, sem internet. O
manifest traz atalhos diretos para Check-in, Sorteio e Placar.

---

## Arquitetura

Estático, sem framework e sem build: scripts clássicos sob o namespace `window.Q`,
carregados em ordem pelo `index.html`. Decidido por três restrições — sem Node no
PATH, publicação estática e uso na quadra com sinal ruim de ginásio.

```
js/data/      config · client · workspace · mapper · repo
js/services/  player · session · attendance · draw · match · score · settings
js/core/      db (IndexedDB) · store · draw · stats · levels · format
js/ui/        router · ui · icons · pwa
js/views/     11 telas, uma por arquivo
```

Regra de ouro: **nenhuma tela fala com o banco.**

```
banco  →  serviços  →  repositório  →  store  →  tela
tela   →  store     →  repositório  →  serviços  →  banco  →  confirmação
```

A tela só reflete a gravação **depois** que o banco confirma. Se falhar, o estado
anterior permanece e o erro aparece — nada é mostrado como salvo antes da hora.

**Dois modos:** com Supabase configurado, o PostgreSQL é a fonte oficial e o
IndexedDB vira espelho offline; sem configuração, o IndexedDB continua sendo o
banco. A tela de Configurações sempre diz em qual modo o app está.

---

## Etapas concluídas

| # | Etapa | Resultado |
|---|---|---|
| 1 | **A aplicação** | Check-in, sorteio, placar, histórico, calendário, estatísticas |
| 2 | **Sistema visual Areia Batida** | CSS reescrito sobre tokens, Poppins local, contraste AA em todos os pares |
| 3 | **Ajustes de fluxo** | Tamanho do time só no sorteio, exclusão de partida removida, seletor de confronto para 3 times |
| 4 | **Fundação de dados** | PostgreSQL como fonte oficial, 12 tabelas, RLS, migrations versionadas, camada de serviços |
| 5 | **Tela de entrada** | Login, cadastro e recuperação em quatro estados, sem recarregar a página |
| 6 | **Check-in em lote** | Repintura consertada; "Marcar todos" e "Limpar" otimistas, uma requisição cada |
| 7 | **Placar instantâneo** | Ponto aplicado e pintado no mesmo toque, fila com soma de deltas e proteção contra resposta atrasada |
| 8 | **Sorteio compacto** | Removido o `<svg>` sem dimensão que ocupava 311 px no card (1237 px → 922 px) |
| 9 | **Multiusuário** | Cada grupo virou um workspace isolado pelo PostgreSQL: 4 migrations novas, papéis, Super Admin, Realtime por grupo |
| 10 | **Instalação e atualização** | `js/ui/pwa.js`: service worker finalmente registrado, faixa de instalação e troca de versão automática |

### Etapa 10 em detalhe — o que mudou hoje

O `sw.js` existia desde a etapa 1, mas **nunca era registrado**: o app nunca
abriu offline de verdade. O novo `js/ui/pwa.js` resolve isso e cuida da
instalação, sem tocar em dados, sessão, rotas ou regras — é uma camada por cima,
e o app funciona igual sem ela.

- **Registro do service worker**, só em `http://` ou `https://`.
- **Atualização automática:** ao detectar versão nova, o app recarrega uma vez
  sozinho — **exceto com o placar em tela cheia**, quando espera o fim da
  partida. Ninguém perde um set por causa de deploy.
- **Faixa de instalação** (`.installbar`), com dois caminhos: no Android abre o
  prompt nativo do navegador; no iPhone ensina o caminho do menu.
- **Navegador embutido** de Instagram, Facebook, Gmail e afins é detectado — lá
  não existe "Adicionar à Tela de Início", e mandar procurar um botão inexistente
  seria enganar o usuário.
- **iPad com iPadOS 13+** se apresenta como Macintosh; o que o entrega é o toque
  (`maxTouchPoints > 1`), já que nenhum Mac reporta multitoque.
- **"Agora não" tem carência de 7 dias**, guardada em `localStorage`.
- A faixa se esconde sozinha na tela de entrada, na escolha de grupo e no placar
  — por CSS, a partir das classes que o app já mantém no `<body>`. Não há
  observador de rota.
- `sw.js` foi para `quadra-v9`; o manifest ganhou atalhos para Check-in, Sorteio
  e Placar.

---

## O banco

16 tabelas: `platform_settings` · `profiles` · `workspaces` · `workspace_members` ·
`workspace_invites` · `players` · `game_sessions` · `guests` · `attendance` ·
`draws` · `teams` · `team_players` · `matches` · `scores` · `app_settings` ·
`audit_log`.

Quatro garantias que vivem no banco, não no frontend:

- **Cada grupo é um universo fechado.** Toda linha carrega `workspace_id` e o RLS
  recusa leitura ou escrita fora dos grupos da conta — uma requisição feita à mão
  contra a API volta vazia.
- **Presença é da sessão, não do cadastro.** O nível permanente vive só em
  `players.level` e nenhum sorteio o toca.
- **Snapshots preservam o histórico.** `team_players` e `attendance` guardam nome
  e nível do momento; a FK do jogador é `on delete set null`.
- **Sem registro órfão nem mistura entre grupos.** As FKs incluem `workspace_id`
  nos dois lados: um jogador do Grupo A não entra num time do Grupo B nem por SQL
  direto.

**Erro nunca vira lista vazia** — sem resposta do banco, o app mostra a última
cópia local com aviso explícito e recusa gravações.

Migrations 5 a 8 (`tenancy_*`) só acrescentam; nada foi apagado ou recriado, e
existem os quatro `down/` correspondentes. `supabase/verify_tenancy.sql` monta
dois grupos fictícios, confere o isolamento e termina em `rollback` — não toca
nos seus dados.

---

## O que já foi verificado

- Os módulos carregam com console limpo em `localhost:8123`.
- Telas de entrada, escolha de grupo, papéis, selos e plurais renderizadas.
- Visual só com tokens existentes; tema escuro herdado, sem regra nova.
- SQL estruturalmente íntegro: `$$` pareados, nomes de policy sem colisão.
- Estrutura, contraste e alvos de toque (48×48px) medidos por DOM.
- A revisão pegou três defeitos que teriam quebrado produção: índice único
  **parcial** em `app_settings.workspace_id` (o PostgREST não repete o predicado
  no `ON CONFLICT`), `guard_profile_roles` bloqueando promoção a Super Admin pelo
  SQL Editor (lá `auth.uid()` é nulo) e um `coalesce` com nome qualificado que
  não resolve.

---

## O que falta

| Item | Situação |
|---|---|
| **Aplicar as migrations no Supabase** | Depende da sua conta — passos em [SUPABASE.md](SUPABASE.md) e [MULTITENANT.md](MULTITENANT.md) |
| **Os oito cenários ponta a ponta** | Não executados: não há CLI do Supabase nem `psql` aqui, e a única credencial do projeto é a chave `anon` |
| **Realtime** | Implementado e ligado por padrão, **não testado** — o emulador não fala WebSocket. `realtime: false` desliga |
| **Policies RLS em execução** | Sintaxe validada; o comportamento real só aparece com o Supabase Auth de verdade |
| **PWA em aparelho real** | A lógica de instalação e atualização não foi exercida num iPhone ou Android de verdade |
| **Aparência em pixels** | Nunca conferida por captura de tela — o painel deste ambiente não compõe frames |
| **Tela de convites** | `workspace_invites` + `accept_workspace_invite(token)` existem; falta a interface |
| **Gerenciar membros / transferir posse** | Policies e `sync_workspace_owner` prontos; faltam os botões |
| **Planos e limites** | `workspaces.plan` e `.status` existem e não são consumidos por nada |
| **Supabase Storage** | Não usado; a arquitetura permite quando houver imagens |

**Dívidas conhecidas**

- *Administração → Apagar todos os dados* não apaga nada no servidor: em modo
  remoto o `wipeAll()` limpa só o cache local, e o próximo carregamento traz tudo
  de volta. Ou implementar a exclusão no servidor com escopo do workspace, ou
  renomear para "Limpar dados deste aparelho".
- `exportData` / `importData` ignoram o workspace: o arquivo não registra de qual
  grupo veio, e importar no grupo errado misturaria históricos.
- Ícone solto em texto sem dimensão ainda estoura em dois lugares (`sorteio.js`,
  card "Próximos", 97 px; `estatisticas.js`, 4 títulos, 159–241 px). A correção
  de raiz é uma regra `.card h2 > svg, small > svg { width:1em; height:1em }` ou
  dar dimensão padrão no `Q.Icon()`.
- O `HISTORICO.md` ainda para na etapa 8 e declara contagens antigas (12 tabelas,
  7.637 linhas). As etapas 9 e 10 só estão registradas aqui e no `MULTITENANT.md`.

---

## Notas de publicação

- Quem registra o service worker é `js/ui/pwa.js`, e só em `http://` ou
  `https://` — nunca em `file://`.
- A cada nova versão, altere `CACHE` no `sw.js` (hoje `quadra-v9`) para que os
  aparelhos instalados busquem os arquivos novos.
- **Arquivo novo no app é arquivo novo em `ASSETS`**, no `sw.js`: a lista é
  pré-carregada de uma vez, e um caminho errado ali derruba o cache inteiro.
- O ícone do iPhone (`icons/icon-180.png`) não pode ter transparência — o iOS
  compõe o transparente sobre preto e o canto fica sujo.
- A Poppins é redistribuída sob a SIL OFL 1.1 — `fonts/OFL.txt` precisa
  acompanhar o app onde ele for publicado.
