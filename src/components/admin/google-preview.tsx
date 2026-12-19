/* eslint-disable @next/next/no-img-element -- favicon de 16 px do próprio site */

/** Onde o Google costuma cortar a descrição nos resultados. */
const DESCRIPTION_CUT = 160;

/** `https://www.site.pt/leiria-centro` → `https://www.site.pt › leiria-centro` */
function breadcrumb(url: string): string {
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    return [u.origin, ...parts].join(" › ");
  } catch {
    return url;
  }
}

/**
 * Resultado de pesquisa como o Google o mostra hoje: favicon, nome do site,
 * endereço em migalhas, título que pode ir a duas linhas e descrição cortada
 * onde o Google a corta.
 */
export function GooglePreview({
  title,
  url,
  description,
  siteName = "Barbearia Of Brothers",
}: {
  title: string;
  url: string;
  description: string;
  siteName?: string;
}) {
  const desc =
    description.length > DESCRIPTION_CUT
      ? `${description.slice(0, DESCRIPTION_CUT).trimEnd()}…`
      : description;

  return (
    <div className="rounded-lg border border-[#dfe1e5] bg-white p-4 font-sans">
      <div className="mb-2 flex items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#dadce0] bg-white">
          <img src="/favicon-32x32.png" alt="" width={16} height={16} className="h-4 w-4" />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[13px] text-[#202124]">{siteName}</span>
          <span className="block truncate text-xs text-[#4d5156]">{breadcrumb(url)}</span>
        </span>
      </div>
      <p className="line-clamp-2 text-[17px] leading-snug text-[#1a0dab]">
        {title || "Título da página"}
      </p>
      <p className="mt-1 line-clamp-3 text-[13px] leading-relaxed text-[#4d5156]">
        {desc || "Descrição que aparece nos resultados de pesquisa do Google…"}
      </p>
    </div>
  );
}
