# Plano para chegar ao 1.º lugar no Google em Leiria — sem pagar

Barbearia Of Brothers · preparado em dezembro de 2026

Os números deste plano vêm do Semrush (Google Portugal, dezembro de 2026). São
estimativas: confirmem sempre com o Search Console e com as estatísticas do
Perfil da Empresa no Google, que são dados reais vossos.

---

## 1. Onde estamos

| Pesquisa | Pesquisas/mês | Of Brothers | Barba Negra | Fred's |
|---|---|---|---|---|
| barbearia of brothers | 390 | **1.º** | 29.º | 24.º |
| barbearia leiria | 480 | 8.º | **1.º** | 4.º |
| barbeiro leiria | 390 | 7.º | **2.º** | 5.º |
| cabeleireiros leiria | 1 300 | 33.º | — | 34.º |
| barbearia perto de mim | 5 400 | 48.º | — | — |
| barber shop near me | 9 900 | 49.º | — | — |

| Backlinks | Of Brothers | Barba Negra | Fred's |
|---|---|---|---|
| Authority Score | 10 | 9 | 8 |
| Sites diferentes que apontam para o site | **5** | 219 | 257 |

**O que isto quer dizer**

- O site já não é o problema. A autoridade é igual à dos concorrentes; falta
  **quantidade de sítios que falam de vocês**.
- Cerca de 88% das visitas vindas do Google são de quem já procura o vosso nome.
  Quem procura só "barbearia leiria" encontra primeiro a Barba Negra.
- Os sites portugueses mais fortes que apontam para a Barba Negra são
  diretórios: **horario-loja.pt** e **ondecortar.pt**. Não é nada difícil de
  conseguir.
- As pesquisas "perto de mim" (mais de 15 000 por mês somadas) **não se ganham
  no site**: decidem-se no mapa, pela distância, pelo Perfil da Empresa e pelas
  avaliações.

## 2. Há dois "1.º lugares"

1. **O mapa (os 3 negócios com estrelas).** É o que aparece primeiro no
   telemóvel e é onde está a maioria das marcações. O Google diz que ordena por
   **relevância** (o perfil corresponde à pesquisa?), **distância** e
   **destaque** (avaliações, menções e links na internet). A distância não se
   muda; as outras duas sim.
2. **Os resultados normais (os links azuis).** Contam a página, os links de
   outros sites e o comportamento de quem clica.

O plano trabalha os dois ao mesmo tempo, porque os mesmos sinais (avaliações,
diretórios, menções locais) ajudam nos dois e também nas respostas da IA.

---

## 3. Fase 0 — Esta semana (técnico, já preparado no código)

Feito no código, falta pôr no ar:

- [ ] **Publicar** a branch `claude/epic-mayer-bsxcif`.
- [ ] **Aplicar a migração** `supabase/migrations/0018_unit_slugs_by_zone.sql`
      no SQL editor do Supabase, logo a seguir ao deploy. Os endereços passam a
      `/leiria-centro` e `/vale-de-lobos`; os antigos redirecionam (308).
- [ ] No **painel → Unidades**, confirmar se o campo de título SEO de cada
      unidade está preenchido. Se estiver, ele **substitui** o título novo
      ("Barbearia Leiria Centro | Of Brothers" e "Barbearia Vale de Lobos,
      Leiria | Of Brothers"). Deixem-no vazio.

Logo a seguir:

- [ ] **Search Console**: submeter de novo o `sitemap.xml` e pedir indexação de
      `/`, `/leiria-centro`, `/vale-de-lobos` e `/servicos`.
- [ ] **Bing Webmaster Tools** (grátis): importar o site a partir do Search
      Console. O ChatGPT e o Copilot pesquisam no Bing.
- [ ] Atualizar o link do site em **todos** os sítios onde está o endereço
      antigo: Perfil da Empresa no Google (das duas unidades), Instagram,
      Facebook, Buk. Usem o endereço da unidade, não a homepage, com UTM:
      `https://www.barbeariaofbrothers.pt/vale-de-lobos?utm_source=google&utm_medium=organic&utm_campaign=gbp`

## 4. Fase 1 — Semanas 1 e 2: Perfil da Empresa no Google (o que mais pesa)

Para **cada** unidade, um perfil próprio e verificado:

- [ ] **Nome real** da loja, o que está na fachada, sem palavras extra.
      Encher o nome com "Barbearia Leiria Degradê" viola as regras e pode
      suspender o perfil.
- [ ] **Categoria principal: Barbearia.** Secundárias só se se aplicarem (ex.:
      "Cabeleireiro masculino").
- [ ] **Serviços com preço**: os mesmos do site (o catálogo está em
      `src/lib/catalog/servicos.ts`).
- [ ] **Produtos** à venda, com foto e preço.
- [ ] **Descrição** (750 caracteres) com "barbearia em Leiria", a zona, desde
      2012, degradê, barba, navalha. Escrita para pessoas.
- [ ] **Horários** certos, incluindo feriados e dias especiais (Natal, Ano Novo).
- [ ] **Atributos**: marcação online, pagamentos aceites, acessibilidade,
      Wi-Fi.
- [ ] **Link de marcação** a apontar para a página da unidade.
- [ ] **Fotos**: fachada (para quem procura a porta), interior, equipa,
      trabalhos. Começar com 20 e **acrescentar 3 a 5 por semana**. Fotos reais,
      tiradas na loja.
- [ ] **Perguntas e respostas**: criar 5 a 8 com as dúvidas reais ("Aceitam sem
      marcação?", "Quanto custa um degradê?", "Têm estacionamento?").
- [ ] **Uma publicação por semana**: trabalho da semana, novidade, vaga livre.

## 5. Fase 2 — Semanas 2 a 4: diretórios e plataformas (fecha a maior diferença)

Regra de ouro: **nome, morada e telefone escritos exatamente igual em todo o
lado**, com o telefone sempre em `+351`. Preparem uma ficha com o texto certo e
copiem-na para cada sítio.

| Prioridade | Sítio | Porquê |
|---|---|---|
| 1 | **ondecortar.pt** | Aponta para a Barba Negra e já aparece nas pesquisas onde vocês estão |
| 1 | **horario-loja.pt** | O site português mais forte que aponta para a Barba Negra |
| 1 | **Bing Places** | Alimenta o Bing, o ChatGPT e o Copilot |
| 1 | **Apple Business Connect** | Apple Maps e Siri (muitos clientes têm iPhone) |
| 2 | **cylex.pt** | Aparece nas mesmas pesquisas que vocês |
| 2 | **localportugal.net** | Aparece nas mesmas pesquisas que vocês |
| 2 | **Fresha** (perfil grátis) | Ocupa resultados de "barbearia perto de mim" |
| 2 | **Treatwell, Booksy, Noona** | Só se o perfil for grátis; não precisam de aceitar marcações por lá, basta o perfil com o link do site |
| 3 | Páginas Amarelas (pai.pt), Waze, Foursquare, Facebook, TripAdvisor | Consistência da marca e mais menções |

Depois de cada inscrição, anotem numa folha o sítio, a data e o link do perfil.
Isto também evita duplicados, que confundem o Google.

## 6. Fase 3 — Semanas 3 a 12 e para sempre: avaliações

Para o mapa, as avaliações são o fator que mais controlam.

- [ ] **Meta**: 4 a 6 avaliações novas **por semana, por unidade**. Ritmo
      constante vale mais do que uma vaga de avaliações num mês só.
- [ ] **Pedir na hora**: QR code ao balcão e no espelho, ligado ao link
      "Deixar avaliação" de cada unidade. O barbeiro pede no fim do corte, com
      naturalidade.
- [ ] **Mensagem automática** por WhatsApp ou email umas horas depois da
      marcação, com o link direto. Posso programar isto no site (opção A).
- [ ] **Responder a todas** em 48 horas, as boas e as más, com o nome do
      cliente e o serviço ("Obrigado, João! Volta para o degradê do mês que
      vem."). O Google lê as respostas.
- [ ] Quando fizer sentido, pedir ao cliente para dizer **que serviço fez**.
      Avaliações que falam em "degradê" ou "barba" ajudam a aparecer nessas
      pesquisas.

**Proibido pelas regras do Google** (dá suspensão ou remoção das avaliações):
oferecer desconto ou brinde em troca de avaliação, pedir só aos clientes
satisfeitos, avaliações de funcionários ou familiares, comprar avaliações.

## 7. Fase 4 — Semanas 4 a 12: links e menções em Leiria (grátis)

Um link de um site de Leiria vale mais do que dez links genéricos. Objetivo:
**30 sites diferentes em 3 meses**, depois 5 a 10 por mês.

1. **Imprensa local**: Região de Leiria, Jornal de Leiria, Diário de Leiria,
   rádios locais. Notícias que eles publicam:
   - 14 anos da barbearia, a história dos irmãos.
   - Corte solidário (ex.: um dia com receitas para uma associação de Leiria).
   - Movember em novembro (saúde masculina).
   - Abertura ou renovação de uma unidade.
2. **Politécnico de Leiria**: desconto de estudante e contacto com a
   associação académica, para entrarem na lista de parceiros com link.
3. **Associações**: ACILIS (associação comercial de Leiria) e NERLEI. As listas
   de associados costumam ter link.
4. **Clubes e ginásios**: cortes à equipa de um clube da cidade em troca de
   menção no site do clube. Parcerias com ginásios e lojas de roupa masculina,
   com link nos dois sentidos.
5. **Marcas que vendem**: os fornecedores de pomadas e produtos costumam ter
   uma página "onde comprar". Peçam para entrar.
6. **Menções sem link**: procurem `"of brothers" leiria` no Google. Onde
   falarem de vocês sem link, peçam com simpatia para o acrescentarem.
7. **Criadores de conteúdo de Leiria**: um corte em troca de vídeo ou
   publicação é uma troca honesta, desde que eles o identifiquem como parceria.

Não comprem links nem entrem em "redes de blogs": o Google penaliza e não há
volta atrás rápida.

## 8. Fase 5 — Meses 2 e 3: conteúdo que os concorrentes não têm

Nenhum concorrente de Leiria aparece em pesquisas de serviços: o terreno está
livre.

- [ ] Melhorar as **páginas de serviço** que já existem (`/servicos/...`): fotos
      reais dos trabalhos, preço, quanto tempo demora, perguntas frequentes.
- [ ] Criar uma secção **Dicas** com 1 artigo por mês, respondendo a perguntas
      reais dos clientes:
  - Quanto custa um degradê em Leiria (e o que muda no preço)
  - De quanto em quanto tempo cortar o degradê
  - Como cuidar da barba entre visitas
  - Que corte fica bem a cada formato de rosto
  - Barboterapia: o que é e para quem é
  - Cortes para crianças: a partir de que idade
- [ ] **Página de cada barbeiro** com biografia, especialidade, anos de
      experiência e fotos de trabalhos. As pessoas procuram o barbeiro pelo nome.
- [ ] **Vídeos curtos** (Instagram, TikTok, YouTube Shorts) com a localização
      marcada, e o melhor deles também no Perfil da Empresa.

Estas páginas são o que o ChatGPT, o Gemini e o Perplexity citam quando alguém
pergunta "quanto custa um degradê em Leiria".

## 9. Para aparecer nas respostas da IA

- Os mesmos dados (nome, morada, horário, preços) iguais em todo o lado: a IA
  confia no que bate certo em várias fontes.
- Bing Places e Bing Webmaster Tools ativos (o ChatGPT usa o Bing).
- Avaliações com texto, em várias plataformas.
- Uma página "Sobre" com factos verificáveis: desde 2012, quem fundou, as duas
  moradas, os serviços.
- Menções em notícias e listas locais ("melhores barbearias de Leiria").

---

## 10. Calendário resumido

| Semana | O quê | Quem |
|---|---|---|
| 1 | Deploy, migração 0018, Search Console, Bing, links atualizados | Programador |
| 1–2 | Perfis da Empresa completos (as duas unidades) | Gerência |
| 2–4 | Diretórios das prioridades 1 e 2 | Gerência ou receção |
| 3 → | QR code ao balcão, pedido de avaliação no fim do corte, resposta a todas | Barbeiros |
| 4–12 | Imprensa, Politécnico, associações, parcerias | Gerência |
| 6–12 | Secção Dicas, 1 artigo por mês; páginas de barbeiro completas | Gerência + programador |
| Todas | 3 a 5 fotos e 1 publicação no Perfil da Empresa | Quem estiver na loja |

## 11. Rotina mensal (30 minutos, 1.º dia do mês)

| Indicador | Onde ver | Meta a 3 meses | Meta a 6 meses |
|---|---|---|---|
| Posição "barbearia leiria" | Search Console | top 5 | top 3 |
| Posição "barbeiro leiria" | Search Console | top 5 | top 3 |
| Posição "cabeleireiros leiria" | Search Console | top 15 | top 10 |
| Avaliações novas por unidade | Perfil da Empresa | 15–25/mês | 15–25/mês |
| Chamadas, direções e cliques no site | Perfil da Empresa → Desempenho | a subir | a subir |
| Sites que apontam para vocês | Search Console → Links | 30+ | 60+ |
| Quem a IA recomenda para "melhor barbearia em Leiria" | ChatGPT, Gemini, Perplexity (mesma pergunta todos os meses) | aparecer | aparecer no topo |

Para ver a posição no mapa sem viés, pesquisem numa janela anónima e peçam a
clientes em zonas diferentes de Leiria que façam o mesmo. O resultado muda
conforme o sítio onde a pessoa está.

## 12. Expectativas honestas

- Ninguém pode garantir o 1.º lugar: o Google decide. O que este plano faz é
  fechar as diferenças que os dados mostram.
- **Mapa**: perto de cada unidade, com perfil completo e avaliações constantes,
  o top 3 é realista em 2 a 4 meses.
- **"barbearia leiria" nos links azuis**: a Barba Negra tem 40 vezes mais sites
  a apontar para ela e mais pesquisas pelo nome. Passá-la depende sobretudo das
  Fases 2 e 4; contem com 4 a 8 meses de trabalho constante.
- **"cabeleireiros leiria"** e as pesquisas por serviço são onde podem ganhar
  mais depressa, porque ninguém está a trabalhá-las.

## 13. O que não fazer

- Palavras-chave no nome do Perfil da Empresa.
- Comprar avaliações ou links, ou oferecer algo em troca de avaliações.
- Criar páginas iguais para Pombal, Batalha, Marinha Grande… só com o nome da
  cidade trocado. O Google trata-as como páginas de entrada e penaliza.
- Mudar o nome, a morada ou o telefone num sítio sem mudar em todos.
- Mostrar estrelas de avaliação no próprio site como dados estruturados: o
  Google não as mostra para avaliações publicadas pela própria empresa.
