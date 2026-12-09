import "server-only";
import { updateTag } from "next/cache";

/**
 * Cache das leituras do site público (unidades, barbeiros, produtos e o
 * programa de pontos).
 *
 * Porquê `unstable_cache` e não `'use cache'`: o layout raiz lê o cookie do
 * idioma, por isso todas as páginas já são dinâmicas — o que pesa são as
 * consultas, não o HTML. `'use cache'` obriga a ligar `cacheComponents` na app
 * inteira (painel incluído) e a pôr Suspense à volta de tudo o que é dinâmico;
 * é uma migração, não uma afinação. `unstable_cache` guarda só o resultado das
 * consultas, com as mesmas etiquetas, e o resto fica exactamente como está.
 *
 * Cada pedido continua a passar pela RLS (cliente anónimo, sem cookies), por
 * isso o que se guarda é o mesmo que qualquer visitante já via.
 */
export const PUBLIC_TAGS = {
  units: "public:units",
  barbers: "public:barbers",
  products: "public:products",
  loyalty: "public:loyalty",
} as const;

export type PublicTag = (typeof PUBLIC_TAGS)[keyof typeof PUBLIC_TAGS];

/**
 * Rede de segurança: mesmo sem invalidação (uma alteração feita à mão no
 * Supabase, por exemplo), nada fica desactualizado mais de 10 minutos.
 * As alterações feitas no painel aparecem logo — ver `expirePublic`.
 */
export const PUBLIC_REVALIDATE_SECONDS = 600;

/**
 * Deita fora a cache pública das etiquetas indicadas (todas, se nenhuma).
 *
 * Só pode ser chamada dentro de Server Actions. `updateTag` expira na hora: o
 * próximo pedido vai à base de dados em vez de servir a versão antiga, por isso
 * quem acabou de guardar no painel vê logo a alteração no site.
 */
export function expirePublic(...tags: PublicTag[]) {
  const list = tags.length ? tags : Object.values(PUBLIC_TAGS);
  for (const tag of new Set(list)) updateTag(tag);
}
