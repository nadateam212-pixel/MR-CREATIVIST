export const DATABASE_MEDIA_FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80";

const FALLBACK_IMAGES = [
  {
    match: /iphone|phone|mobile|smartphone|case|electronics|device|gadget/i,
    image: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=900&q=80"
  },
  {
    match: /shoe|sneaker|fashion|clothes|style|wear|bag/i,
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80"
  },
  {
    match: /food|restaurant|taste|delivery|kitchen|catering|event|hospitality/i,
    image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80"
  },
  {
    match: /ai|automation|chatgpt|software|technology|coding|data/i,
    image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80"
  },
  {
    match: /youtube|video|media|content|film|audio|music|studio/i,
    image: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=900&q=80"
  },
  {
    match: /business|finance|marketing|sales|job|office|course|training/i,
    image: "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=80"
  }
];

function fallbackSearchText(record) {
  const offers = Array.isArray(record?.productsOrServices)
    ? record.productsOrServices
        .map((item) => [item?.name, item?.type, item?.description].filter(Boolean).join(" "))
        .join(" ")
    : "";

  return [
    record?.title,
    record?.name,
    record?.category,
    record?.type,
    record?.role,
    record?.specialty,
    record?.companyName,
    record?.description,
    offers
  ]
    .filter(Boolean)
    .join(" ");
}

export function databaseMediaFallback(kind, record) {
  const text = fallbackSearchText(record);
  const matched = FALLBACK_IMAGES.find((item) => item.match.test(text));
  if (matched) return matched.image;

  if (kind === "products") {
    return "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80";
  }

  if (kind === "shops") {
    return "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80";
  }

  if (kind === "gigs" || kind === "freelancers") {
    return "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=80";
  }

  return DATABASE_MEDIA_FALLBACK_IMAGE;
}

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
