export const DATABASE_MEDIA_FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80";

export function databaseMediaUrl(kind, record, fallback = DATABASE_MEDIA_FALLBACK_IMAGE) {
  const mediaKey = record?.slug ?? record?._id ?? record?.id;
  const mediaKind = String(kind ?? "").trim();

  if (!mediaKind || mediaKey === undefined || mediaKey === null || String(mediaKey).trim() === "") {
    return fallback;
  }

  return `/api/media/${encodeURIComponent(mediaKind)}/${encodeURIComponent(String(mediaKey))}`;
}

export function isDataImageUrl(value) {
  return /^data:image\/[a-zA-Z0-9.+-]+;base64,/i.test(String(value ?? "").trim());
}

export function safePublicImageUrl(kind, record, value, fallback = DATABASE_MEDIA_FALLBACK_IMAGE) {
  const image = String(value ?? "").trim();

  if (!image) return fallback;
  if (image.startsWith("/api/media/")) return image;
  if (isDataImageUrl(image)) return databaseMediaUrl(kind, record, fallback);
  if (image.startsWith("/")) return image;

  try {
    const url = new URL(image);
    return ["http:", "https:"].includes(url.protocol) ? image : fallback;
  } catch {
    return fallback;
  }
}
