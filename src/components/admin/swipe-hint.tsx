"use client";

import { useCallback, useSyncExternalStore } from "react";
import { Hand, X } from "lucide-react";

/**
 * A dica do gesto "deslize para eliminar", partilhada por todas as listas.
 *
 * Aparece uma vez em todo o painel, não uma vez por página: quem aprendeu o
 * gesto em Clientes já o sabe em Produtos. A chave é a mesma que Clientes
 * sempre usou, por isso quem já fechou a dica não a volta a ver.
 *
 * Lida com `useSyncExternalStore`: o servidor não conhece o localStorage e
 * diz "já vista"; o cliente corrige depois de hidratar, sem render extra
 * dentro de um efeito.
 */
const KEY = "ob-admin:swipe-hint";
const EVENT = "ob-admin:swipe-hint";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function seen() {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    // Modo privado sem storage: sem dica.
    return true;
  }
}

export function useSwipeHint(enabled = true) {
  const wasSeen = useSyncExternalStore(subscribe, seen, () => true);
  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // idem
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return { show: enabled && !wasSeen, dismiss };
}

export function SwipeHint({
  text,
  onDismiss,
}: {
  /** Ex.: "Deslize um produto para a esquerda para o eliminar." */
  text: string;
  onDismiss: () => void;
}) {
  return (
    <div className="animate-enter-up mb-2 flex items-center gap-3 rounded-lg bg-foreground px-4 py-3 text-background md:hidden">
      <Hand aria-hidden className="h-4 w-4 shrink-0 -scale-x-100 opacity-80" />
      <p className="flex-1 text-[13px] leading-snug">{text}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Fechar dica"
        className="-mr-1 inline-flex h-8 w-8 items-center justify-center rounded-full transition-[background-color,transform] duration-150 active:scale-[0.9] active:bg-background/15"
      >
        <X aria-hidden className="h-4 w-4" />
      </button>
    </div>
  );
}
