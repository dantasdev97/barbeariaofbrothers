"use client";

import Link from "next/link";
import { trackGaEvent } from "@/lib/analytics";

type Props = React.ComponentProps<typeof Link> & {
  /** Nome do evento no GA4, ex. `unit_select`. */
  event: string;
  /** Parâmetros do evento (unidade, origem do clique…). */
  params?: Record<string, string | undefined>;
};

/** `next/link` interno que envia um evento ao GA4 quando é tocado. */
export function TrackedLink({ event, params, onClick, ...rest }: Props) {
  return (
    <Link
      {...rest}
      onClick={(e) => {
        trackGaEvent(event, params);
        onClick?.(e);
      }}
    />
  );
}
