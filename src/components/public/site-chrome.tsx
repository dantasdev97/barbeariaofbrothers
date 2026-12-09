import Image from "next/image";
import Link from "next/link";
import type { UnitRow } from "@/types/database.types";
import { getServerI18n } from "@/lib/i18n/server";
import { unitNumber } from "@/lib/unit-info";
import { Footer } from "@/components/public/footer";

/**
 * Cabeçalho das páginas que não pertencem a uma unidade (/servicos/*).
 *
 * O mesmo material translúcido do cabeçalho das unidades. À direita, as duas
 * casas: daqui a marcação é sempre feita numa delas, por isso são elas o
 * destino natural.
 */
export async function SiteHeader({ units, current }: { units: UnitRow[]; current?: "services" }) {
  const { dict: t } = await getServerI18n();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl backdrop-saturate-150">
      <div className="wrap flex h-[72px] items-center justify-between gap-3">
        <Link
          href="/"
          aria-label="Barbearia Of Brothers"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-bg-surface transition-transform duration-150 ease-out-strong active:scale-[0.96]"
        >
          <Image src="/logo.png" alt="" width={36} height={36} className="h-8 w-auto" priority />
        </Link>
        <nav aria-label="Principal" className="min-w-0">
          <ul className="no-scrollbar -mr-2 flex items-center overflow-x-auto text-[15px] font-medium">
            <li className="shrink-0">
              <Link
                href="/servicos"
                aria-current={current === "services" ? "page" : undefined}
                className="inline-flex h-11 items-center rounded-full px-2.5 text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground aria-[current=page]:text-foreground sm:px-3.5"
              >
                {t.nav.services}
              </Link>
            </li>
            {units.map((u) => (
              <li key={u.id} className="shrink-0">
                <Link
                  href={`/${u.slug}`}
                  className="inline-flex h-11 items-center whitespace-nowrap rounded-full px-2.5 text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground sm:px-3.5"
                >
                  {t.header.unitLabel} {unitNumber(u)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

/** Rodapé das páginas sem unidade (home, /servicos): lista as duas casas. */
export function SiteFooter({ units }: { units: UnitRow[] }) {
  return <Footer units={units} />;
}
