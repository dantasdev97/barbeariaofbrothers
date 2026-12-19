# Auditoria SEO, GEO, AEO e Local Growth — Barbearia Of Brothers

**Website:** https://www.barbeariaofbrothers.pt/ · **Data:** 19 de dezembro de 2026
**Âmbito:** técnica, SEO local, dados estruturados, visibilidade em IA, concorrência,
palavras-chave, distribuição, conversão e analytics.

---

## 0. Como foi feita e o que não foi possível verificar

**Fontes usadas (todas verificáveis):**

| Fonte | O que deu |
|---|---|
| Código do projeto (repositório `barbeariaofbrothers`) | Stack, rotas, metadados, schema, eventos de analytics |
| HTML real de produção (deploy `dpl_27e7m55iUG5h8dQZEFtgBvaijfNn`, commit `0423dd0`) | Títulos, descrições, canonical, robots, H1/H2, JSON-LD, imagens, links, NAP, avaliações mostradas |
| `robots.txt` e `sitemap.xml` de produção | Regras de rastreio e URLs declarados |
| Logs de build e erros da Vercel | IndexNow (HTTP 202), erro de upload de 19/12 |
| Semrush, Google Portugal, dez. 2026 (análise anterior, `docs/plano-seo-local.md`) | Posições, volumes, domínios de referência dos concorrentes |
| Exportações do Search Console (16 e 6 meses) enviadas pelo cliente | CTR, posições, consultas, dispositivos |
| Capturas enviadas pelo cliente | Estado do Bing Webmaster Tools, GA4, Search Console |

**Não verificado nesta auditoria (e porquê):**

- **Core Web Vitals:** a API do PageSpeed Insights recusou o pedido por quota diária
  esgotada, e este ambiente não tem acesso direto ao domínio. → Ação de 1 minuto no fim
  deste capítulo.
- **Perfil da Empresa no Google:** o cliente não tem acesso de gestor. Não foram
  verificados categorias, fotos, publicações, nome exato, nem a existência de duplicados.
  As avaliações vêm do próprio site, que as lê do Google.
- **Apple Business Connect, Bing Places e diretórios:** sem acesso. Ficam como checklist,
  não como "configurado".
- **Schema Markup Validator e Rich Results Test:** sem acesso de rede a essas
  ferramentas. O JSON-LD foi validado como JSON e a estrutura conferida manualmente.
- **Volumes de pesquisa novos:** restam 20 unidades na conta Semrush. Usam-se os
  volumes de dezembro de 2026 já recolhidos; as palavras sem volume ficam marcadas
  "sem medição".

> **Ação do cliente (1 minuto):** abrir https://pagespeed.web.dev, analisar
> `https://www.barbeariaofbrothers.pt/` e `/leiria-centro` em **Telemóvel**, e enviar a
> captura da secção "Descubra o que os seus utilizadores reais estão a ter". São dados
> reais de utilizadores Chrome.

---

## 1. Arquitetura, stack e rotas

**Stack:**

- Next.js 16.2.12 (App Router, build `--webpack`), React 19.2 e Tailwind 4;
- Supabase para a base de dados, autenticação e ficheiros (bucket público);
- Vercel, região `dub1`, com deploy automático: `main` vai para produção e os
  restantes branches ficam como pré-visualização;
- marcações no Buk (externo): `buk.pt/barbearia-of-brothers` e
  `buk.pt/barbeariaofbrothers2`;
- GA4 `G-K3DJX6Z386`, que só carrega depois do consentimento de cookies, e eventos
  próprios guardados no Supabase;
- IndexNow a avisar o Bing em cada deploy e em cada gravação no painel.

**Rotas públicas indexáveis (20 no sitemap):**

| Rota | Tipo | Notas |
|---|---|---|
| `/` | Início, escolha de unidade | Organization e WebPage |
| `/leiria-centro`, `/vale-de-lobos` | Página da unidade | BarberShop, FAQPage, Breadcrumb, WebPage |
| `/servicos`, `/servicos/degrade`, `/servicos/corte-tradicional`, `/servicos/barba` | Serviços e preços | Service, FAQPage, ItemList |
| `/[unidade]/barbeiros/[slug]` (4) | Barbeiro | Person |
| `/[unidade]/produtos/[slug]` (10) | Produto | Product |
| `/programa` | Programa de pontos | Indexável, **mas fora do sitemap** |

**Rotas noindex (correto):** `/[unidade]/agendar` (redireciona para o Buk),
`/[unidade]/carrinho`, `/entrar`, `/login`, `/minha-conta`, `/cliente/*`,
`/redefinir`, `/privacidade`, `/termos` e `/admin/*` (17 páginas, também bloqueadas
no robots.txt).

**Plano de rollback (para qualquer alteração futura):**

1. Cada alteração entra num commit próprio no branch `claude/epic-mayer-bsxcif` e só
   chega ao `main` com aprovação.
2. **Reversão imediata:** Vercel → Deployments → deploy anterior → *Instant Rollback*.
   Demora segundos e não toca na base de dados.
3. **Reversão de código:** `git revert <commit>`.
4. **Base de dados:** cada migração tem um ficheiro de reversão (por exemplo
   `supabase/rollback/0018_unit_slugs_by_zone_down.sql`).

---

## 2. Resumo executivo — os problemas que mais pesam

| # | Prioridade | Problema | Impacto |
|---|---|---|---|
| L1 | **CRÍTICO** | Vale de Lobos tem **3 avaliações** no Google, contra **270** em Leiria Centro | Quase não entra no "top 3" do mapa |
| L2 | **CRÍTICO** | O cliente **não tem acesso de gestor** ao Perfil da Empresa no Google | Não pode responder a avaliações, publicar, corrigir dados, nem importar para o Bing |
| L3 | **CRÍTICO** | **5 domínios** apontam para o site, contra **219** (Barba Negra) e **257** (Fred's) | É a maior diferença para o 1.º lugar em "barbearia leiria" |
| T1 | **ALTO** | **Não há nenhuma foto real** das casas no site (banner vazio, galeria só com vídeos, barbeiros sem foto) | Sem miniatura no Google e no Bing; a imagem do BarberShop é o logótipo; menos confiança |
| S1 | ~~ALTO~~ resolvido | A unidade 2 chama-se "Barbearia Of Brothers 2" | **Confirmado:** é o nome no Perfil da Empresa ("Barbearia of brothers 2", link do Maps), por isso o NAP está consistente. Não se altera. |
| L4 | **ALTO** | Apple Business Connect e Bing Places **não estão feitos**; diretórios por fazer | Ausência no Apple Maps e na Siri, e menos dados para o ChatGPT e o Copilot |

O resto, com evidências, está nos capítulos A a H.

---

## A. Auditoria técnica

### O que está bem (com evidência)

- **HTTPS e segurança:** HSTS `max-age=63072000; includeSubDomains; preload`, CSP,
  `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`.
- **robots.txt:** permite tudo o que é público, bloqueia `/admin`, `/api`, `/login` e
  `/cliente`, e declara o sitemap.
- **Sitemap:** 20 URLs, todos 200 e canónicos, com `<image:image>` nos 10 produtos.
  Atualiza de hora a hora.
- **Canonical:** cada página aponta para si própria com `https://www.` (verificado em 7
  páginas).
- **Meta robots:** `index, follow, max-image-preview:large, max-snippet:-1` em todas as
  indexáveis.
- **Títulos** com 37 a 63 caracteres e **descrições** com 134 a 157, todos únicos e com
  preços reais.
- **Redirects:**
  - os slugs antigos `/barbearia-of-brothers(-2)` dão 308 para `/leiria-centro` e
    `/vale-de-lobos`;
  - os URLs do WordPress `/loja` e `/produto/*` dão 308 para os produtos;
  - `barbeariaofbrothers.vercel.app` dá 308 para `www`.
- **404 real:** um URL inexistente devolve HTTP 404 com `noindex`.
- **JavaScript rendering:** o conteúdo, os preços, o NAP e o JSON-LD vêm no HTML do
  servidor, sem precisar de JS. É bom para o Googlebot e essencial para os crawlers de
  IA, que não executam JS.
- **ALT:** zero imagens sem texto alternativo (corrigido a 19/12, commit `9fd95df`).
- **Formatos de imagem:** as fotos de produto são WebP e o `next/image` serve versões
  otimizadas.

### Problemas

| ID | Prioridade | Problema | Evidência | Ficheiros | Correção proposta |
|---|---|---|---|---|---|
| T1 | ALTO | Nenhuma foto real das casas | `/leiria-centro` e `/vale-de-lobos`: imagens só do logótipo e dos produtos; topo em vídeo sem capa; galeria com 2 e 6 vídeos `.mov`; BarberShop `image` = `logo.png` | Dados (painel) | **Cliente:** carregar Banner e fotos na Galeria e nos barbeiros. O código já liga tudo (schema, miniatura, sitemap). |
| T2 | MÉDIO | HTML pesado: 160 a 283 KB por página, incluindo o **dicionário de traduções completo** em cada página | `/leiria-centro` com 283 KB; o próprio 404 leva o dicionário inteiro | `src/app/layout.tsx` (`LocaleProvider dict`) | Enviar só os textos que cada página usa. Menos bytes no telemóvel, melhor INP e LCP. |
| T3 | MÉDIO | Produtos duplicados entre unidades, cada um canónico de si próprio | `nish-man750` existe em `/leiria-centro/produtos/` e em `/vale-de-lobos/produtos/` com o mesmo texto; `nish-man` e `nish-man-p1-…` têm a mesma foto; o óleo Modus aparece 2 vezes | `src/app/(public)/[unidade]/produtos/[slug]/page.tsx` | Canonical do duplicado para a versão de Leiria Centro, ou uma loja única `/produtos`. |
| T4 | MÉDIO | Páginas de barbeiro finas (cerca de 66 palavras, sem foto, descrição genérica) mas indexadas | `/leiria-centro/barbeiros/vitor-chagas` | Dados (painel) e `barbeiros/[slug]/page.tsx` | Foto, bio de 2 a 3 frases, especialidade e anos de casa. Até lá, ponderar `noindex`. |
| T5 | MÉDIO | `/servicos` e `/servicos/*` sem `og:image` | `og:image: []` nas duas páginas | `src/app/servicos/**/page.tsx` | Usar o cartão OG da marca. Partilhas no WhatsApp e Facebook sem imagem. |
| T6 | MÉDIO | Core Web Vitals não medidos | Quota da API esgotada | — | Ver a ação do cliente no capítulo 0. |
| T7 | BAIXO | Hierarquia de títulos: H2 de navegação e rodapé ("Unidade 1", "Navegar", "Social") antes do conteúdo; o H1 da home junta o sobretítulo e o título | Ordem dos H2 em `/leiria-centro` | `site-chrome.tsx`, `header.tsx`, `page.tsx` | Passar os do menu e rodapé para `<p>` ou `aria` e tirar o sobretítulo do H1. |
| T8 | BAIXO | `/programa` é indexável mas não está no sitemap | `sitemap.xml` | `src/app/sitemap.ts` | Acrescentar ao sitemap. |
| T9 | BAIXO | Slug `red-one-` com hífen final | sitemap | Dados (painel) e redirect | Renomear com 308. |
| T10 | BAIXO | O 404 tem dois `<title>` no HTML ("Unidade não encontrada" e "Página não encontrada") | HTML do 404 | `[unidade]/page.tsx` metadata | Um só título. |

**Paginação e parâmetros:** não há paginação. `?unidade=` em `/programa` tem canonical
fixo, o que está correto. Os UTM não criam duplicados, porque o canonical os ignora.

**Ligações internas:** a home liga às duas casas, aos 3 serviços e a `/programa`. As
unidades ligam a barbeiros, produtos, `/servicos` e à outra casa. Os serviços ligam às
duas unidades.

Falta uma coisa: as páginas das unidades não ligam diretamente a `/servicos/degrade`,
`/corte-tradicional` e `/barba`, só a `/servicos` (proposta **T11**, MÉDIO). Não há
páginas órfãs entre as indexáveis.

---

## B. Auditoria SEO local

### NAP no site — confere com os dados fornecidos

| | Unidade 1 — Leiria Centro | Unidade 2 — Vale de Lobos |
|---|---|---|
| Nome no schema | Barbearia Of Brothers | **Barbearia Of Brothers 2** ⚠️ |
| Morada | Av. Nossa Senhora de Fátima 46, 2410-140 Leiria ✅ | R. Vale de Lobos 33A, 2410-078 Leiria ✅ |
| Telefone (schema e `tel:`) | +351 912 718 845 ✅ | +351 923 359 374 ✅ |
| Telefone visível | "+351 912 718 845" | "923 359 374", sem indicativo (BAIXO, **L7**) |
| Horário | Seg a Sáb 09:30–19:30 | Seg a Sáb 09:30–19:30 |
| Avaliações Google (mostradas no site) | **4,9 · 270** | **5,0 · 3** |
| Mapa | maps.app.goo.gl/11gRC5S8JAGXaK2E6 | maps.app.goo.gl/qvPoGaMZsTBr66XB7 |
| Marcação | buk.pt/barbearia-of-brothers | buk.pt/barbeariaofbrothers2 ⚠️ um link com `utm_source=ig` (**L8**) |

### Problemas

| ID | Prioridade | Problema | Ação |
|---|---|---|---|
| L1 | CRÍTICO | Vale de Lobos com 3 avaliações | Pedido de avaliação **a cada cliente** da Vale de Lobos durante 90 dias: QR no balcão e espelho, e mensagem após o serviço com o link direto "Deixar avaliação" (já existe no site). Meta: mais de 30 em 90 dias. **Nunca** comprar nem trocar avaliações por descontos (viola as regras do Google). |
| L2 | CRÍTICO | Sem acesso ao Perfil da Empresa | O dono atual adiciona o cliente como **Gestor**: Perfil → ⋮ → Definições → Pessoas e acesso. Sem isto não há respostas, publicações, UTM nem importação para o Bing. |
| L3 | CRÍTICO | 5 domínios de referência contra mais de 200 | Ver o capítulo F (backlinks legítimos). |
| L4 | ALTO | Apple Business Connect e Bing Places por fazer | Apple: reclamar as 2 casas, verificar, juntar o botão "Marcar". Bing Places: importar do Google (precisa de L2) ou criar à mão. |
| S1/L5 | Resolvido | Nome "Barbearia Of Brothers 2" | Coincide com o Perfil da Empresa ("Barbearia of brothers 2"). Usar exatamente este nome na Apple, no Bing e nos diretórios. |
| L6 | MÉDIO | Possíveis duplicados e dados antigos (WordPress antigo, "barbearia fatima" no GSC) | Com acesso ao Perfil: procurar duplicados no Maps e pedir a fusão. Pesquisar "Barbearia Of Brothers" e o telefone em Cylex, Infobel, Páginas Amarelas e Facebook, e corrigir moradas e telefones antigos. |
| L7 | BAIXO | Telefone visível sem +351 na unidade 2 | Uniformizar o formato no painel. |
| L8 | BAIXO | Link Buk com `utm_source=ig` no site | Corrigir o `buk_url` (unidade ou barbeiro) no painel. Hoje atribui ao Instagram visitas que vêm do site. |

### Estratégia por localização

**Leiria Centro: defender a liderança**
- 270 avaliações com 4,9.
- Responder a **todas** as avaliações novas em menos de 48 h.
- 1 publicação por semana no Perfil.
- 5 fotos novas por mês: equipa, cortes e fachada.
- Categorias: principal "Barbearia", secundária "Cabeleireiro masculino".
- Serviços com preço iguais ao Buk.

**Vale de Lobos: construir prova social**
- Campanha de avaliações (L1).
- Fotos da fachada para quem procura a loja (Loja A, Rua Vale de Lobos).
- Publicações próprias, não duplicadas das de Leiria Centro.
- Juntar à descrição as referências da zona (Vale de Lobos, perto de …), sem
  palavras-chave forçadas.

**Respostas a avaliações (modelo):** agradecer pelo nome, referir o serviço e a unidade
e convidar a voltar. Exemplo: "Obrigado, João! Fico contente que o degradê tenha ficado
como querias. Até à próxima na Vale de Lobos." Nas negativas: resposta calma, convite
para resolver por telefone, sem discutir em público.

---

## C. Dados estruturados e semântica

**Já implementado e verificado no HTML de produção:**

| Tipo | Onde | `@id` |
|---|---|---|
| Organization (com `subOrganization`) | `/` | `/#organization` |
| WebSite (dentro de WebPage, `isPartOf`) | todas | `/#website` |
| WebPage com `primaryImageOfPage` | `/`, unidades, produtos, barbeiros | `<url>#webpage` |
| BarberShop (NAP, horário, `priceRange`, `OfferCatalog`, `hasMap`, `parentOrganization`) | unidades e páginas filhas | `/leiria-centro#salon`, `/vale-de-lobos#salon` |
| Service | `/servicos/*` | `/servicos/degrade#service` |
| FAQPage (perguntas **visíveis** na página) | unidades (8 e 6), serviços (4) | — |
| BreadcrumbList | todas exceto a home | — |
| Product | produtos | `<url>#product` |
| Person (`worksFor` → BarberShop) | barbeiros | `<url>#person` |
| ItemList | `/servicos` | — |

Os `@id` são únicos e estão ligados entre si: Organization → BarberShop → Person e
Service. Cada unidade tem a sua identidade, morada e telefone.

**Problemas:**

| ID | Prioridade | Problema | Ficheiros | Proposta |
|---|---|---|---|---|
| S1 | ALTO | `name` "Barbearia Of Brothers 2" (ver B) | `src/lib/seo.ts` ou o nome no painel | Nome igual ao do Perfil da Empresa |
| S2 | MÉDIO | BarberShop sem `geo` (latitude e longitude) | `src/lib/seo.ts` e coordenadas | Acrescentar `GeoCoordinates`, recomendado pelo Google para negócios locais |
| S3 | MÉDIO | BarberShop `image` = logótipo | Depende de T1 | Resolve-se ao carregar o Banner |
| S4 | BAIXO | Product sem `offers` quando o preço é "Sob consulta" | — | Correto: não se inventa preço. Com preço real no painel, o `offers` aparece. |
| S5 | INFO | FAQPage: desde 2023 o Google só mostra FAQ em destaque em sites de saúde e governo | — | Manter: o markup continua útil para a IA e o Bing. Não esperar destaque no Google. |
| S6 | INFO | Sem `aggregateRating` | — | **Intencional e correto:** avaliações sobre o próprio negócio, marcadas no próprio site, não dão estrelas no Google e podem ser tratadas como spam. |

**Validação pendente (cliente, 5 minutos):**
- colar `https://www.barbeariaofbrothers.pt/leiria-centro` e `/servicos/degrade` em
  https://validator.schema.org;
- testar os mesmos endereços em https://search.google.com/test/rich-results;
- enviar as capturas.

---

## D. GEO e AEO — visibilidade em IA

### Rastreio

- **robots.txt:** `User-agent: *` com `Allow: /`. Nenhum bot de IA está bloqueado. Isso
  inclui **GPTBot**, **OAI-SearchBot**, **ChatGPT-User**, **PerplexityBot**,
  **Google-Extended**, **Bingbot** e **ClaudeBot**.
- **Conteúdo legível sem JS:** NAP, preços, horários e FAQ estão no HTML do servidor
  (ver A). É o requisito mais importante para os crawlers de IA.
- **Bing**, que alimenta o ChatGPT Search e o Copilot:
  - site verificado no Bing Webmaster Tools;
  - sitemap submetido;
  - IndexNow ativo, com 21 URLs aceites (HTTP 202) nos deploys de 19/12;
  - em 19/12 as páginas estavam "Discovered but not crawled" (captura do cliente).

### Permissões — sem alterações, com as implicações

| Bot | Para que serve | Estado | Recomendação |
|---|---|---|---|
| **OAI-SearchBot** | Indexa para o **ChatGPT Search**, que mostra e liga o site nas respostas | Permitido | **Manter.** Bloquear tira o site das respostas com pesquisa do ChatGPT. |
| ChatGPT-User | Visitas quando um utilizador pede ao ChatGPT para abrir a página | Permitido | Manter |
| **GPTBot** | Recolha de conteúdo para **treinar** modelos da OpenAI. Não afeta o ChatGPT Search. | Permitido | **Decisão de negócio.** Permitir pode ajudar a marca a ser "conhecida" pelo modelo; bloquear não tira o site do ChatGPT Search. Para uma barbearia local, recomenda-se manter. |
| PerplexityBot | Pesquisa do Perplexity | Permitido | Manter |
| Google-Extended | Treino do Gemini. Não afeta o Google Search nem os AI Overviews. | Permitido | Decisão de negócio; recomenda-se manter |
| Bingbot | Bing, Copilot e (indiretamente) ChatGPT | Permitido | Manter |

Nenhuma mudança é necessária. Se quiserem regras explícitas por bot, para ficar
documentado, é uma alteração de 10 linhas em `src/app/robots.ts` (proposta **D1**,
BAIXO). O `llms.txt` não tem efeito comprovado nos motores principais e não é
prioridade.

### O que a IA precisa e onde está a falha

Os motores de IA respondem a "qual a melhor barbearia em Leiria?" cruzando três coisas:
1. **dados estruturados e consistentes** (Perfil da Empresa, Bing Places, Apple);
2. **avaliações**;
3. **menções em sites de terceiros** (diretórios, imprensa local, listas "melhores de").

O site já cumpre a parte técnica. As falhas são externas: **L1, L2, L3 e L4**.

### Plano de conteúdo para perguntas reais

| Pergunta | Página que responde | Estado | Proposta |
|---|---|---|---|
| Quanto custa um corte masculino em Leiria? | `/servicos`, `/servicos/corte-tradicional` | Preços reais por unidade ✅ | Frase de resposta direta no topo: "Um corte masculino na Of Brothers custa 13 € (…)" (**D2**) |
| Onde marcar um corte de cabelo em Leiria? | Unidades e FAQ "Como marco…" | ✅ | Usar o nome da zona nas FAQ, não "Of Brothers 2" (S1) |
| Onde cortar o cabelo masculino em Leiria? | Home | Parcial | Parágrafo com as duas moradas e o que distingue cada casa (**D3**) |
| Qual a melhor barbearia em Leiria? | — | Não se responde a isto com autopromoção | Ganha-se com L1, L3 e L4 e menções externas. **Não há garantia** de recomendação por IA. |
| Barbearia aberta ao sábado em Leiria? | FAQ de horário | ✅ (horário no schema) | — |
| Quanto custa degradê / barba em Leiria? | `/servicos/degrade`, `/servicos/barba` | ✅ | — |

---

## E. Concorrência e palavras-chave

### Concorrentes (Semrush, Google PT, dez. 2026)

| | Of Brothers | Barba Negra | Fred's |
|---|---|---|---|
| "barbearia leiria" (480/mês) | 8.º | **1.º** | 4.º |
| "barbeiro leiria" (390/mês) | 7.º | **2.º** | 5.º |
| "barbearia of brothers" (390/mês) | **1.º** | 29.º | 24.º |
| Authority Score | 10 | 9 | 8 |
| Domínios de referência | **5** | 219 | 257 |
| Maiores fontes .pt | — | horario-loja.pt, ondecortar.pt | — |

O site está ao nível técnico dos concorrentes e tem a mesma autoridade. A diferença está
nas **menções e links externos**.

Do Search Console (16 meses): "barbearia leiria" ficou em média em 3,45.º no período
(5,7% de CTR) e "barbeiro leiria" em 5,1.º. Cerca de 83% dos cliques vêm do telemóvel.
A diferença para os 8.º/7.º do Semrush explica-se por um ser média de 16 meses e o
outro um retrato de dezembro.

Por verificar: **avaliações e perfis locais dos concorrentes** (contagem no Maps). São
10 minutos do lado do cliente ou da próxima análise.

### Palavras-chave por intenção

| Palavra-chave | Volume/mês | Intenção | Dificuldade local | Página alvo |
|---|---|---|---|---|
| barbearia leiria | 480 | Local, transacional | Média (mapa) | `/` e unidades |
| barbeiro leiria | 390 | Local | Média | `/` e barbeiros |
| cabeleireiros leiria | 1 300 | Local (mistura salões) | Alta | `/` (já com "cabeleireiro masculino") |
| barbearia perto de mim | 5 400 | Local "near me" | Decide-se no **mapa** | Perfil da Empresa |
| corte masculino leiria | sem medição | Transacional | Baixa a média | `/servicos/corte-tradicional` |
| degradê leiria / fade leiria | sem medição | Transacional | Baixa | `/servicos/degrade` |
| barba leiria | sem medição | Transacional | Baixa | `/servicos/barba` |
| barbearia vale de lobos | sem medição | Local navegacional | Baixa | `/vale-de-lobos` |
| barbearia leiria centro | sem medição | Local | Baixa | `/leiria-centro` |
| barbearia marcação online leiria | sem medição | Transacional | Baixa | Unidades |
| barboterapia leiria | sem medição | Nicho | Muito baixa | Nova página `/servicos/barboterapia` (**E1**) |
| preço corte cabelo homem leiria | sem medição | Informacional e comercial | Baixa | `/servicos` (D2) |

**Lacunas de conteúdo:**
- não há páginas para **barboterapia**, **sobrancelha** e **combos**, que são serviços
  que já existem (E1);
- não há página **por zona** além das duas unidades: não recomendado, porque seriam
  doorway pages.

---

## F. Distribuição e backlinks legítimos

### Canais

| Canal | Frequência | Conteúdo |
|---|---|---|
| Perfil da Empresa (×2) | 1 publicação por semana por casa e 5 fotos por mês | Trabalhos, novidades, horários especiais |
| Instagram | 3 a 4 por semana e stories diários | Reels de transformações (com autorização), barbeiros, bastidores |
| Facebook | Espelhar o Instagram e criar eventos locais | Igual, com link para marcar |
| Pinterest | Opcional, baixo esforço | Painéis "Degradê", "Barba" com fotos do site. Tráfego marginal em PT. |
| Diretórios | Uma vez, e depois rever por trimestre | NAP idêntico |

### Backlinks legítimos (por ordem de facilidade)

1. **Diretórios .pt** que já ligam aos concorrentes: horario-loja.pt, ondecortar.pt,
   cylex.pt, localportugal.net, infobel.pt.
2. **Plataformas:** perfil Buk público, Fresha ou Treatwell (montra), Bing Places e
   Apple.
3. **Parceiros locais:** ginásios, lojas de roupa masculina, tatuadores e clubes
   desportivos de Leiria (troca de menções, parcerias de desconto **reais**).
4. **Patrocínios:** equipa de futebol amador, torneio de padel, evento académico do
   Politécnico de Leiria (página de patrocinadores com link).
5. **Imprensa regional:** Região de Leiria, Diário de Leiria, Jornal de Leiria. Ângulo:
   "barbearia de Leiria desde 2012 com cartão fidelidade digital".

### Calendário editorial de 30 dias

| Semana | Instagram e Facebook | Perfil da Empresa | Site e outros |
|---|---|---|---|
| 1 | Seg: Reel antes/depois de degradê (autorizado) · Qua: apresentação do Vitor Chagas · Sex: "Quanto custa um corte na Of Brothers?" (preços reais) · Sáb: story com o horário | Centro: foto da equipa · VdL: foto da fachada e "estamos na Rua Vale de Lobos 33A" | Carregar Banner e fotos (T1) |
| 2 | Seg: Reel de barba com toalha quente · Qua: apresentação do Paulo Taginato (VdL) · Sex: cartão de pontos, como funciona · Sáb: trabalho da semana | Centro: publicação "Degradê desde 15 €" · VdL: pedido de avaliação com link | Diretórios: horario-loja.pt e ondecortar.pt |
| 3 | Seg: Reel "degradê vs corte tradicional" (educativo) · Qua: apresentação do João Mário Dias · Sex: produto da casa (Nish Man) · Sáb: bastidores | Centro: 5 fotos novas · VdL: publicação de serviço com preço | Diretórios: Cylex e Infobel · contacto a 2 parceiros locais |
| 4 | Seg: transformação · Qua: apresentação do Tarcis Gonzaga · Sex: dica de manutenção da barba · Sáb: agradecimento a clientes | Centro e VdL: responder a todas as avaliações · horário das festas | Pedido de artigo a um jornal regional |

As promoções só entram se forem reais. Não se inventam campanhas.

---

## G. Conversão (CRO)

**O funil atual:**
1. Pesquisa ou mapa.
2. Home, onde se escolhe a unidade.
3. Página da unidade, com preços, equipa, avaliações e FAQ.
4. "Marcar" leva ao **Buk, externo**.

Há telefone, WhatsApp e direções em cada unidade, uma barra fixa "Agendar no Buk" no
telemóvel e preços visíveis, com a fonte indicada ("os mesmos do Buk").

| ID | Prioridade | Problema | Proposta |
|---|---|---|---|
| G1 | ALTO | Sem fotos reais (T1): a confiança depende de vídeo e logótipo | Banner e galeria com fotos |
| G2 | ALTO | A prova social da Vale de Lobos é fraca (3 avaliações) e aparece com o mesmo peso | Campanha L1. Até lá, mostrar na página da unidade 2 que é a mesma casa das 270 avaliações (**G3**, texto honesto, sem somar números). |
| G4 | MÉDIO | A escolha de unidade na home não é medida | Evento `unit_select` (A9) |
| G5 | MÉDIO | Não se sabe quantos cliques no Buk acabam em marcação | Pedir ao Buk relatórios por origem e usar UTM nos links do site (`utm_source=site`) |
| G6 | BAIXO | Home: o H1 não diz o que a página oferece (sobretítulo e "Escolhe a tua barbearia") | H1 "Barbearia em Leiria — duas casas, marcação online" (T7) |

---

## H. Analytics e tracking

**Verificado:**

- **GA4** ativo (`G-K3DJX6Z386`), ligado ao Search Console (propriedade Domínio).
- Eventos principais marcados pelo cliente: `booking_click`, `phone_click`,
  `whatsapp_click` e `directions_click`.
- **Eventos no código**, enviados para o GA4 e também para o Supabase:

| Evento | Onde dispara |
|---|---|
| `booking_click` | barra fixa, cabeçalho, botões, menu de serviços, produto |
| `phone_click`, `whatsapp_click` | links de contacto |
| `whatsapp_checkout` | carrinho |
| `loyalty_click` | cartão fidelidade |
| `directions_click` | botão Direções |
| `reviews_view_click`, `review_write_click` | avaliações |

- **Search Console:** propriedade Domínio verificada, sitemap submetido.
- **Bing Webmaster Tools:** verificado (ficheiro e meta tag), sitemap submetido,
  IndexNow com HTTP 202.

**Problemas:**

| ID | Prioridade | Problema | Proposta |
|---|---|---|---|
| A9 | MÉDIO | Sem evento de **seleção de unidade** na home | `unit_select` com `unit` e `source` (~20 linhas) |
| A10 | MÉDIO | O GA4 só mede quem aceita cookies, sem Consent Mode v2 | Implementar o Consent Mode v2 (modo básico ou avançado). Decisão legal do cliente, porque o avançado envia pings sem cookies. |
| A11 | BAIXO | Retenção de dados do GA4 | Confirmar que está em 14 meses |
| A12 | BAIXO | UTM `ig` num link do Buk (L8) | Corrigir no painel |

**Painel de acompanhamento (Looker Studio, gratuito):**

| Bloco | Métrica | Fonte | Meta 90 dias |
|---|---|---|---|
| Procura | Impressões e cliques "barbearia leiria", "barbeiro leiria" | Search Console | Top 3 orgânico |
| Mapa | Visualizações, pedidos de direções, chamadas por casa | Perfil da Empresa (Estatísticas) | +30% |
| Reputação | N.º de avaliações e média por casa | Perfil da Empresa | VdL acima de 30 |
| Site | Sessões por origem (google/organic, gbp-*, bing, ig) | GA4 | — |
| Conversão | `booking_click`, `phone_click`, `whatsapp_click`, `directions_click` por unidade | GA4 | +25% |
| Autoridade | Domínios de referência | Semrush ou Bing WMT | Acima de 30 |

---

## Plano de execução 30, 60 e 90 dias

**Dias 1 a 30: fundações**
- **Cliente:**
  - acesso de Gestor ao Perfil da Empresa (L2);
  - Banner e fotos das casas e dos barbeiros (T1);
  - Apple Business Connect (L4);
  - Bing Places (L4);
  - nome oficial da unidade 2 (S1);
  - campanha de avaliações da VdL com QR (L1);
  - PageSpeed e validadores (capítulo 0, C).
- **Código, com aprovação:** S1, S2, T5, T8, T11, A9, L7, D2.
- **Diretórios:** horario-loja.pt, ondecortar.pt, cylex.pt, infobel.pt.

**Dias 31 a 60: autoridade e conteúdo**
- Páginas de serviço novas: barboterapia, sobrancelha, combos (E1).
- Bios dos barbeiros (T4).
- 2 parcerias locais com link.
- Contacto com a imprensa regional.
- **Código, com aprovação:** T2 (peso do HTML), T3 (produtos duplicados), A10 (Consent
  Mode, se aprovado legalmente).

**Dias 61 a 90: medir e ajustar**
- Reanálise com Search Console, GA4, Estatísticas do Perfil e Bing.
- Comparar com as metas do painel.
- 1 patrocínio local.
- Rever o NAP em todos os diretórios.

**Expectativas honestas:** em SEO local os resultados aparecem em 2 a 6 meses. A
posição no mapa depende também da **distância** de quem pesquisa, que não se controla.
Não há garantias de 1.º lugar nem de recomendação por IA.

---

## Alterações já feitas e publicadas (dezembro de 2026)

| Commit | Alteração |
|---|---|
| `c500602` | Slugs por zona (`/leiria-centro`, `/vale-de-lobos`) com redirect 308; títulos com a zona; "cabeleireiro masculino" na home |
| `a468ccb` | Ajustes do Search Console: `/termos` e `/privacidade` em noindex; redirects do WordPress |
| `49d89a4` | `vercel.app` redireciona para o domínio oficial |
| `684dc8d` | Eventos GA4: direções e avaliações |
| `9977a33` | Miniaturas: `max-image-preview:large`, `primaryImageOfPage`, sitemap de imagens |
| `4e0f644` | Verificação do Bing |
| `8468493` | IndexNow (deploy e painel) |
| `9fd95df` | ALT em todas as imagens públicas |
| `0423dd0` | Upload de fotos no iPhone corrigido (erro "Body exceeded 1 MB limit") |

## Feito a 19/12 depois da auditoria (commit `611f44b`)

| ID | Alteração |
|---|---|
| D2 | `/servicos` abre com "Um corte masculino na Of Brothers custa desde 13 €, o degradê desde 15 € e a barba desde 7 €." (preços do catálogo) |
| T5 | `og:image` da marca nas páginas de serviço |
| T11 | Unidades ligam a `/servicos/degrade`, `/corte-tradicional` e `/barba` |
| L7 | Telefone sempre com +351 (unidade e rodapé) |
| T8 | `/programa` no sitemap |
| T3 | Produto igual nas duas casas: canonical para Leiria Centro e só essa no sitemap (12 → 6 URLs de produto) |
| A9 | Evento GA4 `unit_select` nos cartões da home |
| T7 | Títulos do rodapé deixam de ser H2 |
| T1 | **Vale de Lobos já tem Banner** (carregado pelo cliente). Falta o de Leiria Centro. |

Ficam por fazer: S2 (precisa das coordenadas), T2, E1, T4, T10, D1 e A10.

## Propostas de código à espera de aprovação

| ID | Prioridade | Resumo | Ficheiros |
|---|---|---|---|
| S1 | ALTO | Nome da unidade 2 igual ao do Perfil da Empresa (precisa do nome exato) | `src/lib/seo.ts`, FAQ, meta |
| S2 | MÉDIO | `geo` no BarberShop (precisa das coordenadas) | `src/lib/seo.ts` |
| T5 | MÉDIO | `og:image` nos serviços | `src/app/servicos/**` |
| T8 | BAIXO | `/programa` no sitemap | `src/app/sitemap.ts` |
| T11 | MÉDIO | Ligações das unidades para cada serviço | `unit-sections.tsx` |
| A9 | MÉDIO | Evento `unit_select` | `src/app/page.tsx`, `analytics.ts` |
| L7 | BAIXO | Telefone com +351 visível nas duas casas | `unit-sections.tsx` |
| D2 | MÉDIO | Resposta direta de preços no topo de `/servicos` | `src/app/servicos/page.tsx` |
| T3 | MÉDIO | Canonical dos produtos duplicados | `produtos/[slug]/page.tsx` |
| T2 | MÉDIO | Dicionário de traduções só com o necessário | `layout.tsx`, `locale-provider` |
| E1 | MÉDIO | Páginas barboterapia, sobrancelha e combos | `src/lib/catalog/paginas-servico.ts` |
| T7 | BAIXO | Hierarquia de títulos | `site-chrome.tsx`, `header.tsx`, `page.tsx` |
| D1 | BAIXO | Regras explícitas por bot de IA no robots (sem mudar permissões) | `src/app/robots.ts` |
