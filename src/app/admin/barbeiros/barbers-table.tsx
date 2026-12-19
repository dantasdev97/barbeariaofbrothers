"use client";

import { useState, useTransition } from "react";
import { KeyRound, Pencil, Scissors, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { BarberRow } from "@/types/database.types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { staggerIndex } from "@/lib/motion";
import { ClientAvatar } from "@/components/admin/client-avatar";
import { ListGroup, ListRow, StatusDot } from "@/components/admin/grouped-list";
import { SwipeHint, useSwipeHint } from "@/components/admin/swipe-hint";
import { deleteBarber } from "@/lib/admin-actions";

type UnitLite = { id: string; name: string; slug: string };

export function BarbersTable({
  barbers,
  units,
  onEdit,
  onAdd,
  onCreateAccess,
}: {
  barbers: BarberRow[];
  units: UnitLite[];
  onEdit?: (b: BarberRow) => void;
  onAdd?: () => void;
  onCreateAccess?: (b: BarberRow) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [toDelete, setToDelete] = useState<BarberRow | null>(null);
  const unitsById = new Map(units.map((u) => [u.id, u]));
  const hint = useSwipeHint(barbers.length > 0);
  // Um grupo por unidade, pela ordem das unidades.
  const groups = units
    .map((u) => ({ id: u.id, name: u.name, rows: barbers.filter((b) => b.unit_id === u.id) }))
    .filter((g) => g.rows.length > 0);
  const orphans = barbers.filter((b) => !unitsById.has(b.unit_id));
  if (orphans.length) groups.push({ id: "_", name: "Sem unidade", rows: orphans });

  function confirmDelete() {
    if (!toDelete) return;
    startTransition(async () => {
      try {
        await deleteBarber(toDelete.id, toDelete.unit_id);
        toast.success("Barbeiro eliminado.");
        setToDelete(null);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Falhou.");
      }
    });
  }

  if (barbers.length === 0) {
    return (
      <EmptyState
        icon={<Scissors className="h-6 w-6" />}
        title="Sem barbeiros ainda"
        description="Adicione o primeiro barbeiro para começar."
        action={
          <Button
            className="bg-brand text-primary-foreground hover:bg-brand-hover"
            onClick={onAdd}
          >
            Adicionar barbeiro
          </Button>
        }
      />
    );
  }

  return (
    <>
      {hint.show && (
        <SwipeHint
          text="Deslize um barbeiro para a esquerda para o eliminar."
          onDismiss={hint.dismiss}
        />
      )}

      {/* Mobile: um grupo por unidade. Tocar edita, deslizar elimina; o
       * acesso aparece na própria linha — "Com login" no subtítulo, ou um
       * botão curto "Criar acesso" quando ainda não tem. */}
      <div className="space-y-5 md:hidden">
        {groups.map((g, gi) => (
          <ListGroup key={g.id} label={g.name}>
            {g.rows.map((b, i) => (
              <ListRow
                key={b.id}
                index={i}
                onOpen={() => onEdit?.(b)}
                openLabel={`Editar ${b.name}`}
                onDelete={() => {
                  if (hint.show) hint.dismiss();
                  setToDelete(b);
                }}
                deleteLabel={b.name}
                peek={hint.show && gi === 0 && i === 0}
                muted={!b.active}
                leading={<ClientAvatar name={b.name} url={b.photo_url} size="md" />}
                title={<span className="line-clamp-1">{b.name}</span>}
                subtitle={
                  !b.active ? (
                    <StatusDot tone="off">Inactivo</StatusDot>
                  ) : b.auth_user_id ? (
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck aria-hidden className="h-3.5 w-3.5 text-emerald-600" />
                      Com login{b.speciality ? <> · {b.speciality}</> : null}
                    </span>
                  ) : (
                    (b.speciality ?? "Sem especialidade")
                  )
                }
                action={
                  !b.auth_user_id ? (
                    <button
                      type="button"
                      onClick={() => onCreateAccess?.(b)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-muted px-3 text-[12.5px] font-medium text-foreground transition-[background-color,transform] duration-150 ease-out-strong active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <KeyRound aria-hidden className="h-3.5 w-3.5" />
                      Criar acesso
                    </button>
                  ) : undefined
                }
              />
            ))}
          </ListGroup>
        ))}
      </div>

      <div className="hidden overflow-hidden rounded-2xl border border-border bg-bg-surface md:block">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-5 py-4 text-left font-medium">Nome</th>
              <th className="px-5 py-4 text-left font-medium">Unidade</th>
              <th className="hidden px-5 py-4 text-left font-medium sm:table-cell">Especialidade</th>
              <th className="px-5 py-4 text-left font-medium">Estado</th>
              <th className="px-5 py-4 text-left font-medium">Acesso</th>
              <th className="px-5 py-4" />
            </tr>
          </thead>
          <tbody className="stagger divide-y divide-border">
            {barbers.map((b, i) => (
              <tr
                key={b.id}
                {...staggerIndex(i)}
                className="transition-colors duration-150 hover-fine:hover:bg-background"
              >
                <td className="px-5 py-4 font-medium">{b.name}</td>
                <td className="px-5 py-4 text-muted-foreground">
                  {unitsById.get(b.unit_id)?.name ?? "—"}
                </td>
                <td className="hidden px-5 py-4 text-muted-foreground sm:table-cell">
                  {b.speciality ?? "—"}
                </td>
                <td className="px-5 py-4">
                  <Badge
                    variant={b.active ? "default" : "secondary"}
                    className={b.active ? "bg-brand/15 text-brand" : ""}
                  >
                    {b.active ? "Activo" : "Inactivo"}
                  </Badge>
                </td>
                <td className="px-5 py-4">
                  {b.auth_user_id ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-brand">
                      <ShieldCheck className="h-3.5 w-3.5" /> Com login
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => onCreateAccess?.(b)}
                    >
                      <KeyRound className="h-3.5 w-3.5 sm:mr-1" />
                      <span className="hidden sm:inline">Criar acesso</span>
                    </Button>
                  )}
                </td>
                <td className="px-3 py-4 text-right sm:px-5">
                  <div className="flex justify-end gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onEdit?.(b)}
                      aria-label="Editar"
                    >
                      <Pencil className="h-3.5 w-3.5 sm:mr-1" />
                      <span className="hidden sm:inline">Editar</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setToDelete(b)}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      aria-label="Eliminar"
                    >
                      <Trash2 className="h-3.5 w-3.5 sm:mr-1" />
                      <span className="hidden sm:inline">Eliminar</span>
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(open) => { if (!open) setToDelete(null); }}
        title="Eliminar barbeiro"
        description={`Tem a certeza que pretende eliminar "${toDelete?.name}"? Esta acção não pode ser revertida.`}
        onConfirm={confirmDelete}
        loading={pending}
      />
    </>
  );
}
