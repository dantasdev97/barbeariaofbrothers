"use client";

import { useEffect } from "react";
import { useUnidade } from "@/hooks/useUnidade";
import { UNIT_COOKIE } from "@/lib/unit-memory";

/**
 * Guarda a unidade que a pessoa está a ver. Na próxima visita a `/` o proxy
 * abre directamente esta casa. Não desenha nada.
 */
export function RememberUnit({ slug }: { slug: string }) {
  useEffect(() => {
    const store = useUnidade.getState();
    const hasCookie = document.cookie.split("; ").some((c) => c === `${UNIT_COOKIE}=${slug}`);
    if (store.slug !== slug || !hasCookie) store.setSlug(slug);
  }, [slug]);
  return null;
}

/**
 * O contrário, para o 404: se a casa guardada já não existe, esquece-a.
 * Sem isto quem tinha guardada uma unidade apagada ficava preso, porque a
 * raiz o mandava sempre para uma página que já não existe.
 */
export function ForgetMissingUnit() {
  useEffect(() => {
    const first = location.pathname.split("/")[1];
    const saved = useUnidade.getState().slug;
    const cookie = document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${UNIT_COOKIE}=`))
      ?.slice(UNIT_COOKIE.length + 1);
    if (first && (first === saved || first === cookie)) useUnidade.getState().clear();
  }, []);
  return null;
}
