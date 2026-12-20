# Prompt — componentes animados do Of Brothers Club 👑

> Copia tudo a partir de "Contexto" e cola no assistente / designer que vai
> desenhar os componentes. Está escrito para produzir código pronto a entrar
> no projeto, sem bibliotecas novas.

---

## Contexto

Estás a desenhar os símbolos animados do **Of Brothers Club**, o programa de
fidelidade da Barbearia Of Brothers (Portugal). O cliente ganha pontos só
depois de uma visita concluída (o barbeiro lê o QR do cartão na cadeira),
sobe de **nível** (Bronze → Prata → Ouro) com visitas ao longo do ano, ganha
**distintivos** e, se quiser participar no ranking mensal da sua barbearia,
pode ganhar a **coroa do mês**.

O tom é de **clube de bairro, não de casino**: reconhecimento, orgulho e
pertença. Nada de moedas a cair, slot machines, contadores a piscar ou
"só faltam 2!" em vermelho. A animação celebra, não pressiona.

## Stack (obrigatório)

- React 19 + Next.js 16 (App Router), TypeScript, Tailwind CSS v4.
- Ícones: `lucide-react` (traço 1.75–2px). Os símbolos novos são **SVG inline
  desenhados à mão** no mesmo traço — sem PNG, sem Lottie, sem GIF, sem
  bibliotecas novas.
- Animação previsível (entrar, brilhar, desenhar, pulsar uma vez) em **CSS
  `@keyframes`** declarados em `globals.css`, dentro do `@theme`, para gerar
  utilitários (`animate-crown-rise`, etc.). Corre fora da main thread.
- `framer-motion` (já instalado) **só** para o que é interrompível ou físico:
  arrastar a folha do distintivo, contar números. Molas sem ressalto por
  omissão (`bounce: 0`); um pouco de ressalto (`bounce: 0.2`) apenas na
  celebração que vem de uma ação do utilizador.
- Animar só `transform` e `opacity` (e `stroke-dashoffset` para "desenhar"
  traços). Nunca `width`, `height`, `top`, `box-shadow` em loop.
- Componentes de servidor por omissão; `"use client"` só onde houver estado.

## Identidade visual

| Token | Valor | Uso |
| --- | --- | --- |
| `--brand` | `#FF9000` | laranja Of Brothers, coroa, destaque |
| `--brand-strong` | `#D67200` | sombra/traço da coroa |
| `--brand-ink` | `#9A5003` | texto sobre fundos claros de laranja |
| `--ink` | `#131210` | preto quente, texto e fundos escuros |
| `--bg-surface` | `#F1E8DF` | creme das listas e cartões |
| fundo | `#FFFFFF` / creme `#F8F6F3` | páginas |
| Bronze | `#B87333` → `#8C5523` | gradiente do metal |
| Prata | `#C9CED6` → `#8E96A3` | gradiente do metal |
| Ouro | `#F7C948` → `#C99A1E` | gradiente do metal (≠ laranja da marca) |

- Tipografia: **Space Grotesk** (títulos, números, nomes de nível) e **Inter**
  (texto). Números com `tabular-nums`. Títulos grandes com
  `letter-spacing: -0.02em`.
- Raio: `--radius: 0.5rem` no tema app; cartões `rounded-2xl`, cartão do
  cliente `rounded-[22px]`, pílulas `rounded-full`.
- Metais com **gradiente subtil + um brilho diagonal**, nunca efeito 3D
  pesado nem cromado. Devem ler-se a 20px e ficar bonitos a 96px.
- Contraste AA em todos os textos; o nível nunca é comunicado só por cor
  (há sempre o nome "Prata" ou um número de divisas).

## Componentes a entregar

Cada um num ficheiro em `src/components/club/`, com props tipadas, sem
dados mockados dentro do componente.

1. **`<Crown size active animate />`** — a coroa do mês.
   - SVG de 3 pontas com uma pedra laranja ao centro; traço `--brand-strong`,
     preenchimento em gradiente de ouro.
   - `animate="rise"`: sobe 8px e aparece (opacity 0→1, `translateY(8px)→0`,
     `scale(.9)→1`), 420ms, `cubic-bezier(.23,1,.32,1)`; depois **um único**
     brilho diagonal atravessa a coroa (600ms, 200ms de atraso). Não repete.
   - `animate="idle"`: sem movimento contínuo. Opcional: um brilho a cada
     8s **só** enquanto o cartão está visível (IntersectionObserver) — e
     nunca com `prefers-reduced-motion`.
   - Variante "pousada" sobre o avatar: `<CrownedAvatar src name crowned />`,
     coroa inclinada −12° no canto superior, 40% do diâmetro do avatar.

2. **`<LevelBadge level="bronze|prata|ouro" size="sm|md|lg" />`** — o selo
   do nível.
   - Escudo/medalha com 1, 2 ou 3 divisas (chevrons) — a forma muda com o
     nível, não só a cor.
   - `sm` (20px) para listas e ranking; `md` (40px) no cartão; `lg` (96px)
     na folha de detalhe e na celebração.
   - Pílula irmã `<LevelPill level />`: selo `sm` + nome, para pôr no
     cartão ao lado do nome do cliente.

3. **`<LevelProgress current next visits target />`** — o progresso para o
   próximo nível.
   - Barra fina (6px, `rounded-full`) ou anel (para `lg`) que cresce de 0 até
     ao valor com `transform: scaleX()` em 700ms, só na primeira vez que
     aparece no ecrã.
   - Texto calmo: "Mais 2 visitas para Prata". No topo: "Nível máximo · Ouro".
     Nunca contagem decrescente de tempo nem vermelho.

4. **`<BadgeTile badge earned isNew />`** — um distintivo.
   - Grelha 3 colunas no telemóvel, 4 a partir de `sm`. Tile quadrado
     `rounded-2xl`, ícone SVG 32px + nome curto (2 linhas máx.).
   - Por ganhar: silhueta a 35% de opacidade + cadeado pequeno, sem
     descrição do "como" escondida — mostra a regra ("10 visitas").
   - `isNew`: um ponto laranja e um único `pop-in` (scale .85→1, 260ms).
   - Ícones a desenhar (mesmo estilo, traço 2px): Primeira visita (tesoura),
     10 visitas (pente), 25 visitas (navalha), 50 visitas (cadeira de
     barbeiro), Um ano connosco (calendário com estrela), Explorador (duas
     unidades visitadas — dois pins), Primeira troca (presente), Seguidor
     (Instagram — moldura de câmara), Coroa do mês (coroa).

5. **`<Celebration kind="level|badge|crown" />`** — o momento de conquista.
   - Folha (bottom sheet) que sobe com `cubic-bezier(.32,.72,0,1)` 380ms,
     símbolo `lg` ao centro, título curto ("Chegaste a Prata"), uma linha de
     texto e um botão "Continuar".
   - Efeito: 8–12 **faíscas** pequenas (losangos 4–6px em laranja/ouro) que
     saem do símbolo em raio e desaparecem em 700ms. **Uma vez.** Sem
     confettis pelo ecrã inteiro, sem som, vibração curta opcional
     (`navigator.vibrate(12)`) no mesmo frame em que o símbolo assenta.
   - Mostra-se uma só vez por conquista (chave guardada em `localStorage`).
   - Fecha com arrastar para baixo (framer-motion, velocidade herdada) ou
     tocar fora; pode ser interrompida a qualquer momento.

6. **`<RankRow position name avatar level crowned isMe />`** e
   **`<Podium top3 />`** — o ranking do mês.
   - Lista no estilo das listas agrupadas do painel: posição (Space Grotesk,
     tabular), avatar 36px, nome "Rui M.", `LevelBadge sm` à direita.
   - **Não mostrar o número de visitas de outros clientes.** O próprio
     cliente vê a sua linha destacada (`bg-brand/5`) e só ele vê a sua
     contagem.
   - Pódio opcional para o top 3: três colunas baixas (1.º mais alto ao
     centro), avatares a entrar em cascata 60ms, coroa a pousar no 1.º com
     `rise`. Alturas modestas — cabe em 390px de largura sem scroll lateral.

## Regras de movimento

- Interação diária (abrir o cartão, ver o nível): ≤ 300ms, sem ressalto.
- Conquista (nível, distintivo, coroa): até ~900ms no total, uma vez.
- Nada em loop infinito visível no ecrã, exceto um brilho ocasional (≥ 8s)
  que pára fora do ecrã.
- `@media (prefers-reduced-motion: reduce)`: sem deslocações, escalas,
  faíscas nem brilhos — só cross-fade de 150ms. O símbolo aparece já no
  estado final.
- Respeita o toque: estados `:active` com `scale(.97)` em 100ms em tudo o que
  é tocável. Alvos de toque ≥ 44px.

## Acessibilidade

- SVG decorativos com `aria-hidden`; símbolos com significado com
  `role="img"` e `aria-label` ("Nível Prata", "Coroa de março").
- A celebração é um `Dialog` com título e foco no botão; `Esc` fecha.
- Nada depende só de cor; texto alternativo em português de Portugal
  ("telemóvel", "tu").

## Entregáveis

1. Os ficheiros `.tsx` acima, com props documentadas em comentário curto.
2. O bloco de `@keyframes` + `--animate-*` para colar no `@theme` do
   `globals.css` (nomes: `crown-rise`, `shine-once`, `spark`, `level-fill`,
   `badge-pop`).
3. Uma página de demonstração `src/app/zz-preview/club/page.tsx` com todos os
   estados (bronze/prata/ouro, ganho/por ganhar, com/sem coroa, movimento
   reduzido), para validar a 390px de largura.
4. Peso total dos SVG inline < 12 KB; zero dependências novas.
