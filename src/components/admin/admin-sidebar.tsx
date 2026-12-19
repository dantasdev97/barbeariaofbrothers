"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  isNavActive,
  ROLE_LABEL,
  type NavItem,
  visibleNav as filterNav,
} from "@/components/admin/nav-items";
import { useLogout } from "@/components/admin/use-logout";

type Props = { email: string; role: string };

export function AdminSidebar({ email, role }: Props) {
  const pathname = usePathname();
  const { logout, pending } = useLogout();

  const visibleNav = filterNav(role);
  const primary = visibleNav.filter((i) => i.tab);
  const secondary = visibleNav.filter((i) => !i.tab);

  const navLink = (item: NavItem) => {
    const { href, label, icon: Icon } = item;
    const active = isNavActive(item, pathname);
    return (
      <Link
        key={href}
        href={href}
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

  // Só desktop. No telemóvel a navegação é a tab bar, e o resto (páginas,
  // perfil, Sair) está no menu "Mais" — a barra de topo deixou de existir.
  return (
    <>
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-[100dvh] w-72 shrink-0 flex-col border-r border-border bg-bg-surface pt-[env(safe-area-inset-top)] md:flex print:hidden">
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

        <UserBlock email={email} role={role} onLogout={logout} pending={pending} />
      </aside>
    </>
  );
}

function UserBlock({
  email,
  role,
  onLogout,
  pending,
}: {
  email: string;
  role: string;
  onLogout: () => void;
  pending: boolean;
}) {
  return (
    <div className="mt-auto shrink-0 border-t border-border p-5">
      <div className="mb-4 rounded-lg bg-background p-4">
        <p className="truncate text-sm font-semibold">{email}</p>
        <p className="mt-1 text-xs text-muted-foreground">{ROLE_LABEL[role] ?? role}</p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={onLogout}
        disabled={pending}
        className="w-full justify-start text-muted-foreground hover:bg-background hover:text-foreground"
      >
        <LogOut className="mr-2 h-4 w-4" />
        {pending ? "A sair…" : "Sair"}
      </Button>
    </div>
  );
}
