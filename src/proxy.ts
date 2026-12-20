import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, isLocale, localeFromAcceptLanguage } from "@/lib/i18n/config";
import { ALL_UNITS_PARAM, UNIT_COOKIE, isUnitSlug } from "@/lib/unit-memory";

const ADMIN_PREFIX = "/admin";
const LOGIN_PATH = "/login";

export async function proxy(request: NextRequest) {
  // Código de OAuth que aterrou na homepage.
  //
  // Quando o `redirectTo` que pedimos não bate certo com a lista de Redirect
  // URLs do projecto, o Supabase descarta-o em silêncio e devolve o `?code=`
  // ao Site URL — a raiz. A raiz não troca o código por sessão (só o
  // `/auth/callback` o faz), por isso a pessoa voltava da Google ao site sem
  // sessão, sem cartão e sem erro nenhum à vista.
  //
  // Reencaminhar aqui salva o percurso: o código ainda não foi gasto, o
  // `/auth/callback` troca-o e repõe a unidade a partir do cookie
  // `ob_unidade`. Só a raiz, para não tocar em `/redefinir`, que trata do seu
  // código no browser, nem no próprio `/auth/callback`.
  if (
    request.nextUrl.pathname === "/" &&
    request.nextUrl.searchParams.has("code")
  ) {
    const target = request.nextUrl.clone();
    target.pathname = "/auth/callback";
    return NextResponse.redirect(target);
  }

  // A barbearia de sempre. Quem já escolheu uma casa (o cookie é gravado ao
  // visitar a página dela) entra directamente nela, em vez de voltar a
  // escolher. `/?todas` mostra a página das duas casas na mesma — é para lá
  // que aponta "Todas as barbearias" no seletor do cabeçalho.
  //
  // Aqui e não na página: a raiz continua estática, e o salto acontece antes
  // de qualquer render.
  if (
    request.nextUrl.pathname === "/" &&
    request.method === "GET" &&
    !request.nextUrl.searchParams.has(ALL_UNITS_PARAM)
  ) {
    const saved = request.cookies.get(UNIT_COOKIE)?.value;
    if (isUnitSlug(saved)) {
      const target = request.nextUrl.clone();
      target.pathname = `/${saved}`;
      return NextResponse.redirect(target);
    }
  }

  let response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Só há uma pergunta a fazer aqui: existe sessão? A verificação do token e
  // o perfil de staff ficam no servidor (`requireAdminSession`), uma vez por
  // pedido. Antes o proxy fazia `getUser()` e lia o perfil em cada pedido —
  // duas idas ao Supabase em série antes de a página sequer começar, e depois
  // o layout repetia as duas. Medido com 90 ms por ida: ~180 ms a menos no
  // primeiro byte de cada página do painel.
  //
  // `getSession()` lê o cookie e só vai à rede quando o token expirou, para o
  // renovar — que é o trabalho que o proxy tem de fazer pelas páginas.
  // Não decide acesso a nada: quem decide é o servidor, com `getUser()`.
  let hasSession = false;

  if (supabaseUrl && supabaseKey) {
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    });

    const { data } = await supabase.auth.getSession();
    hasSession = !!data.session;
  }

  const { pathname } = request.nextUrl;

  // Admin sem sessão nenhuma vai já para o login, com o destino guardado.
  // Quem tem sessão mas não é staff (um cliente) é desviado para o cartão
  // pelo próprio `requireAdminSession`.
  if (pathname.startsWith(ADMIN_PREFIX) && !hasSession) {
    const redirect = request.nextUrl.clone();
    redirect.pathname = LOGIN_PATH;
    redirect.searchParams.set("next", pathname);
    return NextResponse.redirect(redirect);
  }

  // Note: Removed automatic /login → /admin redirect to prevent redirect loops
  // Users logging in will stay on /login page after successful auth

  // Locale cookie — first visit only. Googlebot never sends it, so it always
  // falls back to `pt`: the indexed version stays the Portuguese one.
  const currentLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  if (!isLocale(currentLocale)) {
    const guessed = localeFromAcceptLanguage(request.headers.get("accept-language"));
    response.cookies.set(LOCALE_COOKIE, guessed, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Run on all paths except static files, _next internals, and image assets.
     */
    "/((?!_next/static|_next/image|favicon.ico|logo.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
