"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/admin/form-bits";
import { RowIcon } from "@/components/admin/grouped-list";
import { InstagramIcon } from "@/components/public/social-icons";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/admin/page-header";
import { staggerIndex } from "@/lib/motion";
import { saveLoyaltyBonuses, setUnitLoyaltyActive } from "@/lib/loyalty/actions";
import type { LoyaltyBonusRow, UnitRow } from "@/types/database.types";

type UnitLite = Pick<UnitRow, "id" | "name" | "slug" | "loyalty_active">;

type BonusState = {
  points: string;
  active: boolean;
};

type UnitBonusState = {
  signup: BonusState;
  instagram: BonusState;
};

function initialState(unitId: string, bonuses: LoyaltyBonusRow[]): UnitBonusState {
  const signup = bonuses.find((b) => b.unit_id === unitId && b.kind === "signup");
  const instagram = bonuses.find((b) => b.unit_id === unitId && b.kind === "instagram");
  return {
    signup: { points: String(signup?.points ?? 10), active: signup?.active ?? true },
    instagram: { points: String(instagram?.points ?? 15), active: instagram?.active ?? true },
  };
}

/**
 * Os bónus de registo e Instagram deixaram de estar fixos no código
 * (0008_editable_bonus_points.sql) — cada unidade tem a sua linha, editável
 * aqui. Sem lista/diálogo como serviços e recompensas: são só duas
 * quantidades fixas por unidade, um cartão por unidade chega.
 */
export function BonusManager({
  bonuses,
  units,
}: {
  bonuses: LoyaltyBonusRow[];
  units: UnitLite[];
}) {
  const router = useRouter();
  const [state, setState] = useState<Record<string, UnitBonusState>>(() =>
    Object.fromEntries(units.map((u) => [u.id, initialState(u.id, bonuses)])),
  );
  /** O que está gravado, para saber se há alterações por guardar. */
  const [saved, setSaved] = useState<Record<string, UnitBonusState>>(() =>
    Object.fromEntries(units.map((u) => [u.id, initialState(u.id, bonuses)])),
  );
  const [pendingUnit, setPendingUnit] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  /** Estado local do interruptor, para responder ao toque sem esperar o servidor. */
  const [loyaltyOn, setLoyaltyOn] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(units.map((u) => [u.id, u.loyalty_active])),
  );
  const [togglingUnit, setTogglingUnit] = useState<string | null>(null);

  function toggleLoyalty(unitId: string, next: boolean) {
    setLoyaltyOn((prev) => ({ ...prev, [unitId]: next }));
    setTogglingUnit(unitId);
    startTransition(async () => {
      try {
        await setUnitLoyaltyActive(unitId, next);
        toast.success(next ? "Unidade no programa." : "Unidade fora do programa.");
        router.refresh();
      } catch (err) {
        // Repõe o visto: não deve ficar a dizer que gravou quando não gravou.
        setLoyaltyOn((prev) => ({ ...prev, [unitId]: !next }));
        toast.error(err instanceof Error ? err.message : "Falhou.");
      } finally {
        setTogglingUnit(null);
      }
    });
  }

  function update(unitId: string, kind: "signup" | "instagram", patch: Partial<BonusState>) {
    setState((prev) => ({
      ...prev,
      [unitId]: { ...prev[unitId], [kind]: { ...prev[unitId][kind], ...patch } },
    }));
  }

  function save(unitId: string) {
    const unitState = state[unitId];
    const signupPoints = Number(unitState.signup.points);
    const instagramPoints = Number(unitState.instagram.points);
    if (!Number.isInteger(signupPoints) || signupPoints <= 0) {
      return toast.error("Pontos de registo deve ser > 0.");
    }
    if (!Number.isInteger(instagramPoints) || instagramPoints <= 0) {
      return toast.error("Pontos de Instagram deve ser > 0.");
    }

    setPendingUnit(unitId);
    startTransition(async () => {
      try {
        await saveLoyaltyBonuses({
          unit_id: unitId,
          signup: { points: signupPoints, active: unitState.signup.active },
          instagram: { points: instagramPoints, active: unitState.instagram.active },
        });
        setSaved((prev) => ({ ...prev, [unitId]: unitState }));
        toast.success("Bónus guardados.");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Falhou.");
      } finally {
        setPendingUnit(null);
      }
    });
  }

  return (
    <div>
      <PageHeader
        title="Bónus"
        description="Pontos de boas-vindas ao criar conta e por seguir no Instagram — por unidade."
      />

      <div className="stagger grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        {units.map((u, i) => {
          const unitState = state[u.id];
          const isPending = pendingUnit === u.id;
          const on = loyaltyOn[u.id] ?? true;
          const dirty = !sameState(unitState, saved[u.id]);
          return (
            <section
              key={u.id}
              {...staggerIndex(i)}
              aria-labelledby={`bonus-${u.id}`}
              className="overflow-hidden rounded-2xl border border-border/70 bg-bg-surface"
            >
              {/* Tira a unidade do cartão fidelidade sem a tirar do site: ela
               * continua com página, barbeiros e produtos. */}
              <header className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                <div className="min-w-0 flex-1">
                  <h2
                    id={`bonus-${u.id}`}
                    className="truncate font-heading text-[15px] font-semibold tracking-tight"
                  >
                    {u.name}
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                    {on ? "No cartão fidelidade" : "Fora do cartão fidelidade"}
                  </p>
                </div>
                <Switch
                  checked={on}
                  disabled={togglingUnit === u.id}
                  onChange={(next) => toggleLoyalty(u.id, next)}
                  label={`${u.name} no cartão fidelidade`}
                />
              </header>

              {/* Fora do programa os bónus não se aplicam: recolhem, como as
               * opções de um interruptor desligado nos Ajustes. Os valores
               * ficam guardados para quando a unidade voltar. */}
              <div
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-[380ms] ease-drawer",
                  on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                )}
                inert={!on}
              >
                <div className="min-h-0 overflow-hidden">
                  <ul className="divide-y divide-border/60 border-t border-border/70">
                    <BonusRow
                      id={`signup-${u.id}`}
                      icon={<UserPlus />}
                      title="Registo"
                      hint="Ao criar conta"
                      value={unitState.signup}
                      onChange={(patch) => update(u.id, "signup", patch)}
                    />
                    <BonusRow
                      id={`instagram-${u.id}`}
                      icon={<InstagramIcon />}
                      title="Instagram"
                      hint="Ao seguir a página"
                      value={unitState.instagram}
                      onChange={(patch) => update(u.id, "instagram", patch)}
                    />
                  </ul>
                  <footer className="flex items-center justify-between gap-3 border-t border-border/70 px-4 py-3 sm:px-5">
                    <p
                      aria-live="polite"
                      className={cn(
                        "flex items-center gap-1.5 text-[12.5px] transition-colors duration-200",
                        dirty ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "h-1.5 w-1.5 rounded-full transition-colors duration-200",
                          dirty ? "bg-brand" : "bg-emerald-500",
                        )}
                      />
                      {dirty ? "Alterações por guardar" : "Guardado"}
                    </p>
                    <Button
                      onClick={() => save(u.id)}
                      disabled={!dirty || isPending}
                      className="bg-brand text-primary-foreground hover:bg-brand-hover"
                    >
                      {isPending ? "A guardar…" : "Guardar"}
                    </Button>
                  </footer>
                </div>
              </div>

              {!on && (
                <p className="animate-enter-up border-t border-border/70 bg-background px-4 py-3 text-[12.5px] leading-relaxed text-muted-foreground sm:px-5">
                  Não aparece a quem cria conta e o staff não pode lançar pontos
                  aqui. Os bónus ficam guardados para quando voltar.
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function sameState(a: UnitBonusState, b: UnitBonusState | undefined) {
  if (!b) return true;
  return (
    a.signup.points === b.signup.points &&
    a.signup.active === b.signup.active &&
    a.instagram.points === b.instagram.points &&
    a.instagram.active === b.instagram.active
  );
}

/**
 * Uma linha de bónus: ícone, o que é, os pontos e o interruptor.
 *
 * Desligado, o campo fica esbatido mas editável — dá para acertar o valor
 * antes de voltar a ligar.
 */
function BonusRow({
  id,
  icon,
  title,
  hint,
  value,
  onChange,
}: {
  id: string;
  icon: React.ReactNode;
  title: string;
  hint: string;
  value: BonusState;
  onChange: (patch: Partial<BonusState>) => void;
}) {
  return (
    <li className="flex items-center gap-3 px-4 py-3 sm:px-5">
      <RowIcon className={cn("transition-opacity duration-200", !value.active && "opacity-50")}>
        {icon}
      </RowIcon>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-[15px] font-medium leading-tight">
          {title}
        </label>
        <p className="mt-0.5 truncate text-[12px] text-muted-foreground">{hint}</p>
      </div>
      <div
        className={cn(
          "relative w-[84px] shrink-0 transition-opacity duration-200",
          !value.active && "opacity-50",
        )}
      >
        <Input
          id={id}
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          value={value.points}
          onChange={(e) => onChange({ points: e.target.value })}
          className="h-9 pr-9 text-right font-mono tabular-nums"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11.5px] text-muted-foreground"
        >
          pts
        </span>
      </div>
      <Switch
        checked={value.active}
        onChange={(active) => onChange({ active })}
        label={`Bónus de ${title.toLowerCase()} activo`}
      />
    </li>
  );
}
