import "server-only";

import QRCode from "qrcode";
import type { UnitRow } from "@/types/database.types";
import { getWriteReviewUrls } from "@/lib/google-reviews";

export type ReviewLink = {
  url: string;
  /** `manual`: colado em Configurações. `google`: encontrado pela Places API. */
  source: "manual" | "google";
  /** QR em SVG, como data URL — pronto para um `<img>`. */
  qr: string;
};

/** QR em SVG: nítido em qualquer tamanho, no ecrã e impresso. */
export async function reviewQr(url: string): Promise<string> {
  const svg = await QRCode.toString(url, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#0e0a07", light: "#ffffff" },
  });
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Link de avaliação de cada unidade: o que foi colado em Configurações ganha;
 * sem ele, o que a Places API encontrar. Unidades sem nenhum ficam de fora.
 */
export async function getReviewLinks(units: UnitRow[]): Promise<Record<string, ReviewLink>> {
  const manual = units.filter((u) => u.socials?.google_review);
  const rest = units.filter((u) => !u.socials?.google_review);
  const auto = rest.length ? await getWriteReviewUrls(rest) : {};

  const pairs: [string, ReviewLink["source"], string][] = [
    ...manual.map((u) => [u.id, "manual", u.socials!.google_review!] as [string, "manual", string]),
    ...Object.entries(auto).map(([id, url]) => [id, "google", url] as [string, "google", string]),
  ];
  const links = await Promise.all(
    pairs.map(async ([id, source, url]) => [id, { url, source, qr: await reviewQr(url) }] as const),
  );
  return Object.fromEntries(links);
}
