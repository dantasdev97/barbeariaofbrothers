# Of Brothers Club 👑 — plano de implementação

Adaptado ao sistema que já existe: cartão por unidade, pontos registados pelo
barbeiro na cadeira (leitura do QR), recompensas por unidade, bónus de registo
e de Instagram, uma conta por cliente (login + telemóvel único).

## 1. O que já temos e o que reaproveitamos

| Já existe | Como entra no Club |
| --- | --- |
| `loyalty_transactions` (earn / redeem / bonus / adjust) | Fonte única de tudo: nível, distintivos e ranking são **calculados** a partir daqui. |
| Pontos só pelo barbeiro, na cadeira | Já cumpre "pontos só após visita concluída". Marcar e cancelar não dá nada. |
| Saldo por unidade (para trocar recompensas) | **Não muda.** Trocar uma recompensa nunca faz descer de nível. |
| Conta única (Google/email + telemóvel único) | Cumpre "uma conta por cliente". |
| Painel Fidelidade (Serviços, Bónus, Recompensas) | Ganha um separador **Club**. |
| Operação (leitura do QR) | Mostra o nível do cliente e avisa quando sobe. |

## 2. As regras

**Duas medidas diferentes, para não misturar dinheiro com fidelidade:**

- **Pontos** (o que já existe): servem para trocar recompensas. Continuam a
  variar por serviço.
- **Visitas**: um dia com pelo menos um serviço registado = **1 visita**,
  qualquer que seja o valor gasto. Corte + barba no mesmo dia = 1 visita.
  É isto que conta para o nível e para o ranking.

Assim, quem gasta mais tem mais pontos para recompensas, mas **não domina o
ranking nem sobe de nível mais depressa** — resolve "clientes com mais
dinheiro dominarem" sem limitar compras.

**Níveis** (visitas nos últimos 12 meses, em qualquer unidade):

| Nível | Visitas / 12 meses | Ideia de benefício (definido pelo admin) |
| --- | --- | --- |
| Bronze | 0 – 5 | o cartão normal |
| Prata | 6 – 11 | ex.: prioridade na lista de espera, bebida |
| Ouro | 12 + | ex.: 1 serviço extra por ano, produto surpresa |

Janela de 12 meses: o nível reflete fidelidade **atual**. Quem desce, desce
devagar (uma visita sai da janela de cada vez) e recebe só uma nota calma no
cartão, nunca uma notificação.

**Ranking mensal** (por unidade):
- Só entra quem **ativa** "Aparecer no ranking" (desligado por omissão).
- Ordem: visitas no mês → desempate por quem lá chegou primeiro.
- Aparece só **"Rui M."**, avatar e nível. **Nunca** o número de visitas de
  outros, datas ou serviços. Cada um vê a sua própria contagem, só para si.
- Reinicia sozinho no dia 1 (é calculado por mês; não há nada para apagar).
- No fecho do mês, o 1.º lugar recebe a **coroa** 👑, que fica guardada como
  distintivo ("Coroa de março · Leiria Centro"). Empate → coroa partilhada.

**Distintivos** (calculados, sem tabela própria): Primeira visita, 10 / 25 /
50 visitas, Um ano connosco, Explorador (2 unidades), Primeira troca,
Seguidor (Instagram), Coroa do mês.

**Proteções** (as tuas, mapeadas):

| Problema | Como fica resolvido |
| --- | --- |
| Exposição de clientes | Ranking é opt-in; nome abreviado; página do ranking com `noindex`. |
| Exposição de hábitos | Nenhum número, data ou serviço de outros clientes é mostrado. |
| Competição exagerada | Reinicia todos os meses; só o top 10 é listado. |
| Mais dinheiro domina | Ranking e nível contam **visitas**, não euros nem pontos. |
| Contas falsas | Já resolvido: login + telemóvel único + QR lido pelo staff. |
| Marcar e cancelar | Já resolvido: só o barbeiro dá pontos, na cadeira. |
| Abuso por parte do staff | Máx. 1 visita por dia conta; painel alerta padrões estranhos e permite excluir do ranking. |
| Pressão sobre o cliente | Sem push/email de ranking. No máximo 1 email quando ganha a coroa (desligável). |

## 3. Visão do cliente (telemóvel primeiro)

**Cartão (`/minha-conta`)**
1. No topo, o cartão de sempre, com a pílula do nível ao lado do nome
   (selo + "Prata") e, se for o rei do mês, a coroa pousada no avatar.
2. Logo abaixo, uma linha calma: barra fina "Mais 2 visitas para Ouro".
3. Novo grupo **Of Brothers Club** na lista:
   - **Nível** → folha com os 3 níveis, benefícios e o progresso.
   - **Ranking de março** → "Estás em 3.º" (se participa) ou
     "Entrar no ranking" (interruptor, explicado numa frase).
   - **Distintivos · 4 de 9** → grelha 3×3, os que faltam em silhueta.
   - **Coroas** → só aparece se tiver alguma.
4. Ao abrir o cartão depois de uma conquista: **uma** folha de celebração
   (símbolo grande, faíscas curtas, "Continuar"). Não volta a aparecer.
5. Definições: "Aparecer no ranking" e "Nome no ranking" (por omissão
   "Rui M."; pode mudar para alcunha, moderado por lista de palavras).

**Ranking (`/[unidade]/club`)** — página leve, `noindex`:
- Pódio dos 3 primeiros com a coroa no 1.º, lista até ao 10.º.
- Se tiveres sessão, a tua linha aparece destacada no fim ("Tu · 14.º").
- Rodapé: "Coroa de fevereiro: André S." e o link para entrar no ranking.

**Programa (`/programa`)** — nova secção curta "Níveis do Club" a explicar
Bronze/Prata/Ouro e a coroa, para quem ainda não tem cartão.

## 4. Visão do admin

**Fidelidade → Club** (novo separador, ao lado de Serviços/Bónus/Recompensas)
- **Níveis**: editar nome do benefício de cada nível e o número de visitas
  (por omissão 6 e 12). Pré-visualização do selo.
- **Ranking do mês** por unidade: aqui o admin vê tudo — posição, nome
  completo, visitas, último barbeiro. Botão "Excluir do ranking" com motivo
  (ex.: suspeita), reversível.
- **Coroas**: histórico por mês e unidade. A coroa é atribuída
  automaticamente; o admin pode revogar uma com motivo.
- **Alertas**: clientes com > 3 visitas numa semana ou várias visitas
  registadas pelo mesmo barbeiro em pouco tempo.

**Clientes → ficha do cliente**: nível, visitas nos 12 meses, distintivos,
coroas e se participa no ranking (só leitura — o admin não pode ativar a
participação por ele).

**Operação (ler o QR)**: o nível aparece junto ao nome. Quando o registo do
serviço faz o cliente subir, aparece "Subiu para Prata 🎉" — o barbeiro
pode dar os parabéns na hora. É o momento mais humano do Club.

**Início do painel**: um cartão pequeno "Club este mês": membros por nível
e quem lidera em cada unidade.

## 5. Fases

| Fase | O que entra | Base de dados | Risco |
| --- | --- | --- | --- |
| 1 | Instalar como app (PWA) | nenhuma | baixo |
| 2 | Níveis + distintivos + celebração (cliente) e nível na Operação/ficha (admin), com limites fixos 6/12 | **nenhuma** — tudo calculado das transações | baixo |
| 3 | Ranking + coroa + opt-in + separador Club no admin | migração **só aditiva** (ver abaixo) | médio |
| 4 | Benefícios editáveis por nível, alertas, email da coroa | aditiva | baixo |

**Migração da fase 3** (`0019_club_ranking.sql`, só aditiva; desfazer com
`supabase/rollback/0019_club_ranking_down.sql`):
- `clients`: `club_excluded_at timestamptz`, `club_excluded_reason text`.
- Tabela nova `club_crowns (unit_id, month, client_id, visits, revoked_at,
  revoked_reason)` com `unique (unit_id, month, client_id)`.
- Tabela nova `club_months (unit_id, month, settled_at)`: marca o mês já
  fechado, para a coroa ser dada uma só vez.
- Função `club_month_board(unit, month)` (`security definer`, só para o
  `service_role`). A autorização continua nos metadados do utilizador
  (`club_ranking`); a função lê-a diretamente, sem copiar dados.
- A coroa do mês anterior é atribuída na primeira visita ao ranking depois
  de o mês acabar.

**Ranking no cartão** (`0020_club_participants.sql`, só uma função de
leitura; desfazer com `supabase/rollback/0020_club_participants_down.sql`):
- O quadro do mês passou para dentro do `/minha-conta` (pódio animado, lista
  completa, "à espera da 1.ª visita"). A página `/[unidade]/club` continua.
- Função `club_unit_participants(unit)` (`security definer`, só
  `service_role`): quem participa na unidade, mesmo sem visitas no mês. Sem
  ela o quadro mostra só quem já tem visitas, como antes.

**Ranking por pontos** (`0021_club_points_ranking.sql`; desfazer com
`supabase/rollback/0021_club_points_ranking_down.sql`):
- O quadro do mês ordena por **pontos ganhos no mês** na unidade: serviços
  (`earn`), bónus (`bonus`) e acertos (`adjust`). Trocar pontos (`redeem`)
  não faz descer. Empate → quem lá chegou primeiro. Os níveis continuam a
  contar visitas.
- Função nova `club_month_points_board(unit, month)` (`security definer`, só
  `service_role`). A `club_month_board` da 0019 fica: sem a 0021 o site
  continua a ordenar por visitas e o painel avisa.
- `club_crowns` ganha `points` (as coroas antigas ficam a `null`) e a regra
  passa a `visits >= 0`: quem ganha só com bónus pode ter 0 visitas.

Fica para a fase 4: `club_levels` (limites e vantagens editáveis), alcunha
pública, alertas e email da coroa.

## 6. Desempenho

- Ranking: uma agregação por unidade e mês usando o índice existente
  `loyalty_tx_unit_created`; cache de 5 min (`unstable_cache` + tag),
  invalidada quando o barbeiro regista um serviço.
- Nível e distintivos: uma consulta leve às datas dos serviços do próprio
  cliente (índice `loyalty_tx_client_unit_created` já existe), feita em
  paralelo com o que o cartão já carrega.
- Símbolos em SVG inline e CSS; nenhuma biblioteca nova.
