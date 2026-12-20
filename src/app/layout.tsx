import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { CookieBanner } from "@/components/public/cookie-banner";
import { NativeProvider } from "@/components/native/native-provider";
import { LocaleProvider } from "@/components/public/locale-provider";
import { getServerI18n } from "@/lib/i18n/server";
import { absoluteUrl, siteUrl } from "@/lib/utils";
import { INDEX_ROBOTS } from "@/lib/seo";
import "./globals.css";

/**
 * Duas famílias, cada uma com o seu trabalho:
 *
 * - **Space Grotesk** nos títulos, preços e números grandes. É a voz da
 *   marca: geométrica, com o "a" e o "g" de desenho próprio, lê-se como
 *   letreiro de barbearia e não como interface genérica.
 * - **Inter** no texto corrido, botões e formulários, com o eixo de tamanho
 *   óptico. Em 14–16px num telemóvel é mais legível do que a Space Grotesk.
 *
 * Ambas variáveis: dois ficheiros, em vez de um por peso.
 *
 * O painel usa as mesmas: os diálogos do admin abrem em portais fora do
 * `.admin`, e famílias diferentes dariam diálogos numa fonte e páginas noutra.
 */
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

export const metadata: Metadata = {
  // Tem de usar a mesma origem que o `absoluteUrl()`: um metadataBase que
  // discorde manda todos os URLs relativos de OG para o host errado.
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Barbearia em Leiria | Of Brothers — Desde 2012",
    template: "%s · Barbearia Of Brothers",
  },
  description:
    "Barbearia Of Brothers — corte, barba e estilo desde 2012. Agende online com os nossos barbeiros e descubra os nossos produtos.",
  applicationName: "Barbearia Of Brothers",
  authors: [{ name: "Barbearia Of Brothers" }],
  // Sem `alternates` aqui de propósito. No App Router o canonical do root é
  // herdado por todas as rotas que não o sobrescrevam, e era isso que fazia as
  // páginas legais, o admin, o login e todos os 404 declararem-se como sendo a
  // homepage. Cada página define o seu via `buildPageMetadata`/`buildUnitMetadata`.
  // Fonte única dos ícones. Havia também um `src/app/favicon.ico` — convenção
  // de ficheiro do Next — que injetava um `<link rel="icon" sizes="16x16">`
  // extra, com uma query diferente da destas. O browser via dois URLs para o
  // mesmo ficheiro e ficava com a variante de 16px, borratada no separador.
  // O `public/favicon.ico` (byte a byte igual) continua a servir /favicon.ico.
  icons: {
    icon: [
      { url: "/favicon.ico?v=4", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { url: "/favicon-32x32.png?v=4", sizes: "32x32", type: "image/png" },
      { url: "/favicon-192x192.png?v=4", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png?v=5",
  },
  openGraph: {
    type: "website",
    locale: "pt_PT",
    siteName: "Barbearia Of Brothers",
    url: absoluteUrl("/"),
    // A imagem vem de `src/app/opengraph-image.tsx` (convenção de ficheiro do
    // Next, que tem prioridade sobre este objeto). O antigo `/og-image.png`
    // estava declarado aqui mas devolvia 404.
  },
  twitter: { card: "summary_large_image" },
  robots: INDEX_ROBOTS,
  verification: {
    google: "TZ183FG2FT2d-HkatPtDFd5H088zq4ARLVsJJIeSeTU",
    // Bing Webmaster Tools (o mesmo código está em /BingSiteAuth.xml).
    other: { "msvalidate.01": "2E598B364991BC5C10C0811E00831A3E" },
  },
};

export const viewport: Viewport = {
  themeColor: "#F9F8F4",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale, dict } = await getServerI18n();

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${spaceGrotesk.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground" suppressHydrationWarning>
        <LocaleProvider locale={locale} dict={dict}>
          {children}
          <CookieBanner />
        </LocaleProvider>
        <NativeProvider />
        <Toaster
          theme="light"
          position="bottom-right"
          richColors
          closeButton
          // No telemóvel os toasts sobem acima da tab bar do admin e da barra
          // de marcação do site, em vez de as taparem.
          mobileOffset={{ bottom: "calc(4.75rem + env(safe-area-inset-bottom))" }}
        />
      </body>
    </html>
  );
}
