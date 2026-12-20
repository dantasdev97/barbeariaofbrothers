"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  Gift,
  Loader2,
  MailCheck,
  QrCode,
  Scissors,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { GoogleSignInButton } from "@/components/cliente/google-signin-button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type AuthMode = "signin" | "signup";

/** O mínimo que o Supabase aceita. Validado aqui para o erro vir em português. */
const MIN_PASSWORD = 6;

/**
 * Traduz o que a API devolve. Sem isto o cliente lê inglês técnico no meio
 * de uma página em português.
 */
function toMessage(raw: string): string {
  if (/Invalid login credentials/i.test(raw)) return "Email ou palavra-passe errados.";
  if (/User already registered/i.test(raw)) {
    return "Já existe conta com este email. Entra em vez de criar.";
  }
  if (/Email not confirmed/i.test(raw)) {
    return "Falta confirmar o email. Vê a tua caixa de correio.";
  }
  if (/Password should be at least/i.test(raw)) {
    return `A palavra-passe precisa de pelo menos ${MIN_PASSWORD} caracteres.`;
  }
  if (/rate limit|too many/i.test(raw)) {
    return "Demasiadas tentativas. Aguarda um pouco e tenta de novo.";
  }
  return raw;
}

const COPY: Record<AuthMode, { title: string; lead: string; submit: string; pending: string }> = {
  signin: {
    title: "Bem-vindo de volta",
    lead: "Entra para veres os teus pontos, recompensas e cupões.",
    submit: "Entrar",
    pending: "A entrar…",
  },
  signup: {
    title: "Cria o teu cartão",
    lead: "Demora meio minuto. O cartão fica no teu telemóvel.",
    submit: "Criar conta",
    pending: "A criar…",
  },
};

/**
 * Ecrã de entrada do cliente: Google em destaque e email como alternativa,
 * com "Entrar" e "Criar conta" no mesmo sítio.
 *
 * O título muda com o modo — quem vai criar conta não é "bem-vindo de volta".
 *
 * O `next` traz a barbearia (`?unidade=`) e é para lá que navegamos depois
 * de entrar: é isso que faz o cartão nascer sozinho em vez de cair no ecrã
 * a perguntar a unidade.
 */
export function AuthScreen({
  next,
  unitSlug,
  initialMode = "signin",
  backHref,
  error,
  welcomePoints,
}: {
  next: string;
  unitSlug?: string;
  initialMode?: AuthMode;
  backHref: string;
  /** Erro devolvido pelo `/auth/callback`. */
  error?: string;
  /** Pontos com que a conta começa, quando o bónus de registo está ligado. */
  welcomePoints?: number;
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [pending, setPending] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  /**
   * Ecrãs de "vai ao email": a confirmação da conta ou o link para mudar a
   * palavra-passe. Estado do ecrã e não um `toast`: a pessoa precisa de
   * continuar a ver isto enquanto vai à caixa de correio.
   */
  const [sent, setSent] = useState<{ kind: "confirm" | "reset"; email: string } | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const isSignup = mode === "signup";
  const copy = COPY[mode];

  function switchMode(m: AuthMode) {
    setMode(m);
    setFormError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (isSignup && !name.trim()) return setFormError("Escreve o teu nome.");
    if (!email.trim()) return setFormError("Escreve o teu email.");
    if (password.length < MIN_PASSWORD) {
      return setFormError(`A palavra-passe precisa de pelo menos ${MIN_PASSWORD} caracteres.`);
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { data, error } = isSignup
        ? await supabase.auth.signUp({
            email: email.trim(),
            password,
            // `full_name` tem de ir aqui: é de `raw_user_meta_data` que a
            // função que cria o cartão tira o nome. Sem isto o cartão
            // nasceria com a parte do email antes do @.
            //
            // `emailRedirectTo`: no dia em que a confirmação de email for
            // ligada, sem ele o link do email ia para o Site URL, a raiz, que
            // não troca o `?code=` por sessão.
            options: {
              data: { full_name: name.trim() },
              emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
            },
          })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });

      if (error) throw error;

      // Com a confirmação de email ligada no Supabase, o `signUp` devolve
      // utilizador **sem sessão** e sem erro. Navegar aqui mandava a pessoa
      // para /minha-conta, que a devolvia a este ecrã sem dizer porquê.
      if (!data.session) {
        setPending(false);
        setSent({ kind: "confirm", email: email.trim() });
        return;
      }

      // Carregamento completo e não `router.push` + `router.refresh()`: os dois
      // seguidos arriscam o refresh abortar a navegação, e o pedido ao servidor
      // tem de levar o cookie de sessão acabado de escrever.
      window.location.assign(next);
    } catch (err) {
      setPending(false);
      setFormError(toMessage(err instanceof Error ? err.message : "Não foi possível entrar."));
    }
  }

  async function resendConfirmation() {
    if (sent?.kind !== "confirm") return;
    setPending(true);
    try {
      const { error } = await createClient().auth.resend({ type: "signup", email: sent.email });
      if (error) throw error;
      setFormError(null);
    } catch (err) {
      setFormError(toMessage(err instanceof Error ? err.message : "Não foi possível reenviar."));
    } finally {
      setPending(false);
    }
  }

  async function forgotPassword() {
    setFormError(null);
    if (!email.trim()) {
      setFormError("Escreve o teu email e toca outra vez em “Esqueci-me”.");
      emailRef.current?.focus();
      return;
    }
    setPending(true);
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/redefinir`,
      });
      if (error) throw error;
      setSent({ kind: "reset", email: email.trim() });
    } catch (err) {
      setFormError(toMessage(err instanceof Error ? err.message : "Não foi possível enviar."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col px-5 pb-10 pt-4 sm:justify-center sm:pt-12">
      <Link
        href={backHref}
        className="-ml-2 inline-flex min-h-11 items-center self-start rounded-lg pl-1 pr-2 text-[15px] text-muted-foreground transition-colors duration-150 hover-fine:hover:text-foreground"
      >
        <ChevronLeft aria-hidden className="h-5 w-5" />
        Programa de pontos
      </Link>

      <div className="page-enter mt-3">
        <Image src="/logo.png" alt="" width={576} height={433} className="h-11 w-auto" priority />

        {sent ? (
          <SentPanel
            kind={sent.kind}
            email={sent.email}
            pending={pending}
            error={formError}
            onResend={resendConfirmation}
            onBack={() => {
              setSent(null);
              setFormError(null);
              setMode("signin");
              setPassword("");
            }}
          />
        ) : (
          <>
            <h1 className="mt-5 text-[28px] font-bold leading-[1.1] tracking-[-0.03em]">
              {copy.title}
            </h1>
            <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{copy.lead}</p>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 p-3.5 text-[13.5px] text-destructive"
              >
                <AlertCircle aria-hidden className="mt-px h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Segmented mode={mode} onChange={switchMode} />

            {/* Google primeiro: é o caminho sem palavra-passe nem confirmação
             * de email, já que a Google garante o endereço na hora. */}
            <GoogleSignInButton
              next={next}
              unitSlug={unitSlug}
              label={isSignup ? "Criar com a Google" : "Continuar com a Google"}
              className="mt-5 min-h-12 rounded-xl bg-card text-[15px] min-[380px]:text-[15px]"
            />

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-border" />
              <span className="text-[12.5px] text-muted-foreground">ou com email</span>
              <span className="h-px flex-1 bg-border" />
            </div>

            <form onSubmit={submit} noValidate className="space-y-4">
              {isSignup && (
                <AuthField id="auth-name" label="Nome">
                  <Input
                    id="auth-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Como queres ser tratado"
                    autoComplete="name"
                    autoCapitalize="words"
                    enterKeyHint="next"
                    maxLength={60}
                    className="h-12 text-base"
                  />
                </AuthField>
              )}

              <AuthField id="auth-email" label="Email">
                <Input
                  ref={emailRef}
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@exemplo.pt"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  inputMode="email"
                  enterKeyHint="next"
                  className="h-12 text-base"
                />
              </AuthField>

              <AuthField
                id="auth-password"
                label="Palavra-passe"
                aside={
                  !isSignup && (
                    <button
                      type="button"
                      onClick={forgotPassword}
                      disabled={pending}
                      className="-my-2 inline-flex min-h-9 items-center text-[13px] font-medium text-brand-ink transition-opacity duration-150 disabled:opacity-60"
                    >
                      Esqueci-me
                    </button>
                  )
                }
                hint={isSignup ? `Pelo menos ${MIN_PASSWORD} caracteres.` : undefined}
              >
                <PasswordInput
                  id="auth-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSignup ? "Escolhe uma palavra-passe" : "A tua palavra-passe"}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  enterKeyHint="go"
                  className="h-12 text-base"
                />
              </AuthField>

              {formError && (
                <p role="alert" className="flex items-start gap-2 text-[13.5px] text-destructive">
                  <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                  {formError}
                </p>
              )}

              <Button type="submit" disabled={pending} className="h-12 w-full rounded-xl text-[15px] font-semibold">
                {pending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {copy.pending}
                  </>
                ) : (
                  copy.submit
                )}
              </Button>
            </form>

            {isSignup && <Perks welcomePoints={welcomePoints} />}

            <p className="mt-6 text-center text-[12.5px] leading-relaxed text-muted-foreground">
              Ao continuar aceitas os{" "}
              <Link href="/termos" className="underline underline-offset-2">
                termos
              </Link>{" "}
              e a{" "}
              <Link href="/privacidade" className="underline underline-offset-2">
                política de privacidade
              </Link>
              .
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/** Entrar / Criar conta. O mesmo controlo segmentado do painel. */
function Segmented({ mode, onChange }: { mode: AuthMode; onChange: (m: AuthMode) => void }) {
  return (
    <div
      role="radiogroup"
      aria-label="Tenho conta ou sou novo"
      className="relative mt-6 grid grid-cols-2 rounded-xl bg-muted p-1"
    >
      {/* O fundo branco desliza entre as duas opções em vez de saltar. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-[9px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.08),0_1px_1px_rgba(16,24,40,0.04)] transition-transform duration-200 ease-out-strong",
          mode === "signup" && "translate-x-full",
        )}
      />
      {(["signin", "signup"] as const).map((m) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={mode === m}
          onClick={() => onChange(m)}
          className={cn(
            "relative z-10 min-h-10 rounded-[9px] text-[14px] font-semibold transition-colors duration-150",
            mode === m ? "text-foreground" : "text-muted-foreground hover-fine:hover:text-foreground",
          )}
        >
          {m === "signin" ? "Entrar" : "Criar conta"}
        </button>
      ))}
    </div>
  );
}

function AuthField({
  id,
  label,
  aside,
  hint,
  children,
}: {
  id: string;
  label: string;
  aside?: React.ReactNode;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {hint && <p className="mt-1.5 text-[12.5px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** O que se ganha ao criar conta. Só no modo "Criar conta". */
function Perks({ welcomePoints }: { welcomePoints?: number }) {
  const items = [
    {
      icon: <Gift className="h-[18px] w-[18px]" />,
      text: welcomePoints ? `${welcomePoints} pontos de boas-vindas` : "Recompensas e cupões",
    },
    { icon: <Scissors className="h-[18px] w-[18px]" />, text: "Pontos em cada corte" },
    { icon: <QrCode className="h-[18px] w-[18px]" />, text: "O cartão no telemóvel, com QR" },
  ];
  return (
    <ul className="mt-6 overflow-hidden rounded-2xl border border-border/70 bg-bg-surface">
      {items.map((it) => (
        <li
          key={it.text}
          className="flex min-h-12 items-center gap-3 border-b border-border/70 px-4 py-2.5 text-[14px] last:border-b-0"
        >
          <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-brand/12 text-brand-ink">
            {it.icon}
          </span>
          {it.text}
        </li>
      ))}
    </ul>
  );
}

function SentPanel({
  kind,
  email,
  pending,
  error,
  onResend,
  onBack,
}: {
  kind: "confirm" | "reset";
  email: string;
  pending: boolean;
  error: string | null;
  onResend: () => void;
  onBack: () => void;
}) {
  return (
    <div role="status" className="mt-6">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/12 text-brand-ink">
        <MailCheck aria-hidden className="h-6 w-6" />
      </span>
      <h1 className="mt-4 text-[26px] font-bold leading-[1.1] tracking-[-0.03em]">
        {kind === "confirm" ? "Confirma o teu email" : "Vê o teu email"}
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
        Enviámos um link para <strong className="font-semibold text-foreground">{email}</strong>.{" "}
        {kind === "confirm"
          ? "Abre-o para activar a conta e receber os pontos de boas-vindas."
          : "Abre-o neste telemóvel para escolheres uma palavra-passe nova."}
      </p>
      <p className="mt-2 text-[13px] text-muted-foreground">Não chegou? Vê também a pasta de spam.</p>

      {error && (
        <p role="alert" className="mt-4 text-[13.5px] text-destructive">
          {error}
        </p>
      )}

      {kind === "confirm" && (
        <Button
          onClick={onResend}
          disabled={pending}
          variant="outline"
          className="mt-6 h-12 w-full rounded-xl text-[15px]"
        >
          {pending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> A reenviar…
            </>
          ) : (
            "Reenviar email"
          )}
        </Button>
      )}
      <Button
        onClick={onBack}
        variant={kind === "confirm" ? "ghost" : "outline"}
        className={cn("h-12 w-full rounded-xl text-[15px]", kind === "confirm" ? "mt-2" : "mt-6")}
      >
        {kind === "confirm" ? "Já confirmei — entrar" : "Voltar a entrar"}
      </Button>
    </div>
  );
}
