import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // `camera=()` é uma allowlist **vazia**: nega a câmara a toda a gente,
  // incluindo à própria origem. O Chromium aplica isto ao documento de topo, o
  // que faz `getUserMedia({video})` rejeitar — e o scanner de QR em
  // /admin/operacao/scan depende dele. `self` autoriza só esta origem.
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https://*.supabase.co https://www.google-analytics.com https://region1.google-analytics.com",
      "media-src 'self' https://*.supabase.co",
      "font-src 'self'",
      // Só o mapa da unidade, e só depois de o visitante tocar em «Mostrar mapa».
      "frame-src https://www.google.com https://maps.google.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

/**
 * URLs do site WordPress antigo que continuam indexados no Google e hoje
 * devolvem 404. Quando o domínio expirou e o site foi reconstruído em Next.js,
 * a estrutura de URLs mudou por completo sem redirects — toda a autoridade
 * acumulada nesses endereços evaporou.
 *
 * `permanent: true` emite 308 (equivalente permanente do 301, preservando o
 * método do pedido). Acrescentar aqui os restantes à medida que aparecerem no
 * relatório de cobertura do Search Console.
 */
const LEGACY_REDIRECTS = [
  // Confirmado indexado e a devolver 404 em produção.
  { from: "/agendamentos", to: "/" },
  // Padrões prováveis do site antigo. Inofensivos se nunca existiram: só
  // passam a responder quando alguém os pedir.
  { from: "/contactos", to: "/" },
  { from: "/contacto", to: "/" },
  { from: "/equipa", to: "/" },
  { from: "/sobre", to: "/" },
  { from: "/sobre-nos", to: "/" },
  { from: "/produtos", to: "/" },
  // Loja do WordPress: o Search Console (dez. 2026) ainda mostra cliques em
  // /produto/... e /loja/. Os produtos vivem agora na página de cada unidade.
  { from: "/loja", to: "/leiria-centro#produtos" },
  { from: "/produto", to: "/leiria-centro#produtos" },
  { from: "/produto/:path*", to: "/leiria-centro#produtos" },
  // `/servicos` deixou de estar aqui: passou a ser uma página real (etapa 3
  // do plano de SEO), com as páginas de cada serviço por baixo.
];

/**
 * Páginas que o desenho de 2026 juntou a outras. A página da unidade passou a
 * ter a equipa e os contactos em secções, e o programa de pontos passou a ser
 * uma página só — os endereços antigos seguem para onde o conteúdo está agora.
 *
 * O `(?!admin|api)` é essencial: sem ele `/:unidade/barbeiros` apanhava
 * `/admin/barbeiros`, que é uma página do painel.
 */
const UNIT = ":unidade((?!admin|api|servicos|programa|cliente|_next)[^/]+)";
const MERGED_PAGES = [
  { source: `/${UNIT}/contato`, destination: "/:unidade#visita", permanent: true },
  { source: `/${UNIT}/barbeiros`, destination: "/:unidade#equipa", permanent: true },
  { source: "/programa/ganhar", destination: "/programa", permanent: true },
  { source: "/programa/resgatar", destination: "/programa", permanent: true },
];

/**
 * Unidades com o nome da zona no endereço (ver `src/lib/unit-slugs.ts` e a
 * migração 0018). Os endereços antigos estão no Google, no Perfil da Empresa,
 * no Buk e em diretórios: o 308 passa-lhes a autoridade e leva as pessoas à
 * página certa, incluindo as páginas de dentro (barbeiros, produtos).
 */
const RENAMED_UNITS = [
  { from: "barbearia-of-brothers", to: "leiria-centro" },
  { from: "barbearia-of-brothers-2", to: "vale-de-lobos" },
].flatMap(({ from, to }) => [
  { source: `/${from}`, destination: `/${to}`, permanent: true },
  { source: `/${from}/:path*`, destination: `/${to}/:path*`, permanent: true },
]);

/** Áreas privadas: nunca indexar, nunca cachear. */
const privatePaths = ["/admin/:path*", "/login", "/cliente/:path*"];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // `X-Robots-Tag` complementa o noindex do metadata: cobre respostas que
      // não passam pelo pipeline de metadata (redirects de auth, por exemplo).
      ...privatePaths.map((source) => ({
        source,
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
        ],
      })),
      {
        // Assets versionados por query string (`?v=2`). Sem `immutable` porque
        // os ficheiros em si podem ser substituídos.
        source: "/:file(logo.png|favicon.ico|favicon-32x32.png|favicon-192x192.png)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "CDN-Cache-Control", value: "public, s-maxage=86400" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      ...LEGACY_REDIRECTS.map(({ from, to }) => ({
        source: from,
        destination: to,
        permanent: true,
      })),
      // O endereço automático da Vercel servia o site inteiro: uma cópia que
      // o Google pode indexar. Só este host exato — as pré-visualizações têm
      // endereços próprios e continuam a funcionar.
      {
        source: "/:path*",
        has: [{ type: "host", value: "barbeariaofbrothers.vercel.app" }],
        destination: "https://www.barbeariaofbrothers.pt/:path*",
        permanent: true,
      },
      ...RENAMED_UNITS,
      ...MERGED_PAGES,
    ];
  },
  // cacheComponents is opt-in PPR. Re-enable once Suspense boundaries are added
  // around all dynamic data fetches.
  // cacheComponents: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  // Não anunciar a framework nos cabeçalhos (menos uma pista para quem procura
  // versões vulneráveis).
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default nextConfig;
