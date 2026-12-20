import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllUnits, getBarbersByUnit, getUnitBySlug } from "@/lib/data";
import { getCardState } from "@/lib/loyalty/session";
import {
  buildLocalBusinessJsonLd,
  buildUnitMetadata,
  notFoundMetadata,
} from "@/lib/seo";
import { Header } from "@/components/public/header";
import { Footer } from "@/components/public/footer";
import { BookingBar } from "@/components/public/booking-bar";
import { RememberUnit } from "@/components/public/remember-unit";

type Params = { unidade: string };

export async function generateMetadata(
  { params }: { params: Promise<Params> },
): Promise<Metadata> {
  const { unidade } = await params;
  const unit = await getUnitBySlug(unidade);
  // Qualquer caminho desconhecido cai neste segmento dinâmico. Sem noindex
  // explícito o 404 herdava `index: true` + o canonical do root.
  if (!unit) return notFoundMetadata("Unidade não encontrada");
  return buildUnitMetadata(unit);
}

export default async function UnitLayout({
  params,
  children,
}: {
  params: Promise<Params>;
  children: React.ReactNode;
}) {
  const { unidade } = await params;
  const [unit, units, cardState] = await Promise.all([
    getUnitBySlug(unidade),
    getAllUnits(),
    getCardState(),
  ]);
  if (!unit) notFound();

  const barbers = await getBarbersByUnit(unit.id);
  const hasBarbers = barbers.length > 0;
  const jsonLd = buildLocalBusinessJsonLd(unit);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header unit={unit} units={units} hasCard={cardState.hasCard} hasBarbers={hasBarbers} />
      <main className="flex-1">{children}</main>
      <Footer unit={unit} units={units} bar={Boolean(unit.buk_url)} />
      <BookingBar unit={unit} />
      <RememberUnit slug={unit.slug} />
    </>
  );
}
