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
      {/* Mobile first: no telemóvel a quantidade ocupa a linha toda (alvos
       * grandes nos dois extremos) e o botão vai para baixo, a toda a
       * largura. A partir de 640px ficam lado a lado. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex h-[3.25rem] items-center justify-between rounded-full border border-border bg-white px-1 sm:inline-flex sm:justify-start sm:px-0">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-[color,scale] duration-150 ease-out-strong hover-fine:hover:text-foreground active:scale-90"
            aria-label={t.productActions.decrease}
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-8 text-center text-[15px] font-semibold tabular-nums">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((q) => q + 1)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-[color,scale] duration-150 ease-out-strong hover-fine:hover:text-foreground active:scale-90"
            aria-label={t.productActions.increase}
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button type="button" onClick={addToCart} className="btn btn-brand px-4 sm:flex-1">
          <ShoppingBag className="h-[18px] w-[18px]" />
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
