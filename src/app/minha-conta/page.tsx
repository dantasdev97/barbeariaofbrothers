import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { UNIT_COOKIE, isUnitSlug } from "@/lib/unit-memory";
import type { Metadata } from "next";
import { computeClub } from "@/lib/club/levels";
import { readClubPrefs } from "@/lib/club/preferences";
import { getClubCard } from "@/lib/club/ranking";
import { unitShortName } from "@/lib/unit-media";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/server";
import { cardUrl } from "@/lib/loyalty/qr";
import { getAllUnits, getLoyaltyUnitsState, getProductsByUnit, getUnitBySlug } from "@/lib/data";
import { rewardImages } from "@/lib/loyalty/reward-images";
import { getMyAccount } from "@/lib/loyalty/client-actions";
import { buildHistory, buildStats } from "@/lib/loyalty/history";
import { TZ } from "@/lib/date-range";
import { ClientShell } from "@/components/cliente/client-shell";
import { MyCard } from "./my-card";
import { StartCard } from "./start-card";
import { getUnitProgram, startingPoints } from "@/lib/loyalty/unit-program";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "O meu cartão",
  robots: { index: false, follow: false },
  // É daqui que se instala a app (ver `InstallAppGroup`).
  manifest: "/manifest-cliente.webmanifest",
  appleWebApp: { capable: true, title: "Of Brothers", statusBarStyle: "default" },
};

export default async function MinhaContaPage({
  searchParams,
}: {
  searchParams: Promise<{ unidade?: string }>;
}) {
  const { unidade } = await searchParams;
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();

  if (!user) {
    const next = unidade ? `/minha-conta?unidade=${unidade}` : "/minha-conta";
    redirect(`/entrar?next=${encodeURIComponent(next)}`);
  }

  let account = await getMyAccount();
  // Duas listas com papéis diferentes: `units` é o seletor do cabeçalho e tem
  // de mostrar o site todo; `loyaltyUnits` é onde se pode criar cartão.
  const [units, loyalty] = await Promise.all([
    getAllUnits(),
    getLoyaltyUnitsState(),
  ]);
  const loyaltyUnits = loyalty.units;

  // Autenticado mas ainda sem cartão. Quem veio de `/programa?unidade=X`
  // traz o slug: a barbearia já é conhecida e voltar a perguntá-la é um
  // passo a mais entre o registo e o cartão. Cria-se e mostra-se.
  //
  // Chamamos a RPC directamente em vez da acção `createMyCard`: essa faz
  // `revalidatePath`, que o Next não permite durante o render de uma
  // página. A RPC é idempotente (0007 devolve o cartão existente se já
  // houver um para este `auth_user_id`), por isso não duplica nada.
  //
  // `autoError` guarda porque é que falhou. Sem isto o ecrã caía calado no
  // selector de unidades e não havia como saber se o problema foi a unidade
  // não ter chegado ou a base ter recusado — que são causas opostas.
  //
  // Nem toda a ida ao selector é avaria: com duas barbearias no programa e
  // sem contexto, perguntar é o comportamento certo. Só se anota o que é
  // mesmo defeito, para o ecrã não gritar "erro" quando está a funcionar.
  let autoError: string | null = null;

  if (!account) {
    // Sem slug no URL, a barbearia ainda pode ser óbvia: se só uma participa no
    // programa, perguntar qual não tem outra resposta possível. Quem entra pela
    // página inicial caía no selector em vez de no cartão.
    const target = unidade
      ? await getUnitBySlug(unidade)
      : loyaltyUnits.length === 1
        ? loyaltyUnits[0]
        : null;

    if (!target) {
      if (unidade) autoError = `a barbearia "${unidade}" não foi encontrada`;
    } else {
      const { error } = await sb.rpc("loyalty_create_card", {
        p_unit_id: target.id,
        p_name: null,
      });
      if (error) {
        console.error("[minha-conta] criação automática do cartão falhou", error);
        autoError = error.message;
      } else {
        account = await getMyAccount();
      }
    }
  }

  // Sem cartão e sem unidade conhecida (entrou directo por `/entrar`, ou o
  // slug não resolveu). Associar alguém à barbearia errada em silêncio
  // seria pior do que um toque a mais: pergunta-se.
  if (!account) {
    // A casa que a pessoa escolheu da última vez fica marcada à partida:
    // continua a ser ela a confirmar, mas na maioria dos casos é só tocar.
    const saved = (await cookies()).get(UNIT_COOKIE)?.value;
    const remembered = isUnitSlug(saved)
      ? (loyaltyUnits.find((u) => u.slug === saved) ?? null)
      : null;
    const fallbackUnit = remembered ?? units[0] ?? null;
    // Os pontos de boas-vindas de cada casa, para o cartão de fundo e o botão
    // mostrarem com quanto a pessoa começa. São uma ou duas leituras em cache.
    const programs = await Promise.all(loyaltyUnits.map((u) => getUnitProgram(u.id)));
    const start = (
      <StartCard
        defaultUnitId={remembered?.id}
        backHref={fallbackUnit ? `/${fallbackUnit.slug}` : "/"}
        units={loyaltyUnits.map((u, i) => ({
          id: u.id,
          name: u.name,
          welcome: startingPoints(programs[i].bonuses).signup,
        }))}
        defaultName={
          (user.user_metadata?.full_name as string | undefined) ??
          user.email?.split("@")[0] ??
          ""
        }
        autoError={autoError}
        misconfigured={!loyalty.configured}
      />
    );
    if (!fallbackUnit) return <main className="client-app flex-1">{start}</main>;
    return (
      <ClientShell unit={fallbackUnit} units={units} hasCard={false} app>
        {start}
      </ClientShell>
    );
  }

  const shellUnit = account.unit ?? units[0] ?? null;

  // O QR é gerado aqui porque o `my-card` é client component. Leva o
  // `public_slug` (mais legível que o token) e é lido pelo scanner do
  // barbeiro em /admin/operação/scan, que abre o ecrã deste cliente.
  const qrDataUrl = await QRCode.toDataURL(
    cardUrl(account.client.public_slug ?? account.client.qr_token),
    {
      margin: 1,
      width: 600,
      errorCorrectionLevel: "M",
      color: { dark: "#0A0A0A", light: "#ffffff" },
    },
  );

  // Nomes dos serviços e recompensas de **todas** as unidades: quem usa as
  // duas casas tem movimentos das duas, e sem isto o histórico dessas linhas
  // dizia só "Serviço". A RLS destas tabelas devolve as linhas activas a
  // qualquer pessoa, por isso não é preciso service role.
  const clubPrefs = readClubPrefs(user.user_metadata);
  const [{ data: allServices }, { data: allRewards }, clubCard, products] = await Promise.all([
    sb.from("loyalty_services").select("id, name"),
    sb.from("loyalty_rewards").select("id, name"),
    // Ranking do mês e coroas. Em paralelo com o resto; nunca falha o cartão
    // (sem a migração 0019 devolve "abre em breve").
    getClubCard({
      unit: account.unit ? { id: account.unit.id, slug: account.unit.slug } : null,
      loyaltyUnitIds: loyaltyUnits.map((u) => u.id),
      unitNames: new Map(units.map((u) => [u.id, unitShortName(u, u.name)])),
      clientId: account.client.id,
      optedIn: clubPrefs.ranking,
    }),
    // Para as recompensas que são produtos da loja levarem a foto real.
    // Leitura pública em cache, a mesma da página da loja.
    account.unit ? getProductsByUnit(account.unit.id) : Promise.resolve([]),
  ]);

  const history = buildHistory(account.transactions, {
    services: new Map((allServices ?? []).map((x) => [x.id, x.name as string])),
    rewards: new Map((allRewards ?? []).map((x) => [x.id, x.name as string])),
    units: new Map(units.map((u) => [u.id, u.name])),
  });

  const memberSince = account.client.created_at
    ? new Intl.DateTimeFormat("pt-PT", {
        timeZone: TZ,
        month: "long",
        year: "numeric",
      }).format(new Date(account.client.created_at))
    : null;

  const card = (
    <MyCard
      account={account}
      qrDataUrl={qrDataUrl}
      history={history}
      stats={buildStats(history)}
      memberSince={memberSince}
      clubPrefs={clubPrefs}
      clubRanking={clubCard.summary}
      rankingBoard={clubCard.ranking}
      rewardImages={rewardImages(account.rewards, products)}
      avatar={{
        src: account.client.avatar_url ?? null,
        // A coroa no cartão: ganhou o mês passado, ou vai em 1.º agora.
        crowned:
          clubCard.holdsCrown ||
          (clubPrefs.ranking === true && clubCard.ranking?.me?.position === 1),
      }}
      club={computeClub(account.transactions, {
        now: new Date(),
        memberSince: account.client.created_at ?? null,
        instagram: !!account.client.instagram_handle,
        crowns: clubCard.crowns,
      })}
    />
  );
  if (!shellUnit) return <main className="client-app flex-1">{card}</main>;

  return (
    <ClientShell unit={shellUnit} units={units} hasCard app>
      {card}
    </ClientShell>
  );
}
