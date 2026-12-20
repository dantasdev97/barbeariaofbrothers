import type { Metadata } from "next";
import Link from "next/link";
import { notFoundMetadata } from "@/lib/seo";
import { ALL_UNITS_HREF } from "@/lib/unit-memory";
import { ForgetMissingUnit } from "@/components/public/remember-unit";

export const metadata: Metadata = notFoundMetadata();

export default function NotFound() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-6 text-center">
      <p className="rise eyebrow">Erro 404</p>
      <h1 className="rise display-1 mt-4" style={{ "--i": 1 } as React.CSSProperties}>
        Esta página
        <br />
        não existe.
      </h1>
      <p className="rise lead mt-5 max-w-md" style={{ "--i": 2 } as React.CSSProperties}>
        O endereço pode ter mudado. As duas barbearias estão na página inicial.
      </p>
      <ForgetMissingUnit />
      <Link href={ALL_UNITS_HREF} className="rise btn btn-ink mt-8" style={{ "--i": 3 } as React.CSSProperties}>
        Escolher barbearia
      </Link>
    </div>
  );
}
