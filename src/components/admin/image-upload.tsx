"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImageIcon, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { uploadImage } from "@/lib/admin-actions";
import { cn } from "@/lib/utils";

type Props = {
  value: string | null;
  onChange: (url: string | null) => void;
  bucket: "units" | "barbers" | "products";
  pathPrefix: string;
  label?: string;
  aspectRatio?: "square" | "wide";
};

/**
 * Fotos de telemóvel chegam com 12 MP e vários MB, acima do limite de 1 MB do
 * corpo das Server Actions — o envio falhava com um erro opaco. Reduz-se o
 * lado maior a 2000 px (mais do que o site alguma vez mostra) e converte-se
 * para WebP; se ainda passar do limite, tenta-se mais pequeno.
 *
 * O Safari (iPhone) não codifica WebP: o `toBlob("image/webp")` devolve um PNG
 * de vários MB e o envio rebentava no limite ("Body exceeded 1 MB limit").
 * Quando o WebP não sai, usa-se JPEG, que todos os browsers codificam.
 */
const MAX_BYTES = 950_000;
const ATTEMPTS = [
  { side: 2000, quality: 0.86 },
  { side: 1600, quality: 0.8 },
  { side: 1200, quality: 0.75 },
  { side: 1000, quality: 0.7 },
];

const EXT: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/avif": "avif",
};

function encode(
  img: HTMLImageElement,
  side: number,
  quality: number,
  type: "image/webp" | "image/jpeg",
): Promise<Blob | null> {
  const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d");
  if (ctx && type === "image/jpeg") {
    // JPEG não tem transparência: fundo branco em vez de preto.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function compress(file: File): Promise<File> {
  if ((file.type === "image/webp" || file.type === "image/jpeg") && file.size <= MAX_BYTES) return file;
  const src = URL.createObjectURL(file);
  try {
    const img = new window.Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("decode"));
      img.src = src;
    });
    const base = file.name.replace(/\.[^.]+$/, "") || "imagem";
    let type: "image/webp" | "image/jpeg" = "image/webp";
    let last: Blob | null = null;
    for (const { side, quality } of ATTEMPTS) {
      last = await encode(img, side, quality, type);
      // Pediu-se WebP e veio outra coisa (Safari): passa a JPEG e repete.
      if (last && type === "image/webp" && last.type !== "image/webp") {
        type = "image/jpeg";
        last = await encode(img, side, quality, type);
      }
      if (last && last.size <= MAX_BYTES) break;
    }
    if (!last) return file;
    const outType = last.type || type;
    return new File([last], `${base}.${EXT[outType] ?? "jpg"}`, { type: outType });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(src);
  }
}

export function ImageUpload({
  value,
  onChange,
  bucket,
  pathPrefix,
  label,
  aspectRatio = "square",
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Ficheiro inválido — selecione uma imagem.");
      return;
    }
    setUploading(true);
    try {
      const small = await compress(file);
      if (small.size > MAX_BYTES) {
        toast.error(
          "Não foi possível reduzir esta foto abaixo de 1 MB. Tire uma captura de ecrã da foto e carregue essa.",
        );
        return;
      }
      const ext = EXT[small.type] ?? "jpg";
      const path = `${pathPrefix}/${Date.now()}.${ext}`;
      const url = await uploadImage(bucket, path, small);
      onChange(url);
      toast.success("Imagem carregada.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao carregar imagem.");
    } finally {
      setUploading(false);
    }
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  const containerClass = cn(
    "relative overflow-hidden rounded-xl border-2 transition-colors",
    aspectRatio === "square" ? "aspect-square" : "aspect-video",
    value
      ? "border-border"
      : dragOver
        ? "border-brand bg-brand/5"
        : "cursor-pointer border-dashed border-border bg-muted/40 hover:border-brand/50 hover:bg-brand/5",
  );

  return (
    <div className="space-y-1.5">
      {label && (
        <p className="text-sm font-medium leading-none text-foreground">{label}</p>
      )}
      <div
        className={containerClass}
        onClick={() => !value && !uploading && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        {uploading ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
            <p className="text-xs">A converter e carregar…</p>
          </div>
        ) : value ? (
          <>
            <Image
              src={value}
              alt="Preview"
              fill
              className="object-cover"
              sizes="(max-width: 560px) 100vw, 560px"
            />
            <div className="absolute inset-0 bg-black/0 transition-colors hover:bg-black/20" />
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onChange(null); }}
              className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white transition-opacity hover:bg-black/80"
              aria-label="Remover imagem"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
              className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2.5 py-1 text-xs text-white transition-opacity hover:bg-black/80"
            >
              Substituir
            </button>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-muted-foreground">
            <ImageIcon className="h-8 w-8 opacity-40" />
            <p className="text-sm font-medium">Clique ou arraste a imagem</p>
            <p className="text-xs opacity-60">Converte automaticamente para WebP</p>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onInputChange}
      />
    </div>
  );
}
