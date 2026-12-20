"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import {
  AlertCircle,
  ChevronLeft,
  Gift,
  Loader2,
  Mail,
  MailCheck,
  QrCode,
  Scissors,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { GoogleSignInButton } from "@/components/cliente/google-signin-button";
import { UnitMedia } from "@/components/public/unit-media";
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
    lead: "Os teus pontos, recompensas e cupões, sempre no telemóvel.",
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
 * O método com que a pessoa entrou da última vez, neste telemóvel.
 *
 * Quem tem conta Google e conta de email esquece-se de qual usou, cria uma
 * segunda e fica com dois cartões. O selo "Último usado" responde antes da
 * pergunta. Fica no aparelho (localStorage), não na conta: antes de entrar
 * ainda não sabemos quem é.
 */
type Method = "google" | "email";
const LAST_METHOD_KEY = "bof.auth.last";

function subscribeStorage(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}
function readLastMethod(): Method | null {
  try {
    const v = localStorage.getItem(LAST_METHOD_KEY);
    return v === "google" || v === "email" ? v : null;
  } catch {
    return null;
  }
}
function rememberMethod(m: Method) {
  try {
    localStorage.setItem(LAST_METHOD_KEY, m);
  } catch {
    // Modo privado sem armazenamento: só se perde o selo.
  }
}

/**
 * Ecrã de entrada do cliente: Google em destaque e email como alternativa,
 * com "Entrar" e "Criar conta" no mesmo sítio.
 *
 * O título muda com o modo — quem vai criar conta não é "bem-vindo de volta".
 *
 * Primeiro só a escolha do método, por cima do vídeo da Brothers 1; o
 * formulário de email abre no mesmo sítio quando é pedido. Assim o ecrã de
 * chegada tem duas decisões, não sete campos.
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
  hero,
}: {
  next: string;
  unitSlug?: string;
  initialMode?: AuthMode;
  backHref: string;
  /** Erro devolvido pelo `/auth/callback`. */
  error?: string;
  /** Pontos com que a conta começa, quando o bónus de registo está ligado. */
  welcomePoints?: number;
  /** Vídeo e foto do topo (a Brothers 1). Sem eles fica o fundo da marca. */
  hero: { video: string | null; image: string | null };
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [view, setView] = useState<"choose" | "email">("choose");
  const lastMethod = useSyncExternalStore(subscribeStorage, readLastMethod, () => null);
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
  const [sent, setSent] = useState<{
    kind: "confirm" | "reset";
    email: string;
  } | null>(null);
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
              emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
                next,
              )}`,
            },
          })
        : await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

      if (error) throw error;

      // Com a confirmação de email ligada no Supabase, o `signUp` devolve
      // utilizador **sem sessão** e sem erro. Navegar aqui mandava a pessoa
      // para /minha-conta, que a devolvia a este ecrã sem dizer porquê.
      rememberMethod("email");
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
      const { error } = await createClient().auth.resend({
        type: "signup",
        email: sent.email,
      });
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

  const showEmail = view === "email" || sent !== null;

  return (
    <div className="auth-dark relative isolate flex min-h-[100svh] flex-1 flex-col overflow-hidden">
      {/* Topo: o vídeo encolhe quando o formulário abre, para os campos
       * ficarem sobre preto liso e não sobre a imagem. */}
      <div
        aria-hidden
        className={cn(
          "absolute inset-x-0 top-0 -z-10 overflow-hidden transition-[height] duration-500 ease-out-strong",
          showEmail ? "h-[34svh]" : "h-[62svh]",
        )}
      >
        <div className="auth-hero-media absolute inset-0">
          <UnitMedia
            video={hero.video}
            image={hero.image}
            alt="Barbearia Of Brothers, Leiria Centro"
            priority
            sizes="100vw"
          />
        </div>
        {/* Escurece o topo (o botão de voltar lê-se) e funde o fundo no
         * preto com uma curva suave, sem "degrau" onde o vídeo acaba. */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(19,18,16,0.55)_0%,rgba(19,18,16,0.1)_18%,rgba(19,18,16,0.38)_38%,rgba(19,18,16,0.8)_57%,rgba(19,18,16,0.96)_76%,#131210_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(70%_60%_at_50%_100%,rgba(243,146,0,0.16),transparent_70%)]" />
      </div>

      <Link
        href={backHref}
        aria-label="Voltar ao programa de pontos"
        className="absolute left-4 top-[calc(env(safe-area-inset-top)+12px)] z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/25 text-white backdrop-blur-md transition-[transform,background-color] duration-150 ease-out-strong active:scale-[0.94] active:duration-75 hover-fine:hover:bg-black/40"
      >
        <ChevronLeft aria-hidden className="h-5 w-5" />
      </Link>

      <div className="relative mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-end px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-24">
        {sent ? (
          <div className="animate-enter-up">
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
          </div>
        ) : view === "choose" ? (
          <div className="flex flex-col items-center text-center">
            <Image
              src="/logo-light.png"
              alt="Barbearia Of Brothers"
              width={576}
              height={433}
              priority
              className="auth-rise h-20 w-auto drop-shadow-[0_6px_24px_rgba(0,0,0,0.55)] [@media(max-height:620px)]:h-14"
            />

            {/* `key`: o título troca com uma entrada curta, não aos saltos. */}
            <div key={mode} className="mt-4 animate-enter-up [@media(max-height:620px)]:mt-2.5 [text-shadow:0_2px_18px_rgba(0,0,0,0.45)]">
              {isSignup && welcomePoints ? (
                <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-brand/15 px-3 py-1 text-[13px] font-semibold text-brand">
                  <Gift aria-hidden className="h-4 w-4" />
                  {welcomePoints} pontos de boas-vindas
                </span>
              ) : null}
              <h1
                className="auth-rise text-[28px] font-bold leading-[1.1] tracking-[-0.03em]"
                style={{ "--i": 1 } as React.CSSProperties}
              >
                {isSignup ? "Cria o teu cartão" : copy.title}
              </h1>
              <p
                className="auth-rise mx-auto mt-2 max-w-[30ch] text-[15px] leading-relaxed text-white/65"
                style={{ "--i": 2 } as React.CSSProperties}
              >
                {copy.lead}
              </p>
            </div>

            {error && <ErrorNote className="mt-5 text-left">{error}</ErrorNote>}

            <div className="mt-7 flex w-full flex-col gap-3 [@media(max-height:620px)]:mt-5">
              <MethodSlot last={lastMethod === "google"} i={3}>
                <GoogleSignInButton
                  next={next}
                  unitSlug={unitSlug}
                  onStart={() => rememberMethod("google")}
                  label={isSignup ? "Criar com a Google" : "Continuar com a Google"}
                  className="border-white bg-white text-[#131210] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.7)] hover-fine:hover:border-white hover-fine:hover:bg-white/90"
                />
              </MethodSlot>
              <MethodSlot last={lastMethod === "email"} i={4}>
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setView("email");
                  }}
                  className="inline-flex min-h-[3.25rem] w-full items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.08] px-4 text-[15px] font-semibold text-white backdrop-blur-md transition-[background-color,transform] duration-150 ease-out-strong active:scale-[0.97] active:duration-75 hover-fine:hover:bg-white/[0.13] min-[380px]:gap-3 min-[380px]:text-base"
                >
                  <Mail aria-hidden className="h-5 w-5" />
                  {isSignup ? "Criar com email" : "Continuar com email"}
                </button>
              </MethodSlot>
            </div>

            <p
              className="auth-rise mt-5 text-[14px] text-white/60"
              style={{ "--i": 5 } as React.CSSProperties}
            >
              {isSignup ? "Já tens cartão?" : "Ainda não tens cartão?"}{" "}
              <button
                type="button"
                onClick={() => switchMode(isSignup ? "signin" : "signup")}
                className="-my-2 inline-flex min-h-11 items-center font-semibold text-white underline decoration-white/30 underline-offset-4 transition-colors duration-150 hover-fine:hover:decoration-white"
              >
                {isSignup ? "Entrar" : "Criar conta"}
              </button>
            </p>
          </div>
        ) : (
          <div className="animate-enter-up">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setView("choose");
              }}
              className="-ml-2 inline-flex min-h-11 items-center gap-0.5 rounded-lg pl-1 pr-2 text-[15px] text-white/70 transition-colors duration-150 hover-fine:hover:text-white"
            >
              <ChevronLeft aria-hidden className="h-5 w-5" />
              Outras opções
            </button>

            <h1 className="mt-2 text-[26px] font-bold leading-[1.1] tracking-[-0.03em]">
              {copy.title}
            </h1>
            <p className="mt-1.5 text-[15px] leading-relaxed text-white/65">{copy.lead}</p>

            {error && <ErrorNote className="mt-5">{error}</ErrorNote>}

            <Segmented mode={mode} onChange={switchMode} />

            <form onSubmit={submit} noValidate className="mt-5 space-y-4">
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
                    className={FIELD}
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
                  className={FIELD}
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
                  className={FIELD}
                />
              </AuthField>

              {formError && (
                <p role="alert" className="flex items-start gap-2 text-[13.5px] text-red-300">
                  <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={pending}
                className="btn btn-brand w-full text-[15px] disabled:opacity-60"
              >
                {pending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {copy.pending}
                  </>
                ) : (
                  copy.submit
                )}
              </button>
            </form>

            {isSignup && <Perks welcomePoints={welcomePoints} />}
          </div>
        )}

        <p className="mt-6 text-center text-[12.5px] leading-relaxed text-white/45">
          Ao continuar aceitas os{" "}
          <Link
            href="/termos"
            className="underline underline-offset-2 hover-fine:hover:text-white/80"
          >
            termos
          </Link>{" "}
          e a{" "}
          <Link
            href="/privacidade"
            className="underline underline-offset-2 hover-fine:hover:text-white/80"
          >
            política de privacidade
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

/** Campos sobre o escuro: um véu de branco para se verem como caixas. */
const FIELD = "h-12 bg-white/[0.05] text-base text-white focus-visible:ring-brand/30";

/** Cada botão de método, com o selo "Último usado" quando é o caso. */
function MethodSlot({
  last,
  i,
  children,
}: {
  last: boolean;
  i: number;
  children: React.ReactNode;
}) {
  return (
    <div className="auth-rise relative" style={{ "--i": i } as React.CSSProperties}>
      {children}
      {last && (
        <span className="pointer-events-none absolute -top-2.5 right-3 animate-badge-pop rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold leading-4 text-ink shadow-[0_4px_14px_-4px_rgba(243,146,0,0.8)] [animation-delay:600ms]">
          Último usado
        </span>
      )}
    </div>
  );
}

function ErrorNote({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className={cn(
        "flex w-full items-start gap-2.5 rounded-xl border border-red-400/25 bg-red-500/10 p-3.5 text-[13.5px] text-red-200",
        className,
      )}
    >
      <AlertCircle aria-hidden className="mt-px h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

/** Entrar / Criar conta. O mesmo controlo segmentado do painel. */
function Segmented({ mode, onChange }: { mode: AuthMode; onChange: (m: AuthMode) => void }) {
  return (
    <div
      role="radiogroup"
      aria-label="Tenho conta ou sou novo"
      className="relative mt-5 grid grid-cols-2 rounded-xl bg-white/[0.07] p-1"
    >
      {/* O fundo branco desliza entre as duas opções em vez de saltar. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-[9px] bg-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-transform duration-200 ease-out-strong",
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
            mode === m
              ? "text-foreground"
              : "text-muted-foreground hover-fine:hover:text-foreground",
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
    {
      icon: <Scissors className="h-[18px] w-[18px]" />,
      text: "Pontos em cada corte",
    },
    {
      icon: <QrCode className="h-[18px] w-[18px]" />,
      text: "O cartão no telemóvel, com QR",
    },
  ];
  return (
    <ul className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]">
      {items.map((it) => (
        <li
          key={it.text}
          className="flex min-h-12 items-center gap-3 border-b border-white/10 px-4 py-2.5 text-[14px] text-white/85 last:border-b-0"
        >
          <span
            aria-hidden
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-brand/15 text-brand"
          >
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
    <div role="status">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/15 text-brand">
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
      <p className="mt-2 text-[13px] text-muted-foreground">
        Não chegou? Vê também a pasta de spam.
      </p>

      {error && (
        <p role="alert" className="mt-4 text-[13.5px] text-red-300">
          {error}
        </p>
      )}

      {kind === "confirm" && (
        <button
          type="button"
          onClick={onResend}
          disabled={pending}
          className="btn btn-outline-dark mt-6 w-full text-[15px] disabled:opacity-60"
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> A reenviar…
            </>
          ) : (
            "Reenviar email"
          )}
        </button>
      )}
      <button
        type="button"
        onClick={onBack}
        className={cn(
          "btn w-full text-[15px]",
          kind === "confirm" ? "mt-2 text-white/80" : "btn-brand mt-6",
        )}
      >
        {kind === "confirm" ? "Já confirmei — entrar" : "Voltar a entrar"}
      </button>
    </div>
  );
}
