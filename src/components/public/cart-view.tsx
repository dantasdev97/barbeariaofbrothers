"use client";

import { useEffect, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { UnitRow } from "@/types/database.types";
import { WhatsAppIcon } from "@/components/public/social-icons";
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

  const allPriced = unitItems.every((i) => i.price_cents > 0);
  const count = unitItems.reduce((n, i) => n + i.quantity, 0);

  return (
    <section className="wrap pb-32 pt-6 sm:pt-12 lg:pb-20">
      <header className="mb-6 sm:mb-8">
        <span className="eyebrow">{t.cart.eyebrow}</span>
        <h1 className="mt-2 text-[30px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">
          {t.cart.title}
        </h1>
      </header>

      {unitItems.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-bg-surface text-muted-foreground">
            <ShoppingBag className="h-6 w-6" />
          </span>
          <p className="text-[15px] text-muted-foreground">{t.cart.empty}</p>
          <Link href={`/${unit.slug}#produtos`} className="btn btn-ink btn-sm mt-6">
            {t.cart.viewProducts}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px] lg:gap-8">
          <div className="min-w-0">
            {/* Uma lista, não um cartão por produto: com três artigos o
             * resumo e o botão de concluir ainda cabem no ecrã. */}
            <ul className="overflow-hidden rounded-2xl border border-border bg-card">
              {unitItems.map((item) => (
                <li
                  key={item.product_id}
                  className="flex gap-3.5 border-b border-border p-3.5 last:border-b-0 sm:gap-4 sm:p-4"
                >
                  <Link
                    href={`/${unit.slug}/produtos/${item.slug}`}
                    className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-bg-surface sm:h-20 sm:w-20"
                    tabIndex={-1}
                    aria-hidden
                  >
                    {item.image_url ? (
                      <Image src={item.image_url} alt="" fill sizes="80px" className="object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center">
                        <ShoppingBag className="h-6 w-6 text-muted-foreground/50" />
                      </span>
                    )}
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link
                      href={`/${unit.slug}/produtos/${item.slug}`}
                      className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.01em]"
                    >
                      {item.name}
                    </Link>
                    <span className="mt-0.5 text-[13px] text-muted-foreground">
                      {item.price_cents > 0
                        ? `${formatPrice(item.price_cents)} ${t.cart.each}`
                        : formatPriceOrAsk(item.price_cents)}
                    </span>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      {/* Com 1 unidade o "menos" vira caixote: é o mesmo gesto
                       * que retirar, sem um segundo botão a competir. */}
                      <div className="inline-flex items-center rounded-full border border-border bg-background">
                        <button
                          type="button"
                          onClick={() =>
                            item.quantity > 1
                              ? setQuantity(item.product_id, item.quantity - 1)
                              : remove(item.product_id)
                          }
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-[color,scale] duration-150 ease-out-strong active:scale-90 ${
                            item.quantity > 1
                              ? "text-muted-foreground hover-fine:hover:text-foreground"
                              : "text-muted-foreground hover-fine:hover:text-destructive"
                          }`}
                          aria-label={item.quantity > 1 ? t.cart.decrease : t.cart.remove}
                        >
                          {item.quantity > 1 ? (
                            <Minus className="h-3.5 w-3.5" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <span className="w-7 text-center text-[14px] font-semibold tabular-nums" aria-live="polite">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(item.product_id, item.quantity + 1)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-[color,scale] duration-150 ease-out-strong hover-fine:hover:text-foreground active:scale-90"
                          aria-label={t.cart.increase}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {item.price_cents > 0 && (
                        <span className="text-[15px] font-bold num">
                          {formatPrice(item.price_cents * item.quantity)}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={clear}
              className="mt-2 inline-flex min-h-11 items-center px-1 text-[13.5px] text-muted-foreground transition-colors duration-150 hover-fine:hover:text-destructive"
            >
              {t.cart.clearCart}
            </button>
          </div>

          <aside className="h-fit rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-28 lg:p-6">
            <h2 className="text-[17px] font-bold tracking-[-0.02em]">{t.cart.summary}</h2>
            {/* "Sob consulta" em duas linhas seguidas não dizia nada: só se
             * mostra o total quando há preços para somar. */}
            <dl className="mt-3 space-y-2 text-[14px]">
              <div className="flex justify-between text-muted-foreground">
                <dt>{t.cart.items}</dt>
                <dd className="tabular-nums">{count}</dd>
              </div>
              {total > 0 && (
                <div className="flex justify-between border-t border-border pt-2.5 text-[16px] font-semibold">
                  <dt>{t.cart.total}</dt>
                  <dd className="num">
                    {formatPrice(total)}
                    {!allPriced && <span className="text-muted-foreground"> +</span>}
                  </dd>
                </div>
              )}
            </dl>
            <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{t.cart.confirmNote}</p>

            <button type="button" onClick={checkout} className="btn btn-brand mt-5 hidden w-full lg:inline-flex">
              <WhatsAppIcon className="h-5 w-5" />
              {t.cart.checkout}
            </button>
          </aside>

          {/* Telemóvel: o botão de concluir fica sempre à mão, no lugar da
           * barra de marcação (que não aparece no carrinho). */}
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl backdrop-saturate-150 lg:hidden">
            <button type="button" onClick={checkout} className="btn btn-brand mx-auto flex w-full max-w-md">
              <WhatsAppIcon className="h-5 w-5" />
              {t.cart.checkout}
              {total > 0 && allPriced && <span className="num opacity-80">· {formatPrice(total)}</span>}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
