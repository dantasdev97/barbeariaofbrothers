import Image from "next/image";
import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import type { UnitRow } from "@/types/database.types";
import { getServerI18n } from "@/lib/i18n/server";
import { formatPhonePT } from "@/lib/utils";
import { unitNumber } from "@/lib/unit-info";
import { ContactLink } from "@/components/public/contact-link";
import { FooterBottomBar } from "@/components/public/footer";
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
} from "@/components/public/social-icons";

/**
 * Header das páginas que não pertencem a uma unidade (/servicos/*).
 *
 * Material translúcido por cima do conteúdo, como a barra local das páginas de
 * unidade. À direita, as duas unidades: daqui a marcação é sempre feita numa
 * delas, por isso são elas o destino natural.
 */
export async function SiteHeader({ units, current }: { units: UnitRow[]; current?: "services" }) {
  const { dict: t } = await getServerI18n();
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <Image src="/logo.png" alt="Barbearia Of Brothers" width={40} height={40} className="h-9 w-auto" />
          <span className="hidden font-heading text-sm font-semibold sm:inline">Barbearia Of Brothers</span>
        </Link>
        <nav aria-label="Principal">
          <ul className="-mr-2 flex items-center gap-1 text-[14px] font-medium">
            <li>
              <Link
                href="/servicos"
                aria-current={current === "services" ? "page" : undefined}
                className="rounded-full px-2.5 py-2 text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground aria-[current=page]:text-foreground sm:px-3"
              >
                {t.nav.services}
              </Link>
            </li>
            {units.map((u) => (
              <li key={u.id}>
                <Link
                  href={`/${u.slug}`}
                  className="whitespace-nowrap rounded-full px-2.5 py-2 text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground sm:px-3"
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

/**
 * Footer de marca das páginas sem unidade (homepage, /servicos). As páginas de
 * unidade usam `<Footer unit={...} />`, que é de uma só unidade; este lista as
 * duas e mantém a mesma linguagem visual.
 */
export async function SiteFooter({ units }: { units: UnitRow[] }) {
  const { dict: t } = await getServerI18n();

  // Redes agregadas das unidades, sem repetir a mesma conta duas vezes.
  const socials = [
    ...new Map(
      units
        .flatMap((u) => [
          { href: u.socials?.instagram, label: "Instagram", Icon: InstagramIcon },
          { href: u.socials?.facebook, label: "Facebook", Icon: FacebookIcon },
          { href: u.socials?.tiktok, label: "TikTok", Icon: TikTokIcon },
        ])
        .filter((s): s is { href: string; label: string; Icon: typeof InstagramIcon } =>
          Boolean(s.href),
        )
        .map((s) => [s.href, s] as const),
    ).values(),
  ];

  return (
    <footer className="bg-[#0b1115]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-4">
        {/* Marca */}
        <div>
          <Image
            src="/logo.png"
            alt="Barbearia Of Brothers"
            width={56}
            height={56}
            className="h-14 w-auto brightness-0 invert"
          />
          <p className="mt-4 text-[13px] text-white/60">{t.footer.since}</p>
          <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-white/60">
            {t.homeLanding.intro}
          </p>
        </div>

        {/* Unidades, com morada */}
        <div className="md:col-span-2">
          <h2 className="mb-3 font-heading text-[14px] font-semibold uppercase tracking-wider text-white">
            {t.homeLanding.unitsEyebrow.replace(/^\d+\s*—\s*/, "")}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {units.map((unit) => (
              <li key={unit.id}>
                <Link
                  href={`/${unit.slug}`}
                  className="font-heading text-[15px] font-semibold text-white transition-colors duration-150 hover:text-brand"
                >
                  {unit.name}
                </Link>
                {unit.address && (
                  <p className="mt-1.5 flex items-start gap-2 text-[13px] leading-relaxed text-white/60">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                    {unit.address}
                  </p>
                )}
                {(unit.phone ?? unit.whatsapp) && (
                  <ContactLink
                    kind="phone"
                    number={(unit.phone ?? unit.whatsapp)!}
                    unitId={unit.id}
                    source="home-footer"
                    className="mt-1.5 flex items-center gap-2 text-[13px] text-white/60 transition-colors duration-150 hover-fine:hover:text-brand"
                  >
                    <Phone className="h-3.5 w-3.5 text-brand" />
                    {formatPhonePT(unit.phone ?? unit.whatsapp)}
                  </ContactLink>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Navegação */}
        <div>
          <h2 className="mb-3 font-heading text-[14px] font-semibold uppercase tracking-wider text-white">
            {t.footer.navigate}
          </h2>
          <ul className="space-y-2 text-sm text-white/70">
            <li>
              <Link href="/servicos" className="transition-colors duration-150 hover:text-brand">
                {t.homeLanding.allServices.replace(/\s*→$/, "")}
              </Link>
            </li>
            {units.map((unit) => (
              <li key={unit.id}>
                <Link
                  href={`/${unit.slug}/barbeiros`}
                  className="transition-colors duration-150 hover:text-brand"
                >
                  {t.homeLanding.viewTeam} — {unit.name}
                </Link>
              </li>
            ))}
            {units.map((unit) => (
              <li key={`c-${unit.id}`}>
                <Link
                  href={`/${unit.slug}/contato`}
                  className="transition-colors duration-150 hover:text-brand"
                >
                  {t.homeLanding.viewContact} — {unit.name}
                </Link>
              </li>
            ))}
          </ul>

          {socials.length > 0 && (
            <div className="mt-6 flex gap-2">
              {socials.map(({ href, label, Icon }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/70 transition-[background-color,color,scale] duration-150 ease-out-strong hover:bg-brand hover:text-[#1a1410] active:scale-[0.97]"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      <FooterBottomBar />
    </footer>
  );
}
