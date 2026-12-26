// Photos live in a bucket. The database holds a key such as `menu/gyudon`, and
// each key has one WebP file per width: `menu/gyudon-480.webp` and so on.
export const IMAGE_WIDTHS = [480, 960] as const;

export const imageFileName = (key: string, width: number) =>
  `${key}-${width}.webp`;

export interface ImageSource {
  src: string;
  srcSet: string;
}

// Null when there is no photo, or no IMAGE_BASE_URL to serve it from.
export function imageSource(
  key: string | null | undefined,
): ImageSource | null {
  const base = process.env.IMAGE_BASE_URL?.replace(/\/+$/, '');
  if (!base || !key) return null;
  const url = (width: number) => `${base}/${imageFileName(key, width)}`;
  return {
    src: url(IMAGE_WIDTHS[1]),
    srcSet: IMAGE_WIDTHS.map((w) => `${url(w)} ${w}w`).join(', '),
  };
}

// Adds imageUrl and imageSrcSet to every object that has an imagePath, however
// deeply it is nested in a response. Only arrays and plain objects are walked.
export function withImageUrls(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withImageUrls);
  if (value === null || typeof value !== 'object') return value;
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return value;

  const out: Record<string, unknown> = Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, withImageUrls(v)]),
  );
  if ('imagePath' in out) {
    const source = imageSource(out.imagePath as string | null);
    out.imageUrl = source?.src ?? null;
    out.imageSrcSet = source?.srcSet ?? null;
  }
  return out;
}
