import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRole, ProfileRow } from "@/types/database.types";

export type AdminSession = {
  user: {
    id: string;
    email?: string;
  };
  profile: ProfileRow;
};

/** Para onde vai quem tem sessão mas não é da equipa: o cartão de cliente. */
const CLIENT_HOME = "/minha-conta";

/**
 * `sub` do access token guardado no cookie, sem o verificar.
 *
 * Só serve para saber *que* perfil pedir enquanto a verificação corre ao lado
 * — nunca para decidir acesso. Ver `requireAdminSession`.
 */
function unverifiedSubject(accessToken: string | undefined): string | null {
  const payload = accessToken?.split(".")[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof claims.sub === "string" ? claims.sub : null;
  } catch {
    return null;
  }
}

/**
 * Sessão de staff do pedido actual.
 *
 * Duas decisões de desempenho, ambas medidas:
 *
 * 1. `cache()` — o layout do admin, o layout da operação e a página pedem a
 *    sessão cada um por si. Sem isto eram três verificações por pedido (o Next
 *    junta os fetch iguais, mas não os que dependem uns dos outros).
 *
 * 2. Verificação e perfil em paralelo — antes era `getUser()` (ida ao Supabase
 *    Auth) e, só depois, a leitura do perfil: duas idas em série antes de a
 *    página começar. O id do utilizador já está no cookie, por isso o perfil
 *    pode ser pedido ao mesmo tempo que a verificação. O perfil só é usado se
 *    `getUser()` confirmar que o token é válido e é desse mesmo utilizador;
 *    um cookie forjado dá um `sub` que não bate certo e vai para o login.
 *    Além disso a leitura do perfil corre com a sessão (RLS), por isso o
 *    PostgREST também rejeita um token mal assinado.
 */
export const requireAdminSession = cache(async (): Promise<AdminSession> => {
  const supabase = await createClient();

  // Lê o cookie (renova o token se tiver expirado). Não vai à rede de outra
  // forma — a verificação a sério é o `getUser()` abaixo.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const accessToken = session?.access_token;
  const sub = unverifiedSubject(accessToken);
  if (!accessToken || !sub) redirect("/login");

  const [
    {
      data: { user },
    },
    { data: profile },
  ] = await Promise.all([
    // Com o token passado à mão: `getUser()` sem argumento segura o bloqueio
    // interno do supabase-js durante a ida à rede, e a leitura do perfil (que
    // pede o token ao mesmo cliente) ficava à espera — voltava a ser série.
    supabase.auth.getUser(accessToken),
    supabase.from("profiles").select("*").eq("id", sub).maybeSingle(),
  ]);

  if (!user || user.id !== sub) redirect("/login");
  // Sessão válida mas sem perfil de staff: é um cliente. Antes era o proxy que
  // fazia este desvio, com uma leitura própria do perfil em cada pedido.
  if (!profile) redirect(CLIENT_HOME);

  return {
    user: {
      id: user.id,
      email: user.email ?? undefined,
    },
    profile: profile as ProfileRow,
  };
});

export async function assertAdmin() {
  const { user } = await requireAdminSession();
  return user;
}

/**
 * Garante que o utilizador autenticado tem uma das roles permitidas.
 * Barbeiros tentando aceder a páginas de configuração vão para /admin/operacao.
 */
export async function requireRole(allowed: ProfileRole[]): Promise<AdminSession> {
  const session = await requireAdminSession();
  if (!allowed.includes(session.profile.role)) {
    if (session.profile.role === "barbeiro") redirect("/admin/operacao");
    redirect("/admin");
  }
  return session;
}
