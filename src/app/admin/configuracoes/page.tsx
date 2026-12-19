import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/admin-auth";
import { buildUnitHomeDescription, buildUnitHomeTitle } from "@/lib/seo";
import { absoluteUrl } from "@/lib/utils";
import { getWriteReviewUrls } from "@/lib/google-reviews";
import { ConfigClient, type UnitSeoAuto } from "./config-client";

export default async function ConfigPage() {
  await requireRole(["super_admin"]);
  const sb = createAdminClient();
  const { data: units } = await sb
    .from("units")
    .select("*")
    .order("created_at");

  // Link de avaliação que a Google já conhece (com a chave da Places API).
  const reviews = await getWriteReviewUrls(units ?? []).catch(() => ({}) as Record<string, string>);

  // O que o site publica quando os campos de SEO ficam vazios. Calculado aqui
  // com as mesmas funções da página pública, para a pré-visualização mostrar
  // o resultado real e não um palpite.
  const auto: Record<string, UnitSeoAuto> = Object.fromEntries(
    (units ?? []).map((u) => [
      u.id,
      {
        title: buildUnitHomeTitle(u),
        description: buildUnitHomeDescription(u),
        url: absoluteUrl(`/${u.slug}`),
        review: reviews[u.id] ?? null,
      },
    ]),
  );

  return <ConfigClient units={units ?? []} auto={auto} />;
}
