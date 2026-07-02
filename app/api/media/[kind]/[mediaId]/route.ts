import { NextResponse } from "next/server";
import Course from "@/models/Course";
import FreelancerProfile from "@/models/FreelancerProfile";
import Gig from "@/models/Gig";
import JobPost from "@/models/JobPost";
import Product from "@/models/Product";
import ShopProfile from "@/models/ShopProfile";
import { mongoIdOrSlug, requireMongo } from "@/lib/mongo-api";
import { databaseMediaFallback } from "@/lib/database-media";

const CACHE_CONTROL = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";
const MEDIA_MODELS = {
  courses: Course,
  freelancers: FreelancerProfile,
  gigs: Gig,
  jobs: JobPost,
  shops: ShopProfile,
  products: Product
} as const;

type MediaKind = keyof typeof MEDIA_MODELS;

function headers(extra?: HeadersInit) {
  return {
    "Cache-Control": CACHE_CONTROL,
    ...extra
  };
}

function redirectTo(request: Request, target: string) {
  return NextResponse.redirect(new URL(target, request.url), {
    status: 302,
    headers: headers()
  });
}

function firstOfferImage(record: Record<string, unknown>) {
  const productsOrServices = Array.isArray(record.productsOrServices) ? record.productsOrServices : [];
  return (
    productsOrServices.find(
      (item): item is { image: string } =>
        Boolean(item) &&
        typeof item === "object" &&
        "image" in item &&
        typeof item.image === "string" &&
        item.image.trim().length > 0
    )?.image.trim() ?? ""
  );
}

function firstListImage(record: Record<string, unknown>) {
  const images = Array.isArray(record.images) ? record.images : [];
  return images.find((item): item is string => typeof item === "string" && item.trim().length > 0)?.trim() ?? "";
}

function firstImage(kind: MediaKind, record: Record<string, unknown>) {
  const directImage = typeof record.image === "string" ? record.image.trim() : "";
  const companyLogo = typeof record.companyLogo === "string" ? record.companyLogo.trim() : "";
  const logo = typeof record.logo === "string" ? record.logo.trim() : "";
  const coverImage = typeof record.coverImage === "string" ? record.coverImage.trim() : "";
  const listImage = firstListImage(record);
  const offerImage = firstOfferImage(record);

  if (kind === "shops") return coverImage || offerImage || logo;
  if (kind === "products") return directImage || listImage;
  if (kind === "gigs" || kind === "courses") return directImage || listImage;
  if (kind === "jobs") return companyLogo || coverImage || directImage;

  return directImage || coverImage || listImage || companyLogo || logo || offerImage;
}

function binaryImageResponse(source: string) {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s.exec(source);
  if (!match) return null;

  try {
    return new NextResponse(new Uint8Array(Buffer.from(match[2], "base64")), {
      headers: headers({
        "Content-Type": match[1],
        "Content-Disposition": "inline"
      })
    });
  } catch {
    return null;
  }
}

function externalImageRedirect(source: string) {
  try {
    const url = new URL(source);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;

    return NextResponse.redirect(url, {
      status: 302,
      headers: headers()
    });
  } catch {
    return null;
  }
}

export async function GET(request: Request, context: { params: Promise<{ kind: string; mediaId: string }> }) {
  const { kind, mediaId } = await context.params;
  const mediaKind = kind as MediaKind;
  const fallback = databaseMediaFallback(mediaKind, {});

  if (!(kind in MEDIA_MODELS)) {
    return redirectTo(request, fallback);
  }

  try {
    await requireMongo();
    const Model = MEDIA_MODELS[mediaKind];
    const record = await Model.findOne({ ...mongoIdOrSlug(mediaId), status: { $ne: "archived" } })
      .select("title name category type role specialty companyName description image images companyLogo logo coverImage productsOrServices.name productsOrServices.type productsOrServices.description productsOrServices.image updatedAt")
      .lean<Record<string, unknown> | null>();
    const recordFallback = databaseMediaFallback(mediaKind, record ?? {});
    const source = record ? firstImage(mediaKind, record) : "";

    if (!source) return redirectTo(request, recordFallback);
    if (source.startsWith("/")) return redirectTo(request, source);

    return binaryImageResponse(source) ?? externalImageRedirect(source) ?? redirectTo(request, recordFallback);
  } catch {
    return redirectTo(request, fallback);
  }
}
