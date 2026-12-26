"use client";

import { useCallback, useState } from "react";
import { cx } from "@/lib/cx";

interface PhotoProps {
  src: string | null | undefined;
  srcSet?: string | null;
  sizes: string;
  alt: string;
  /** The frame: give it the size, aspect ratio and radius. The photo covers it. */
  className: string;
  /** Adjusts the crop: how far to zoom in and which part to keep. */
  imgClassName?: string;
  /** For the first image a visitor sees: loads at once instead of lazily. */
  priority?: boolean;
  /** Shown when there is no photo or it fails to load. */
  fallback: React.ReactNode;
}

export function Photo({ src, srcSet, sizes, alt, className, imgClassName, priority, fallback }: PhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  // A broken image can fail before React attaches onError, so also check once it mounts.
  const ref = useCallback(
    (img: HTMLImageElement | null) => {
      if (img && img.complete && img.naturalWidth === 0) setFailedSrc(src ?? null);
    },
    [src],
  );

  if (!src || failedSrc === src) return fallback;

  return (
    <div className={cx("relative overflow-hidden bg-surface-sunken", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- already resized, served from the image bucket */}
      <img
        ref={ref}
        src={src}
        srcSet={srcSet ?? undefined}
        sizes={sizes}
        width={960}
        height={720}
        alt={alt}
        loading={priority ? undefined : "lazy"}
        decoding={priority ? undefined : "async"}
        fetchPriority={priority ? "high" : undefined}
        onError={() => setFailedSrc(src)}
        className={cx("absolute inset-0 h-full w-full object-cover", imgClassName)}
      />
    </div>
  );
}
