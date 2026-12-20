import { notFound } from "next/navigation";
import type { Metadata } from "next";
import QRCode from "qrcode";
import { Gift, MapPin, UserRound } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { cardUrl } from "@/lib/loyalty/qr";
import { getClientByHandle } from "@/lib/loyalty/queries";
import { getAllUnits } from "@/lib/data";
import { buildHistory, buildStats } from "@/lib/loyalty/history";
import { TZ } from "@/lib/date-range";
import { CardStats } from "@/components/cliente/card-stats";
import { LoyaltyCard, type NextReward } from "@/components/cliente/loyalty-card";
import { LoyaltyHistory } from "@/components/cliente/loyalty-history";
import { AppGroup, AppIcon, AppPill, AppRow } from "@/components/cliente/app-ui";
import { ClientShell } from "@/components/cliente/client-shell";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const client = await getClientByHandle(handle);
  return {
    title: client?.name
      ? `Cartão Fidelidade · ${client.name}`
      : "Cartão Fidelidade",
    robots: { index: false, follow: false },
  };
}

export default async function CartaoPublico({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const sb = createAdminClient();

  const client = await getClientByHandle(handle);
  if (!client) notFound();

  const allUnits = await getAllUnits();

  const [{ data: balances }, { data: txs }, { data: rewards }, { data: services }] =
    await Promise.all([
      sb
        .from("client_unit_balances")
        .select("unit_id, balance")
        .eq("client_id", client.id),
      // 200 e não 8: o histórico agrupa por mês e revela 10 de cada vez, e é
      // desta lista que saem as contagens de visitas e pontos ganhos.
      sb
        .from("loyalty_transactions")
        .select(
          "id, unit_id, type, points, service_id, reward_id, bonus_kind, note, created_at",
        )
        .eq("client_id", client.id)
        .order("created_at", { ascending: false })
        .limit(200),
      sb
        .from("loyalty_rewards")
        .select("id, name, description, points_cost, unit_id, active")
        .eq("active", true)
        .order("points_cost"),
      sb.from("loyalty_services").select("id, name, points_value"),
    ]);

  const totalBalance = (balances ?? []).reduce(
    (acc, b) => acc + (b.balance ?? 0),
    0,
  );

  // Unidade principal = a com maior saldo; fallback à de cadastro
  const primaryBalance = (balances ?? []).reduce(
    (best, b) => ((b.balance ?? 0) > best.balance ? b : best),
    { unit_id: client.unit_id, balance: 0 },
  );
  const primaryUnit =
    allUnits.find((u) => u.id === primaryBalance.unit_id) ??
    allUnits.find((u) => u.id === client.unit_id) ??
    allUnits[0];

  // QR sempre com o slug amigável
  const url = cardUrl(client.public_slug ?? client.qr_token);
  const qrDataUrl = await QRCode.toDataURL(url, {
    margin: 2,
    width: 600,
    errorCorrectionLevel: "M",
    color: { dark: "#0A0A0A", light: "#ffffff" },
  });

  const unitMap = new Map(allUnits.map((u) => [u.id, u.name]));
  const history = buildHistory(txs ?? [], {
    services: new Map((services ?? []).map((s) => [s.id, s.name as string])),
    rewards: new Map((rewards ?? []).map((r) => [r.id, r.name as string])),
    units: unitMap,
  });
  const stats = buildStats(history);

  const memberSince = client.created_at
    ? new Intl.DateTimeFormat("pt-PT", {
        timeZone: TZ,
        month: "long",
        year: "numeric",
      }).format(new Date(client.created_at))
    : null;

  // Recompensas da unidade principal
  const visibleRewards = (rewards ?? []).filter(
    (r) => r.unit_id === primaryUnit?.id,
  );

  // Próximo objetivo
  const upcoming = visibleRewards.find(
    (r) => r.points_cost > primaryBalance.balance,
  );
  const nextReward: NextReward | null = upcoming
    ? {
        name: upcoming.name,
        cost: upcoming.points_cost,
        missing: upcoming.points_cost - primaryBalance.balance,
        pct: Math.min(
          100,
          Math.round((primaryBalance.balance / upcoming.points_cost) * 100),
        ),
      }
    : null;

  // Este cartão é de quem o está a ver? Só muda o convite no fim da página:
  // o dono vai gerir o cartão, quem chega sem sessão fica a saber que pode
  // resgatar se entrar. Nada do que se mostra depende disto.
  const session = await createClient();
  const {
    data: { user },
  } = await session.auth.getUser();
  const isOwner = !!user && user.id === client.auth_user_id;

  const otherBalances = (balances ?? []).filter(
    (b) => b.unit_id !== primaryUnit?.id && b.balance > 0,
  );

  const content = (
    <div className="page-enter mx-auto w-full max-w-xl px-4 pb-12 pt-4 sm:px-5 sm:pt-8">
      <LoyaltyCard
        name={client.name}
        unitName={primaryUnit?.name ?? null}
        balance={primaryBalance.balance}
        qrDataUrl={qrDataUrl}
        nextReward={nextReward}
        bookingUrl={primaryUnit?.buk_url ?? null}
      />

      <CardStats stats={stats} memberSince={memberSince} className="mt-4" />

      <div className="mt-7 space-y-7">
        {otherBalances.length > 0 && (
          <AppGroup
            label="Saldos noutras unidades"
            footer={`Total acumulado: ${totalBalance} pts`}
          >
            {otherBalances.map((b, i) => (
              <AppRow
                key={b.unit_id}
                index={i}
                icon={
                  <AppIcon>
                    <MapPin />
                  </AppIcon>
                }
                title={unitMap.get(b.unit_id) ?? "—"}
                trailing={<AppPill tone="brand">{b.balance} pts</AppPill>}
              />
            ))}
          </AppGroup>
        )}

        <AppGroup label={primaryUnit ? `Recompensas · ${primaryUnit.name}` : "Recompensas"}>
          {visibleRewards.length === 0 ? (
            <AppRow title="Recompensas em breve" />
          ) : (
            visibleRewards.map((r, i) => {
              const pct = Math.min(100, Math.round((primaryBalance.balance / r.points_cost) * 100));
              const unlocked = primaryBalance.balance >= r.points_cost;
              return (
                <AppRow
                  key={r.id}
                  index={i}
                  icon={
                    <AppIcon tone={unlocked ? "solid" : "neutral"}>
                      <Gift />
                    </AppIcon>
                  }
                  title={r.name}
                  subtitle={
                    unlocked ? (
                      <span className="font-medium text-good-ink">Pronto a trocar</span>
                    ) : (
                      `Faltam ${r.points_cost - primaryBalance.balance} pts`
                    )
                  }
                  trailing={<AppPill tone={unlocked ? "ink" : "neutral"}>{r.points_cost} pts</AppPill>}
                >
                  {!unlocked && (
                    <span
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progresso para ${r.name}`}
                      className="mt-2 block h-1 overflow-hidden rounded-full bg-black/[0.06]"
                    >
                      <span className="progress-grow block h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                    </span>
                  )}
                </AppRow>
              );
            })
          )}
        </AppGroup>

        <section>
          <h2 className="mb-1.5 px-4 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Histórico
          </h2>
          <LoyaltyHistory
            entries={history}
            emptyText="Ainda sem visitas registadas."
            showUnit={otherBalances.length > 0}
          />
        </section>

        {/* Este cartão é só de leitura: trocar pontos exige sessão. Sem este
         * convite, quem já tem pontos suficientes não tinha como saber
         * onde os trocar. */}
        <AppGroup>
          <AppRow
            href={isOwner ? "/minha-conta" : "/entrar"}
            icon={
              <AppIcon tone="brand">
                <UserRound />
              </AppIcon>
            }
            title={isOwner ? "Gerir o meu cartão" : "É o teu cartão?"}
            subtitle={
              isOwner
                ? "Trocar pontos, ver cupões e dados da conta"
                : "Entra para trocar os teus pontos"
            }
          />
        </AppGroup>
      </div>
    </div>
  );

  if (!primaryUnit) return <main className="client-app flex-1 bg-background">{content}</main>;

  return (
    <ClientShell unit={primaryUnit} units={allUnits} hasCard={isOwner} app>
      {content}
    </ClientShell>
  );
}
