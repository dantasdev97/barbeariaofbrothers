import { getServerI18n } from "@/lib/i18n/server";

/**
 * Faixa horizontal com os serviços em movimento.
 *
 * Sem `items`, lê a lista geral do dicionário (home). A página de unidade
 * passa os serviços dessa casa — a faixa da Unidade 2 não anuncia o que só a
 * Unidade 1 faz.
 *
 * `linear` porque é movimento constante: qualquer easing daria a impressão de
 * que a faixa acelera e trava. A classe `marquee-track` é o gancho para a
 * regra de movimento reduzido em globals.css. A segunda metade é uma cópia
 * para o loop não ter costura; fica escondida dos leitores de ecrã.
 */
export async function MarqueeBand({ items }: { items?: string[] }) {
  const { dict: t } = await getServerI18n();
  const list = items?.length ? items : t.homeLanding.services;
  // Duração proporcional ao conteúdo, para a velocidade ser a mesma com 6 ou 14 itens.
  const duration = Math.max(24, list.length * 4.5);

  return (
    <div className="overflow-hidden bg-ink py-[1.125rem]">
      <div
        className="marquee-track flex w-max"
        style={{ animation: `marquee ${duration}s linear infinite` }}
      >
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
            {list.map((item) => (
              <li key={item} className="flex items-center">
                <span className="whitespace-nowrap px-6 text-[19px] font-semibold tracking-[-0.01em] text-white">
                  {item}
                </span>
                <span aria-hidden="true" className="text-[20px] font-bold leading-none text-brand">
                  ×
                </span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
