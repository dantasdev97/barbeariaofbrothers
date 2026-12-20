"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { UNIT_COOKIE } from "@/lib/unit-memory";

type UnidadeState = {
  slug: string | null;
  setSlug: (slug: string) => void;
  clear: () => void;
};

export const useUnidade = create<UnidadeState>()(
  persist(
    (set) => ({
      slug: null,
      setSlug: (slug) => {
        // Espelhado num cookie para o proxy abrir esta casa na próxima visita a `/`.
        if (typeof document !== "undefined") {
          const oneYear = 60 * 60 * 24 * 365;
          const secure = location.protocol === "https:" ? "; secure" : "";
          document.cookie = `${UNIT_COOKIE}=${slug}; path=/; max-age=${oneYear}; samesite=lax${secure}`;
        }
        set({ slug });
      },
      clear: () => {
        if (typeof document !== "undefined") {
          document.cookie = `${UNIT_COOKIE}=; path=/; max-age=0`;
        }
        set({ slug: null });
      },
    }),
    {
      name: "bof.unidade.v1",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
