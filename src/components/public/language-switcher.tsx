"use client";

import { useRouter } from "next/navigation";
import { Check, Globe } from "lucide-react";
import {
  LOCALES,
  LOCALE_FLAGS,
  LOCALE_LABELS,
  setLocaleCookie,
  type Locale,
} from "@/lib/i18n/config";
import { useT } from "@/components/public/locale-provider";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

/**
 * Seletor de idioma. Vive no rodapé: quem precisa dele procura-o uma vez, e
 * no cabeçalho ocupava o lugar de coisas que se usam em todas as visitas.
 */
export function LanguageSwitcher() {
  const router = useRouter();
  const { locale, t } = useT();

  function switchLocale(next: Locale) {
    if (next === locale) return;
    setLocaleCookie(next);
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-[14px] font-medium text-white/80 transition-[border-color,color,transform] duration-150 ease-out-strong active:scale-[0.97] hover-fine:hover:border-white/40 hover-fine:hover:text-white"
        aria-label={t.header.language}
      >
        <Globe className="h-4 w-4" />
        {LOCALE_LABELS[locale]}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-48 rounded-2xl p-1.5">
        {LOCALES.map((l) => (
          <DropdownMenuItem
            key={l}
            onClick={() => switchLocale(l)}
            className="flex min-h-10 items-center justify-between gap-2 rounded-xl px-3"
          >
            <span className="flex items-center gap-2">
              <span aria-hidden="true">{LOCALE_FLAGS[l]}</span>
              {LOCALE_LABELS[l]}
            </span>
            {l === locale ? <Check className="h-4 w-4 text-brand-ink" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
