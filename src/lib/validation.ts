import "server-only";
import { z } from "zod";

// Mensagens de erro em português: o painel mostra-as tal como saem.
z.config(z.locales.pt());

/**
 * Validação das escritas que entram pelo servidor.
 *
 * As Server Actions são endpoints HTTP públicos: o tipo TypeScript do
 * argumento não existe em runtime, e quem chama pode mandar o que quiser.
 * Antes, `saveUnit(input)` passava `input` inteiro ao `update()` com o service
 * role — qualquer coluna enviada era gravada (mass assignment), incluindo
 * colunas que o formulário nunca mostra, como `units.loyalty_active` ou
 * `barbers.auth_user_id`.
 *
 * Os esquemas aqui fazem três coisas: deixam passar só as colunas que o
 * formulário edita (as restantes são descartadas), confirmam tipos e
 * tamanhos, e recusam endereços `javascript:`/`data:` em campos que acabam num
 * `href` do site público.
 */

/** Ids gerados pelo Postgres (`gen_random_uuid()`). */
export const id = z.guid({ error: "Identificador inválido." });

const text = (max: number) => z.string().trim().max(max);
const optText = (max: number) => text(max).nullish();

/**
 * Slug que vai para o URL. Não se exige um formato estrito (há slugs gravados
 * antes desta validação e reenviados pelo painel tal como estão); só se
 * recusa o que partiria o caminho.
 */
const slug = z
  .string()
  .trim()
  .min(1, "O slug é obrigatório.")
  .max(120)
  .regex(/^[^\s/?#\\]+$/, "O slug não pode ter espaços nem / ? #.");

/**
 * Endereço que acaba num `href`/`src`. Não se obriga a `https://` (alguns
 * valores gravados podem não ter esquema), mas recusam-se os esquemas que
 * executam código ao clicar.
 */
const url = z
  .string()
  .trim()
  .max(2048)
  .refine((v) => !/^\s*(javascript|data|vbscript):/i.test(v), "Endereço não permitido.");
const optUrl = url.nullish();

/** Colunas `jsonb`: mantêm-se chaves desconhecidas, mas com tamanho limitado. */
const smallJson = <T extends z.ZodType>(schema: T, max = 4096) =>
  schema.refine((v) => JSON.stringify(v ?? null).length <= max, "Dados demasiado grandes.");

const slot = z.looseObject({ open: text(10), close: text(10) }).nullable();
const hours = smallJson(
  z.looseObject({
    mon: slot.optional(),
    tue: slot.optional(),
    wed: slot.optional(),
    thu: slot.optional(),
    fri: slot.optional(),
    sat: slot.optional(),
    sun: slot.optional(),
  }),
);
const socials = smallJson(
  z.looseObject({
    instagram: url.optional(),
    facebook: url.optional(),
    tiktok: url.optional(),
    // Vai parar a um QR que os clientes leem: só https.
    google_review: url.refine((v) => /^https:\/\//i.test(v), "O link tem de começar por https://").optional(),
  }),
);
const seo = smallJson(
  z.looseObject({
    title: text(200).optional(),
    description: text(500).optional(),
    og_image: url.optional(),
  }),
);

const int = (min: number, max: number) => z.number().int().min(min).max(max);

export const unitInput = z.object({
  id: id.optional(),
  slug,
  name: text(120).min(1, "O nome é obrigatório."),
  address: optText(300),
  maps_url: optUrl,
  whatsapp: optText(40),
  phone: optText(40),
  buk_url: optUrl,
  logo_url: optUrl,
  banner_url: optUrl,
  hero_video_url: optUrl,
  hero_media: z.enum(["video", "image"]).nullish(),
  gallery: z.array(url).max(40).optional(),
  hours: hours.nullish(),
  socials: socials.nullish(),
  seo: seo.nullish(),
  active: z.boolean().optional(),
});

export const barberInput = z.object({
  id: id.optional(),
  unit_id: id,
  slug,
  name: text(120).min(1, "O nome é obrigatório."),
  speciality: optText(200),
  description: optText(4000),
  photo_url: optUrl,
  buk_url: optUrl,
  socials: socials.nullish(),
  display_order: int(-10_000, 10_000).optional(),
  active: z.boolean().optional(),
});

export const productInput = z.object({
  id: id.optional(),
  unit_id: id,
  category_id: id.nullish(),
  slug,
  name: text(200).min(1, "O nome é obrigatório."),
  description: optText(8000),
  price_cents: int(0, 100_000_000),
  compare_at_price_cents: int(0, 100_000_000).nullish(),
  stock: int(-1_000_000, 1_000_000).optional(),
  out_of_stock: z.boolean().optional(),
  featured: z.boolean().optional(),
  image_url: optUrl,
  seo_title: optText(200),
  seo_description: optText(500),
  active: z.boolean().optional(),
});

export const categoryInput = z.object({
  id: id.optional(),
  unit_id: id,
  name: text(120).min(1, "O nome é obrigatório."),
  slug,
  display_order: int(-10_000, 10_000).optional(),
});

export const bucket = z.enum(["units", "barbers", "products"]);

/**
 * Valida e devolve só os campos conhecidos. O erro sai em português e com o
 * nome do campo, porque o painel mostra `error.message` num toast.
 */
export function parseInput<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  if (!issue) throw new Error("Dados inválidos.");
  const field = issue.path.join(".");
  throw new Error(field ? `Dados inválidos em «${field}»: ${issue.message}` : issue.message);
}
