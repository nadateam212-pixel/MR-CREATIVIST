export type BillingAddressValue = {
  addressLine1: string;
  city: string;
  country: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
};

export const emptyBillingAddress: BillingAddressValue = {
  addressLine1: "",
  city: "",
  country: "Rwanda",
  postalCode: ""
};

function clean(value: unknown) {
  return String(value ?? "").trim();
}

function coordinate(value: unknown) {
  if (value === null || value === undefined || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function normalizeBillingAddress(value: unknown): BillingAddressValue {
  if (typeof value === "string") {
    return {
      ...emptyBillingAddress,
      addressLine1: value.trim()
    };
  }

  const record =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};

  return {
    addressLine1: clean(
      record.addressLine1 ?? record.address ?? record.line1 ?? record.street
    ),
    city: clean(record.city ?? record.locality ?? record.district),
    country: clean(record.country) || "Rwanda",
    postalCode: clean(record.postalCode ?? record.postcode),
    latitude: coordinate(record.latitude ?? record.lat),
    longitude: coordinate(record.longitude ?? record.lng ?? record.lon)
  };
}

export function billingAddressIsComplete(value: unknown) {
  const address = normalizeBillingAddress(value);
  const hasCoordinates =
    typeof address.latitude === "number" &&
    typeof address.longitude === "number";

  return Boolean(
    (address.addressLine1 && address.city && address.country) || hasCoordinates
  );
}

export function formatBillingAddress(value: unknown) {
  const address = normalizeBillingAddress(value);
  const parts = [
    address.addressLine1,
    address.city,
    address.postalCode,
    address.country
  ].filter(Boolean);
  const hasCoordinates =
    typeof address.latitude === "number" &&
    typeof address.longitude === "number";

  if (hasCoordinates) {
    parts.push(
      `GPS ${address.latitude!.toFixed(6)}, ${address.longitude!.toFixed(6)}`
    );
  }

  return Array.from(new Set(parts)).join(", ");
}
