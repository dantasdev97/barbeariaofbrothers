import Link from "next/link";
import { ChevronLeft, Star } from "lucide-react";
import { requireRole } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getReviewLinks } from "@/lib/review-links";
import { streetLabel } from "@/lib/unit-info";
import { cn } from "@/lib/utils";
import type { UnitRow } from "@/types/database.types";
import { PosterActions } from "./poster-actions";
import { ReviewPoster } from "./review-poster";

export const metadata = { title: "QR de avaliação" };

/**
 * QR de avaliação para o balcão: mostra-se no telemóvel ou imprime-se em A4
 * (a navegação do painel não sai na impressão). Uma unidade de cada vez; quem
 * está atribuído a uma casa só vê a sua.
 */
export default async function AvaliacaoPage({
  searchParams,
}: {
  searchParams: Promise<{ unidade?: string }>;
}) {
  const { profile } = await requireRole(["super_admin", "manager", "barbeiro"]);
  const { unidade } = await searchParams;

  const { data } = await createAdminClient()
    .from("units")
    .select("*")
    .eq("active", true)
    .order("created_at");
  const all = (data ?? []) as UnitRow[];
  const units =
    profile.role === "super_admin" || !profile.unit_id ? all : all.filter((u) => u.id === profile.unit_id);

  const unit = units.find((u) => u.id === unidade) ?? units.find((u) => u.id === profile.unit_id) ?? units[0];
  const links = unit ? await getReviewLinks([unit]).catch(() => ({}) as Awaited<ReturnType<typeof getReviewLinks>>) : {};
  const link = unit ? links[unit.id] : undefined;
  const street = unit ? streetLabel(unit) : null;

  return (
    <div className="mx-auto max-w-md">
      <Link
        href="/admin/operacao"
        className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-0.5 rounded-lg px-2 text-[15px] font-medium text-brand print:hidden"
      >
        <ChevronLeft className="h-5 w-5" /> Operação
      </Link>
      <h1 className="font-heading text-[28px] font-bold tracking-[-0.02em] print:hidden">QR de avaliação</h1>
      <p className="mt-1 text-sm text-muted-foreground print:hidden">
        Para o balcão ou o espelho: o cliente aponta a câmara e avalia no Google.
      </p>

      {units.length > 1 && (
        <div role="tablist" aria-label="Unidade" className="mt-4 flex flex-wrap gap-2 print:hidden">
          {units.map((u) => {
            const on = u.id === unit?.id;
            return (
              <Link
                key={u.id}
                href={`/admin/operacao/avaliacao?unidade=${u.id}`}
                role="tab"
                aria-selected={on}
                scroll={false}
                className={cn(
                  "inline-flex h-9 items-center rounded-lg border px-3 text-sm font-medium transition-colors duration-150",
                  on ? "border-foreground bg-foreground text-background" : "border-border bg-bg-surface text-muted-foreground",
                )}
              >
                {u.name}
              </Link>
            );
          })}
        </div>
      )}

      {!unit ? null : link ? (
        <>
          <ReviewPoster qr={link.qr} unitName={unit.name} street={street} />
          <PosterActions url={link.url} />
          <p className="mt-3 text-center text-xs text-muted-foreground print:hidden">
            {link.source === "manual" ? "Link guardado em Configurações." : "Link encontrado automaticamente no Google."}
          </p>
        </>
      ) : (
        <div className="mt-5 rounded-2xl border border-dashed border-border bg-bg-surface px-6 py-10 text-center">
          <Star aria-hidden className="mx-auto h-7 w-7 text-muted-foreground/60" />
          <p className="mt-3 font-semibold">Ainda sem link de avaliação</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {profile.role === "super_admin"
              ? "Cole em Configurações o link \"Pedir avaliações\" do Perfil da Empresa desta unidade."
              : "Peça a quem gere o painel para pôr o link de avaliação desta unidade em Configurações."}
          </p>
          {profile.role === "super_admin" && (
            <Link
              href="/admin/configuracoes"
              className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-primary-foreground"
            >
              Abrir Configurações
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
