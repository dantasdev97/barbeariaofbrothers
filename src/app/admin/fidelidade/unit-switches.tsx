"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Store } from "lucide-react";
import { ListGroup } from "@/components/admin/grouped-list";
import { Switch } from "@/components/admin/form-bits";
import { setUnitLoyaltyActive } from "@/lib/loyalty/actions";
import { staggerIndex } from "@/lib/motion";
import { cn } from "@/lib/utils";

type UnitLite = { id: string; name: string; loyalty_active: boolean };

/**
 * Ligar e desligar o programa de pontos em cada unidade, no topo da
 * Fidelidade (antes estava escondido dentro de "Bónus").
 *
 * Desligada, a unidade deixa de mostrar no site o ícone do cartão no
 * cabeçalho, a secção de pontos, o ranking e o link do programa no rodapé.
 * Os cartões, os pontos e o histórico ficam todos guardados: voltar a ligar
 * repõe tudo. Por isso não há confirmação antes, mas há "Desfazer" depois.
 */
export function UnitProgramSwitches({ units }: { units: UnitLite[] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [on, setOn] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(units.map((u) => [u.id, u.loyalty_active])),
  );
  const [busy, setBusy] = useState<string | null>(null);

  function change(unit: UnitLite, next: boolean) {
    // O interruptor responde ao toque; o servidor confirma a seguir.
    setOn((prev) => ({ ...prev, [unit.id]: next }));
    setBusy(unit.id);
    startTransition(async () => {
      try {
        await setUnitLoyaltyActive(unit.id, next);
        router.refresh();
        toast.success(
          next ? `${unit.name}: programa ligado.` : `${unit.name}: programa desligado.`,
          next
            ? undefined
            : { action: { label: "Desfazer", onClick: () => change(unit, true) } },
        );
      } catch (err) {
        setOn((prev) => ({ ...prev, [unit.id]: !next }));
        toast.error(err instanceof Error ? err.message : "Não foi possível guardar.");
      } finally {
        setBusy(null);
      }
    });
  }

  if (!units.length) return null;

  return (
    <ListGroup label="Programa por unidade">
      {units.map((u, i) => {
        const active = on[u.id];
        return (
          <li
            key={u.id}
            {...staggerIndex(i)}
            className={cn("flex min-h-[64px] items-center gap-3 px-4 py-3", i > 0 && "border-t border-border/60")}
          >
            <span
              aria-hidden
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-colors duration-200",
                active ? "bg-brand/15 text-brand-ink" : "bg-background text-muted-foreground",
              )}
            >
              <Store className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0 flex-1">
              <p id={`prog-${u.id}`} className="truncate text-[15px] font-semibold leading-snug">
                {u.name}
              </p>
              <p className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">
                {active
                  ? "Ligado · cartão, pontos e ranking no site"
                  : "Desligado · sem ícone do cartão nem pontos no site"}
              </p>
            </div>
            <Switch
              checked={active}
              disabled={busy === u.id}
              onChange={(next) => change(u, next)}
              label={`Programa de pontos em ${u.name}`}
            />
          </li>
        );
      })}
    </ListGroup>
  );
}
