"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Tag } from "lucide-react";
import { toast } from "sonner";
import type { ProductCategoryRow } from "@/types/database.types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Field } from "@/components/admin/form-bits";
import { ListGroup, ListRow } from "@/components/admin/grouped-list";
import { PageHeader } from "@/components/admin/page-header";
import { SwipeHint, useSwipeHint } from "@/components/admin/swipe-hint";
import { saveCategory, deleteCategory } from "@/lib/admin-actions";
import { slugify } from "@/lib/utils";

type UnitLite = { id: string; name: string };

/**
 * Categorias de produto, por unidade.
 *
 * Era um formulário "Nova categoria" sempre aberto ao lado (no telemóvel,
 * por cima) de uma lista que só mostrava uma unidade de cada vez, escolhida
 * numa caixa — e as categorias não se podiam editar, só apagar e criar de
 * novo. Agora é como as outras listas do painel: um grupo por unidade,
 * tocar edita, deslizar elimina, e "Nova categoria" abre uma folha.
 */
export function CategoriesManager({
  initialCategories,
  units,
}: {
  initialCategories: ProductCategoryRow[];
  units: UnitLite[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProductCategoryRow | null>(null);
  const [unitId, setUnitId] = useState(units[0]?.id ?? "");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [order, setOrder] = useState("0");
  const [toDelete, setToDelete] = useState<ProductCategoryRow | null>(null);
  const hint = useSwipeHint(initialCategories.length > 0);

  const total = initialCategories.length;
  const groups = units.map((u) => ({
    id: u.id,
    name: u.name,
    rows: initialCategories.filter((c) => c.unit_id === u.id),
  }));

  function openNew(forUnit?: string) {
    setEditing(null);
    setUnitId(forUnit ?? units[0]?.id ?? "");
    setName("");
    setSlug("");
    setOrder("0");
    setOpen(true);
  }

  function openEdit(c: ProductCategoryRow) {
    setEditing(c);
    setUnitId(c.unit_id);
    setName(c.name);
    setSlug(c.slug);
    setOrder(String(c.display_order));
    setOpen(true);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!unitId) return toast.error("Escolha a unidade.");
    if (!name.trim()) return toast.error("Indique o nome.");
    startTransition(async () => {
      try {
        await saveCategory({
          id: editing?.id,
          unit_id: unitId,
          name: name.trim(),
          slug: slug || slugify(name),
          display_order: Number(order) || 0,
        });
        toast.success(editing ? "Categoria guardada." : "Categoria criada.");
        setOpen(false);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Falhou.");
      }
    });
  }

  function confirmDelete() {
    if (!toDelete) return;
    startTransition(async () => {
      try {
        await deleteCategory(toDelete.id, toDelete.unit_id);
        toast.success("Categoria eliminada.");
        setToDelete(null);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Falhou.");
      }
    });
  }

  // O gesto espreita só na primeira categoria da página.
  const firstId = groups.find((g) => g.rows.length > 0)?.rows[0]?.id;

  return (
    <div>
      <PageHeader
        title="Categorias"
        description={`${total} categoria${total !== 1 ? "s" : ""} · organize por unidade`}
        actions={
          <Button
            onClick={() => openNew()}
            className="bg-brand text-primary-foreground hover:bg-brand-hover"
          >
            <Plus className="mr-2 h-4 w-4" />
            Nova categoria
          </Button>
        }
      />

      {hint.show && (
        <SwipeHint
          text="Deslize uma categoria para a esquerda para a eliminar."
          onDismiss={hint.dismiss}
        />
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
        {groups.map((g) => (
          <ListGroup key={g.id} label={g.name}>
            {g.rows.length === 0 ? (
              <li className="flex items-center gap-3 px-4 py-3.5 text-[13px] text-muted-foreground">
                <Tag aria-hidden className="h-4 w-4 shrink-0" />
                <span className="flex-1">Sem categorias nesta unidade.</span>
                <button
                  type="button"
                  onClick={() => openNew(g.id)}
                  className="rounded-md px-1 text-[13px] font-medium text-brand transition-opacity duration-150 active:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  Criar
                </button>
              </li>
            ) : (
              g.rows.map((c, i) => (
                  <ListRow
                    key={c.id}
                    index={i}
                    onOpen={() => openEdit(c)}
                    openLabel={`Editar ${c.name}`}
                    onDelete={() => {
                      if (hint.show) hint.dismiss();
                      setToDelete(c);
                    }}
                    deleteLabel={c.name}
                    deleteOnDesktop
                    peek={hint.show && c.id === firstId}
                    title={c.name}
                    subtitle={
                      <>
                        <span className="font-mono">/{c.slug}</span> · ordem{" "}
                        {c.display_order}
                      </>
                    }
                  />
              ))
            )}
          </ListGroup>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent sheet>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar categoria" : "Nova categoria"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <Field id="cat-unit" label="Unidade *">
              <select
                id="cat-unit"
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="cat-name" label="Nome *">
              <Input
                id="cat-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ex: Cabelo"
              />
            </Field>
            <div className="grid grid-cols-[1fr_96px] gap-4">
              <Field id="cat-slug" label="Slug" hint="Em branco, gera-se do nome.">
                <Input
                  id="cat-slug"
                  value={slug}
                  placeholder={slugify(name) || "ex: cabelo"}
                  onChange={(e) => setSlug(slugify(e.target.value))}
                />
              </Field>
              <Field id="cat-order" label="Ordem">
                <Input
                  id="cat-order"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={order}
                  onChange={(e) => setOrder(e.target.value)}
                />
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={pending}
                className="bg-brand text-primary-foreground hover:bg-brand-hover"
              >
                {pending ? "A guardar…" : editing ? "Guardar" : "Criar categoria"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => {
          if (!o) setToDelete(null);
        }}
        title="Eliminar categoria"
        description={`Tem a certeza que pretende eliminar a categoria "${toDelete?.name}"? Os produtos associados perderão esta categoria.`}
        onConfirm={confirmDelete}
        loading={pending}
      />
    </div>
  );
}
