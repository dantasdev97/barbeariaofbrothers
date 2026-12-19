"use client";

import { usePathname } from "next/navigation";
import { PageLoading } from "@/components/page-loading";

/**
 * Esqueleto da lista de clientes.
 *
 * A página só desenha depois de ter clientes, saldos e últimas visitas. Em
 * vez do carregamento genérico, mostra-se já a forma do que vem — título,
 * busca e linhas — e nada salta quando os dados chegam.
 *
 * Este `loading` cobre também as rotas filhas (`/clientes/[id]`, `/novo`),
 * que não têm a forma de uma lista: aí fica o carregamento genérico.
 */
const block = "rounded-md bg-muted motion-safe:animate-pulse";

export default function Loading() {
  const pathname = usePathname();
  if (pathname !== "/admin/clientes") return <PageLoading />;
  return (
    <div aria-busy="true" aria-label="A carregar clientes">
      <div className="mb-5 flex items-end justify-between gap-4 sm:mb-7">
        <div>
          <div className="font-heading text-[32px] font-bold leading-[1.05] tracking-[-0.025em] sm:text-[34px]">
            Clientes
          </div>
          <div className={`${block} mt-2 h-4 w-48`} />
        </div>
        <div className={`${block} h-10 w-32 rounded-[10px]`} />
      </div>
      <div className={`${block} mb-3 h-11 w-full rounded-md`} />
      <div className="mb-4 flex gap-1.5">
        {[64, 96, 110].map((w) => (
          <div key={w} className={`${block} h-9 rounded-full`} style={{ width: w }} />
        ))}
      </div>
      <ul className="overflow-hidden rounded-[20px] border border-border/70 bg-bg-surface">
        {Array.from({ length: 9 }, (_, i) => (
          <li key={i} className="flex items-center gap-3 border-t border-border/60 px-4 py-3 first:border-t-0">
            <div className={`${block} h-10 w-10 shrink-0 rounded-full`} />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className={`${block} h-3.5 w-2/5`} />
              <div className={`${block} h-3 w-3/5`} />
            </div>
            <div className={`${block} h-5 w-14 rounded-full`} />
          </li>
        ))}
      </ul>
    </div>
  );
}
