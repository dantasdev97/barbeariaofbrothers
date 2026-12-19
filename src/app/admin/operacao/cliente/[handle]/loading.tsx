/**
 * Esqueleto do cartão do cliente na Operação.
 *
 * É o ecrã que abre logo a seguir ao scan: em vez de um carregamento
 * genérico, o barbeiro vê já o cartão a formar-se — avatar, saldo, botões.
 */
const block = "rounded-md bg-muted motion-safe:animate-pulse";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="A abrir o cartão do cliente" className="mx-auto max-w-md">
      <div className={`${block} mb-3 h-6 w-28`} />
      <div className="mb-4 rounded-[24px] border border-border/70 bg-bg-surface p-5">
        <div className={`${block} mb-4 h-8 w-40 rounded-full`} />
        <div className="flex items-center gap-3">
          <div className={`${block} h-14 w-14 rounded-full`} />
          <div className="flex-1 space-y-2">
            <div className={`${block} h-6 w-3/5`} />
            <div className={`${block} h-3 w-2/5`} />
          </div>
        </div>
        <div className={`${block} mt-5 h-12 w-32`} />
        <div className={`${block} mt-4 h-1.5 w-full rounded-full`} />
      </div>
      <div className={`${block} mb-4 h-[50px] w-full rounded-[14px]`} />
      <div className="space-y-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${block} h-[60px] w-full rounded-[16px]`} />
        ))}
      </div>
    </div>
  );
}
