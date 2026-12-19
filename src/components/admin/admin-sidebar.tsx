"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { project, rubberband, VelocityTracker } from "@/lib/gestures";
import {
  isNavActive,
  type NavItem,
  visibleNav as filterNav,
} from "@/components/admin/nav-items";

type Props = { email: string; role: string };

export function AdminSidebar({ email, role }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);

  // O separador "Mais" da tab bar abre esta gaveta. Um evento em vez de
  // estado partilhado: são dois componentes irmãos no layout do servidor.
  useEffect(() => {
    const openMenu = () => setOpen(true);
    window.addEventListener("admin:menu", openMenu);
    return () => window.removeEventListener("admin:menu", openMenu);
  }, []);

  useDrawerSwipe(drawerRef, scrimRef, open, () => setOpen(false));

  // Escape fecha; enquanto aberta, o body não faz scroll por baixo.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function logout() {
    const sb = createClient();
    await sb.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const visibleNav = filterNav(role);
  // No mobile, os 4 destinos principais já estão na tab bar inferior — a
  // gaveta serve o resto. No desktop mostra tudo, que é a única navegação.
  const primary = visibleNav.filter((i) => i.tab);
  const secondary = visibleNav.filter((i) => !i.tab);

  const navLink = (item: NavItem, onClick?: () => void) => {
    const { href, label, icon: Icon } = item;
    const active = isNavActive(item, pathname);
    return (
      <Link
        key={href}
        href={href}
        onClick={onClick}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group inline-flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium",
          "transition-[background-color,color,transform] duration-200 ease-out-strong",
          "active:scale-[0.98]",
          active
            ? "bg-brand text-primary-foreground shadow-lg shadow-brand/20"
            : "text-muted-foreground hover:bg-background hover:text-foreground",
        )}
      >
        <Icon
          className={cn(
            "h-4 w-4 shrink-0 transition-transform duration-200 ease-out-strong",
            // Hover só em ponteiros finos: no telemóvel o toque dispara
            // hover e o ícone ficava deslocado depois do tap.
            !active && "hover-fine:group-hover:translate-x-0.5",
          )}
        />
        {label}
      </Link>
    );
  };

  const groupLabel = (text: string) => (
    <p className="px-4 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground/60">
      {text}
    </p>
  );

  return (
    <>
      {/* Top bar (mobile) */}
      {/* `pt-[env(safe-area-inset-top)]` sempre, e não só na app nativa: no
       * atalho do ecrã principal (PWA, status bar translúcida) a página
       * começa por baixo da barra de estado, e o botão do menu ficava
       * escondido atrás do relógio — inalcançável mesmo a fazer scroll. */}
      <div className="sticky top-0 z-30 box-content flex h-14 items-center justify-between border-b border-border/60 bg-background/75 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-150 md:hidden">
        <Link
          href="/admin"
          className="-ml-1 flex min-h-11 items-center gap-2 rounded-lg px-1"
        >
          <Image src="/logo.png" alt="" width={28} height={28} />
          <span className="font-heading text-sm font-semibold">Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-[background-color,transform] duration-150 ease-out-strong hover-fine:hover:bg-muted hover-fine:hover:text-foreground active:scale-[0.92]"
          aria-label="Abrir menu"
          aria-expanded={open}
        >
          <Menu className="h-[18px] w-[18px]" />
        </button>
      </div>

      {/* Gaveta (mobile).
       * Fica sempre montada para que a saída também anime — desmontar
       * cortava a animação de fecho a meio. `invisible` tira-a das
       * interacções e da árvore de acessibilidade quando fechada. */}
      <div
        className={cn(
          "fixed inset-0 z-50 md:hidden",
          open ? "visible" : "invisible delay-300",
        )}
        aria-hidden={!open}
      >
        <div
          ref={scrimRef}
          onClick={() => setOpen(false)}
          className={cn(
            "absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity ease-out-strong",
            open ? "opacity-100 duration-300" : "opacity-0 duration-200",
          )}
        />
        <aside
          ref={drawerRef}
          className={cn(
            "absolute inset-y-0 left-0 flex w-72 max-w-[85vw] touch-pan-y flex-col border-r border-border bg-bg-surface pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]",
            "transition-transform ease-drawer will-change-transform",
            // Sair é mais rápido do que entrar: o utilizador já decidiu.
            open ? "translate-x-0 duration-300" : "-translate-x-full duration-200",
          )}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
            {/* Cada destino dentro da gaveta fecha-a explicitamente — é o que
             * evita ter de a sincronizar com o pathname num efeito. */}
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="-ml-1 flex min-h-11 items-center gap-2 rounded-lg px-1"
            >
              <Image src="/logo.png" alt="" width={28} height={28} />
              <span className="font-heading text-sm font-semibold">Admin</span>
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-[background-color,transform] duration-150 ease-out-strong hover-fine:hover:bg-muted hover-fine:hover:text-foreground active:scale-[0.92]"
              aria-label="Fechar"
            >
              <X className="h-[18px] w-[18px]" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-4 pb-4">
            {secondary.length > 0 && groupLabel("Gerir")}
            <div className="flex flex-col gap-1">
              {secondary.map((item) => navLink(item, () => setOpen(false)))}
            </div>
            {primary.length > 0 && (
              <>
                {groupLabel("Atalhos")}
                <div className="flex flex-col gap-1">
                  {primary.map((item) => navLink(item, () => setOpen(false)))}
                </div>
              </>
            )}
          </nav>

          <UserBlock email={email} role={role} onLogout={logout} />
        </aside>
      </div>

      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-[100dvh] w-72 shrink-0 flex-col border-r border-border bg-bg-surface md:flex">
        <div className="flex h-20 shrink-0 items-center gap-3 border-b border-border px-6">
          <div className="relative">
            <div className="absolute inset-0 -z-10 rounded-full bg-brand/20 blur-lg" />
            <Image
              src="/logo.png"
              alt=""
              width={40}
              height={40}
              className="relative z-10"
            />
          </div>
          <div>
            <p className="font-heading text-base font-bold leading-tight">
              Of Brothers
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-brand/70">
              Admin
            </p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 pb-6">
          <div className="flex flex-col gap-1 pt-4">
            {primary.map((item) => navLink(item))}
          </div>
          {secondary.length > 0 && (
            <>
              {groupLabel("Gerir")}
              <div className="flex flex-col gap-1">
                {secondary.map((item) => navLink(item))}
              </div>
            </>
          )}
        </nav>

        <UserBlock email={email} role={role} onLogout={logout} />
      </aside>
    </>
  );
}

function UserBlock({
  email,
  role,
  onLogout,
}: {
  email: string;
  role: string;
  onLogout: () => void;
}) {
  return (
    <div className="mt-auto shrink-0 border-t border-border p-5">
      <div className="mb-4 rounded-lg bg-background p-4">
        <p className="truncate text-sm font-semibold">{email}</p>
        <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-brand/70">
          {role}
        </p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={onLogout}
        className="w-full justify-start text-muted-foreground hover:bg-background hover:text-foreground"
      >
        <LogOut className="mr-2 h-4 w-4" />
        Sair
      </Button>
    </div>
  );
}

/**
 * Fechar a gaveta arrastando-a para a esquerda.
 *
 * A gaveta segue o dedo 1:1 e o fundo escurecido clareia na mesma
 * proporção; para a direita resiste (rubber-band), porque não há mais
 * gaveta. Ao largar decide pela velocidade projectada: um flick curto fecha.
 */
function useDrawerSwipe(
  drawerRef: React.RefObject<HTMLElement | null>,
  scrimRef: React.RefObject<HTMLDivElement | null>,
  open: boolean,
  close: () => void,
) {
  useEffect(() => {
    const drawer = drawerRef.current;
    const scrim = scrimRef.current;
    if (!open || !drawer || !scrim) return;

    let startX = 0;
    let startY = 0;
    let x = 0;
    let tracking = false;
    let locked = false;
    const velocity = new VelocityTracker();

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      tracking = true;
      locked = false;
      startX = e.clientX;
      startY = e.clientY;
      x = 0;
      velocity.reset();
      velocity.add(0);
    };

    const onMove = (e: PointerEvent) => {
      if (!tracking) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!locked) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          tracking = false;
          return;
        }
        if (Math.abs(dx) < 10) return;
        locked = true;
        drawer.setPointerCapture(e.pointerId);
        drawer.style.transition = "none";
        scrim.style.transition = "none";
      }
      const width = drawer.offsetWidth;
      x = dx > 0 ? rubberband(dx, width) : dx;
      velocity.add(x);
      drawer.style.transform = `translate3d(${x}px,0,0)`;
      scrim.style.opacity = String(Math.max(0, 1 + Math.min(0, x) / width));
    };

    const onUp = () => {
      if (!tracking) return;
      tracking = false;
      if (!locked) return;
      const width = drawer.offsetWidth;
      const projected = x + project(velocity.velocity());
      // Devolve a gaveta às classes: elas animam a partir do valor actual.
      drawer.style.transition = "";
      scrim.style.transition = "";
      drawer.style.transform = "";
      scrim.style.opacity = "";
      if (projected < -width / 2) close();
    };

    drawer.addEventListener("pointerdown", onDown);
    drawer.addEventListener("pointermove", onMove);
    drawer.addEventListener("pointerup", onUp);
    drawer.addEventListener("pointercancel", onUp);
    return () => {
      drawer.removeEventListener("pointerdown", onDown);
      drawer.removeEventListener("pointermove", onMove);
      drawer.removeEventListener("pointerup", onUp);
      drawer.removeEventListener("pointercancel", onUp);
    };
  }, [drawerRef, scrimRef, open, close]);
}
