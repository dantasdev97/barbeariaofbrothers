"use client";

import { trackEvent } from "@/lib/analytics";

type Props = Omit<React.ComponentProps<"a">, "href" | "onClick"> & {
  kind: "phone" | "whatsapp";
  /** Número como está na base de dados; normalizado aqui. */
  number: string;
  unitId?: string | null;
  /** De onde veio o clique (cabeçalho, rodapé, contacto…), para o dashboard. */
  source: string;
};

/**
 * Link de telefone ou WhatsApp que regista o toque.
 *
 * Os contactos diretos não eram medidos em lado nenhum — só o Buk era. Para uma
 * barbearia, uma chamada ou uma mensagem é muitas vezes a marcação.
 */
export function ContactLink({ kind, number, unitId, source, children, ...rest }: Props) {
  const digits = number.replace(/\D/g, "");
  const href = kind === "phone" ? `tel:+${digits.startsWith("351") ? digits : `351${digits}`}` : `https://wa.me/${digits}`;
  const external = kind === "whatsapp" ? { target: "_blank", rel: "noopener noreferrer" } : {};

  return (
    <a
      {...rest}
      {...external}
      href={href}
      onClick={() =>
        trackEvent({
          type: kind === "phone" ? "phone_click" : "whatsapp_click",
          unit_id: unitId ?? null,
          meta: { source },
        })
      }
    >
      {children}
    </a>
  );
}
