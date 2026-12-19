# Configurações de SEO no painel — o que temos e o que falta

Dezembro de 2026. Complementa `plano-seo-local.md` (o plano) e
`auditoria-seo-geo-aeo-2026-12.md` (a auditoria). Este documento responde a duas
perguntas: **já temos um plano concreto?** e **que configurações o painel deve ter
para o pôr em prática?**

## 1. Já temos um plano concreto? Sim

| Documento | O que tem | Estado |
|---|---|---|
| `plano-seo-local.md` | Fases 0 a 5 com tarefas, responsáveis, calendário e rotina mensal com metas | Em curso (Fase 0 publicada) |
| `auditoria-seo-geo-aeo-2026-12.md` | Problemas com ID (L1, T1, S2…), evidências, plano 30/60/90 dias | 9 alterações publicadas, 9 feitas a 19/12; por fazer: S2, T2, E1, T4, T10, D1, A10 |

O que falta não é plano, é **execução fora do código** (Perfil da Empresa,
avaliações, diretórios, links) e **algumas configurações no painel** que hoje
obrigam a mexer no código ou não existem. É disso que trata o resto.

## 2. O que já está automático (não precisa de configuração)

Está no código e não deve passar para o painel: mexer nisto por engano custa
posições.

- Títulos e descrições das unidades gerados com zona, rua, preços e horário reais
  (`buildUnitHomeTitle`, `buildUnitHomeDescription`), sempre abaixo dos 60 caracteres.
- `canonical`, `robots` (`max-image-preview:large`), sitemap com imagens (1 h de cache).
- Dados estruturados: `Organization`, `BarberShop` com catálogo de preços e horário,
  `Person` (barbeiros), `Product`, `Service`, `FAQPage`, `BreadcrumbList`, `WebPage`.
- Imagens de partilha geradas (`/api/og/<unidade>`, `opengraph-image`).
- Verificação do Google e do Bing, IndexNow ao gravar no painel, eventos GA4.

## 3. Configurações que o painel deve ter

### Feito agora

- **Configurações → cada unidade com seta** (divulgação progressiva): fechada mostra
  o título que o Google vê e o estado ("SEO automático" / "personalizado", avisos,
  "Por guardar"). Aberta: pré-visualização fiel, título e descrição com o texto
  automático como sugestão, contador com barra, "Repor automático" e o logótipo.
- A pré-visualização mostrava o nome da unidade quando o título estava vazio; agora
  mostra o **título automático real** — o que o plano pede para manter (Fase 0).
- **Correção:** gravar em Configurações ou Unidades apagava `seo.og_image`. Agora
  preserva-o.

### Prioridade 1 — serve diretamente as tarefas críticas do plano

| Configuração | Porquê (ID no plano/auditoria) | Onde |
|---|---|---|
| **Link de avaliação do Google por unidade** (Place ID) | L1: Vale de Lobos tem 3 avaliações contra 270. Com o link guardado, o painel gera o QR do balcão e a Operação pode mostrar "Peça a avaliação" logo depois de lançar o serviço. O Place ID também deixa `google-reviews.ts` deixar de procurar pela morada | Configurações → unidade |
| **Coordenadas (lat/lng) por unidade** | S2: `geo` no `BarberShop`, parado só por faltarem as coordenadas | Configurações → unidade |
| **Imagem de partilha por unidade** (`og_image`) | O campo já existe e o site já o usa; falta o upload. Com fotos reais da casa (T1) a partilha no WhatsApp/Instagram deixa de ser o cartão genérico | Configurações → unidade, com pré-visualização do cartão |
| **Horários especiais e feriados** | Fase 1: horários iguais ao Perfil da Empresa, incluindo Natal e Ano Novo → `specialOpeningHoursSpecification` | Unidades → horário |
| **Links com UTM prontos a copiar** | Fase 0: links do Perfil da Empresa, Instagram e Buk para a página da unidade com UTM, para o GA4 separar o tráfego do Maps | Configurações → unidade (só leitura) |

### Prioridade 2 — medir e manter

| Configuração | Porquê |
|---|---|
| **"Saúde SEO" por unidade** (lista automática, só leitura) | Mostra o que falta e já é verificável na base de dados: banner (T1), fotos na galeria, barbeiros com foto e biografia (T4), produtos com descrição, título SEO vazio, n.º de avaliações (com a chave da Places API). Transforma o plano numa lista que se vê a avançar |
| **Search Console no Dashboard** | A rotina mensal (secção 11 do plano) mede posições e cliques à mão. Com uma conta de serviço, o Dashboard mostra "barbearia leiria" e afins por mês. Precisa de credenciais da Google |
| **Um só sítio para o SEO da unidade** | Os campos estão duplicados em Unidades (com limites 50–70 em vez de 60 e pré-visualização errada). Deixar o SEO só em Configurações e, em Unidades, um link para lá |
| **Favicon** | O cartão atual carrega a imagem e pede para colar o URL no código. Os ficheiros já estão em `public/`; recomendo tirar o cartão em vez de o completar |

### Não recomendo pôr no painel

- **Palavras-chave (`meta keywords`)**: o Google ignora-as; a lista já vem do Search Console.
- **Robots, sitemap, canonical, noindex**: um clique errado tira páginas do Google.
- **Códigos de verificação**: mudam quase nunca e já estão no código.
- **Gestor de redirecionamentos**: os que existem (slugs antigos, WordPress) estão no
  código; só vale a pena se o site mudar de estrutura outra vez.

## 4. A verificar depois do deploy

- Abrir Configurações em produção e ver o contador da **descrição automática** de
  cada unidade. Com horários longos pode passar dos 160 caracteres; se passar,
  encurta-se `buildUnitHomeDescription` (por exemplo, só o horário de hoje), e não
  com texto personalizado.
- Confirmar que as duas unidades mostram **"SEO automático"**. Se alguma estiver
  "personalizado", tocar em "Repor automático" e guardar (plano, Fase 0).

## 5. Ordem sugerida

1. Verificações da secção 4 (5 minutos, gerência).
2. Link de avaliação + QR + sugestão na Operação (código, 1 dia) — é o que mais pesa (L1).
3. Coordenadas e imagem de partilha (código, meio dia).
4. Horários especiais (código, meio dia) antes do Natal.
5. Saúde SEO e Search Console no Dashboard (código, 2 a 3 dias).
