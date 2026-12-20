import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Acesso administrativo",
  robots: { index: false, follow: false },
  // Sem isto herdava o canonical do root layout e declarava-se como homepage.
  alternates: { canonical: null },
};

/**
 * Entrada do painel (staff). O mesmo tema do painel — branco, cantos
 * contidos — para a passagem do login para dentro não parecer outro site.
 */
export default function LoginPage() {
  return (
    <main className="client-app flex min-h-[100dvh] flex-col bg-background">
      <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col px-5 pb-10 pt-[max(1rem,env(safe-area-inset-top))] sm:justify-center">
        <Link
          href="/"
          className="-ml-2 inline-flex min-h-11 items-center self-start rounded-lg pl-1 pr-2 text-[15px] text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground"
        >
          <ChevronLeft aria-hidden className="h-5 w-5" />
          Voltar ao site
        </Link>

        <div className="page-enter mt-6 sm:mt-3">
          <Image
            src="/logo.png"
            alt="Barbearia Of Brothers"
            width={576}
            height={433}
            className="h-12 w-auto"
            priority
          />
          <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Painel
          </p>
          <h1 className="mt-1 text-[28px] font-bold leading-[1.1] tracking-[-0.03em]">
            Iniciar sessão
          </h1>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
            Para a equipa da barbearia. És cliente?{" "}
            <Link href="/entrar" className="font-medium text-brand-ink underline-offset-2 hover-fine:hover:underline">
              Entra no teu cartão
            </Link>
            .
          </p>

          <div className="mt-7">
            <Suspense fallback={<div className="h-52 animate-pulse rounded-2xl bg-muted" />}>
              <LoginForm />
            </Suspense>
          </div>
        </div>
      </div>
    </main>
  );
}
