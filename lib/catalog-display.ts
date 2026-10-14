type DeliveryProduct = {
  name?: string;
  type?: string;
  category?: string;
  subcategory?: string;
  description?: string;
  delivery?: string;
  deliveryEstimate?: string;
  location?: string;
  stock?: number;
  tags?: string[];
  tools?: string[];
};

type RatedBusiness = {
  name?: string;
  slug?: string;
  tagline?: string;
  description?: string;
  category?: string;
  logo?: string;
  coverImage?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  address?: string;
  city?: string;
  country?: string;
  openingHours?: string;
  productsOrServices?: unknown[];
  tags?: string[];
  rating?: number;
  isFeatured?: boolean;
  isVerified?: boolean;
};

function stableHash(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function productText(product: DeliveryProduct) {
  return [
    product.name,
    product.type,
    product.category,
    product.subcategory,
    product.description,
    ...(product.tags ?? []),
    ...(product.tools ?? [])
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function explicitTime(value?: string) {
  const normalized = String(value ?? "").trim();
  if (!normalized) return "";
  if (/instant/i.test(normalized)) return "Instant";
  if (!/(?:min(?:ute)?s?|h(?:ou)?rs?)/i.test(normalized)) return "";

  const values = Array.from(normalized.matchAll(/\d+(?:\.\d+)?/g)).map(
    (match) => Number(match[0])
  );
  if (!values.length) return "";
  const max = Math.max(...values);
  const isMinutes = /min/i.test(normalized);
  if ((isMinutes && max > 120) || (!isMinutes && max > 48)) return "";
  return normalized;
}

export function productDeliveryEstimate(product: DeliveryProduct) {
  if (typeof product.stock === "number" && product.stock <= 0) {
    return "Unavailable";
  }

  const explicit =
    explicitTime(product.deliveryEstimate) || explicitTime(product.delivery);
  if (explicit) return explicit;

  const text = productText(product);
  const seed = stableHash(
    `${product.name}|${product.category}|${product.location}`
  );
  const local = /kigali/i.test(String(product.location ?? ""));
  const lowStock = typeof product.stock === "number" && product.stock <= 3;

  if (
    /digital|download|software|template|ebook|e-book|online course/.test(text)
  ) {
    return "Instant";
  }

  if (
    /food|meal|restaurant|pizza|burger|chicken|drink|grocery|catering/.test(
      text
    )
  ) {
    const windows = local
      ? ["20–30 min", "30–45 min", "45–60 min", "1–2 hrs"]
      : ["45–60 min", "1–2 hrs"];
    return windows[(seed + (lowStock ? 1 : 0)) % windows.length];
  }

  if (
    /electronic|phone|laptop|computer|camera|appliance|device|gadget/.test(text)
  ) {
    return local ? "1–24 hrs" : "24–48 hrs";
  }

  if (
    /service|consult|design|repair|installation|booking|freelance/.test(text)
  ) {
    return local ? "1–8 hrs" : "8–24 hrs";
  }

  return local ? (lowStock ? "8–24 hrs" : "2–12 hrs") : "24–48 hrs";
}

export function productFulfillmentLabel(product: DeliveryProduct) {
  const text = productText(product);
  if (
    /digital|download|software|template|ebook|e-book|online course/.test(text)
  ) {
    return "Secure download";
  }
  if (
    /food|meal|restaurant|pizza|burger|chicken|drink|grocery|catering/.test(
      text
    )
  ) {
    return "Local delivery";
  }
  if (
    /service|consult|design|repair|installation|booking|freelance/.test(text)
  ) {
    return "Schedule service";
  }
  return "Seller delivery";
}

export function businessDisplayRating(business: RatedBusiness) {
  const actual = Number(business.rating ?? 0);
  if (Number.isFinite(actual) && actual > 0) {
    return Math.min(5, Math.max(2, Math.round(actual * 10) / 10));
  }

  const fields = [
    business.name,
    business.category,
    business.tagline || business.description,
    business.logo,
    business.coverImage,
    business.phone || business.whatsapp,
    business.website,
    business.address || business.city || business.country,
    business.openingHours
  ];
  const completeness = fields.filter(Boolean).length / fields.length;
  const listingSignals =
    (business.isVerified ? 0.35 : 0) +
    (business.isFeatured ? 0.2 : 0) +
    Math.min(0.35, (business.productsOrServices?.length ?? 0) * 0.08) +
    Math.min(0.2, (business.tags?.length ?? 0) * 0.05);
  const variation =
    (stableHash(`${business.slug}|${business.name}|${business.category}`) % 3) /
    10;
  const score = 2 + completeness * 2.1 + listingSignals + variation;
  return Math.min(5, Math.max(2, Math.round(score * 10) / 10));
}
