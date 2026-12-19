import type { EventType } from "@/types/database.types";

/**
 * Tradução dos eventos analíticos para linguagem de painel.
 *
 * Os eventos chegam como `page_view` + `meta.path` — informação verdadeira mas
 * ilegível: a tabela de actividade mostrava "Visita" e oito caracteres de um
 * UUID, que não diz a ninguém que página foi vista nem que produto foi olhado.
 * Estas funções fazem a ponte entre o que a base guarda e o que o dono da
 * barbearia precisa de ler ao balcão.
 */

/** "oleo-de-barba" → "Oleo de barba" */
function humanize(slug: string): string {
  const s = slug.replace(/[-_]+/g, " ").trim();
  return s ? s[0].toUpperCase() + s.slice(1) : slug;
}

/**
 * Nome legível da página a partir do caminho.
 *
 * `unitSlugs` serve para distinguir `/of-brothers/produtos` (unidade +
 * secção) de `/programa` (página global): sem isso o primeiro segmento era
 * sempre tratado como unidade e páginas globais apareciam com o nome errado.
 */
export function pageLabelFromPath(
  path: string,
  unitSlugs?: Set<string>,
): string {
  const clean = path.split("?")[0].split("#")[0];
  const segs = clean.split("/").filter(Boolean);
  if (segs.length === 0) return "Página inicial";

  const inUnit = unitSlugs ? unitSlugs.has(segs[0]) : true;
  const rest = inUnit ? segs.slice(1) : segs;
  if (rest.length === 0) return "Página da unidade";

  const [head, tail] = rest;
  switch (head) {
    case "produtos":
      return tail ? `Produto · ${humanize(tail)}` : "Catálogo de produtos";
    case "barbeiros":
      return tail ? `Barbeiro · ${humanize(tail)}` : "Equipa";
    case "contato":
    case "contacto":
      return "Contactos";
    case "carrinho":
      return "Carrinho";
    case "agendar":
      return "Agendamento";
    case "programa":
      return "Programa de pontos";
    case "cliente":
      return "Cartão do cliente";
    case "minha-conta":
      return "Minha conta";
    default:
      return humanize(rest.join(" / "));
  }
}

/**
 * Nome curto da unidade.
 *
 * As duas barbearias chamam-se "Barbearia Of Brothers" e "Barbearia Of
 * Brothers 2": num crachá ou numa linha de lista, o que distingue uma da
 * outra é o fim do nome, e era exactamente o que o `truncate` cortava —
 * ficavam ambas "Barbearia…". Nomes sem este prefixo passam intactos.
 */
export function shortUnitName(name: string): string {
  return name.replace(/^barbearia\s+/i, "");
}

export type EventTone = "brand" | "green" | "blue" | "violet" | "mute";

/**
 * Como cada tipo de evento se apresenta: rótulo curto e cor.
 *
 * Curto a sério — o crachá vive ao lado do nome do produto, e "ADICIONOU AO
 * CARRINHO" deixava "Kit de …" para o nome no telemóvel.
 */
export const EVENT_META: Record<string, { label: string; tone: EventTone }> = {
  page_view: { label: "Visita", tone: "mute" },
  product_view: { label: "Produto", tone: "blue" },
  barber_view: { label: "Barbeiro", tone: "violet" },
  add_to_cart: { label: "Carrinho", tone: "brand" },
  whatsapp_checkout: { label: "WhatsApp", tone: "green" },
  booking_click: { label: "Marcar", tone: "green" },
  loyalty_click: { label: "Pontos", tone: "brand" },
  phone_click: { label: "Telefone", tone: "green" },
  whatsapp_click: { label: "WhatsApp", tone: "green" },
};

export function eventMeta(type: EventType | string) {
  return EVENT_META[type] ?? { label: type, tone: "mute" as EventTone };
}

/** Classes do crachá por tom. Literais, para o Tailwind as encontrar. */
export const TONE_CHIP: Record<EventTone, string> = {
  brand: "bg-brand/12 text-brand",
  green: "bg-emerald-500/12 text-emerald-600",
  blue: "bg-blue-500/12 text-blue-600",
  violet: "bg-violet-500/12 text-violet-600",
  mute: "bg-muted text-muted-foreground",
};

/**
 * Onde estava o botão de marcar em que a pessoa tocou.
 *
 * O site regista `meta.source` em cada clique; sem esta tradução o painel
 * mostrava "sticky-bar" e "unit-where", que só quem escreveu o código lê.
 */
const BOOKING_SOURCE: Record<string, string> = {
  header: "Cabeçalho",
  "local-nav": "Menu da unidade",
  "home-header": "Topo da página inicial",
  "home-card": "Cartão na página inicial",
  hero: "Topo da página da unidade",
  "sticky-bar": "Barra fixa no fundo",
  footer: "Rodapé",
  "barber-card": "Cartão do barbeiro",
  "barber-page": "Página do barbeiro",
  "service-row": "Lista de serviços",
  "service-page": "Página do serviço",
  "unit-where": "Secção «Onde estamos»",
  page: "Página",
  product: "Comprar produto",
};

/** Rótulo da origem de um clique em marcar. `meta` vem do site público. */
export function bookingSource(meta: unknown): string {
  if (!meta || typeof meta !== "object") return "Origem desconhecida";
  const m = meta as { source?: unknown; mode?: unknown };
  if (typeof m.source === "string") {
    return BOOKING_SOURCE[m.source] ?? humanize(m.source.slice(0, 40));
  }
  if (m.mode === "single" || m.mode === "cart") return BOOKING_SOURCE.product;
  return "Origem desconhecida";
}

/** Serviço escolhido antes de marcar (lista de serviços), quando o há. */
export function bookingService(meta: unknown): string | null {
  if (!meta || typeof meta !== "object") return null;
  const v = (meta as { service?: unknown }).service;
  return typeof v === "string" && v ? v.slice(0, 60) : null;
}
