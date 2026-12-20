"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import type { UnitRow } from "@/types/database.types";
import { useCart } from "@/hooks/useCart";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { useT } from "@/components/public/locale-provider";

type ProductLite = {
  id: string;
  name: string;
  slug: string;
  price_cents: number;
  image_url: string | null;
};

type Props = {
  unit: UnitRow;
  product: ProductLite;
  outOfStock?: boolean;
  className?: string;
};

export function ProductActions({ unit, product, outOfStock = false, className }: Props) {
  const [qty, setQty] = useState(1);
  const router = useRouter();
  const add = useCart((s) => s.add);
  const { t } = useT();

  function addToCart() {
    add(
      {
        product_id: product.id,
        unit_slug: unit.slug,
        name: product.name,
        slug: product.slug,
        price_cents: product.price_cents,
        image_url: product.image_url,
      },
      qty,
    );
    trackEvent({
      type: "add_to_cart",
      unit_id: unit.id,
      ref_id: product.id,
      meta: { qty },
    });
    toast.success(t.productActions.addedToCart, {
      description: `${qty}× ${product.name}`,
      action: {
        label: t.productActions.viewCart,
        onClick: () => router.push(`/${unit.slug}/carrinho`),
      },
    });
  }

  function buyNow() {
    trackEvent({
      type: "booking_click",
      unit_id: unit.id,
      ref_id: product.id,
      meta: { mode: "single", qty },
    });
    router.push(`/${unit.slug}/agendar`);
  }

  if (outOfStock) {
    return (
      <div className={cn("flex flex-col gap-3", className)}>
        <button type="button" disabled className="btn bg-bg-surface text-muted-foreground">
          <ShoppingBag className="h-[18px] w-[18px]" />
          {t.shop.soldOut}
        </button>
        <button type="button" onClick={buyNow} className="btn btn-brand">
          {t.site.hero.primary}
        </button>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {/* Quantidade e "Adicionar" na mesma linha, também no telemóvel: eram
       * três botões empilhados e o principal ficava abaixo da dobra. */}
      <div className="flex items-center gap-2.5">
        <div className="inline-flex h-[3.25rem] shrink-0 items-center rounded-full border border-border bg-white">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-[color,scale] duration-150 ease-out-strong hover-fine:hover:text-foreground active:scale-90"
            aria-label={t.productActions.decrease}
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-7 text-center text-[15px] font-semibold tabular-nums" aria-live="polite">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((q) => q + 1)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-[color,scale] duration-150 ease-out-strong hover-fine:hover:text-foreground active:scale-90"
            aria-label={t.productActions.increase}
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button type="button" onClick={addToCart} className="btn btn-brand min-w-0 flex-1 px-4">
          <ShoppingBag className="hidden h-[18px] w-[18px] shrink-0 min-[400px]:block" />
          {t.productActions.addToCart}
        </button>
      </div>

      {/* A marcação fica em segundo plano: nesta página o assunto é o produto. */}
      <button type="button" onClick={buyNow} className="btn btn-ghost">
        {t.site.hero.primary}
      </button>
    </div>
  );
}
