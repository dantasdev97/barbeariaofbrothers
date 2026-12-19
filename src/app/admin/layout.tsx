import type { Metadata, Viewport } from "next";
import { requireAdminSession } from "@/lib/admin-auth";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { MobileTabBar } from "@/components/admin/mobile-tab-bar";
import { SwipeBack } from "@/components/admin/swipe-back";
import { ScrollChrome } from "@/components/admin/scroll-chrome";

/**
 * Metadata do admin: define o admin como PWA instalável
 * ("Adicionar ao ecrã principal" em iOS / "Instalar app" em Android).
 * O scope do manifest é /admin/, por isso só estas páginas são tratadas como app.
 */
export const metadata: Metadata = {
  title: { default: "Of Brothers · Admin", template: "%s · OB Admin" },
  // O `Disallow: /admin` do robots.txt impede o crawl mas não impede que o URL
  // seja indexado sem conteúdo. O noindex aqui cobre as 17 páginas do painel,
  // que antes herdavam `index: true` do root layout.
  robots: { index: false, follow: false },
  alternates: { canonical: null },
  manifest: "/manifest-admin.webmanifest",
  appleWebApp: {
    capable: true,
    title: "OB Admin",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#F39200",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Admin shell is always dynamic (auth-gated)
  const { user, profile } = await requireAdminSession();

  return (
    <div className="admin flex min-h-[100dvh] flex-col bg-background md:flex-row">
      <AdminSidebar
        email={user.email ?? ""}
        role={profile.role}
      />
      {/* `overflow-x-clip`: ao voltar com o dedo a página desliza para a
       * direita e não pode criar scroll horizontal pelo caminho. */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
        {/* Em cima, a altura da barra de estado: sem barra de topo, no atalho
         * do ecrã principal o título ficava por baixo do relógio. Em baixo,
         * espaço para a tab bar (com o botão do meio levantado) e para o
         * home indicator do iOS. No desktop não há tab bar. */}
        <SwipeBack className="flex-1 overflow-auto bg-background px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))] sm:px-8 sm:pt-[calc(2rem+env(safe-area-inset-top))] md:pb-8 lg:px-10 lg:pb-10 lg:pt-[calc(2.5rem+env(safe-area-inset-top))]">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </SwipeBack>
      </div>
      <ScrollChrome />
      <MobileTabBar role={profile.role} email={user.email ?? ""} />
    </div>
  );
}
