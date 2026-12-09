/**
 * Páginas de serviço (/servicos/<slug>) e os mosaicos de serviços da homepage.
 *
 * Só texto: os preços vêm sempre de `servicos.ts`, nunca daqui. O texto
 * descreve o serviço em termos gerais e não promete nada que a gerência não
 * tenha confirmado (durações, produtos usados, certificações).
 *
 * Páginas só em português: é a língua que o Google indexa (Googlebot não envia
 * cookie de idioma) e a de quem procura "degradê leiria".
 */
import {
  getUnitCatalog,
  type ServiceFamily,
  type ServiceItem,
  type UnitCatalog,
} from "./servicos";

export type ServicePageSlug = "degrade" | "corte-tradicional" | "barba";

export type ServicePage = {
  slug: ServicePageSlug;
  family: ServiceFamily;
  /** Nome curto, para breadcrumbs, mosaicos e o JSON-LD. */
  name: string;
  h1: string;
  /**
   * Sem a marca: o template do root layout acrescenta " · Barbearia Of Brothers"
   * (24 caracteres), por isso isto deve ficar nos 36 para o total caber nos 60.
   */
  metaTitle: (fromPrice: string) => string;
  metaDescription: (fromPrice: string) => string;
  lead: string;
  /** Pergunta de preço da FAQ; a resposta é gerada a partir do catálogo. */
  priceQ: string;
  /** Pergunta sobre combos; idem. */
  combosQ: string;
  /** Blocos de texto, cada um com o seu H2. `id` serve de âncora. */
  sections: { id?: string; title: string; body: string[] }[];
  /** Perguntas sem preço; as de preço são geradas a partir do catálogo. */
  faq: { q: string; a: string }[];
};

export const SERVICE_PAGES: ServicePage[] = [
  {
    slug: "degrade",
    family: "degrade",
    name: "Degradê",
    h1: "Degradê em Leiria",
    metaTitle: (p) => `Degradê em Leiria · desde ${p}`,
    metaDescription: (p) =>
      `Corte degradê (fade) desde ${p} nas duas barbearias Of Brothers em Leiria. Preços de cada unidade, combos com barba e marcação online.`,
    priceQ: "Quanto custa um degradê na Barbearia Of Brothers?",
    combosQ: "Posso juntar barba ou sobrancelha ao degradê?",
    lead: "O corte degradê, também chamado fade, nas duas unidades da Barbearia Of Brothers em Leiria. Sozinho ou com barba e sobrancelha, com marcação online.",
    sections: [
      {
        title: "O que é um degradê",
        body: [
          "No degradê o cabelo vai ficando mais curto à medida que desce para a nuca e para as laterais, sem uma linha de corte à vista. A altura onde a transição começa (baixa, média ou alta) e o comprimento que fica em cima é que definem o resultado.",
          "Se não tiveres a certeza do que queres, traz uma fotografia. É a forma mais rápida de o barbeiro perceber a altura e o acabamento que procuras.",
        ],
      },
      {
        title: "Degradê ou corte tradicional?",
        body: [
          "O corte tradicional mantém um comprimento mais uniforme e uma transição suave. O degradê deixa as laterais muito curtas e marca o contraste com o cabelo de cima.",
          "Como as laterais ficam rentes, o degradê perde definição mais depressa e pede retoques mais frequentes do que um corte tradicional.",
        ],
      },
    ],
    faq: [
      {
        q: "Qual é a diferença entre degradê e fade?",
        a: "Nenhuma: são dois nomes para o mesmo corte. Em Portugal diz-se mais degradê; fade é o termo em inglês.",
      },
      {
        q: "Como marco um degradê?",
        a: "Escolhe a unidade nesta página e carrega em «Marcar agora». A marcação é feita no Buk, onde escolhes o serviço, o barbeiro e a hora.",
      },
    ],
  },
  {
    slug: "corte-tradicional",
    family: "corte-tradicional",
    name: "Corte tradicional",
    h1: "Corte tradicional em Leiria",
    metaTitle: (p) => `Corte masculino em Leiria · desde ${p}`,
    metaDescription: (p) =>
      `Corte tradicional masculino desde ${p} nas duas barbearias Of Brothers em Leiria. Preços de cada unidade, combos com barba e marcação online.`,
    priceQ: "Quanto custa um corte de cabelo masculino na Barbearia Of Brothers?",
    combosQ: "Há combos de corte tradicional com barba?",
    lead: "O corte de cabelo masculino clássico, nas duas unidades da Barbearia Of Brothers em Leiria. Sozinho ou com barba, com marcação online.",
    sections: [
      {
        title: "O que é o corte tradicional",
        body: [
          "É o corte masculino clássico: comprimento mais uniforme, transição suave entre as laterais e o cabelo de cima, sem a nuca rente do degradê. Funciona tanto curto como com mais comprimento.",
          "Na Unidade 1 podes escolher entre o tradicional curto e o tradicional na tesoura. Na Unidade 2 há o corte tradicional. Os preços de cada um estão na tabela acima.",
        ],
      },
      {
        title: "Corte tradicional ou degradê?",
        body: [
          "Se preferes um corte que cresce de forma mais uniforme e aguenta mais tempo entre visitas, o tradicional é a escolha natural. Se queres laterais rentes e mais contraste, vê o degradê.",
        ],
      },
    ],
    faq: [
      {
        q: "Como marco um corte tradicional?",
        a: "Escolhe a unidade nesta página e carrega em «Marcar agora». A marcação é feita no Buk, onde escolhes o serviço, o barbeiro e a hora.",
      },
    ],
  },
  {
    slug: "barba",
    family: "barba",
    name: "Barba",
    h1: "Barba e barboterapia em Leiria",
    metaTitle: () => "Barba e barboterapia em Leiria",
    metaDescription: (p) =>
      `Barba desde ${p} e barboterapia nas barbearias Of Brothers em Leiria. Barba à máquina, tradicional e design. Preços de cada unidade e marcação online.`,
    priceQ: "Quanto custa fazer a barba na Barbearia Of Brothers?",
    combosQ: "Posso fazer a barba e o corte na mesma marcação?",
    lead: "Barba à máquina, tradicional, design e barboterapia na Barbearia Of Brothers, em Leiria. Sozinha ou junto com o corte, com marcação online.",
    sections: [
      {
        title: "Que barba escolher",
        body: [
          "A barba à máquina acerta o comprimento por igual. A barba tradicional e a barba design trabalham também os contornos, com mais detalhe na barba design.",
          "Na Unidade 1 há as quatro opções. Na Unidade 2 há a barba tradicional, sozinha ou com corte.",
        ],
      },
      {
        id: "barboterapia",
        title: "Barboterapia",
        body: [
          "A barboterapia é o tratamento completo da barba, com mais tempo na cadeira do que um simples acerto. Existe na Unidade 1, sozinha ou junto com o degradê.",
        ],
      },
    ],
    faq: [
      {
        q: "Como marco a barba?",
        a: "Escolhe a unidade nesta página e carrega em «Marcar agora». A marcação é feita no Buk, onde escolhes o serviço, o barbeiro e a hora.",
      },
    ],
  },
];

export function getServicePage(slug: string): ServicePage | null {
  return SERVICE_PAGES.find((p) => p.slug === slug) ?? null;
}

/** Ordem fixa das unidades nas páginas de serviço. */
export const UNIT_SLUGS = ["barbearia-of-brothers", "barbearia-of-brothers-2"] as const;

function catalogs(): UnitCatalog[] {
  return UNIT_SLUGS.map((s) => getUnitCatalog(s)).filter((c): c is UnitCatalog => Boolean(c));
}

/** Itens de uma família fora dos combos, i.e. o serviço em si. */
export function soloItems(catalog: UnitCatalog, family: ServiceFamily): ServiceItem[] {
  return catalog.groups
    .filter((g) => g.id !== "combos")
    .flatMap((g) => g.items)
    .filter((i) => i.families.includes(family))
    .sort((a, b) => a.price - b.price);
}

/** Combos que incluem a família, do mais barato ao mais caro. */
export function comboItems(catalog: UnitCatalog, family: ServiceFamily): ServiceItem[] {
  return (catalog.groups.find((g) => g.id === "combos")?.items ?? [])
    .filter((i) => i.families.includes(family))
    .sort((a, b) => a.price - b.price);
}

/** Preço mais baixo do serviço entre as duas unidades ("desde"). */
export function fromPrice(family: ServiceFamily | "combos"): number | null {
  const prices = catalogs().flatMap((c) =>
    family === "combos"
      ? (c.groups.find((g) => g.id === "combos")?.items ?? []).map((i) => i.price)
      : soloItems(c, family).map((i) => i.price),
  );
  return prices.length ? Math.min(...prices) : null;
}

/**
 * Mosaicos de serviços da homepage, alinhados por posição com
 * `t.homeLanding.services` (Degradê, Corte tradicional, Barba, Barboterapia,
 * Sobrancelha, Combos). Os que não têm página própria levam à página geral.
 */
export const SERVICE_TILES: { family: ServiceFamily | "combos"; href: string }[] = [
  { family: "degrade", href: "/servicos/degrade" },
  { family: "corte-tradicional", href: "/servicos/corte-tradicional" },
  { family: "barba", href: "/servicos/barba" },
  { family: "barboterapia", href: "/servicos/barba#barboterapia" },
  { family: "sobrancelha", href: "/servicos" },
  { family: "combos", href: "/servicos" },
];
