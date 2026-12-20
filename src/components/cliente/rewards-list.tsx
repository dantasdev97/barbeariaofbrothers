import { Gift } from "lucide-react";
import { formatRewardValue, rewardKindIcon } from "@/lib/loyalty/rewards";
import { staggerIndex } from "@/lib/motion";
import type { LoyaltyRewardRow } from "@/types/database.types";

/**
 * "Formas de resgatar" — partilhada entre `/programa` e `/minha-conta`.
 *
 * Em `/programa` é só vitrina; no cartão, cada recompensa ganha o botão de
 * resgatar através de `renderAction`. A lista é a mesma nos dois sítios para
 * o que a pessoa viu antes de criar conta ser exactamente o que encontra
 * depois.
 */
export function RewardsList({
  rewards,
  balance,
  renderAction,
  className,
}: {
  rewards: LoyaltyRewardRow[];
  /** Quando dado, mostra quanto falta para cada recompensa. */
  balance?: number;
  /** Botão de resgatar, só no cartão autenticado. */
  renderAction?: (reward: LoyaltyRewardRow, affordable: boolean) => React.ReactNode;
  className?: string;
}) {
  if (rewards.length === 0) {
    return (
      <div
        className={`flex flex-col items-center gap-3 surface border-dashed px-6 py-10 text-center ${className ?? ""}`}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-background text-muted-foreground">
          <Gift className="h-5 w-5" />
        </div>
        <p className="text-sm text-muted-foreground">
          Recompensas em preparação.
        </p>
      </div>
    );
  }

  return (
    // Uma lista agrupada, como "Como ganhar pontos" logo acima: eram cinco
    // cartões soltos, cada um do tamanho de um ecrã de telemóvel.
    <div className={`stagger surface overflow-hidden ${className ?? ""}`}>
      {rewards.map((r, i) => {
        const Icon = rewardKindIcon(r.kind);
        const value = formatRewardValue(r.kind, r.value_cents, r.percent);
        const affordable = balance == null || balance >= r.points_cost;
        const missing = balance != null ? r.points_cost - balance : 0;

        return (
          <div
            key={r.id}
            {...staggerIndex(i)}
            className={`border-b border-border px-5 py-4 last:border-b-0 ${
              balance != null && affordable ? "bg-brand/5" : ""
            }`}
          >
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-bg-surface text-foreground">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold tracking-[-0.01em] leading-tight">
                  {r.name}
                  {/* Quando o nome já diz o valor ("Desconto 3 €"), não se repete. */}
                  {value && !r.name.replace(/\s+/g, " ").includes(value.replace(/\s+/g, " ")) && (
                    <span className="ml-2 font-sans text-sm font-medium text-brand-ink">
                      {value}
                    </span>
                  )}
                </h3>
                {r.description && (
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                    {r.description}
                  </p>
                )}
                {balance != null && !affordable && (
                  <p className="mt-1.5 text-[12.5px] font-medium text-muted-foreground">
                    Faltam {missing} pts
                  </p>
                )}
              </div>
              <span className="shrink-0 rounded-full bg-ink px-3 py-1 text-[13px] font-bold num text-white">
                {r.points_cost} pts
              </span>
            </div>

            {renderAction && (
              <div className="mt-4">{renderAction(r, affordable)}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
