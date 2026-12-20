import type { LevelKey } from "@/lib/club/levels";

/**
 * Uma linha do ranking mensal do Club (fase 3). Desenhada em
 * `ranking-board.tsx` (pódio, lista, à espera).
 *
 * Privacidade por desenho: uma linha leva posição, nome abreviado ("Rui M."),
 * avatar e nível — **nunca** visitas, datas ou serviços de outra pessoa. Só a
 * linha do próprio (`isMe`) pode mostrar a contagem, e só a ele.
 */
export type RankEntry = {
  /** 1, 2, 3… — ou 0 para quem participa e ainda não tem visitas no mês. */
  position: number;
  /** Já abreviado por quem chama: "Rui M." */
  name: string;
  avatar?: string | null;
  level: LevelKey;
  crowned?: boolean;
  isMe?: boolean;
  /** Só na linha do próprio: "8 visitas". */
  detail?: string;
};
