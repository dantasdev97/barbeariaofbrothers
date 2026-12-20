"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, MapPin, QrCode } from "lucide-react";
import { AnimatedNumber } from "@/components/admin/animated-number";
import { CrownedAvatar } from "@/components/club/crowned-avatar";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * O cartão de fidelidade do cliente.
 *
 * Vivia copiado em dois sítios — no cartão público (`/cliente/[handle]`) e no
 * `/minha-conta` — com tamanhos e espaçamentos ligeiramente diferentes. Era o
 * mesmo cartão a parecer dois. Agora é um só: a página pública passa-o em
 * leitura, a página autenticada acrescenta as acções à volta.
 */

export type NextReward = {
  name: string;
  cost: number;
  /** Quantos faltam. Já calculado por quem chama. */
  missing: number;
  /** 0–100. */
  pct: number;
};

export function LoyaltyCard({
  name,
  unitName,
  balance,
  qrDataUrl,
  nextReward,
  bookingUrl,
  celebrateKey = 0,
  badge,
  avatar,
  className,
}: {
  name: string;
  unitName: string | null;
  balance: number;
  /** PNG do QR, gerado no servidor. Sem ele, o bloco do QR não aparece. */
  qrDataUrl: string | null;
  nextReward: NextReward | null;
  /** Link de marcação da unidade, quando existe. */
  bookingUrl: string | null;
  /**
   * Muda de valor a cada resgate confirmado e faz o brilho passar uma vez.
   * É uma chave e não um booleano para o segundo resgate voltar a animar —
   * a animação reinicia porque o elemento é recriado.
   */
  celebrateKey?: number;
  /** Selo do nível do Club, ao lado do rótulo do cartão. */
  badge?: React.ReactNode;
  /**
   * A foto da conta (Google) ou, sem ela, a personagem. `crowned`: ganhou a
   * coroa do mês passado ou vai em 1.º este mês.
   */
  avatar?: { src: string | null; crowned: boolean };
  className?: string;
}) {
  const [qrOpen, setQrOpen] = useState(false);

  const identity = (
    <div className="min-w-0">
      {badge ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <p className="eyebrow text-brand">Cartão fidelidade</p>
          {badge}
        </div>
      ) : (
        <p className="eyebrow text-brand">Cartão fidelidade</p>
      )}
      <h1
        className={cn(
          "font-bold leading-[1.1] tracking-[-0.035em] sm:text-[30px]",
          avatar ? "mt-2 text-[24px]" : "mt-2.5 text-[26px]",
        )}
      >
        {name}
      </h1>
      {unitName && (
        <p className="mt-1.5 flex items-center gap-1.5 text-[13.5px] text-white/70">
          <MapPin aria-hidden className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{unitName}</span>
        </p>
      )}
    </div>
  );

  const qrButton = qrDataUrl ? (
    <button
      type="button"
      onClick={() => setQrOpen(true)}
      aria-label="Abrir o código QR em grande"
      className="shrink-0 rounded-[18px] bg-white p-2 transition-transform duration-150 ease-out-strong active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qrDataUrl}
        alt=""
        width={84}
        height={84}
        className={avatar ? "h-[76px] w-[76px]" : "h-[84px] w-[84px]"}
      />
    </button>
  ) : null;

  const balanceBlock = (
    <div className="flex items-end gap-2.5">
      <p className="text-[72px] font-bold leading-[0.9] tracking-[-0.04em] num text-brand sm:text-[84px]">
        <AnimatedNumber value={balance} />
      </p>
      {/* `/75` e não `/60`: sobre este fundo, 60% de opacidade fica
       * abaixo do contraste mínimo para texto pequeno. */}
      <p className="mb-1.5 text-[15px] font-medium text-white/75">pontos</p>
    </div>
  );

  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-[22px] bg-ink p-6 text-white shadow-[0_30px_70px_-34px_rgba(19,18,16,0.55)] sm:p-8",
        className,
      )}
    >
      {/* Halo da marca por trás do saldo. Dá profundidade ao cartão sem
       * imagem nenhuma — é um gradiente, não custa um pedido. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-brand/25 blur-3xl"
      />
      {/* Marca de água. Discreta de propósito: se se lê, está errada. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt=""
        aria-hidden
        className="pointer-events-none absolute -bottom-10 -right-8 w-44 select-none opacity-[0.05]"
      />

      {celebrateKey > 0 && (
        <div
          key={celebrateKey}
          aria-hidden
          className="card-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />
      )}

      <div className="relative">
        {avatar ? (
          // Com avatar o QR desce para o lado do saldo: o nome fica com a
          // largura toda em vez de partir em duas linhas.
          <>
            <div className={cn("flex min-w-0 items-center gap-4", avatar.crowned && "pt-4")}>
              <CrownedAvatar
                name={name}
                src={avatar.src}
                size={64}
                crowned={avatar.crowned}
                animate={avatar.crowned ? "rise" : false}
                ring={avatar.crowned ? "#F7C948" : "rgba(255,255,255,0.22)"}
                ringGap="#131210"
              />
              {identity}
            </div>
            <div className="mt-6 flex items-end justify-between gap-4">
              {balanceBlock}
              {qrButton}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              {identity}
              {/* O QR fica à vista, pequeno, e abre em grande com um toque: o
               * cartão deixa de ocupar o ecrã inteiro e o saldo, o progresso e
               * as recompensas passam a caber na primeira dobra. */}
              {qrButton}
            </div>
            <div className="mt-7">{balanceBlock}</div>
          </>
        )}

        {nextReward && (
          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
              <span className="min-w-0 truncate text-white/75">
                Próxima:{" "}
                <strong className="font-semibold text-white">
                  {nextReward.name}
                </strong>
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-brand">
                faltam {nextReward.missing}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={nextReward.pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Progresso para ${nextReward.name}`}
              className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/15"
            >
              <div
                className="progress-grow h-full rounded-full bg-brand"
                style={{ width: `${nextReward.pct}%` }}
              />
            </div>
          </div>
        )}

        {(qrDataUrl || bookingUrl) && (
          <div className="mt-7 flex gap-2.5">
            {qrDataUrl && (
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="btn btn-outline-dark flex-1 px-4"
              >
                <QrCode aria-hidden className="h-[18px] w-[18px]" />
                Mostrar QR
              </button>
            )}
            {bookingUrl && (
              <a
                href={bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-brand flex-1 px-4"
              >
                <CalendarPlus aria-hidden className="h-[18px] w-[18px]" />
                Marcar
              </a>
            )}
          </div>
        )}
      </div>

      <QrDialog
        open={qrOpen}
        onOpenChange={setQrOpen}
        qrDataUrl={qrDataUrl}
        name={name}
      />
    </section>
  );
}

/**
 * O QR em grande, para o balcão.
 *
 * O ecrã do telemóvel escurece sozinho ao fim de uns segundos, e é
 * exactamente o que acontece enquanto o cliente espera que o barbeiro pegue
 * no aparelho — depois é preciso tocar outra vez para acordar. O
 * `wakeLock` segura o ecrã aceso enquanto este diálogo está aberto e
 * larga-o ao fechar.
 */
function QrDialog({
  open,
  onOpenChange,
  qrDataUrl,
  name,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  qrDataUrl: string | null;
  name: string;
}) {
  useEffect(() => {
    if (!open) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    // Falha em silêncio de propósito: o wake lock não existe em todos os
    // browsers e é recusado quando o separador não está visível. Sem ele o
    // ecrã escurece como sempre escureceu — não é caso para mensagem de erro.
    navigator.wakeLock
      ?.request("screen")
      .then((lock) => {
        if (cancelled) void lock.release();
        else sentinel = lock;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      void sentinel?.release();
    };
  }, [open]);

  if (!qrDataUrl) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[min(92vw,26rem)] bg-white text-[#111827]">
        <DialogTitle className="text-center text-base font-semibold tracking-[-0.01em]">
          {name}
        </DialogTitle>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={qrDataUrl}
          alt="Código QR do teu cartão"
          className="mx-auto h-auto w-full max-w-[20rem]"
        />
        <p className="text-center text-[13px] text-[#6b7280]">
          O barbeiro lê este código para somar os teus pontos.
        </p>
      </DialogContent>
    </Dialog>
  );
}
