"use client";

import { trackGaEvent } from "@/lib/analytics";

type Props = Omit<React.ComponentProps<"a">, "onClick"> & {
  /** Nome do evento no GA4, ex. `directions_click`. */
  event: string;
  /** Parâmetros do evento (unidade, origem do clique…). */
  params?: Record<string, string | undefined>;
};

/** Link externo que envia um evento ao GA4 quando é tocado. */
export function GaLink({ event, params, children, ...rest }: Props) {
  return (
    <a {...rest} onClick={() => trackGaEvent(event, params)}>
      {children}
    </a>
  );
}
