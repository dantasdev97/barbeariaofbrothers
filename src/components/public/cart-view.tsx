"use client";

import { useEffect, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { UnitRow } from "@/types/database.types";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/useCart";
import { trackEvent } from "@/lib/analytics";
import { buildCheckoutMessage, whatsappLink } from "@/lib/whatsapp";
import { formatPrice, formatPriceOrAsk } from "@/lib/utils";
import { useT } from "@/components/public/locale-provider";

type Props = { unit: UnitRow };

export function CartView({ unit }: Props) {
  const { t } = useT();
  // SSR-safe hydration check
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const items = useCart((s) => s.items);
  const unitSlug = useCart((s) => s.unitSlug);
  const total = useCart((s) => s.totalCents());
  const remove = useCart((s) => s.remove);
  const setQuantity = useCart((s) => s.setQuantity);
  const clear = useCart((s) => s.clear);
  const setUnit = useCart((s) => s.setUnit);

  useEffect(() => {
    setUnit(unit.slug);
  }, [unit.slug, setUnit]);

  if (!hydrated) {
    return (
      <div className="wrap py-16">
        <div className="h-8 w-48 animate-pulse rounded bg-bg-surface" />
      </div>
    );
  }

  // Items belong to a different unit — protect against cross-unit checkout
  const unitItems =
    unitSlug && unitSlug !== unit.slug
      ? []
      : items;

  function checkout() {
    if (!unit.whatsapp) {
      toast.error(t.cart.whatsappNotConfigured);
      return;
    }
    if (unitItems.length === 0) return;
    const msg = buildCheckoutMessage(unitItems, unit);
    trackEvent({
      type: "whatsapp_checkout",
      unit_id: unit.id,
      meta: {
        items: unitItems.length,
        total_cents: total,
      },
    });
    window.open(whatsappLink(unit.whatsapp, msg), "_blank", "noopener");
  }

  return (
    <section className="wrap pb-20 pt-8 sm:pt-12">
      <header className="mb-8">
        <span className="eyebrow">{t.cart.eyebrow}</span>
        <h1 className="display-2 mt-3">
          {t.cart.title}
        </h1>
      </header>

      {unitItems.length === 0 ? (
        <div className="surface p-10 text-center">
          <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="text-muted-foreground">{t.cart.empty}</p>
          <Link href={`/${unit.slug}#produtos`} className="btn btn-ink mt-6">
            {t.cart.viewProducts}
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <ul className="space-y-3">
            {unitItems.map((item) => (
              <li
                key={item.product_id}
                className="surface flex gap-4 p-3 sm:p-4"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[18px] bg-background sm:h-24 sm:w-24">
                  {item.image_url ? (
                    <Image
                      src={item.image_url}
                      alt={item.name}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <ShoppingBag className="h-6 w-6 text-muted-foreground/50" />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/${unit.slug}/produtos/${item.slug}`}
                      className="text-base font-semibold leading-snug tracking-[-0.01em]"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => remove(item.product_id)}
                      className="-m-2 inline-flex h-11 w-11 items-center justify-center text-muted-foreground transition-[color,background-color,border-color,scale] duration-150 ease-out-strong hover:text-destructive active:scale-90"
                      aria-label={t.cart.remove}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {item.price_cents > 0
                      ? `${formatPrice(item.price_cents)} ${t.cart.each}`
                      : formatPriceOrAsk(item.price_cents)}
                  </span>

                  <div className="mt-auto flex items-center justify-between">
                    <div className="inline-flex items-center rounded-full border border-border bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity(item.product_id, item.quantity - 1)
                        }
                        className="inline-flex h-11 w-11 items-center justify-center text-muted-foreground transition-[color,background-color,border-color,scale] duration-150 ease-out-strong hover:text-foreground active:scale-90"
                        aria-label={t.cart.decrease}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity(item.product_id, item.quantity + 1)
                        }
                        className="inline-flex h-11 w-11 items-center justify-center text-muted-foreground transition-[color,background-color,border-color,scale] duration-150 ease-out-strong hover:text-foreground active:scale-90"
                        aria-label={t.cart.increase}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {item.price_cents > 0 && (
                      <span className="font-bold tabular-nums">
                        {formatPrice(item.price_cents * item.quantity)}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <aside className="surface h-fit p-6">
            <h2 className="text-lg font-bold tracking-[-0.02em]">{t.cart.summary}</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <dt>{t.cart.subtotal}</dt>
                <dd>{formatPriceOrAsk(total)}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
                <dt>{t.cart.total}</dt>
                <dd>{formatPriceOrAsk(total)}</dd>
              </div>
            </dl>

            <button type="button" onClick={checkout} className="btn btn-brand mt-6 w-full">
              {t.cart.checkout}
            </button>
            <Button
              variant="ghost"
              size="sm"
              onClick={clear}
              className="mt-2 w-full text-muted-foreground hover:text-foreground"
            >
              {t.cart.clearCart}
            </Button>
            <p className="mt-4 text-xs text-muted-foreground">
              {t.cart.confirmNote}
            </p>
          </aside>
        </div>
      )}
    </section>
  );
}
