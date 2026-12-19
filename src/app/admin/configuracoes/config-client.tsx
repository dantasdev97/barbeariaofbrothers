"use client";

import { useState, useTransition } from "react";
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Copy,
  Globe,
  ImageIcon,
  Info,
  RotateCcw,
  Settings2,
  Star,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import Image from "next/image";
import type { UnitRow } from "@/types/database.types";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUpload } from "@/components/admin/image-upload";
import { GooglePreview } from "@/components/admin/google-preview";
import { saveUnit, uploadImage } from "@/lib/admin-actions";
import { cn } from "@/lib/utils";

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground transition-colors duration-150 hover-fine:hover:bg-border"
    >
      {copied ? (
        <Check className="h-3 w-3 text-green-600" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
      {copied ? "Copiado" : "Copiar URL"}
    </button>
  );
}

function FaviconUpload() {
  const [faviconUrl, setFaviconUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Selecione uma imagem (PNG, ICO, SVG, WebP).");
      return;
    }
    setUploading(true);
    try {
      const path = `global/favicon-${Date.now()}.webp`;
      const url = await uploadImage("units", path, file);
      setFaviconUrl(url);
      toast.success("Favicon carregado — copie o URL abaixo.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao carregar favicon.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        {/* Preview */}
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-muted">
          {faviconUrl ? (
            <Image
              src={faviconUrl}
              alt="Favicon"
              width={32}
              height={32}
              className="h-8 w-8 object-contain"
            />
          ) : (
            <ImageIcon className="h-5 w-5 text-muted-foreground/50" />
          )}
        </div>
        <div className="flex-1">
          <label className="cursor-pointer">
            <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors duration-150 hover-fine:hover:bg-muted">
              {uploading ? "A carregar…" : "Escolher favicon"}
            </span>
            <input
              type="file"
              accept="image/*,.ico"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = "";
              }}
            />
          </label>
          <p className="mt-1 text-xs text-muted-foreground">
            PNG, ICO, SVG ou WebP · Recomendado 32×32 px
          </p>
        </div>
      </div>

      {faviconUrl && (
        <div className="rounded-lg border border-border bg-muted/50 p-3">
          <p className="mb-1.5 text-xs font-medium text-foreground">
            URL do favicon:
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate rounded bg-background px-2 py-1.5 font-mono text-[11px] text-brand">
              {faviconUrl}
            </code>
            <CopyButton value={faviconUrl} />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Cole este URL no campo{" "}
            <code className="rounded bg-background px-1 font-mono">
              icons.icon
            </code>{" "}
            em{" "}
            <code className="rounded bg-background px-1 font-mono">
              src/app/layout.tsx
            </code>{" "}
            para activar o favicon.
          </p>
        </div>
      )}
    </div>
  );
}

export type UnitSeoAuto = {
  /** Título que o site publica com o campo vazio. */
  title: string;
  /** Descrição que o site publica com o campo vazio. */
  description: string;
  /** Endereço canónico da página da unidade. */
  url: string;
  /** Link de avaliação que a Places API encontrou (sem nada colado). */
  review: string | null;
};

type Draft = {
  logoUrl: string | null;
  seoTitle: string;
  seoDescription: string;
  reviewUrl: string;
};

/** Limites do que o Google mostra sem cortar (ver `TITLE_MAX` em `lib/seo`). */
const TITLE_RANGE = { min: 30, max: 60 };
const DESC_RANGE = { min: 70, max: 160 };

type Fit = "empty" | "short" | "ok" | "long";

function fit(len: number, { min, max }: { min: number; max: number }): Fit {
  if (len === 0) return "empty";
  if (len > max) return "long";
  if (len < min) return "short";
  return "ok";
}

/**
 * Contador com barra: enche à medida que se escreve e muda de cor ao sair do
 * intervalo que o Google mostra inteiro (validação animada, não um erro).
 */
function SeoMeter({
  len,
  range,
  auto,
}: {
  len: number;
  range: { min: number; max: number };
  /** Texto gerado pelo site: mostra o tamanho, mas sem avisos. */
  auto?: boolean;
}) {
  const state = auto ? "empty" : fit(len, range);
  const pct = Math.min(len / range.max, 1) * 100;
  const tone =
    state === "long"
      ? "bg-red-500"
      : state === "short"
      ? "bg-amber-500"
      : state === "ok"
      ? "bg-emerald-500"
      : "bg-muted-foreground/35";
  const label = auto
    ? "automático"
    : state === "long"
    ? "longo, o Google corta"
    : state === "short"
    ? "curto"
    : state === "ok"
    ? "ideal"
    : "";
  return (
    <div className="mt-1.5 flex items-center gap-2.5">
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-[width,background-color] duration-300 ease-out",
            tone
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span
        aria-live="polite"
        className={cn(
          "shrink-0 text-[11px] tabular-nums transition-colors duration-200",
          state === "long"
            ? "text-red-600"
            : state === "short"
            ? "text-amber-600"
            : "text-muted-foreground"
        )}
      >
        {len}/{range.max}
        {label && ` · ${label}`}
      </span>
    </div>
  );
}

function Chip({
  tone,
  children,
}: {
  tone: "neutral" | "custom" | "warn" | "dirty";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium",
        tone === "neutral" && "bg-muted text-muted-foreground",
        tone === "custom" && "bg-sky-500/12 text-sky-700",
        tone === "warn" && "bg-amber-500/15 text-amber-700",
        tone === "dirty" && "bg-brand/12 text-brand"
      )}
    >
      {children}
    </span>
  );
}

function UnitCard({ unit: u, auto }: { unit: UnitRow; auto: UnitSeoAuto }) {
  const initial: Draft = {
    logoUrl: u.logo_url ?? null,
    seoTitle: u.seo?.title ?? "",
    seoDescription: u.seo?.description ?? "",
    reviewUrl: u.socials?.google_review ?? "",
  };
  const [saved, setSaved] = useState<Draft>(initial);
  const [draft, setDraft] = useState<Draft>(initial);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [justSaved, setJustSaved] = useState(false);

  const panelId = `seo-${u.id}`;
  const title = draft.seoTitle.trim();
  const description = draft.seoDescription.trim();
  const effTitle = title || auto.title;
  const effDescription = description || auto.description;
  const custom = Boolean(title || description);
  const dirty =
    draft.logoUrl !== saved.logoUrl ||
    draft.seoTitle !== saved.seoTitle ||
    draft.seoDescription !== saved.seoDescription ||
    draft.reviewUrl !== saved.reviewUrl;
  const review = draft.reviewUrl.trim();
  // Vai parar a um QR que os clientes leem: só https.
  const reviewInvalid = review !== "" && !/^https:\/\/\S+$/i.test(review);
  const hasReview = Boolean(review || auto.review);
  // Só se avisa sobre texto escrito à mão: o automático é da responsabilidade
  // do código, e um aviso aqui empurraria a pessoa a personalizar.
  const titleFit = fit(title.length, TITLE_RANGE);
  const descFit = fit(description.length, DESC_RANGE);
  const issue =
    titleFit === "long"
      ? "Título longo"
      : descFit === "long"
      ? "Descrição longa"
      : titleFit === "short" || descFit === "short"
      ? "Texto curto"
      : null;

  function update(patch: Partial<Draft>) {
    setDraft((d) => ({ ...d, ...patch }));
  }

  function save() {
    const next = draft;
    startTransition(async () => {
      try {
        await saveUnit({
          id: u.id,
          name: u.name,
          slug: u.slug,
          address: u.address,
          maps_url: u.maps_url,
          whatsapp: u.whatsapp,
          phone: u.phone,
          buk_url: u.buk_url,
          logo_url: next.logoUrl,
          banner_url: u.banner_url,
          hours: u.hours,
          // Mantém instagram/facebook/tiktok; só o link de avaliação muda aqui.
          socials: {
            ...(u.socials ?? {}),
            google_review: next.reviewUrl.trim() || undefined,
          },
          // Mantém o resto do `seo` (ex.: `og_image`): antes era substituído
          // por inteiro e a imagem de partilha perdia-se ao gravar aqui.
          seo: {
            ...(u.seo ?? {}),
            title: next.seoTitle.trim() || undefined,
            description: next.seoDescription.trim() || undefined,
          },
          active: u.active,
        });
        setSaved(next);
        setJustSaved(true);
        setTimeout(() => setJustSaved(false), 1800);
        toast.success(`${u.name} guardada.`);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Falhou.");
      }
    });
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-bg-surface shadow-sm">
      {/* Linha da unidade: resumo do que o Google mostra. A seta abre o resto
       * (divulgação progressiva) — fechado, a página fica uma lista curta. */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors duration-150 active:bg-muted/70 hover-fine:hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/50 sm:px-5"
      >
        {draft.logoUrl ? (
          <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
            <Image
              src={draft.logoUrl}
              alt=""
              fill
              className="object-contain p-1"
              sizes="44px"
            />
          </span>
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-dashed border-border bg-muted text-muted-foreground">
            <Settings2 className="h-5 w-5" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-heading text-[15px] font-semibold">
              {u.name}
            </span>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1 text-[11px] font-medium",
                u.active ? "text-emerald-600" : "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  u.active ? "bg-emerald-500" : "bg-muted-foreground/50"
                )}
              />
              {u.active ? "Activa" : "Inactiva"}
            </span>
          </span>
          <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">
            {effTitle}
          </span>
          <span className="mt-1.5 flex flex-wrap gap-1.5">
            <Chip tone={custom ? "custom" : "neutral"}>
              {custom ? "SEO personalizado" : "SEO automático"}
            </Chip>
            {issue && (
              <Chip tone="warn">
                <AlertTriangle className="h-3 w-3" />
                {issue}
              </Chip>
            )}
            {!hasReview && <Chip tone="warn">Sem link de avaliação</Chip>}
            {dirty && <Chip tone="dirty">Por guardar</Chip>}
          </span>
        </span>
        <ChevronRight
          aria-hidden
          className={cn(
            "h-5 w-5 shrink-0 text-muted-foreground/70 transition-transform duration-300 ease-drawer",
            open && "rotate-90"
          )}
        />
      </button>

      {/* A altura anima com grid-rows 0fr → 1fr, sem medir nada em JS; `inert`
       * tira os campos da ordem do teclado enquanto está fechado. */}
      <div
        id={panelId}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-[380ms] ease-drawer",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
        inert={!open}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-6 border-t border-border px-4 pb-5 pt-4 sm:px-5">
            <section>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <Globe className="h-3.5 w-3.5" />
                Como aparece no Google
              </h3>
              <GooglePreview
                title={effTitle}
                url={auto.url}
                description={effDescription}
              />
            </section>

            <section className="space-y-4">
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <Label
                    htmlFor={`seo-title-${u.id}`}
                    className="text-sm font-medium"
                  >
                    Título
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    {title ? "Personalizado" : "Automático"}
                  </span>
                </div>
                <Input
                  id={`seo-title-${u.id}`}
                  className="mt-1.5"
                  value={draft.seoTitle}
                  placeholder={auto.title}
                  onChange={(e) => update({ seoTitle: e.target.value })}
                />
                <SeoMeter
                  len={effTitle.length}
                  range={TITLE_RANGE}
                  auto={!title}
                />
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <Label
                    htmlFor={`seo-desc-${u.id}`}
                    className="text-sm font-medium"
                  >
                    Descrição
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    {description ? "Personalizada" : "Automática"}
                  </span>
                </div>
                <Textarea
                  id={`seo-desc-${u.id}`}
                  className="mt-1.5"
                  value={draft.seoDescription}
                  rows={4}
                  placeholder={auto.description}
                  onChange={(e) => update({ seoDescription: e.target.value })}
                />
                <SeoMeter
                  len={effDescription.length}
                  range={DESC_RANGE}
                  auto={!description}
                />
              </div>

              {/* Orientação no sítio certo: o plano de SEO local pede para
               * deixar estes campos vazios. */}
              <div className="flex items-start gap-2.5 rounded-lg bg-muted/60 p-3 text-[13px] leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                {custom ? (
                  <p className="flex-1">
                    O texto personalizado substitui o automático, que já leva a
                    zona, a rua, os preços e o horário atuais.{" "}
                    <button
                      type="button"
                      onClick={() =>
                        update({ seoTitle: "", seoDescription: "" })
                      }
                      className="inline-flex items-center gap-1 font-medium text-brand underline-offset-2 hover-fine:hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Repor automático
                    </button>
                  </p>
                ) : (
                  <p className="flex-1">
                    Vazio é o recomendado: o site escreve o título e a descrição
                    com a zona, a rua, os preços e o horário atuais, e
                    atualiza-os sozinho quando mudam.
                  </p>
                )}
              </div>
            </section>

            <section>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <Star className="h-3.5 w-3.5" />
                Avaliações no Google
              </h3>
              <Label htmlFor={`review-${u.id}`} className="text-sm font-medium">
                Link de avaliação
              </Label>
              <Input
                id={`review-${u.id}`}
                className="mt-1.5"
                type="url"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                value={draft.reviewUrl}
                placeholder={auto.review ?? "https://g.page/r/…/review"}
                aria-invalid={reviewInvalid || undefined}
                aria-describedby={`review-help-${u.id}`}
                onChange={(e) => update({ reviewUrl: e.target.value })}
              />
              {/* Validação animada: a mensagem abre por baixo do campo. */}
              <div
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-300 ease-drawer",
                  reviewInvalid ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                )}
              >
                <p className="min-h-0 overflow-hidden pt-1.5 text-[13px] text-red-600" role="alert">
                  {reviewInvalid && "O link tem de começar por https://"}
                </p>
              </div>
              <p id={`review-help-${u.id}`} className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                {review
                  ? "É este link que o QR da Operação abre."
                  : auto.review
                  ? "Encontrado automaticamente no Google. Só precisa de colar um se este não abrir a janela certa."
                  : "No Perfil da Empresa no Google: Pedir avaliações → copiar o link, e colá-lo aqui."}
              </p>
              {hasReview && (
                <Link
                  href={`/admin/operacao/avaliacao?unidade=${u.id}`}
                  className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand"
                >
                  Ver o QR do balcão
                  <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </section>

            <section>
              <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Logótipo
              </h3>
              <div className="max-w-44">
                <ImageUpload
                  value={draft.logoUrl}
                  onChange={(url) => update({ logoUrl: url })}
                  bucket="units"
                  pathPrefix={`logos/${u.slug}`}
                  aspectRatio="square"
                />
              </div>
            </section>

            <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
              {dirty && !pending && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDraft(saved)}
                >
                  Descartar
                </Button>
              )}
              <Button
                type="button"
                onClick={save}
                disabled={!dirty || pending || reviewInvalid}
                className="min-w-28 bg-brand text-primary-foreground hover:bg-brand-hover"
              >
                {pending ? (
                  "A guardar…"
                ) : justSaved ? (
                  <>
                    <Check className="h-4 w-4" /> Guardado
                  </>
                ) : (
                  "Guardar"
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ConfigClient({
  units,
  auto,
}: {
  units: UnitRow[];
  auto: Record<string, UnitSeoAuto>;
}) {
  return (
    <div>
      <PageHeader
        title="Configurações"
        description="Como cada unidade aparece no Google: pesquisa, avaliações e logótipo."
      />

      <div className="mb-10 space-y-3">
        {units.map((u) => (
          <UnitCard key={u.id} unit={u} auto={auto[u.id]} />
        ))}
      </div>

      {/* Global config */}
      <div className="rounded-2xl border border-border bg-bg-surface p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10">
            <Settings2 className="h-5 w-5 text-brand" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold">
              Configuração global
            </h2>
            <p className="text-sm text-muted-foreground">
              Favicon e ficheiros partilhados
            </p>
          </div>
        </div>

        {/* Favicon upload */}
        <div className="mb-8 rounded-xl border border-border p-5">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-brand/10">
              <ImageIcon className="h-3.5 w-3.5 text-brand" />
            </div>
            <span className="text-sm font-semibold">Favicon</span>
          </div>
          <FaviconUpload />
        </div>

        <ul className="space-y-3 text-sm">
          {[
            {
              label: "Metadata global",
              path: "src/app/layout.tsx",
              detail: "Editar os campos de metadata na raiz do layout",
            },
            {
              label: "Paleta de cores",
              path: "src/app/globals.css",
              detail: "Alterar as variáveis CSS do design system",
            },
          ].map((item) => (
            <li key={item.path} className="flex items-start gap-3">
              <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-brand/10">
                <Settings2 className="h-3 w-3 text-brand" />
              </div>
              <div>
                <p className="font-medium">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
                <code className="mt-0.5 inline-block rounded bg-muted px-2 py-0.5 font-mono text-xs text-brand">
                  {item.path}
                </code>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
