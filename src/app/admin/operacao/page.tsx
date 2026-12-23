import Link from "next/link";
import { ChevronRight, SearchX, Star } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/admin-auth";
import { PageHeader } from "@/components/admin/page-header";
import { ClientAvatar } from "@/components/admin/client-avatar";
import { slugify } from "@/lib/utils";
import { CouponCheck } from "./coupon-check";
import { ClientSearch } from "./client-search";
import { Scanner } from "./scanner";
import { extractHandle } from "@/lib/loyalty/handle";
import { staggerIndex } from "@/lib/motion";

export const dynamic = "force-dynamic";

type SearchParams = { q?: string };

type Result = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  qr_token: string;
  avatar_url?: string | null;
};

/** Colunas de identidade (migração 0012). Ver o recuo em `search()`. */
const RESULT_COLS = "id, name, phone, email, qr_token, avatar_url";
const RESULT_COLS_BASE = "id, name, phone, email, qr_token";

export default async function OperacaoLanding({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { profile } = await requireRole(["super_admin", "manager", "barbeiro"]);
  const { q } = await searchParams;
  const sb = createAdminClient();

  // A vírgula separa condições no filtro do PostgREST e os parêntesis agrupam:
  // sem limpar, escrever uma vírgula na busca altera ou parte a consulta.
  // Um link do cartão colado na busca vira o handle (`augusto-dantas-J2VV`),
  // que depois casa com o `public_slug` ou o `qr_token`.
  const term = extractHandle(q ?? "").replace(/[,()*\\%]/g, "").trim();

  // Um slug vazio daria `ilike.%%`, que casa com tudo: procurar "@" devolvia
  // a lista inteira em vez de nenhum resultado.
  const slugTerm = slugify(term);

  let results: Result[] = [];
  if (term.length >= 2) {
    const search = (cols: string) =>
      sb
        .from("clients")
        .select(cols)
        // Email e slug entram na procura: quem se regista pela Google não
        // deixa telefone, e o `ilike` distingue "joao" de "João" — o
        // `public_slug` é o nome já sem acentos, e é por aí que se apanha
        // quem escreve depressa.
        .or(
          [
            `name.ilike.%${term}%`,
            `phone.ilike.%${term}%`,
            `email.ilike.%${term}%`,
            ...(slugTerm ? [`public_slug.ilike.%${slugTerm}%`] : []),
            `qr_token.eq.${term}`,
          ].join(","),
        )
        .order("name")
        .limit(20);

    const res = await search(RESULT_COLS);
    if (res.error) {
      // Sem a migração da foto, a consulta falha inteira e o barbeiro fica
      // sem busca nenhuma. Melhor a lista sem fotos do que lista nenhuma.
      console.error("[admin/operacao] busca com identidade", res.error);
      const fallback = await search(RESULT_COLS_BASE);
      results = (fallback.data ?? []) as unknown as Result[];
    } else {
      results = (res.data ?? []) as unknown as Result[];
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <PageHeader
        title="Operação"
        description={
          profile.role === "barbeiro"
            ? "Escaneie o cartão ou procure o cliente para lançar os pontos."
            : "Escaneie o cartão, procure o cliente ou valide um cupom."
        }
      />

      {/* Scanner e busca no mesmo ecrã. Antes o scanner era outra página, e
       * quando o cliente não mostrava o cartão o barbeiro tinha de voltar
       * atrás para o procurar. Agora a câmara abre aqui e, se não houver
       * cartão, a busca está logo por baixo — os pontos lançam-se na ficha
       * do cliente, chegue-se lá pelo QR ou pelo nome. */}
      <Scanner />

      <div className="mb-3 mt-6 rounded-2xl border border-border/70 bg-bg-surface p-4">
        <p className="text-[15px] font-semibold">Cliente sem cartão no telemóvel?</p>
        <p className="mb-3 mt-0.5 text-[13px] leading-snug text-muted-foreground">
          Escreva o nome, o telefone ou o email e toque no cliente para lançar
          os pontos.
        </p>
        <ClientSearch q={q ?? ""} />
      </div>

      {term.length >= 2 && results.length === 0 && (
        <div className="animate-enter-up flex flex-col items-center gap-2 rounded-2xl border border-border/70 bg-bg-surface px-6 py-8 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-background text-muted-foreground">
            <SearchX aria-hidden className="h-5 w-5" />
          </span>
          <p className="text-sm font-medium">Nenhum cliente para “{term}”</p>
          <p className="text-[12.5px] text-muted-foreground">
            Experimente o telefone ou só o primeiro nome.
          </p>
        </div>
      )}

      {term.length === 1 && (
        <p className="px-1 text-[12.5px] text-muted-foreground">
          Escreva pelo menos duas letras.
        </p>
      )}

      {results.length > 0 && (
        <>
          <p className="mb-2 px-1 text-[12.5px] text-muted-foreground" aria-live="polite">
            {results.length} cliente{results.length !== 1 ? "s" : ""} encontrado
            {results.length !== 1 ? "s" : ""}
          </p>
          <ul className="stagger divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/70 bg-bg-surface">
            {results.map((c, i) => (
              <li key={c.id} {...staggerIndex(i)}>
                <Link
                  href={`/admin/operacao/cliente/${c.qr_token}`}
                  className="flex items-center gap-3 px-4 py-3 transition-[background-color] duration-150 ease-out-strong hover-fine:hover:bg-background active:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
                >
                  {/* A foto é o que confirma, num relance, que se está a
                   * abrir o cartão da pessoa que está à frente — há nomes
                   * repetidos, e o telefone nem sempre existe. */}
                  <ClientAvatar
                    name={c.name}
                    url={c.avatar_url ?? null}
                    size="md"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{c.name}</span>
                    <span className="block truncate font-mono text-[12.5px] text-muted-foreground">
                      {c.phone ?? c.email ?? "sem contacto"}
                    </span>
                  </span>
                  <ChevronRight
                    aria-hidden
                    className="h-4 w-4 shrink-0 text-muted-foreground/70"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-6">
        <CouponCheck />
      </div>

      <Link
        href="/admin/operacao/avaliacao"
        className="mt-3 flex items-center gap-3 rounded-2xl border border-border/70 bg-bg-surface px-4 py-3.5 transition-[background-color,transform] duration-150 ease-out-strong active:scale-[0.99] active:bg-muted/60 hover-fine:hover:bg-muted/40"
      >
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-400/15 text-amber-500">
          <Star className="h-5 w-5 fill-current" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">QR de avaliação</span>
          <span className="mt-0.5 block text-[13px] text-muted-foreground">Para o balcão: mostrar ou imprimir</span>
        </span>
        <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground/60" />
      </Link>
    </div>
  );
}
