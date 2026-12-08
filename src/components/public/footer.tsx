import Image from "next/image";
import Link from "next/link";
import { MapPin, MessageCircle, Phone } from "lucide-react";
import type { UnitRow } from "@/types/database.types";
import { formatPhonePT } from "@/lib/utils";
import { getServerI18n } from "@/lib/i18n/server";
import { summarizeHours } from "@/lib/unit-info";
import { ContactLink } from "@/components/public/contact-link";
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
} from "@/components/public/social-icons";

type Props = { unit: UnitRow; hasBarbers?: boolean };

export async function Footer({ unit, hasBarbers = false }: Props) {
  const { dict: t } = await getServerI18n();
  const base = `/${unit.slug}`;
  const unitNum =
    unit.name.replace(/\D/g, "") || unit.slug.replace(/\D/g, "") || "1";
  // Horário lido da base de dados. Era uma frase fixa no dicionário, que
  // deixaria de bater certo no dia em que o horário mudasse no admin.
  const hours = summarizeHours(unit.hours, t.contato.daysShort);
  // O número de contacto da unidade é o do WhatsApp quando não há fixo.
  const phone = unit.phone ?? unit.whatsapp;
  const nav = [
    { href: base, label: t.nav.home },
    // Página geral de serviços: liga as páginas de unidade às de serviço.
    { href: "/servicos", label: t.nav.services },
    ...(hasBarbers ? [{ href: `${base}/barbeiros`, label: t.nav.team }] : []),
    { href: `${base}/contato`, label: t.nav.contact },
  ];

  return (
    <footer className="mt-0 bg-[#0b1115]">
      {/* ── 4-col grid ── */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-4">
        {/* Brand */}
        <div>
          <Image
            src="/logo.png"
            alt="Barbearia Of Brothers"
            width={56}
            height={56}
            className="h-14 w-auto brightness-0 invert"
          />
          <p className="mt-4 text-[13px] text-white/60">
            {t.footer.since}
          </p>
        </div>

        {/* Unit info */}
        <div>
          <h2 className="mb-3 font-heading text-[14px] font-semibold uppercase tracking-wider text-white">
            {t.footer.unitLabel} {unitNum}
          </h2>
          <ul className="space-y-2 text-sm text-white/70">
            {unit.address && (
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span>{unit.address}</span>
              </li>
            )}
            {phone && (
              <li>
                <ContactLink
                  kind="phone"
                  number={phone}
                  unitId={unit.id}
                  source="footer"
                  className="flex items-center gap-2 transition-colors duration-150 hover-fine:hover:text-brand"
                >
                  <Phone className="h-4 w-4 text-brand" />
                  {formatPhonePT(phone)}
                </ContactLink>
              </li>
            )}
            {unit.whatsapp && (
              <li>
                <ContactLink
                  kind="whatsapp"
                  number={unit.whatsapp}
                  unitId={unit.id}
                  source="footer"
                  className="flex items-center gap-2 transition-colors duration-150 hover-fine:hover:text-brand"
                >
                  <MessageCircle className="h-4 w-4 text-brand" />
                  WhatsApp
                </ContactLink>
              </li>
            )}
            {hours && <li className="pt-1 text-white/50">{hours}</li>}
          </ul>
        </div>

        {/* Navigation */}
        <div>
          <h2 className="mb-3 font-heading text-[14px] font-semibold uppercase tracking-wider text-white">
            {t.footer.navigate}
          </h2>
          <ul className="space-y-2 text-sm text-white/70">
            {nav.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="transition-colors duration-150 hover-fine:hover:text-brand"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Social */}
        <div>
          <h2 className="mb-3 font-heading text-[14px] font-semibold uppercase tracking-wider text-white">
            {t.footer.social}
          </h2>
          <div className="flex gap-2">
            {unit.socials?.instagram && (
              <a
                href={unit.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors duration-150 hover:bg-brand hover:text-[#1a1410]"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
            )}
            {unit.socials?.facebook && (
              <a
                href={unit.socials.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors duration-150 hover:bg-brand hover:text-[#1a1410]"
              >
                <FacebookIcon className="h-4 w-4" />
              </a>
            )}
            {unit.socials?.tiktok && (
              <a
                href={unit.socials.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors duration-150 hover:bg-brand hover:text-[#1a1410]"
              >
                <TikTokIcon className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </div>

      <FooterBottomBar />
    </footer>
  );
}

/**
 * Barra inferior — copyright e ligações legais. Não depende de unidade nenhuma,
 * por isso a homepage (que não tem unidade) reutiliza-a tal como está.
 */
export async function FooterBottomBar() {
  const { dict: t } = await getServerI18n();

  return (
    <div className="border-t border-white/8">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-[13px] text-white/60 sm:flex-row sm:px-6">
        <span>
          {t.footer.rights.replace("{year}", String(new Date().getFullYear()))}
        </span>
        <div className="flex items-center gap-4">
          <Link href="/privacidade" className="transition-colors duration-150 hover:text-white">{t.footer.privacy}</Link>
          <Link href="/termos" className="transition-colors duration-150 hover:text-white">{t.footer.terms}</Link>
          <span>{t.footer.madeIn}</span>
        </div>
      </div>
    </div>
  );
}
