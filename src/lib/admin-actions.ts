"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { submitToIndexNow, unitItemPaths } from "@/lib/indexnow";
import { expirePublic, PUBLIC_TAGS, type PublicTag } from "@/lib/public-cache";
import { requireRole } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import {
  barberInput,
  bucket as bucketSchema,
  categoryInput,
  id as idSchema,
  parseInput,
  productInput,
  unitInput,
} from "@/lib/validation";

/**
 * Guardas por role.
 *
 * Antes isto era um `assertAdmin()` que só confirmava que existia um perfil,
 * sem olhar ao role. Como Server Actions são endpoints HTTP públicos e estas
 * acções usam o service role (que ignora a RLS), qualquer utilizador
 * autenticado — incluindo um barbeiro, que tem login para a operação — podia
 * apagar uma unidade.
 *
 * O `try/catch` que existia à volta também era um problema: o `redirect()` do
 * Next funciona lançando um NEXT_REDIRECT, e o catch cancelava o envio para
 * /login ao convertê-lo num erro genérico.
 */

/** Estrutura do negócio: unidades e barbeiros. Alinha com a RLS `admin_all_units`. */
const ownerOnly = () => requireRole(["super_admin"]);

/** Catálogo: produtos, categorias e uploads. Um manager trata da sua loja. */
const catalogStaff = () => requireRole(["super_admin", "manager"]);

function bustUnitTags(slug?: string | null) {
  // Todas as etiquetas: apagar uma unidade leva consigo os barbeiros, os
  // produtos e o programa dela.
  expirePublic();
  revalidatePath("/");
  if (slug) revalidatePath(`/${slug}`);
  revalidatePath("/admin", "layout");
}

/**
 * Avisa o IndexNow (Bing) depois de a resposta seguir: o painel não espera.
 * `paths` pode ser uma promessa porque os caminhos de produto e barbeiro
 * precisam do slug da unidade.
 */
function announce(paths: string[] | Promise<string[]>) {
  after(async () => submitToIndexNow(await paths));
}

function bustCatalog(tag: PublicTag) {
  expirePublic(tag);
  revalidatePath("/");
  revalidatePath("/admin", "layout");
}

/**
 * Os tipos dos argumentos vêm dos esquemas em `@/lib/validation`: o que o
 * TypeScript aceita no formulário é o mesmo que o servidor valida em runtime.
 */
type UnitInput = z.input<typeof unitInput>;
type BarberInput = z.input<typeof barberInput>;
type ProductInput = z.input<typeof productInput>;
type CategoryInput = z.input<typeof categoryInput>;

export async function saveUnit(input: UnitInput) {
  await ownerOnly();
  const row = parseInput(unitInput, input);
  const sb = createAdminClient();
  const write = (r: typeof row) => {
    const { id, ...fields } = r;
    return id ? sb.from("units").update(fields).eq("id", id) : sb.from("units").insert(fields);
  };

  let { error } = await write(row);
  let migrationMissing = false;
  // `hero_media` e `gallery` só existem depois da migração 0016. Sem ela o
  // PostgREST recusa a linha inteira; em vez de perder o resto do formulário,
  // guarda-se tudo menos essas duas e avisa-se.
  if (error && /hero_media|gallery/.test(error.message)) {
    const rest = { ...row };
    delete rest.hero_media;
    delete rest.gallery;
    ({ error } = await write(rest));
    migrationMissing = true;
  }
  if (error) throw new Error(error.message);

  bustUnitTags(row.slug);
  announce(["/", `/${row.slug}`]);
  return { ok: true, migrationMissing };
}

export async function deleteUnit(id: string, slug: string) {
  await ownerOnly();
  const unitId = parseInput(idSchema, id);
  const sb = createAdminClient();
  const { error } = await sb.from("units").delete().eq("id", unitId);
  if (error) throw new Error(error.message);
  bustUnitTags(typeof slug === "string" ? slug : null);
  return { ok: true };
}

export async function saveBarber(input: BarberInput) {
  await ownerOnly();
  const { id, ...fields } = parseInput(barberInput, input);
  const sb = createAdminClient();
  const { error } = id
    ? await sb.from("barbers").update(fields).eq("id", id)
    : await sb.from("barbers").insert(fields);
  if (error) throw new Error(error.message);
  bustCatalog(PUBLIC_TAGS.barbers);
  announce(unitItemPaths(fields.unit_id, "barbeiros", fields.slug));
  return { ok: true };
}

export async function deleteBarber(id: string, _unitId?: string) {
  void _unitId;
  await ownerOnly();
  const barberId = parseInput(idSchema, id);
  const sb = createAdminClient();
  const { error } = await sb.from("barbers").delete().eq("id", barberId);
  if (error) throw new Error(error.message);
  bustCatalog(PUBLIC_TAGS.barbers);
  return { ok: true };
}

export async function saveProduct(input: ProductInput) {
  await catalogStaff();
  const { id, ...fields } = parseInput(productInput, input);
  const sb = createAdminClient();
  const { error } = id
    ? await sb.from("products").update(fields).eq("id", id)
    : await sb.from("products").insert(fields);
  if (error) throw new Error(error.message);
  bustCatalog(PUBLIC_TAGS.products);
  announce(unitItemPaths(fields.unit_id, "produtos", fields.slug));
  return { ok: true };
}

export async function deleteProduct(id: string, _unitId?: string) {
  void _unitId;
  await catalogStaff();
  const productId = parseInput(idSchema, id);
  const sb = createAdminClient();
  const { error } = await sb.from("products").delete().eq("id", productId);
  if (error) throw new Error(error.message);
  bustCatalog(PUBLIC_TAGS.products);
  return { ok: true };
}

export async function saveCategory(input: CategoryInput) {
  await catalogStaff();
  const { id, ...fields } = parseInput(categoryInput, input);
  const sb = createAdminClient();
  const { error } = id
    ? await sb.from("product_categories").update(fields).eq("id", id)
    : await sb.from("product_categories").insert(fields);
  if (error) throw new Error(error.message);
  bustCatalog(PUBLIC_TAGS.products);
  return { ok: true };
}

export async function deleteCategory(id: string, _unitId?: string) {
  void _unitId;
  await catalogStaff();
  const categoryId = parseInput(idSchema, id);
  const sb = createAdminClient();
  const { error } = await sb.from("product_categories").delete().eq("id", categoryId);
  if (error) throw new Error(error.message);
  bustCatalog(PUBLIC_TAGS.products);
  return { ok: true };
}

// ---------------------------------------------------------------------
// Uploads
// ---------------------------------------------------------------------

/**
 * Tipos aceites, por extensão. O `Content-Type` gravado no Storage sai desta
 * tabela e não do que o browser declara: um ficheiro com outra coisa lá
 * dentro não fica servido como HTML a partir do bucket público.
 */
const IMAGE_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};
const VIDEO_TYPES: Record<string, string> = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};
/** Formatos reais que o favicon e o conversor para WebP podem enviar. */
const IMAGE_MIME_OK = new Set([
  ...Object.values(IMAGE_TYPES),
  "image/x-icon",
  "image/vnd.microsoft.icon",
  "image/svg+xml",
]);

/**
 * Abaixo do limite de 1 MB do corpo das Server Actions (com margem para o
 * multipart). O formulário reduz as fotos antes de as enviar; isto só apanha
 * o que chegue por outro caminho.
 */
const MAX_IMAGE_BYTES = 1_000_000;

/**
 * O cliente sugere o caminho (`logos/<slug>/123.webp`), mas é o servidor que
 * decide o nome final: a pasta é limpa de `..` e caracteres estranhos e o
 * ficheiro ganha um nome único. Antes o caminho era aceite tal como vinha e o
 * upload usava `upsert: true` — dava para escrever por cima de qualquer
 * ficheiro do bucket, incluindo o logótipo de outra unidade.
 */
function safeObjectPath(clientPath: unknown, allowed: Record<string, string>) {
  if (typeof clientPath !== "string" || clientPath.length > 300) {
    throw new Error("Caminho de ficheiro inválido.");
  }
  const dot = clientPath.lastIndexOf(".");
  const ext = dot >= 0 ? clientPath.slice(dot).toLowerCase() : "";
  const contentType = allowed[ext];
  if (!contentType) throw new Error("Tipo de ficheiro não permitido.");

  const slash = clientPath.lastIndexOf("/");
  const folder = (slash > 0 ? clientPath.slice(0, slash) : "")
    .split("/")
    .map((part) => part.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, ""))
    .filter(Boolean)
    .slice(0, 4)
    .join("/");

  const name = `${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
  return { path: folder ? `${folder}/${name}` : name, contentType };
}

export async function getUploadSignedUrl(
  bucket: "units" | "barbers" | "products",
  path: string,
): Promise<{ signedUrl: string; publicUrl: string }> {
  await catalogStaff();
  const bucketName = parseInput(bucketSchema, bucket);
  // O URL assinado só serve para os vídeos da unidade (o único chamador).
  const { path: objectPath } = safeObjectPath(path, VIDEO_TYPES);

  const sb = createAdminClient();

  const { error: bucketError } = await sb.storage.getBucket(bucketName);
  if (bucketError && /not found/i.test(bucketError.message)) {
    await sb.storage.createBucket(bucketName, { public: true });
  }

  const { data, error } = await sb.storage.from(bucketName).createSignedUploadUrl(objectPath);
  if (error) throw new Error(error.message);

  const { data: urlData } = sb.storage.from(bucketName).getPublicUrl(objectPath);
  return { signedUrl: data.signedUrl, publicUrl: urlData.publicUrl };
}

export async function uploadImage(
  bucket: "units" | "barbers" | "products",
  path: string,
  file: File,
): Promise<string> {
  await catalogStaff();
  const bucketName = parseInput(bucketSchema, bucket);
  const { path: objectPath, contentType: byExt } = safeObjectPath(path, IMAGE_TYPES);

  if (!(file instanceof File) || file.size === 0) throw new Error("Ficheiro em falta.");
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Imagem demasiado grande (máximo 1 MB). Reduza-a e tente de novo.");
  }
  // O conversor para WebP devolve o original quando não consegue converter;
  // nesse caso o tipo real (PNG, ICO…) prevalece sobre a extensão.
  const contentType = IMAGE_MIME_OK.has(file.type) ? file.type : byExt;

  const sb = createAdminClient();
  const arrayBuffer = await file.arrayBuffer();
  const opts = { contentType, upsert: false, cacheControl: "31536000" };

  let { error } = await sb.storage.from(bucketName).upload(objectPath, arrayBuffer, opts);
  if (error && /bucket not found/i.test(error.message)) {
    await sb.storage.createBucket(bucketName, { public: true });
    ({ error } = await sb.storage.from(bucketName).upload(objectPath, arrayBuffer, opts));
  }
  if (error) throw new Error(error.message);

  const { data } = sb.storage.from(bucketName).getPublicUrl(objectPath);
  return data.publicUrl;
}
