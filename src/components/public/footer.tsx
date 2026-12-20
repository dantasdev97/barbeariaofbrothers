import Image from "next/image";
import Link from "next/link";
import type { UnitRow } from "@/types/database.types";
import { getServerI18n } from "@/lib/i18n/server";
import { summarizeHours, unitNumber, intlPhone } from "@/lib/unit-info";
import { ContactLink } from "@/components/public/contact-link";
import { LanguageSwitcher } from "@/components/public/language-switcher";

type Props = {
  /** Página de uma unidade: mostra a morada e os contactos dela. */
  unit?: UnitRow | null;
  /** Todas as unidades, para ligar à(s) outra(s). */
  units?: UnitRow[];
  /** A página tem a barra fixa de marcação: reserva-lhe espaço no telemóvel. */
  bar?: boolean;
};

const linkClass =
  "inline-flex min-h-11 items-center text-[15px] text-white/75 transition-colors duration-150 hover-fine:hover:text-white";

/**
 * Rodapé do site — o mesmo em todas as páginas públicas.
 *
 * Numa página de unidade mostra a morada, o telefone e o horário dessa casa
 * (os mesmos dados do JSON-LD, lidos da base de dados). Fora delas lista as
 * duas, cada uma com a sua morada: nunca se misturam.
 */
export async function Footer({ unit = null, units = [], bar = false }: Props) {
  const { dict: t } = await getServerI18n();
  const others = units.filter((u) => u.id !== unit?.id);
  const shown = unit ? [unit] : units;

  // Redes: as da unidade, ou as de todas sem repetir a mesma conta.
  const socialSource = unit ? [unit] : units;
  const socials = [
    ...new Map(
      socialSource
        .flatMap((u) => [
          { href: u.socials?.instagram, label: "Instagram" },
          { href: u.socials?.facebook, label: "Facebook" },
          { href: u.socials?.tiktok, label: "TikTok" },
        ])
        .filter((s): s is { href: string; label: string } => Boolean(s.href))
        .map((s) => [s.href, s] as const),
    ).values(),
  ];

  const nav = [
    { href: "/servicos", label: t.nav.services },
    ...(unit && !unit.loyalty_active
      ? []
      : [
          {
            href: unit ? `/programa?unidade=${unit.slug}` : "/programa",
            label: t.site.footer.loyalty,
          },
        ]),
    ...others.map((u) => ({
      href: `/${u.slug}`,
      label: `${t.header.unitLabel} ${unitNumber(u)}`,
    })),
  ];

  return (
    <footer className="bg-ink text-white">
      <div className="wrap grid gap-12 pb-12 pt-16 lg:grid-cols-[1.2fr_1.4fr_1fr_1fr] lg:gap-10">
        <div>
          <Image
            src="/logo.png"
            alt="Barbearia Of Brothers"
            width={56}
            height={56}
            className="h-12 w-auto brightness-0 invert"
          />
          <p className="mt-5 text-[15px] text-white/65">{t.footer.since}</p>
          <div className="mt-6">
            <LanguageSwitcher />
          </div>
        </div>

        <div className={shown.length > 1 ? "grid gap-8 sm:grid-cols-2" : ""}>
          {shown.map((u) => {
            const phone = u.phone ?? u.whatsapp;
            const hours = summarizeHours(u.hours, t.contato.daysShort);
            return (
              <div key={u.id}>
                <p className="eyebrow !text-white/45">
                  {t.footer.unitLabel} {unitNumber(u)}
                </p>
                <address className="mt-4 space-y-1.5 text-[15px] not-italic leading-relaxed text-white/75">
                  {u.address && <p>{u.address}</p>}
                  {phone && (
                    <p>
                      <ContactLink
                        kind="phone"
                        number={phone}
                        unitId={u.id}
                        source="footer"
                        className="tabular-nums transition-colors duration-150 hover-fine:hover:text-white"
                      >
                        {intlPhone(phone)}
                      </ContactLink>
                    </p>
                  )}
                  {hours && <p className="text-white/50">{hours}</p>}
                </address>
              </div>
            );
          })}
        </div>

        <nav aria-label={t.footer.navigate}>
          <p className="eyebrow !text-white/45">{t.footer.navigate}</p>
          <ul className="mt-3">
            {nav.map((l) => (
              <li key={l.href + l.label}>
                <Link href={l.href} className={linkClass}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="eyebrow !text-white/45">{t.footer.social}</p>
          <ul className="mt-3">
            {socials.map((s) => (
              <li key={s.href}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  {s.label}
                </a>
              </li>
            ))}
            {shown
              .filter((u) => u.whatsapp)
              .map((u) => (
                <li key={u.id}>
                  <ContactLink
                    kind="whatsapp"
                    number={u.whatsapp!}
                    unitId={u.id}
                    source="footer"
                    className={linkClass}
                  >
                    WhatsApp
                    {shown.length > 1 && ` · ${t.header.unitLabel} ${unitNumber(u)}`}
                  </ContactLink>
                </li>
              ))}
          </ul>
        </div>
      </div>

      <FooterBottomBar bar={bar} />
    </footer>
  );
}

/** Copyright e ligações legais. Com `bar`, o espaço em baixo no telemóvel é o
 * da barra fixa de marcação — sem ele a última linha ficava tapada. */
export async function FooterBottomBar({ bar = false }: { bar?: boolean }) {
  const { dict: t } = await getServerI18n();
  const year = String(new Date().getFullYear());

  return (
    <div className="border-t border-white/10">
      <div
        className={`wrap flex flex-col gap-3 pt-6 text-[13.5px] text-white/50 lg:flex-row lg:items-center lg:justify-between lg:pb-6 ${
          bar ? "pb-28" : "pb-8"
        }`}
      >
        <span>© {year} Barbearia Of Brothers</span>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/privacidade" className="inline-flex min-h-11 items-center transition-colors duration-150 hover-fine:hover:text-white">
            {t.footer.privacy}
          </Link>
          <Link href="/termos" className="inline-flex min-h-11 items-center transition-colors duration-150 hover-fine:hover:text-white">
            {t.footer.terms}
          </Link>
          <span>{t.site.footer.madeIn}</span>
        </div>
      </div>
    </div>
  );
}
