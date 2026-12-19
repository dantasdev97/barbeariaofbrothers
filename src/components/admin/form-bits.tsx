"use client";

import { useEffect, useRef } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function Section({
  icon,
  title,
  description,
  children,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border border-border bg-bg-surface p-5", className)}>
      <div data-section-head className="mb-4 flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      </div>
      {description && (
        <p className="-mt-2 mb-4 text-xs text-muted-foreground">{description}</p>
      )}
      <div className="space-y-4">{children}</div>
    </div>
  );
}

export function Field({
  id,
  label,
  hint,
  children,
}: {
  id?: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/**
 * Interruptor à iOS: o polegar desliza com a curva de gaveta e alarga um
 * pouco enquanto o dedo está em cima — a mesma resposta ao toque que o
 * UISwitch dá. É um `role="switch"`: o leitor de ecrã diz "ligado/desligado".
 */
export function Switch({
  checked,
  onChange,
  disabled,
  label,
  id,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  /** Nome acessível quando não há um <label> visível a apontar para ele. */
  label?: string;
  id?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "group/switch relative inline-flex h-[26px] w-[44px] shrink-0 items-center rounded-full p-[2px]",
        "transition-colors duration-200 ease-out-strong",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-50",
        // Alvo de toque de 44px sem mudar o tamanho visível.
        "before:absolute before:-inset-[9px] before:content-['']",
        checked ? "bg-emerald-500" : "bg-foreground/15",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "h-[22px] w-[22px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.18),0_0_0_0.5px_rgba(0,0,0,0.04)]",
          "transition-[transform,width] duration-[260ms] ease-drawer",
          "group-active/switch:w-[26px]",
          checked
            ? "translate-x-[18px] group-active/switch:translate-x-[14px]"
            : "translate-x-0",
        )}
      />
    </button>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
      <span>
        <span className="font-medium text-foreground">{label}</span>
        {description && (
          <span className="block text-xs text-muted-foreground">{description}</span>
        )}
      </span>
      <Switch checked={checked} onChange={onChange} />
    </label>
  );
}

export function CharCounter({
  value,
  min,
  max,
}: {
  value: string;
  min?: number;
  max: number;
}) {
  const len = value.length;
  const ok = len >= (min ?? 0) && len <= max;
  return (
    <span
      className={cn(
        "text-right text-xs",
        len === 0 ? "text-muted-foreground" : ok ? "text-green-600" : "text-amber-600",
      )}
    >
      {len}
      {min ? `/${min}–${max}` : `/${max}`}
      {len > 0 && (ok ? " · ideal" : len > max ? " · longo" : " · curto")}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Assistentes por passos dentro da folha do telemóvel
// (produto, barbeiro, unidade)
// ─────────────────────────────────────────────────────────────────────────

/**
 * Na folha do telemóvel o cartão da secção era um cartão dentro de outro,
 * com o título a repetir o nome do passo que o indicador já mostra.
 */
export const SHEET_SECTION =
  "max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:p-0 max-sm:[&>[data-section-head]]:hidden";

/**
 * Botões do passo presos ao fundo da folha: no telemóvel um passo é mais
 * alto do que o ecrã e "Seguinte" ficava fora de vista. As margens
 * negativas comem o padding da folha para a barra ir de borda a borda.
 */
export const WIZARD_FOOTER =
  "sticky bottom-0 z-10 -mx-5 -mb-[calc(1.25rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-2 border-t border-border/70 bg-popover/90 px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:static sm:mx-0 sm:mb-0 sm:border-0 sm:bg-transparent sm:px-0 sm:pt-1 sm:pb-0 sm:backdrop-blur-none";

/**
 * Passo novo começa do topo da folha: sem isto, "Seguinte" no fundo de um
 * passo comprido abria o seguinte a meio. Devolve a ref para o <form>.
 */
export function useStepScrollTop(step: number) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    ref.current
      ?.closest("[data-slot=dialog-content]")
      ?.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);
  return ref;
}
