"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { createClient } from "@/lib/supabase/client";
import { safeNext } from "@/lib/safe-next";

export function LoginForm() {
  const searchParams = useSearchParams();
  const raw = searchParams.get("next") ?? "/admin";
  const next = safeNext(raw, "/admin");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    if (error) {
      setPending(false);
      setError(
        /rate limit|too many/i.test(error.message)
          ? "Demasiadas tentativas. Aguarda um pouco."
          : "Email ou palavra-passe incorretos.",
      );
      return;
    }
    // Fica em "A entrar…" até a página nova chegar: sem isto o botão
    // acordava durante o carregamento e convidava a tocar outra vez.
    window.location.href = next;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="email" className="mb-1.5 block text-[13px] font-medium">
          Email
        </label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputMode="email"
          enterKeyHint="next"
          placeholder="nome@exemplo.pt"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-12 text-base"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-[13px] font-medium">
          Palavra-passe
        </label>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          enterKeyHint="go"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-12 text-base"
        />
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-2 text-[13.5px] text-destructive">
          <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <Button type="submit" disabled={pending} className="h-12 w-full rounded-xl text-[15px] font-semibold">
        {pending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            A entrar…
          </>
        ) : (
          "Entrar"
        )}
      </Button>
    </form>
  );
}
