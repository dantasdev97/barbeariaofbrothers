"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { CalendarDays } from "lucide-react";
import type { UnitRow } from "@/types/database.types";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { useT } from "@/components/public/locale-provider";
import { ContactLink } from "@/components/public/contact-link";
import { WhatsAppIcon } from "@/components/public/social-icons";

/**
 * Barra fixa de marcação, só no telemóvel.
 *
 * Aparece depois de o visitante passar o topo da página — lá em cima o botão
 * "Marcar agora" já está à vista e duas ações iguais no mesmo ecrã só fazem
 * ruído. Sobe de baixo com a curva de uma gaveta e sai pelo mesmo caminho.
 *
 * É uma transição e não um keyframe: quem anda para cima e para baixo perto
 * do limite interrompe o movimento a meio, e a transição retoma de onde está.
 */
export function BookingBar({ unit }: { unit: UnitRow }) {
  const { t } = useT();
  const pathname = usePathname();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setShown(window.scrollY > 420);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);

  // No carrinho o botão principal é o de encomendar; a barra tapava-o.
  if (!unit.buk_url || pathname.endsWith("/carrinho")) return null;

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden",
        "transition-[transform,opacity] duration-[420ms] ease-drawer",
        shown ? "translate-y-0 opacity-100" : "translate-y-[130%] opacity-0",
      )}
      // Fora do ecrã também sai da ordem de tabulação e dos leitores de ecrã.
      inert={!shown}
    >
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-full bg-ink p-2 shadow-[0_18px_44px_-12px_rgba(19,18,16,0.55)]">
        <a
          href={unit.buk_url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackEvent({ type: "booking_click", unit_id: unit.id, meta: { source: "sticky-bar" } })
          }
          className="btn btn-brand min-h-[3.25rem] flex-1"
        >
          <CalendarDays className="h-5 w-5" />
          {t.site.bar.book}
        </a>
        {unit.whatsapp && (
          <ContactLink
            kind="whatsapp"
            number={unit.whatsapp}
            unitId={unit.id}
            source="sticky-bar"
            aria-label={t.site.bar.whatsapp}
            className="flex h-[3.25rem] w-[3.25rem] shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-transform duration-150 ease-out-strong active:scale-[0.94]"
          >
            <WhatsAppIcon className="h-6 w-6" />
          </ContactLink>
        )}
      </div>
    </div>
  );
}
