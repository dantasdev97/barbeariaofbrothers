/* eslint-disable @next/next/no-img-element -- QR gerado no servidor como data URL SVG */
import Image from "next/image";
import { Star } from "lucide-react";

/** Cartaz do balcão. Na impressão ocupa a folha, sem o resto do painel. */
export function ReviewPoster({ qr, unitName, street }: { qr: string; unitName: string; street: string | null }) {
  return (
    <div className="mt-5 rounded-2xl border border-border/70 bg-white px-6 pb-7 pt-6 text-center text-[#0e0a07] shadow-[0_18px_40px_-24px_rgba(15,23,42,0.4)] print:mt-[12vh] print:border-0 print:shadow-none">
      <Image src="/logo.png" alt="" width={56} height={56} className="mx-auto h-14 w-14 print:h-24 print:w-24" />
      <p className="mt-3 font-heading text-[26px] font-bold leading-tight tracking-[-0.02em] print:text-[44px]">
        Gostou do corte?
      </p>
      <p className="mt-1 text-[15px] text-[#0e0a07]/70 print:text-[22px]">Deixe a sua avaliação no Google</p>
      <p aria-hidden className="mt-3 flex justify-center gap-1 text-amber-400">
        {Array.from({ length: 5 }, (_, i) => (
          <Star key={i} className="h-5 w-5 fill-current print:h-8 print:w-8" />
        ))}
      </p>
      <img
        src={qr}
        alt={`QR para avaliar a ${unitName} no Google`}
        width={256}
        height={256}
        className="mx-auto mt-4 h-64 w-64 print:h-[110mm] print:w-[110mm]"
      />
      <p className="mt-3 text-[13px] font-medium text-[#0e0a07]/60 print:text-[18px]">
        Aponte a câmara do telemóvel
      </p>
      <p className="mt-4 text-[15px] font-semibold print:text-[22px]">{unitName}</p>
      {street && <p className="text-[13px] text-[#0e0a07]/60 print:text-[16px]">{street}</p>}
    </div>
  );
}
