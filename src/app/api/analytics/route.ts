import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database.types";

// Tem de acompanhar a constraint `events_type_check` (última: 0015). O
// `loyalty_click` existia na base desde a 0007 mas faltava aqui, e cada clique
// no botão fixo dos pontos era recusado com 400 e perdido.
const EVENT_TYPES = [
  "page_view",
  "booking_click",
  "product_view",
  "barber_view",
  "whatsapp_checkout",
  "add_to_cart",
  "loyalty_click",
  "phone_click",
  "whatsapp_click",
] as const;

/**
 * O endpoint é público (o site chama-o sem sessão) e escreve com o service
 * role. Antes aceitava qualquer JSON: `meta` sem limite de tamanho e
 * `unit_id`/`ref_id` sem validar. Agora só passa o que o `trackEvent` envia de
 * facto — um objeto pequeno e plano.
 */
const MAX_BODY_BYTES = 4096;

const metaValue = z.union([z.string().max(300), z.number().finite(), z.boolean(), z.null()]);
const payload = z.object({
  type: z.enum(EVENT_TYPES),
  unit_id: z.guid().nullish(),
  ref_id: z.guid().nullish(),
  meta: z
    .record(z.string().max(40), metaValue)
    .refine((m) => Object.keys(m).length <= 12)
    .nullish(),
});

/**
 * Limite por IP, em memória. Numa função serverless cada instância tem o seu
 * contador, por isso isto não é uma barreira exata — trava rajadas de um
 * mesmo cliente (um script em ciclo), não um ataque distribuído. Uma pessoa a
 * navegar gera poucas dezenas de eventos por minuto.
 */
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 120;
const hits = new Map<string, { count: number; reset: number }>();

function limited(ip: string, now = Date.now()) {
  if (hits.size > 5000) {
    for (const [key, v] of hits) if (v.reset <= now) hits.delete(key);
  }
  const entry = hits.get(ip);
  if (!entry || entry.reset <= now) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}

function clientIp(req: Request) {
  return (
    req.headers.get("x-real-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

export async function POST(req: Request) {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return new NextResponse("too large", { status: 413 });

  if (limited(clientIp(req))) return new NextResponse(null, { status: 429 });

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return new NextResponse("invalid", { status: 400 });
  }
  if (raw.length > MAX_BODY_BYTES) return new NextResponse("too large", { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new NextResponse("invalid", { status: 400 });
  }

  const parsed = payload.safeParse(body);
  if (!parsed.success) return new NextResponse("bad event", { status: 400 });
  const data = parsed.data;

  try {
    const sb = createAdminClient();
    const { error } = await sb.from("events").insert({
      type: data.type,
      unit_id: data.unit_id ?? null,
      ref_id: data.ref_id ?? null,
      meta: (data.meta ?? null) as Json,
    });
    if (error) console.error("[analytics]", error.message);
  } catch (e) {
    // Never break the page on analytics failure
    console.error("[analytics]", e);
  }
  return new NextResponse(null, { status: 204 });
}
