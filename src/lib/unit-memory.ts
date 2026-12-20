/**
 * A barbearia de cada pessoa.
 *
 * Quem escolhe uma casa e marca volta quase sempre à mesma. Guardamos o slug
 * num cookie (e não só no localStorage) para o proxy o ler antes de a página
 * começar: a raiz `/` reencaminha logo para a unidade, sem desenhar a página
 * de escolha para depois saltar.
 *
 * O Googlebot não envia cookies, por isso a raiz indexada continua a ser a
 * página com as duas casas.
 */
export const UNIT_COOKIE = "unit_slug";

/** `/?todas` mostra a página das duas casas mesmo com uma guardada. */
export const ALL_UNITS_PARAM = "todas";
export const ALL_UNITS_HREF = `/?${ALL_UNITS_PARAM}`;

/** Só slugs com forma de slug: o valor vem de um cookie e vai para um URL. */
export function isUnitSlug(value: string | undefined | null): value is string {
  return !!value && /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(value);
}
