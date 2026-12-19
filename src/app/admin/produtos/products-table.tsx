"use client";

import { useMemo, useState, useTransition } from "react";
import { Package, Pencil, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { ProductRow } from "@/types/database.types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { deleteProduct } from "@/lib/admin-actions";
import { staggerIndex } from "@/lib/motion";
import { ListGroup, ListRow, StatusDot } from "@/components/admin/grouped-list";
import { SwipeHint, useSwipeHint } from "@/components/admin/swipe-hint";
import { formatPrice, cn } from "@/lib/utils";

type UnitLite = { id: string; name: string; slug: string };
type Filter = "all" | "featured" | "out";

function isOut(p: ProductRow) {
  return p.out_of_stock || p.stock === 0;
}
function discountPct(p: ProductRow) {
  if (p.compare_at_price_cents != null && p.compare_at_price_cents > p.price_cents) {
    return Math.round(((p.compare_at_price_cents - p.price_cents) / p.compare_at_price_cents) * 100);
  }
  return null;
}

function PriceCell({ p }: { p: ProductRow }) {
  const pct = discountPct(p);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      {pct != null && (
        <s className="text-xs text-muted-foreground">{formatPrice(p.compare_at_price_cents!)}</s>
      )}
      <span className="font-semibold text-brand">{formatPrice(p.price_cents)}</span>
      {pct != null && (
        <Badge variant="secondary" className="bg-emerald-500/15 px-1.5 text-[10px] font-semibold text-emerald-600">
          −{pct}%
        </Badge>
      )}
    </span>
  );
}

/** Miniatura de 44px; sem foto, o ícone do pacote no mesmo sítio. */
function ProductThumb({ p }: { p: ProductRow }) {
  if (p.image_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- miniatura de 44px, sem optimizador
      <img
        src={p.image_url}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-11 w-11 rounded-[10px] bg-muted object-cover"
      />
    );
  }
  return (
    <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-muted text-muted-foreground">
      <Package className="h-5 w-5" />
    </span>
  );
}

/** Stock na linha do telemóvel: o número, ou o estado quando é excepção. */
function MobileStock({ p }: { p: ProductRow }) {
  if (!p.active) return <StatusDot tone="off">Inactivo</StatusDot>;
  if (isOut(p))
    return (
      <span className="text-destructive">
        <StatusDot tone="warn">Esgotado</StatusDot>
      </span>
    );
  return <span>Stock {p.stock}</span>;
}

function StatusBadge({ p }: { p: ProductRow }) {
  if (!p.active) return <Badge variant="secondary">Inactivo</Badge>;
  if (isOut(p))
    return (
      <Badge variant="secondary" className="bg-destructive/10 text-destructive">
        Esgotado
      </Badge>
    );
  return <Badge variant="default" className="bg-brand/15 text-brand">Disponível</Badge>;
}

export function ProductsTable({
  products,
  units,
  onEdit,
  onAdd,
}: {
  products: ProductRow[];
  units: UnitLite[];
  onEdit?: (p: ProductRow) => void;
  onAdd?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [toDelete, setToDelete] = useState<ProductRow | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const hint = useSwipeHint(products.length > 0);
  const unitsById = new Map(units.map((u) => [u.id, u]));

  const counts = useMemo(
    () => ({
      all: products.length,
      featured: products.filter((p) => p.featured).length,
      out: products.filter(isOut).length,
    }),
    [products],
  );
  const visible = useMemo(
    () =>
      products.filter((p) =>
        filter === "featured" ? p.featured : filter === "out" ? isOut(p) : true,
      ),
    [products, filter],
  );

  // Agrupados por unidade, pela ordem das unidades; um produto de uma
  // unidade que já não existe fica num grupo próprio no fim.
  const groups = useMemo(() => {
    const byUnit = new Map<string, ProductRow[]>();
    for (const p of visible) {
      const list = byUnit.get(p.unit_id) ?? [];
      list.push(p);
      byUnit.set(p.unit_id, list);
    }
    const out = units
      .filter((u) => byUnit.has(u.id))
      .map((u) => ({ id: u.id, name: u.name, rows: byUnit.get(u.id)! }));
    const orphan = visible.filter((p) => !units.some((u) => u.id === p.unit_id));
    if (orphan.length) out.push({ id: "_", name: "Sem unidade", rows: orphan });
    return out;
  }, [visible, units]);

  function confirmDelete() {
    if (!toDelete) return;
    startTransition(async () => {
      try {
        await deleteProduct(toDelete.id, toDelete.unit_id);
        toast.success("Produto eliminado.");
        setToDelete(null);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Falhou.");
      }
    });
  }

  if (products.length === 0) {
    return (
      <EmptyState
        icon={<Package className="h-6 w-6" />}
        title="Sem produtos ainda"
        description="Adicione o primeiro produto ao catálogo."
        action={
          <Button
            className="bg-brand text-primary-foreground hover:bg-brand-hover"
            onClick={onAdd}
          >
            Adicionar produto
          </Button>
        }
      />
    );
  }

  const chips: { id: Filter; label: string; n: number }[] = [
    { id: "all", label: "Todos", n: counts.all },
    { id: "featured", label: "Destaque", n: counts.featured },
    { id: "out", label: "Esgotados", n: counts.out },
  ];

  return (
    <>
      {/* Controlo segmentado, o mesmo do filtro de datas do Dashboard: o
       * polegar desliza em CSS e as contagens dizem o que há antes de tocar. */}
      <div
        role="radiogroup"
        aria-label="Filtrar produtos"
        className="relative mb-4 grid w-full grid-cols-3 rounded-lg bg-muted p-[3px] sm:w-[420px]"
      >
        <span
          aria-hidden
          className="absolute inset-y-[3px] left-[3px] rounded-md bg-background shadow-[0_1px_2px_rgba(15,23,42,0.08),0_3px_10px_rgba(15,23,42,0.06)] transition-transform duration-[380ms] ease-drawer"
          style={{
            width: "calc((100% - 6px) / 3)",
            transform: `translateX(${chips.findIndex((c) => c.id === filter) * 100}%)`,
          }}
        />
        {chips.map((c) => {
          const selected = filter === c.id;
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setFilter(c.id)}
              className={cn(
                "relative z-10 flex h-9 items-center justify-center gap-1.5 rounded-md text-[13px] font-medium",
                "transition-[color,transform] duration-200 ease-out-strong active:scale-[0.95]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                selected ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {c.label}
              <span
                className={cn(
                  "font-mono text-[11.5px] tabular-nums",
                  selected ? "text-muted-foreground" : "text-muted-foreground/70",
                )}
              >
                {c.n}
              </span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 && (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="Nenhum produto neste filtro"
          description="Não há produtos que correspondam ao filtro seleccionado."
          action={
            <Button variant="secondary" onClick={() => setFilter("all")}>
              Ver todos os produtos
            </Button>
          }
        />
      )}

      {hint.show && visible.length > 0 && (
        <SwipeHint
          text="Deslize um produto para a esquerda para o eliminar."
          onDismiss={hint.dismiss}
        />
      )}

      {/* Mobile: um grupo por unidade, uma linha por produto. O nome tem
       * duas linhas (no cartão cortava-se em "Óleo de (") e o estado só
       * aparece quando é excepção — "Disponível" em todos não dizia nada. */}
      <div className="space-y-5 md:hidden">
        {groups.map((g) => (
          <ListGroup key={g.id} label={g.name}>
            {g.rows.map((p, i) => (
              <ListRow
                key={p.id}
                index={i}
                onOpen={() => onEdit?.(p)}
                openLabel={`Editar ${p.name}`}
                onDelete={() => {
                  if (hint.show) hint.dismiss();
                  setToDelete(p);
                }}
                deleteLabel={p.name}
                peek={hint.show && g === groups[0] && i === 0}
                muted={!p.active}
                leading={<ProductThumb p={p} />}
                title={
                  <span className="line-clamp-2">
                    {p.featured && (
                      <Star
                        aria-label="Em destaque"
                        className="mr-1 inline h-3.5 w-3.5 -translate-y-px fill-brand text-brand"
                      />
                    )}
                    {p.name}
                  </span>
                }
                subtitle={
                  <span className="flex items-center gap-1.5">
                    <PriceCell p={p} />
                    <span aria-hidden>·</span>
                    <MobileStock p={p} />
                  </span>
                }
              />
            ))}
          </ListGroup>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-bg-surface md:block">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-5 py-4 text-left font-medium">Produto</th>
              <th className="hidden px-5 py-4 text-left font-medium lg:table-cell">Unidade</th>
              <th className="px-5 py-4 text-left font-medium">Preço</th>
              <th className="px-5 py-4 text-left font-medium">Stock</th>
              <th className="px-5 py-4 text-left font-medium">Estado</th>
              <th className="px-5 py-4" />
            </tr>
          </thead>
          <tbody className="stagger divide-y divide-border">
            {visible.map((p, i) => (
              <tr
                key={p.id}
                {...staggerIndex(i)}
                className="transition-colors duration-150 hover-fine:hover:bg-background"
              >
                <td className="px-5 py-4 font-medium">
                  <span className="flex items-center gap-1.5">
                    {p.featured && <Star className="h-3.5 w-3.5 shrink-0 fill-brand text-brand" />}
                    {p.name}
                  </span>
                </td>
                <td className="hidden px-5 py-4 text-muted-foreground lg:table-cell">
                  {unitsById.get(p.unit_id)?.name ?? "—"}
                </td>
                <td className="px-5 py-4">
                  <PriceCell p={p} />
                </td>
                <td className={cn("px-5 py-4", isOut(p) ? "font-medium text-destructive" : "text-muted-foreground")}>
                  {p.stock}
                </td>
                <td className="px-5 py-4">
                  <StatusBadge p={p} />
                </td>
                <td className="px-3 py-4 text-right sm:px-5">
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="ghost" onClick={() => onEdit?.(p)} aria-label="Editar">
                      <Pencil className="h-3.5 w-3.5 sm:mr-1" />
                      <span className="hidden sm:inline">Editar</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setToDelete(p)}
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
        title="Eliminar produto"
        description={`Tem a certeza que pretende eliminar "${toDelete?.name}"? Esta acção não pode ser revertida.`}
        onConfirm={confirmDelete}
        loading={pending}
      />
    </>
  );
}
