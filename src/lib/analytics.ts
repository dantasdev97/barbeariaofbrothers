import type { EventType } from "@/types/database.types";

type TrackPayload = {
  type: EventType;
  unit_id?: string | null;
  ref_id?: string | null;
  meta?: Record<string, unknown>;
};

/**
 * Eventos que contam como intenção de contacto/marcação e seguem também para o
 * GA4, para poderem ser marcados como "eventos-chave" (conversões) no Google
 * Analytics e importados para o Google Ads.
 */
const GA_EVENTS: Partial<Record<EventType, string>> = {
  booking_click: "booking_click",
  phone_click: "phone_click",
  whatsapp_click: "whatsapp_click",
  whatsapp_checkout: "whatsapp_checkout",
  loyalty_click: "loyalty_click",
};

type Gtag = (command: "event", name: string, params: Record<string, unknown>) => void;

/**
 * Só envia para o GA4 se o `gtag` existir — e ele só é carregado depois de o
 * visitante aceitar os cookies (ver cookie-banner). Sem consentimento, nada sai
 * para a Google.
 */
function forwardToGa(payload: TrackPayload) {
  const name = GA_EVENTS[payload.type];
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  if (!name || typeof gtag !== "function") return;
  gtag("event", name, {
    unit_id: payload.unit_id ?? undefined,
    source: (payload.meta?.source as string | undefined) ?? undefined,
    // Garante o envio mesmo quando o clique abre outra página (Buk, WhatsApp).
    transport_type: "beacon",
  });
}

/**
 * Eventos só para o GA4, sem registo na base de dados (não precisam de migração
 * à constraint `events_type_check`). Para cliques que interessam ao SEO local
 * mas não ao painel: direções no Maps e avaliações no Google.
 *
 * Como o `forwardToGa`, não faz nada sem consentimento de cookies.
 */
export function trackGaEvent(name: string, params: Record<string, string | undefined> = {}) {
  if (typeof window === "undefined") return;
  try {
    const gtag = (window as unknown as { gtag?: Gtag }).gtag;
    if (typeof gtag !== "function") return;
    gtag("event", name, { ...params, transport_type: "beacon" });
  } catch {
    // o GA nunca pode partir a página
  }
}

/**
 * Browser-side event tracker. Fire-and-forget POST to /api/analytics.
 * Uses sendBeacon when available so it survives page navigations.
 */
export function trackEvent(payload: TrackPayload) {
  if (typeof window === "undefined") return;
  try {
    forwardToGa(payload);
  } catch {
    // o GA nunca pode partir a página
  }
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/analytics", blob);
      return;
    }
    void fetch("/api/analytics", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    });
  } catch {
    // best-effort, never block UI
  }
}
