"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Plus, Share, Smartphone, SquarePlus } from "lucide-react";
import { AppGroup, AppIcon, AppRow } from "@/components/cliente/app-ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { isNative } from "@/lib/native/platform";

/**
 * "Instalar a app": põe o cartão no ecrã principal do telemóvel.
 *
 * Não há service worker de propósito — instalar não precisa de um desde o
 * Chrome 112, e um service worker com cache pode servir páginas velhas depois
 * de um deploy. Aqui é só o manifesto (`/manifest-cliente.webmanifest`).
 *
 * - Android/Chrome/Edge: o browser dispara `beforeinstallprompt`; guardamos o
 *   evento e o toque abre o diálogo nativo.
 * - iPhone/iPad (Safari): não há API. O toque abre uma folha com os dois
 *   passos (Partilhar → Adicionar ao ecrã principal).
 * - Já instalada, dentro da app Capacitor ou num browser sem nenhuma das duas
 *   vias: a linha não aparece.
 */

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type InstallState = {
  prompt: InstallPromptEvent | null;
  installed: boolean;
};

// O evento pode chegar antes de o cartão montar, por isso o ouvinte é do
// módulo e não do componente.
let state: InstallState = { prompt: null, installed: false };
const listeners = new Set<() => void>();
const emit = (next: Partial<InstallState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    emit({ prompt: e as InstallPromptEvent });
  });
  window.addEventListener("appinstalled", () => emit({ prompt: null, installed: true }));
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

type Mode = "hidden" | "prompt" | "ios" | "installed";

const SERVER_MODE: Mode = "hidden";

function currentMode(): Mode {
  if (isNative()) return "hidden";
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "hidden";
  if (state.installed) return "installed";
  if (state.prompt) return "prompt";
  const ua = navigator.userAgent;
  const ios =
    /iPhone|iPad|iPod/.test(ua) ||
    // iPadOS apresenta-se como Mac; o toque denuncia-o.
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "hidden";
}

export function InstallAppGroup() {
  const mode = useSyncExternalStore(subscribe, currentMode, () => SERVER_MODE);
  const [iosOpen, setIosOpen] = useState(false);

  if (mode === "hidden") return null;

  async function install() {
    if (mode === "ios") {
      setIosOpen(true);
      return;
    }
    const prompt = state.prompt;
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    // O evento só serve uma vez; se recusou, o Chrome volta a dispará-lo
    // mais tarde por iniciativa própria.
    emit({ prompt: null, installed: outcome === "accepted" });
  }

  return (
    <>
      <AppGroup footer="O cartão abre direto do ecrã principal, sem passar pelo browser.">
        {mode === "installed" ? (
          <AppRow
            icon={
              <AppIcon tone="good">
                <Check />
              </AppIcon>
            }
            title="App instalada"
            subtitle="Procura o ícone Of Brothers no ecrã principal"
            chevron={false}
          />
        ) : (
          <AppRow
            icon={
              <AppIcon tone="brand">
                <Smartphone />
              </AppIcon>
            }
            title="Instalar a app"
            subtitle="O teu cartão a um toque"
            onClick={install}
          />
        )}
      </AppGroup>

      <Dialog open={iosOpen} onOpenChange={setIosOpen}>
        <DialogContent sheet>
          <DialogHeader>
            <DialogTitle>Instalar no iPhone</DialogTitle>
            <DialogDescription>Três toques no Safari e o cartão fica no ecrã principal.</DialogDescription>
          </DialogHeader>
          <ol className="mt-1 overflow-hidden rounded-2xl border border-border/70 bg-bg-surface">
            <Step n={1} icon={<Share />}>
              Toca em <strong className="font-semibold">Partilhar</strong> na barra do Safari
            </Step>
            <Step n={2} icon={<SquarePlus />}>
              Escolhe <strong className="font-semibold">Adicionar ao ecrã principal</strong>
            </Step>
            <Step n={3} icon={<Plus />}>
              Confirma em <strong className="font-semibold">Adicionar</strong>
            </Step>
          </ol>
          <p className="mt-3 px-1 text-[13px] text-muted-foreground">
            Noutro browser do iPhone, abre esta página no Safari primeiro.
          </p>
          <button type="button" className="btn btn-ink mt-5 w-full" onClick={() => setIosOpen(false)}>
            Percebi
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Step({ n, icon, children }: { n: number; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 border-b border-border/70 px-4 py-3.5 last:border-b-0">
      <AppIcon>{icon}</AppIcon>
      <span className="text-[15px] leading-snug">
        <span className="sr-only">Passo {n}: </span>
        {children}
      </span>
    </li>
  );
}
