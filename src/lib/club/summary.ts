/**
 * O que o cartão do cliente mostra do ranking. Calculado no servidor
 * (`@/lib/club/ranking`) e passado ao componente do cartão já resolvido:
 * só a posição e a contagem do próprio, nada de outros clientes.
 */
export type ClubRankingSummary = {
  /** `false` enquanto a migração 0019 não corre: o cartão diz "abre em breve". */
  available: boolean;
  /** "dezembro" */
  monthName: string;
  /** Página pública do ranking da unidade do cartão. */
  href: string;
  unitName: string;
  /** Posição entre quem participa, ou `null` (não participa ou ainda sem pontos). */
  position: number | null;
  /** Pontos ganhos pelo próprio este mês, nesta unidade. */
  points: number;
  participants: number;
  /** Tirado do ranking pelo admin. */
  excluded: boolean;
  /** "novembro · Leiria Centro", das mais recentes para as antigas. */
  crowns: string[];
};
