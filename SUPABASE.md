# Conectar o Quadra ao Supabase

Sem isto, o app funciona — mas os dados ficam **só no navegador do aparelho**.
Com isto, o PostgreSQL passa a ser a fonte oficial e os mesmos dados aparecem
no celular, no notebook e em qualquer outro dispositivo.

São quatro passos. Leva uns 10 minutos.

---

## 1. Criar o projeto

1. Entre em <https://supabase.com> e crie uma conta (o plano gratuito basta).
2. **New project** → escolha um nome, uma senha para o banco e a região mais
   próxima (`South America (São Paulo)`).
3. Guarde a senha do banco no seu gerenciador de senhas. Ela **não** vai para
   o app — serve para acesso administrativo.

---

## 2. Criar as tabelas

No painel do Supabase, abra **SQL Editor** e rode os arquivos de
`supabase/migrations/` **nesta ordem**, um de cada vez:

| Ordem | Arquivo | O que cria |
|---|---|---|
| 1 | `20260824090000_schema.sql` | tabelas, chaves estrangeiras, constraints e índices |
| 2 | `20260824090100_triggers_and_functions.sql` | `updated_at` automático, auditoria, sorteio transacional |
| 3 | `20260824090200_rls_policies.sql` | Row Level Security e policies |
| 4 | `20260824090300_score_functions.sql` | pontuação atômica |
| 5 | `20260825120000_tenancy_core.sql` | grupos (workspaces), membros, convites, Super Admin |
| 6 | `20260825120100_tenancy_backfill.sql` | `workspace_id` no domínio **e migração dos dados que já existem** |
| 7 | `20260825120200_tenancy_functions.sql` | autorização, provisionamento de conta e integridade entre grupos |
| 8 | `20260825120300_tenancy_rls.sql` | policies por grupo e publicação do Realtime |

Cada arquivo deve terminar com **Success**. Se algum falhar, pare e resolva
antes de seguir — os seguintes dependem dos anteriores.

**Antes das migrations 5 a 8, exporte um backup** em *Administração → Exportar
backup*. Elas não apagam nada e não fazem `DROP TABLE`, mas a de número 6 mexe
em todas as tabelas de dados: um backup na mão custa um minuto.

A migration 6 exige que **sua conta já exista**. Se ainda não existir e houver
dados cadastrados, ela levanta exceção e não altera nada — crie a conta (passo
4 abaixo), depois rode de novo.

Para conferir o isolamento depois, rode `supabase/verify_tenancy.sql`. Ele monta
dois grupos fictícios, testa e faz `rollback`; seus dados não são tocados.
O relatório completo da arquitetura está em `MULTITENANT.md`.

> Se preferir a CLI do Supabase (`supabase db push`), os arquivos já estão no
> formato de migration esperado, com timestamp no nome.

---

## 3. Ligar o app ao projeto

No painel: **Project Settings → API**. Copie dois valores:

- **Project URL** — algo como `https://abcdefgh.supabase.co`
- **anon / public** — uma chave longa começando com `eyJ…`

Abra `js/data/config.js` e preencha:

```js
global.QUADRA_CONFIG = {
  supabaseUrl: 'https://SEU-PROJETO.supabase.co',
  supabaseAnonKey: 'eyJ...',
  realtime: true,
  requireAuth: true
};
```

### Sobre as chaves — importante

A chave **anon é pública por natureza**. Ela vai para o navegador de qualquer
jeito; quem protege os dados é o Row Level Security, não o sigilo dela.

A chave **`service_role` NUNCA pode ir para esse arquivo**. Ela ignora o RLS e
daria acesso total a quem abrisse o código-fonte da página. O app tem uma
salvaguarda: se detectar uma `service_role` ali, ele recusa a conexão e
registra o erro no console em vez de subir exposto.

Se um dia o projeto ganhar etapa de build, troque os literais por variáveis de
ambiente (`VITE_SUPABASE_URL` e afins). Como hoje é estático e sem build, este
arquivo é o ponto de injeção.

---

## 4. Criar a primeira conta

Abra o app. Como `requireAuth` está ligado, aparece a tela de entrada.

1. Clique em **Ainda não tenho conta**, informe nome, e-mail e senha.
2. Se o projeto estiver com confirmação de e-mail ativa (padrão), confirme
   pelo link recebido e volte para entrar.
3. Pronto. Ao criar a conta, o banco já cria o **seu grupo** e coloca você
   como **dono** dele — não há passo manual.

### Papéis

Existem dois eixos, e eles são independentes:

**Na plataforma** (`profiles.global_role`)

- `super_admin` — enxerga todos os grupos. Definido por **uma linha** do banco:

  ```sql
  update public.platform_settings
     set value = 'seu@email.com'
   where key = 'super_admin_email';
  ```

  Quem já tem conta com esse e-mail vira Super Admin na hora da migration;
  quem criar depois, no momento do cadastro. Para promover uma conta existente
  após trocar o e-mail:

  ```sql
  update public.profiles set global_role = 'super_admin'
   where email = 'seu@email.com';
  ```

- `user` — todo o resto.

**Dentro de cada grupo** (`workspace_members.role`)

| Papel | Pode |
|---|---|
| `owner` | tudo, incluindo gerenciar quem tem acesso e renomear o grupo |
| `admin` | todos os dados do grupo: jogadores, sorteios, partidas, placares, preferências |
| `member` | operar o dia de jogo — check-in, convidados, sorteio, partida, placar. Não mexe no cadastro de jogadores nem exclui nada |

### Convidar alguém para o seu grupo

A tela de convite ainda não existe; o caminho no banco, sim. No **SQL Editor**:

```sql
insert into public.workspace_invites (workspace_id, email, role, invited_by)
values ('<id-do-seu-grupo>', 'amigo@email.com', 'admin', '<seu-user-id>');
```

A pessoa entra no grupo automaticamente ao criar a conta com aquele e-mail.
O id do seu grupo aparece em *Configurações → Grupo*.

---

## Como saber se funcionou

Abra **Configurações**. O cartão no topo de "Dados" mostra:

- 🟢 **Banco de dados conectado** — está tudo certo
- 🟡 **Banco fora de alcance** — configurado, mas sem resposta agora; o app
  está exibindo a última cópia local e **não** está gravando
- ⚪ **Somente neste aparelho** — sem configuração; modo local

Teste real: cadastre alguém no computador e abra o app no celular. A pessoa
tem que estar lá.

---

## O que fica em cada lugar

**No PostgreSQL (fonte oficial):** grupos, quem tem acesso a cada grupo,
jogadores, sessões, presenças, convidados, sorteios, times, composição dos
times, partidas, placares por set, preferências do grupo e o log de auditoria.
Cada uma dessas linhas carrega o `workspace_id` do grupo a que pertence, e o
Row Level Security recusa qualquer leitura ou escrita fora dele.

**No navegador (apenas cache e preferência local):** uma cópia dos dados acima
para o app abrir offline, o tema escolhido e o log ponto-a-ponto que alimenta
o botão "Desfazer" do placar.

O cache **nunca** sobrescreve o banco. Ele só é exibido quando o banco não
responde, e sempre com aviso na tela.

---

## Backup

O Supabase faz backup automático conforme o plano (o gratuito mantém backup
diário por 7 dias). Além disso, **Administração → Exportar backup** gera um
`.json` com tudo, que serve para restaurar em outro projeto.

Antes de qualquer operação destrutiva no banco, exporte.

---

## Perguntas que costumam aparecer

**Preciso mesmo de login?**
Sim, enquanto `requireAuth: true`. As policies só concedem acesso a usuários
autenticados — sem sessão, o banco não devolve nem uma linha. Desligar o
`requireAuth` sem trocar as policies deixaria o app em branco, não aberto.

**Outra pessoa consegue ver os jogadores do meu grupo?**
Só quem estiver em `workspace_members` do seu grupo. Não é um filtro da tela:
é o PostgreSQL que recusa. Uma requisição feita à mão contra a API, com o
`workspace_id` de outro grupo, volta vazia ou com erro de permissão. Rode
`supabase/verify_tenancy.sql` para ver isso acontecendo.

**Posso ter mais de um grupo com o mesmo login?**
Pode. *Configurações → Grupo → Criar outro grupo*. A troca fica no menu (⋮), e
cada grupo tem jogadores, histórico e preferências próprios — inclusive
jogadores com o mesmo nome, que são registros independentes.

**E se eu não quiser Supabase?**
Deixe `supabaseUrl` e `supabaseAnonKey` vazios. O app volta ao modo local, com
IndexedDB, exatamente como antes. Nada quebra — mas os dados não saem do
aparelho.

**Posso migrar o que já tenho no navegador?**
Sim: em **Administração → Exportar backup** antes de conectar, depois
**Importar backup** já conectado. Os registros são reenviados ao PostgreSQL.

**Dois celulares apontando o mesmo jogo brigam pelo placar?**
Não. O ponto é somado dentro do banco (`increment_score`), sobre o valor
corrente da linha — nunca "ler na tela, somar 1, gravar". Com `realtime: true`
os aparelhos ainda se atualizam sozinhos.
