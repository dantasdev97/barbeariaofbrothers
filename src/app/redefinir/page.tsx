import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ChevronLeft } from "lucide-react";
import { getAllUnits } from "@/lib/data";
import { UNIT_COOKIE } from "@/lib/unit-memory";
import { ClientShell } from "@/components/cliente/client-shell";
import { ResetForm } from "./reset-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nova palavra-passe",
  robots: { index: false, follow: false },
};

export default async function RedefinirPage() {
  const [units, jar] = await Promise.all([getAllUnits(), cookies()]);
  const saved = jar.get(UNIT_COOKIE)?.value;
  const shellUnit = units.find((u) => u.slug === saved) ?? units[0] ?? null;

  const content = (
    <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col px-5 pb-10 pt-4 sm:justify-center sm:pt-12">
      <Link
        href="/entrar"
        className="-ml-2 inline-flex min-h-11 items-center self-start rounded-lg pl-1 pr-2 text-[15px] text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground"
      >
        <ChevronLeft aria-hidden className="h-5 w-5" />
        Entrar
      </Link>
      <div className="page-enter mt-3">
        <Image src="/logo.png" alt="" width={576} height={433} className="h-11 w-auto" priority />
        <h1 className="mt-5 text-[28px] font-bold leading-[1.1] tracking-[-0.03em]">
          Palavra-passe nova
        </h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
          Depois de guardar, entras diretamente no teu cartão.
        </p>

        <ResetForm />
      </div>
    </div>
  );

  if (!shellUnit) return <main className="client-app flex flex-1 flex-col">{content}</main>;

  return (
    <ClientShell unit={shellUnit} units={units} app>
      {content}
    </ClientShell>
  );
}
