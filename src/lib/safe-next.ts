/**
 * Destino depois de entrar: só caminhos deste site.
 *
 * `startsWith("/") && !startsWith("//")` não chega. Os browsers tratam `\`
 * como `/` e ignoram tabs e quebras de linha num URL, por isso `/\evil.com`
 * e `/<tab>/evil.com` passavam no teste e levavam a pessoa para outro site
 * depois de fazer login (open redirect, usado em phishing).
 *
 * Funciona no servidor e no browser.
 */
export function safeNext(raw: string | null | undefined, fallback: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  // Barra invertida ou caracteres de controlo: nunca há motivo legítimo.
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return fallback;
  try {
    const base = "https://local.invalid";
    const url = new URL(raw, base);
    if (url.origin !== base) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
