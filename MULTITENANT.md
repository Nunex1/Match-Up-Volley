# Quadra multiusuário — relatório técnico

Transformação do Quadra de ferramenta de **um** grupo de vôlei em plataforma
onde cada grupo é um **workspace** isolado, com o isolamento garantido pelo
PostgreSQL e não pelo navegador.

Nada foi apagado. Nada foi recriado. As quatro migrations originais continuam
onde estavam; as quatro novas (0005 a 0008) só acrescentam.

---

## Como aplicar

No **SQL Editor** do Supabase, nesta ordem, um arquivo por vez:

| # | Arquivo | O que faz |
|---|---|---|
| 5 | `20260825120000_tenancy_core.sql` | `platform_settings`, `workspaces`, `workspace_members`, `workspace_invites`, `profiles.global_role` |
| 6 | `20260825120100_tenancy_backfill.sql` | `workspace_id` no domínio + **migração dos seus dados** |
| 7 | `20260825120200_tenancy_functions.sql` | funções de autorização, provisionamento e integridade |
| 8 | `20260825120300_tenancy_rls.sql` | policies por workspace e publicação do Realtime |

Depois, opcionalmente, `supabase/verify_tenancy.sql` — ele monta dois grupos
fictícios, confere o isolamento e faz `rollback`. Não toca nos seus dados.

**Antes de começar:** exporte um backup em *Administração → Exportar backup*.

**Pré-requisito da migration 6:** sua conta precisa já existir em
`public.profiles`. Se não existir e houver dados cadastrados, a migration
levanta exceção e **não altera nada** — é o comportamento desejado, não uma
falha.

---

## ALTERAÇÕES REALIZADAS

### Tabelas criadas

| Tabela | Papel |
|---|---|
| `platform_settings` | configuração da plataforma. Hoje guarda uma linha: `super_admin_email` |
| `workspaces` | o grupo de vôlei. `id`, `name`, `owner_id`, `plan`, `status`, timestamps |
| `workspace_members` | N:N entre conta e grupo, com `role` (`owner` / `admin` / `member`) |
| `workspace_invites` | convite pendente por e-mail. Estrutura pronta, sem tela ainda |

### Tabelas alteradas

`profiles`, `players`, `game_sessions`, `guests`, `attendance`, `draws`,
`teams`, `team_players`, `matches`, `scores`, `app_settings`, `audit_log`.

### Colunas adicionadas

| Tabela | Coluna | Observação |
|---|---|---|
| `profiles` | `email text` | informativo; relacionamento continua sempre por `uuid` |
| `profiles` | `global_role text not null default 'user'` | `user` \| `super_admin` |
| `players` … `scores` (9 tabelas) | `workspace_id uuid **not null**` | aplicado só depois do backfill |
| `app_settings` | `workspace_id uuid` | anulável: pode restar linha legada |
| `audit_log` | `workspace_id uuid` | anulável: audita registros já excluídos |

`app_settings.id` deixou de ter `default 'app'` e passou a
`gen_random_uuid()::text` — sem isso, o segundo workspace colidiria com o
primeiro na chave primária.

### Foreign keys adicionadas

**Simples** — `workspace_id → workspaces(id) on delete cascade` nas 11 tabelas
acima. `cascade` aqui é o único comportamento correto: apagar um workspace
significa apagar o grupo inteiro, e deixar linhas órfãs seria pior.

**Compostas** — cada FK antiga foi substituída por uma que inclui
`workspace_id` **nos dois lados**, mantendo a mesma ação de exclusão:

```
guests       (session_id, workspace_id) → game_sessions (id, workspace_id)   cascade
attendance   (session_id, workspace_id) → game_sessions                      cascade
attendance   (player_id,  workspace_id) → players                            cascade
attendance   (guest_id,   workspace_id) → guests                             cascade
draws        (session_id, workspace_id) → game_sessions                      cascade
teams        (session_id, workspace_id) → game_sessions                      cascade
teams        (draw_id,    workspace_id) → draws                              cascade
team_players (team_id,    workspace_id) → teams                              cascade
matches      (session_id, workspace_id) → game_sessions                      cascade
matches      (draw_id,    workspace_id) → draws                              cascade
matches      (team_a_id,  workspace_id) → teams                              cascade
matches      (team_b_id,  workspace_id) → teams                              cascade
scores       (match_id,   workspace_id) → matches                            cascade
```

É isto que torna o requisito 17 estrutural: uma partida do Workspace A
**não consegue** receber placar do Workspace B. Não é uma validação que o
aplicativo faz — é uma linha que o banco recusa.

`workspaces.owner_id → profiles(id)` usa **`on delete restrict`**, não
`cascade`. Apagar uma conta por engano não pode levar junto o histórico de um
grupo inteiro; a posse precisa ser transferida antes. É atrito deliberado.

**Duas exceções, e o porquê:** `team_players.player_id` e
`team_players.guest_id` continuam com FK simples. Elas são `on delete set
null` — excluir um jogador não pode apagar o passado —, e uma FK composta
anularia `workspace_id` junto, que é `NOT NULL`. Esses dois casos são cobertos
pelo trigger `assert_same_workspace`, com a mesma garantia.

### Índices adicionados

```
workspaces            (owner_id) · (created_at desc)
workspace_members     (workspace_id, user_id) unique · (user_id) · (workspace_id)
                      (workspace_id) unique where role='owner'   ← um dono por grupo
workspace_invites     (token) unique · (workspace_id, lower(email)) unique parcial
profiles              (lower(email)) unique

players               (workspace_id) · (workspace_id, active) where active
                      (workspace_id, name_key) · (id, workspace_id) unique
game_sessions         (workspace_id, session_date desc) · (id, workspace_id) unique
guests / teams /
team_players / scores (workspace_id) · (id, workspace_id) unique quando é alvo de FK
attendance            (workspace_id) · (workspace_id, session_id)
draws                 (workspace_id, created_at desc) · (id, workspace_id) unique
matches               (workspace_id, started_at desc) · (workspace_id) where status='live'
                      (id, workspace_id) unique
audit_log             (workspace_id, changed_at desc)
app_settings          (workspace_id) unique
```

### Índices únicos **trocados** — o ponto mais delicado

| Antes (global) | Agora (por grupo) |
|---|---|
| `players (name_key) where active` | `players (workspace_id, name_key) where active` |
| `game_sessions.session_date` unique | `game_sessions (workspace_id, session_date)` |
| `app_settings.id = 'app'` linha única | `app_settings (workspace_id)` unique |

Sem essa troca, o requisito 10 seria impossível: o banco recusaria o segundo
"Gabriel" e o segundo grupo jogando no mesmo sábado.

O índice de `app_settings` é **comum, não parcial**, e isso é proposital: o
PostgREST monta `ON CONFLICT (workspace_id)` sem cláusula `WHERE`, e o
PostgreSQL não infere um índice parcial sem o predicado repetido. Com índice
parcial, todo salvamento de preferência falharia.

### Policies RLS criadas

Todas as antigas eram `using (true)` para `authenticated` — o modelo de grupo
único. **Todas foram removidas** antes de recriar; no PostgreSQL as policies
permissivas se somam com `OR`, e qualquer sobrevivente anularia o isolamento.

O caminho de autorização é sempre o mesmo:

```
auth.uid()  →  workspace_members  →  workspace_id  →  permissão
```

Três níveis:

| Nível | Quem | Alcance |
|---|---|---|
| **ler / operar** | `owner`, `admin`, `member` | check-in, convidados, sorteio, times, partidas, placar |
| **gerenciar** | `owner`, `admin` | cadastro de jogadores, preferências, exclusão de sorteios/partidas/dias |
| **possuir** | `owner` | membros, convites, nome e exclusão do grupo |

E o Super Admin atravessa os três, em todos os workspaces.

| Tabela | select | insert / update | delete |
|---|---|---|---|
| `players` | ler | gerenciar | gerenciar |
| `game_sessions` | ler | operar | gerenciar |
| `guests` | ler | operar | operar |
| `attendance` | ler | operar | operar |
| `draws` | ler | operar | gerenciar |
| `teams`, `team_players` | ler | operar | gerenciar |
| `matches` | ler | operar | gerenciar |
| `scores` | ler | operar | operar |
| `app_settings` | ler | gerenciar | — |
| `audit_log` | gerenciar | — (triggers) | — |
| `workspaces` | membro | próprio (`owner_id = auth.uid()`) | possuir |
| `workspace_members` | membro | possuir (+ sair do grupo por conta própria) | idem |
| `workspace_invites` | possuir, ou o convidado | possuir | possuir |
| `profiles` | eu, quem joga comigo, super admin | só eu | — |
| `platform_settings` | **nenhuma policy** | — | — |

`platform_settings` com RLS ligado e **zero policies** significa que o cliente
não lê uma linha sequer. O e-mail do Super Admin só é alcançado por
`super_admin_email()`, que é `security definer`. Se ele fosse legível pela API,
a tela viraria um verificador de quem manda na plataforma.

`attendance` e `scores` mantêm `delete` no nível *operar* porque isso é
funcionalidade corrente, não destruição: "Limpar presença" é um `DELETE`, e
encerrar partida descarta o set 0×0.

### Functions criadas

| Função | Tipo | Para quê |
|---|---|---|
| `super_admin_email()` | definer, stable | lê `platform_settings` sem expor a tabela |
| `is_super_admin()` | definer, stable | papel global |
| `is_workspace_member(uuid)` | definer, stable | acesso a um grupo, qualquer papel |
| `get_workspace_role(uuid)` | definer, stable | `owner` / `admin` / `member` / `null` |
| `my_workspace_ids()` | definer, stable | conjunto para as policies de ler/operar |
| `my_managed_workspace_ids()` | definer, stable | conjunto para gerenciar |
| `my_owned_workspace_ids()` | definer, stable | conjunto para possuir |
| `my_peer_ids()` | definer, stable | quem divide algum grupo comigo (policy de `profiles`) |
| `my_workspaces()` | definer, stable | lista para a tela: id, nome, **meu papel**, contagens |
| `create_workspace(text)` | definer | criação validando `auth.uid()` |
| `accept_workspace_invite(uuid)` | definer | entrar num grupo por convite |
| `inherit_workspace()` | definer, trigger | herda `workspace_id` do pai quando não informado |
| `assert_same_workspace()` | definer, trigger | jogador/convidado de outro grupo num time |
| `handle_new_workspace()` | definer, trigger | dono + preferências ao criar grupo |
| `guard_profile_roles()` | definer, trigger | ninguém se promove |
| `sync_workspace_owner()` | definer, trigger | `owner_id` e `role='owner'` não se separam |

**Reescritas:** `handle_new_user`, `create_draw`, `find_similar_players`,
`audit_players`, `is_admin`.

**Removidas:** `find_similar_players(text)` e
`create_draw(uuid, smallint, …)` — as assinaturas antigas, sem workspace. Foram
apagadas, não mantidas como sobrecarga: uma `find_similar_players(text)`
sobrevivente devolveria jogadores de todos os grupos para quem chamasse a API
diretamente.

#### Sobre `security definer`

Usado **só** onde a função precisa ler `profiles` ou `workspace_members` de
dentro de uma policy. Sem isso, a policy de `workspace_members` consultaria
`workspace_members` através da própria policy — recursão infinita. Toda função
definer tem `set search_path = public`; sem isso, um schema plantado no
`search_path` do chamador poderia sequestrar a resolução dos nomes.

A policy antiga `profiles_update_own` **era recursiva** (fazia
`select role from public.profiles` dentro de uma policy de `profiles`). Foi
substituída pelo trigger `guard_profile_roles`.

#### Sobre desempenho das policies

As policies usam `workspace_id in (select public.my_*_ids())`, e não
`public.is_workspace_member(workspace_id)`. A diferença é grande: a primeira
forma é avaliada **uma vez por consulta** (InitPlan); a segunda, uma vez por
linha. O mesmo vale para `(select public.is_super_admin())`.

### Triggers criadas

| Trigger | Tabela | Quando |
|---|---|---|
| `on_workspace_created` | `workspaces` | after insert → dono + `app_settings` |
| `workspaces_sync_owner` | `workspaces` | after update of `owner_id` |
| `profiles_guard_roles` | `profiles` | before update |
| `team_players_same_ws` | `team_players` | before insert/update |
| `*_inherit_ws` (7×) | `guests`, `attendance`, `draws`, `teams`, `team_players`, `matches`, `scores` | before insert |
| `workspaces_set_updated_at`, `workspace_members_set_updated_at`, `platform_settings_set_updated_at` | — | before update |

**Substituída:** `on_auth_user_created` passa a executar a nova
`handle_new_user`.

### Arquivos frontend alterados

**Novos**

| Arquivo | Papel |
|---|---|
| `js/data/workspace.js` | `Q.Workspace` — o único lugar que sabe qual grupo está aberto |
| `js/views/workspaces.js` | tela de escolha + troca de grupo |

**Alterados**

| Arquivo | O que mudou |
|---|---|
| `js/data/client.js` | `isSuperAdmin()`, perfil com `global_role`/`email`, `subscribe` com filtro, `subscribeTables` |
| `js/data/mapper.js` | todo `toDb` recebe o workspace e o carimba; `app_settings` por grupo |
| `js/data/repo.js` | cache local marcado com o grupo dono, descartado ao trocar |
| `js/services/*.js` (7) | `.eq('workspace_id', …)` em toda consulta; `workspace_id` em todo insert |
| `js/core/store.js` | `seed()` tolerante a conta sem permissão de escrever preferências |
| `js/app.js` | nova ordem de partida; Realtime filtrado e com mais tabelas |
| `js/ui/router.js` | "Trocar de grupo" no menu, só com mais de um grupo |
| `js/views/config.js` | seção "Grupo"; selos de papel; renomear, trocar, criar, ver membros |
| `js/views/players.js` | cadastro escondido para quem não gerencia |
| `index.html`, `sw.js` | registro dos dois arquivos novos; cache `quadra-v8` |
| `css/app.css` | `.wspick*` — lista de grupos, só com tokens já existentes |

**Não alterados:** `checkin.js`, `sorteio.js`, `placar.js`, `historico.js`,
`calendario.js`, `estatisticas.js`, `home.js`, `core/draw.js`, `core/stats.js`,
`core/levels.js`, `core/db.js`. O escopo entrou pela camada de dados, e por
isso a maior parte das telas não precisou saber que ele existe.

---

## Fluxo de autenticação

```
Aplicação inicia
  ↓  Q.Client.init()          conexão; recusa subir se a chave for service_role
  ↓  Q.Client.loadSession()   sessão do Supabase Auth
  ↓  (sem sessão) Q.Auth.show()   e-mail + senha, como sempre foi
  ↓  Q.Client.loadProfile()   traz global_role — o papel na plataforma
```

Login continua e-mail e senha. `auth.users.id` é o identificador; o e-mail
nunca é chave de relacionamento entre tabelas.

Ao criar conta, `handle_new_user` executa, em uma transação:

```
auth.users  →  profiles (global_role decidido por platform_settings)
            →  workspaces "Grupo de <Nome>"
            →  workspace_members role='owner'   (trigger)
            →  app_settings do grupo            (trigger)
            →  aceita convites pendentes para o mesmo e-mail
```

> O nome sai como **"Grupo de Maria"**, e não "Grupo do Maria" como no enunciado
> — o artigo fixo erra para metade dos nomes. É a única divergência textual.

## Fluxo de workspace

```
Q.Workspace.boot()
  ↓  rpc('my_workspaces')     UMA chamada: id, nome, meu papel, contagens
  ↓  resolveActive()
       1. o grupo aberto da última vez, se ainda existir
       2. se só existe um → ele, sem perguntar
       3. caso contrário  → tela de escolha
  ↓  activeWorkspaceId definido
  ↓  Q.Store.boot() → Repo.loadAll() → services com .eq('workspace_id', …)
  ↓  router + realtime
```

Nenhuma consulta de jogador sai antes do `activeWorkspaceId` existir. O
`repo.loadAll()` **rejeita** se for chamado sem grupo — falhar alto é melhor
do que devolver o cache de outro grupo.

A filtragem acontece na consulta, nunca no navegador. Buscar tudo e filtrar na
tela seria lento e, pior, entregaria ao dispositivo dados que não são dele.

**Trocar de grupo recarrega a página.** É deliberado: o estado em memória, o
espelho local e os canais do Realtime são todos do grupo anterior, e limpeza
parcial é exatamente como se vazam dados de um grupo no outro.

**O cache local é marcado.** O IndexedDB é um só, compartilhado entre grupos.
`quadra:cache-ws` guarda de quem é o espelho; se não bater com o grupo ativo,
ele é descartado antes da primeira leitura. Sem isso, abrir o Grupo B sem rede
mostraria os jogadores do Grupo A com toda a cara de dado legítimo.

## Funcionamento do Super Admin

O e-mail vive em **uma linha do banco**:

```sql
select * from public.platform_settings where key = 'super_admin_email';
```

Trocar depois é um `UPDATE` de uma linha. O e-mail **nunca** vai para o
frontend: o navegador só lê `profiles.global_role`, que o banco preencheu.

A autorização é do PostgreSQL, não da interface: `is_super_admin()` aparece em
toda policy de `select`, `insert`, `update` e `delete`. Um Super Admin abre
qualquer workspace pela mesma tela de escolha — os grupos de que ele não
participa vêm agrupados sob "Outros grupos da plataforma".

`service_role` continua fora do navegador, e `client.js` mantém a salvaguarda
que recusa subir se detectar uma chave secreta (`sb_secret_…` ou JWT com
`role: service_role`) em `config.js`.

## Funcionamento do Realtime

**Duas mudanças.**

1. **Mais tabelas na publicação.** Antes: `scores`, `matches`, `attendance`.
   Agora, mais `players`, `guests`, `game_sessions`, `draws`, `teams`,
   `team_players`. Sem `players`, o Teste 3 do requisito 24 **falhava hoje** —
   cadastrar jogador no Chrome não aparecia no Edge sem recarregar a página.

2. **Filtro por grupo.** Um único canal, nove escutas, todas com
   `filter: 'workspace_id=eq.<uuid>'`.

```
Chrome  (Usuário A, Workspace A) ──┐
                                   ├─ mesmo filtro → mesma atualização
Edge    (Usuário A, Workspace A) ──┘

Qualquer navegador no Workspace B  → filtro diferente → não recebe nada
```

**`REPLICA IDENTITY FULL`** foi ligada nas nove tabelas. Sem ela, num `DELETE`
o Realtime só enxerga as colunas da identidade de réplica (a chave primária);
o filtro por `workspace_id` descartaria o evento e a linha excluída ficaria
fantasma na outra aba. Estas tabelas são pequenas — o custo extra de WAL é
irrelevante.

O filtro é a primeira barreira. A segunda é o RLS, que o Realtime aplica por
conta própria antes de entregar qualquer linha. Uma não substitui a outra.

## Estratégia de migração utilizada

Seis passos, na ordem, dentro de uma transação:

1. **`workspace_id` anulável** em todas as tabelas — nenhuma linha recusada.
2. **Grupo inicial** `Grupo Quadra`, dono na ordem: conta com
   `global_role = 'super_admin'` → conta mais antiga. As demais contas entram
   como `admin`.
3. **Backfill herdando do pai**, não carimbando tudo:
   `game_sessions → guests / attendance / draws / teams / matches`,
   `teams → team_players`, `matches → scores`,
   `players → audit_log`. Herdar mantém a migration correta se ela rodar de
   novo num banco que já tenha vários grupos.
4. **`NOT NULL`**, e só agora. Se sobrou linha órfã, exceção e a transação
   inteira volta atrás.
5. **Unicidade global → por grupo.**
6. **FKs compostas e índices.**

Se qualquer passo não puder ser concluído com segurança, a migration levanta
exceção com mensagem e `hint`. Não existe estado intermediário.

> **Por que as contas existentes viram `admin` e não `member`:** no modelo
> antigo qualquer conta autenticada podia cadastrar jogador, sortear, abrir
> partida e apontar placar. O papel que reproduz exatamente essa permissão é
> `admin`. Rebaixar para `member` tiraria direitos que essas pessoas já tinham
> — seria uma regressão disfarçada de migração.

**Reversão:** `supabase/migrations/down/`, com README explicando o que se perde
(leia antes: reverter com mais de um workspace funde os grupos).

---

## TESTES REALIZADOS

### O que eu verifiquei

| Verificação | Como | Resultado |
|---|---|---|
| Os 23 módulos carregam, sem erro de sintaxe | app servido em `localhost:8123`, console limpo | ✅ |
| Tela de entrada intacta | render conferido | ✅ |
| Tela de escolha de grupo | renderizada com 3 grupos simulados | ✅ |
| Papéis e "Outros grupos da plataforma" | Dono / Administrador / Super Admin nos selos certos | ✅ |
| Plural correto | "1 conta" vs. "3 contas" | ✅ |
| Visual usa só tokens existentes | `16px`, `#FFFDF9`, `#D9C3A3`, alvo de `48px` | ✅ |
| Tema escuro | `#2B231C` / `#4A3B2E` — herdado, sem regra nova | ✅ |
| SQL estruturalmente íntegro | delimitadores `$$` pareados, nomes de policy sem colisão | ✅ |

### O que eu **não** verifiquei, e por quê

**Não executei as migrations no seu Supabase e não rodei os oito cenários
ponta a ponta.** Não há CLI do Supabase nem `psql` nesta máquina, e a única
credencial no projeto é a chave `anon` — que, corretamente, não dá acesso
administrativo. Entrar com e-mail e senha em nome de alguém também não é algo
que eu faça.

Então: **o código está escrito e revisado, mas ainda não foi provado contra o
banco real.** É a diferença entre "deve funcionar" e "funciona", e ela é sua
para fechar.

Três defeitos que a revisão pegou antes de você — e que teriam quebrado coisas
em produção:

1. índice único **parcial** em `app_settings.workspace_id` quebraria todo
   salvamento de preferência, porque o PostgREST não repete o predicado no
   `ON CONFLICT`;
2. `guard_profile_roles` bloquearia promover alguém a Super Admin pelo próprio
   SQL Editor, porque lá `auth.uid()` é nulo;
3. `on conflict … do update set email = coalesce(excluded.email,
   public.profiles.email)` não resolve o nome qualificado dessa forma.

### Como fechar os oito cenários

**Testes 1, 2, 5, 6 + requisitos 10 e 17** — rode no SQL Editor:

```
supabase/verify_tenancy.sql
```

Ele monta dois grupos fictícios, assume a identidade de cada usuário como o
PostgREST faz (`set local role authenticated` + `request.jwt.claims`), confere
o isolamento e termina em `rollback`. Espere ver uma linha `OK ·` por
verificação e `=== TODOS OS TESTES DE BANCO PASSARAM ===`.

**Teste 3 — Realtime dentro do grupo.** Abra o app no Chrome e no Edge com a
mesma conta. Cadastre um jogador no Chrome; ele deve aparecer no Edge em
poucos segundos, sem recarregar.

**Teste 4 — Realtime não vaza.** Com o Teste 3 rodando, abra uma terceira
janela em outra conta/grupo. Nada do grupo A pode aparecer lá.

**Teste 7 — alternar entre dois grupos.** Crie um segundo grupo em
*Configurações → Grupo → Criar outro grupo*. Alterne pelo menu (**Trocar de
grupo**). Cada um deve mostrar só os próprios jogadores; a página recarrega a
cada troca, de propósito.

**Teste 8 — nada se perdeu.** Depois da migration, entre no `Grupo Quadra`:
todos os jogadores, dias, sorteios, partidas e placares de antes devem estar
lá. Confira as contagens em *Configurações → Sobre o Quadra → Registros
guardados* contra o backup que você exportou antes.

---

## Possíveis pontos para evolução futura

**Já preparado no banco, faltando tela**

- **Convites.** `workspace_invites` + `accept_workspace_invite(token)` existem
  e são seguros. Hoje o caminho é inserir a linha pelo painel do Supabase; a
  pessoa entra no grupo ao criar conta com aquele e-mail. Falta a tela de
  "Convidar para o grupo".
- **Gerenciar membros.** *Configurações → Quem tem acesso* lista; promover,
  rebaixar e remover são um `update`/`delete` em `workspace_members`, já
  permitidos ao `owner` pela policy.
- **Transferir posse.** `sync_workspace_owner` mantém `owner_id` e
  `role='owner'` casados. Falta o botão.
- **Planos e limites.** `workspaces.plan` e `workspaces.status` existem e não
  são consumidos por nada. Um limite de jogadores por plano cabe como um
  `check` ou um trigger, sem migrar dado nenhum.

**Dívidas que este trabalho não criou, mas encontrou**

- **`Administração → Apagar todos os dados` não apaga nada no servidor.** Em
  modo remoto, `wipeAll()` limpa só o cache local; o próximo carregamento traz
  tudo de volta do PostgreSQL. O rótulo promete mais do que a função faz. Com
  vários grupos isso fica mais confuso ainda — vale ou implementar a exclusão
  no servidor (com dupla confirmação e escopo do workspace) ou renomear para
  "Limpar dados deste aparelho".
- **`exportData` / `importData` ignoram o workspace.** O backup exportado é do
  grupo ativo, mas o arquivo não registra de qual grupo veio; importar num
  grupo errado misturaria históricos. Gravar o `workspace_id` no cabeçalho do
  `.json` e conferir na importação resolveria.
- **Realtime recarrega tudo a cada evento.** `loadAll()` são oito consultas,
  com `debounce` de 600 ms. Funciona bem para um grupo de vôlei; com grupos
  grandes e placar em andamento, aplicar o payload do evento direto no estado
  seria bem mais barato.

**Escala**

- `my_workspaces()` devolve **todos** os workspaces para o Super Admin. Com
  centenas de grupos, isso pede paginação e busca por nome na tela de escolha.
- `audit_log` só audita `players`. Estendê-la a `matches` e `scores` é o mesmo
  padrão, e agora já nasce escopada por grupo.
