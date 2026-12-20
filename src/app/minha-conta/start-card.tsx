"use client";

import { useId, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Gift, Loader2, MapPin } from "lucide-react";
import { LoyaltyCard } from "@/components/cliente/loyalty-card";
import { createMyCard } from "@/lib/loyalty/client-actions";
import { cn } from "@/lib/utils";

type UnitLite = {
  id: string;
  name: string;
  /** Pontos de boas-vindas desta barbearia (0 quando o bónus está desligado). */
  welcome: number;
};

const NAME_MAX = 60;

/**
 * Último passo de quem acabou de entrar: criar o cartão.
 *
 * Em vez de um formulário solto, a pessoa já está "no cartão": vê-o por trás,
 * com o nome que escreve e os pontos com que vai começar, e a janela por cima
 * só pede o que falta. Quando só há uma barbearia no programa não há escolha
 * a fazer, e a lista desaparece.
 *
 * Acessibilidade: a escolha é um grupo de rádios nativos (setas do teclado,
 * leitores de ecrã), o nome tem etiqueta e ajuda ligadas ao campo, o estado
 * de "a criar" é anunciado, e o cartão de fundo é só decoração (aria-hidden),
 * porque tudo o que mostra está também escrito na janela.
 */
export function StartCard({
  units,
  defaultUnitId,
  defaultName,
  backHref,
  autoError,
  misconfigured,
}: {
  units: UnitLite[];
  /** A casa guardada da última visita, se participa no programa. */
  defaultUnitId?: string;
  defaultName: string;
  /** "Agora não": volta à barbearia. */
  backHref: string;
  /**
   * Porque é que o cartão não nasceu sozinho, quando isso foi mesmo um
   * defeito (a barbearia pedida não existir, a base recusar).
   */
  autoError?: string | null;
  /** A lista é a de todas as barbearias: falta configurar a fidelidade. */
  misconfigured?: boolean;
}) {
  const router = useRouter();
  const ids = useId();
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);
  const [unitId, setUnitId] = useState(
    defaultUnitId && units.some((u) => u.id === defaultUnitId)
      ? defaultUnitId
      : (units[0]?.id ?? ""),
  );
  const [name, setName] = useState(defaultName.slice(0, NAME_MAX));

  const unit = units.find((u) => u.id === unitId) ?? null;
  const welcome = unit?.welcome ?? 0;
  const single = units.length === 1;
  const busy = pending || done;

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (!unitId) return toast.error("Escolhe a barbearia.");
    startTransition(async () => {
      const result = await createMyCard(unitId, name.trim());
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      // A janela desce, o brilho passa no cartão, e só depois chega o cartão
      // verdadeiro: o momento de "é meu" não fica cortado pelo refresh.
      setDone(true);
      window.setTimeout(() => router.refresh(), 900);
    });
  }

  return (
    <div className="mx-auto w-full max-w-[440px] px-4 pb-8 pt-5 sm:pt-10">
      {/* O cartão que vai nascer. Decorativo: a mesma informação está escrita
       * na janela, e um leitor de ecrã não precisa de a ouvir duas vezes. */}
      <div aria-hidden className="start-preview pointer-events-none relative select-none">
        <LoyaltyCard
          name={name.trim() || "O teu nome"}
          unitName={unit?.name ?? null}
          balance={welcome}
          qrDataUrl={null}
          nextReward={null}
          bookingUrl={null}
          celebrateKey={done ? 1 : 0}
          className={cn(
            "transition-[transform,filter] duration-500 ease-out-strong",
            done ? "scale-100" : "scale-[0.96] saturate-[0.85]",
          )}
        />
        {!done && (
          <span className="absolute right-4 top-4 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/80 backdrop-blur-md">
            Pré-visualização
          </span>
        )}
      </div>

      <section
        aria-labelledby={`${ids}-title`}
        className={cn(
          "start-sheet relative z-10 -mt-5 rounded-[28px] border border-border bg-background px-5 pb-5 pt-3",
          "shadow-[0_-18px_50px_-22px_rgba(19,18,16,0.35)]",
          "transition-[transform,opacity] duration-500 ease-out-strong",
          done && "pointer-events-none translate-y-8 opacity-0",
        )}
      >
        {/* Pega: diz "isto é uma janela por cima", como nas folhas do iOS. */}
        <div aria-hidden className="mx-auto h-1.5 w-10 rounded-full bg-border" />

        <h1
          id={`${ids}-title`}
          className="mt-4 text-[26px] font-bold leading-[1.1] tracking-[-0.03em]"
        >
          Cria o teu cartão
        </h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
          É grátis e fica pronto na hora.
          {welcome > 0 && (
            <>
              {" "}
              Começas já com{" "}
              <strong className="font-semibold text-foreground">{welcome} pontos</strong>.
            </>
          )}
        </p>

        {(autoError || misconfigured) && (
          <div
            role="note"
            className="mt-4 rounded-2xl bg-bg-surface p-3.5 text-[13px] leading-relaxed text-muted-foreground"
          >
            <p>Não conseguimos criar o cartão sozinhos. Confirma aqui em baixo e funciona.</p>
            {misconfigured && (
              <p className="mt-1.5 opacity-80">
                A lista mostra todas as barbearias: falta ligar a fidelidade no painel.
              </p>
            )}
            {autoError && <p className="mt-1.5 font-mono text-[11.5px] opacity-70">{autoError}</p>}
          </div>
        )}

        <form onSubmit={start} className="mt-5" noValidate>
          {single && unit ? (
            <div className="flex min-h-14 items-center gap-3 rounded-2xl bg-bg-surface px-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/15 text-brand-ink">
                <MapPin aria-hidden className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0">
                <span className="block text-[12px] text-muted-foreground">A tua barbearia</span>
                <span className="block truncate text-[15px] font-semibold">{unit.name}</span>
              </span>
              <Check aria-hidden className="ml-auto h-5 w-5 shrink-0 text-brand-ink" />
            </div>
          ) : (
            <fieldset>
              <legend className="mb-2 text-[14px] font-semibold">Onde costumas cortar?</legend>
              <div className="grid gap-2">
                {units.map((u) => {
                  const active = unitId === u.id;
                  return (
                    <label
                      key={u.id}
                      className={cn(
                        "flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border px-4 text-[15px]",
                        "transition-[border-color,background-color,transform] duration-150 ease-out-strong active:scale-[0.99]",
                        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/60",
                        active
                          ? "border-brand bg-brand/10"
                          : "border-border bg-background hover-fine:hover:border-brand/40",
                      )}
                    >
                      <input
                        type="radio"
                        name="unit"
                        value={u.id}
                        checked={active}
                        onChange={() => setUnitId(u.id)}
                        className="sr-only"
                      />
                      <MapPin
                        aria-hidden
                        className={cn("h-4 w-4 shrink-0", active ? "text-brand-ink" : "text-muted-foreground")}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{u.name}</span>
                        {u.welcome > 0 && (
                          <span className="block text-[12.5px] text-muted-foreground">
                            +{u.welcome} pontos de boas-vindas
                          </span>
                        )}
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          "grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors duration-150",
                          active ? "border-brand bg-brand text-ink" : "border-border",
                        )}
                      >
                        {active && <Check className="h-3 w-3" strokeWidth={3} />}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          <label htmlFor={`${ids}-name`} className="mt-5 block text-[14px] font-semibold">
            Nome no cartão
          </label>
          <input
            id={`${ids}-name`}
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, NAME_MAX))}
            placeholder="O teu nome"
            autoComplete="name"
            autoCapitalize="words"
            enterKeyHint="done"
            maxLength={NAME_MAX}
            aria-describedby={`${ids}-name-hint`}
            className="mt-1.5 h-[52px] w-full rounded-2xl border border-border bg-background px-4 text-base outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground/70 focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
          <p id={`${ids}-name-hint`} className="mt-1.5 text-[12.5px] text-muted-foreground">
            É assim que a equipa te vai chamar. Podes mudar depois.
          </p>

          <button type="submit" disabled={busy} className="btn btn-brand mt-6 w-full">
            {busy ? (
              <>
                <Loader2 aria-hidden className="h-[18px] w-[18px] animate-spin" />
                A criar o teu cartão…
              </>
            ) : (
              <>
                <Gift aria-hidden className="h-[18px] w-[18px]" />
                {welcome > 0 ? `Criar e ganhar ${welcome} pontos` : "Criar o meu cartão"}
              </>
            )}
          </button>

          <Link
            href={backHref}
            className="mt-2 flex min-h-11 items-center justify-center rounded-xl text-[14px] font-medium text-muted-foreground transition-colors hover-fine:hover:text-foreground"
          >
            Agora não
          </Link>
        </form>

        <p aria-live="polite" className="sr-only">
          {pending ? "A criar o teu cartão." : done ? "Cartão criado." : ""}
        </p>
      </section>
    </div>
  );
}
