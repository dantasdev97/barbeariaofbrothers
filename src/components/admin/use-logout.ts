"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** Termina a sessão e volta ao login. `pending` serve para o botão mostrar que está a sair. */
export function useLogout() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function logout() {
    if (pending) return;
    setPending(true);
    try {
      await createClient().auth.signOut();
      router.push("/login");
      router.refresh();
    } catch {
      setPending(false);
    }
  }

  return { logout, pending };
}
