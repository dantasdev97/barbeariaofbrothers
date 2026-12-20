"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createMyCard } from "@/lib/loyalty/client-actions";
import { staggerIndex } from "@/lib/motion";
import { cn } from "@/lib/utils";

type UnitLite = { id: string; name: string };

/**
 * Último passo de quem acabou de entrar com o Google.
 *
 * Só há um caminho, e é este: escolher a barbearia. Não existem cartões
 * físicos nem nada para validar — o cartão é o ecrã do telemóvel e nasce
 * aqui, já com o bónus de registo.
 */
export function StartCard({
  units,
  defaultUnitId,
  defaultName,
  autoError,
  misconfigured,
}: {
  units: UnitLite[];
  /** A casa guardada da última visita, se participa no programa. */
  defaultUnitId?: string;
  defaultName: string;
  /**
   * Porque é que o cartão não nasceu sozinho, quando isso foi mesmo um
   * defeito — a barbearia pedida não existir, a base recusar. Perguntar a
   * barbearia a quem chegou sem contexto não conta: isso é o ecrã a fazer o
   * seu trabalho, e enchê-lo de "motivo:" fazia o normal parecer avaria.
   */
  autoError?: string | null;
  /**
   * A lista de barbearias não é a do programa — é a lista toda, porque a
   * consulta por `loyalty_active` falhou (migração em falta). Quem está a ver
   * pode escolher uma barbearia que não participa, e quem gere o site tem de
   * saber que isto está por configurar.
   */
  misconfigured?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [unitId, setUnitId] = useState(
    defaultUnitId && units.some((u) => u.id === defaultUnitId) ? defaultUnitId : (units[0]?.id ?? ""),
  );
  const [name, setName] = useState(defaultName);

  function start() {
    if (!unitId) return toast.error("Escolhe a barbearia.");
    startTransition(async () => {
      const result = await createMyCard(unitId, name);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Cartão criado. Bem-vindo!");
      router.refresh();
    });
  }

  return (
    <div className="mx-auto w-full max-w-[420px] px-5 pb-10 pt-6 sm:pt-12">
      <div className="stagger">
        <header {...staggerIndex(0)}>
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Cartão fidelidade
          </p>
          <h1 className="mt-1 text-[28px] font-bold leading-[1.1] tracking-[-0.03em]">
            Falta só escolher a barbearia
          </h1>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
            O teu cartão é criado na hora e já entra com pontos de boas-vindas.
          </p>
        </header>

        {(autoError || misconfigured) && (
          <div
            {...staggerIndex(1)}
            className="mt-6 rounded-xl border border-border bg-bg-surface p-4 text-left text-[12.5px] leading-relaxed text-muted-foreground"
          >
            <p>
              Devias ter chegado diretamente ao teu cartão. Escolhe a
              barbearia aqui em baixo — funciona à mesma.
            </p>
            {misconfigured && (
              <p className="mt-2 opacity-70">
                A lista abaixo é de todas as barbearias, não só das que estão
                no programa: falta aplicar a configuração da fidelidade.
              </p>
            )}
            {autoError && (
              <p className="mt-2 font-mono text-[11.5px] opacity-70">
                motivo: {autoError}
              </p>
            )}
          </div>
        )}

        <div
          {...staggerIndex(1)}
          className="mt-7"
        >
          <p className="mb-1.5 px-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Onde costumas cortar
          </p>
          <div className="grid gap-2">
            {units.map((u) => {
              const active = unitId === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setUnitId(u.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex min-h-14 items-center gap-3 rounded-xl border px-4 text-left text-[15px]",
                    "transition-[border-color,background-color,transform] duration-150 ease-out-strong active:scale-[0.99]",
                    active
                      ? "border-brand bg-brand/10"
                      : "border-border bg-bg-surface hover-fine:hover:border-brand/40",
                  )}
                >
                  <MapPin
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-brand-ink" : "text-muted-foreground",
                    )}
                  />
                  <span className="font-medium">{u.name}</span>
                  <span
                    className={cn(
                      "ml-auto h-4 w-4 shrink-0 rounded-full border-2 transition-colors duration-150",
                      active ? "border-brand bg-brand" : "border-border",
                    )}
                  />
                </button>
              );
            })}
          </div>

          <label
            htmlFor="start-name"
            className="mt-6 mb-1.5 block text-[13px] font-medium"
          >
            Como queres ser tratado
          </label>
          <Input
            id="start-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="O teu nome"
            autoCapitalize="words"
            className="h-12 text-base"
          />

          <Button
            onClick={start}
            disabled={pending}
            size="lg"
            className="mt-6 h-12 w-full rounded-xl text-[15px] font-semibold"
          >
            {pending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                A criar…
              </>
            ) : (
              "Criar o meu cartão"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
