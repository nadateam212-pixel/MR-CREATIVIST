import { NextResponse } from "next/server";
import { isValidObjectId } from "@/lib/sql-model";
import { ZodError } from "zod";
import { auth } from "@/auth";
import { mobileUserFromRequest } from "@/lib/mobile-auth";
import { connectMongoDB, friendlyMongoError, hasMongoConfig, isMongoConnectionError } from "@/lib/mongodb";

export function jsonOk(data, status = 200) {
  return NextResponse.json(data, { status });
}

function zodErrorMessage(error) {
  const issue = error.issues?.[0];
  if (!issue) return "Invalid request.";

  const path = issue.path?.length ? issue.path.join(".") : "request";
  return `${path}: ${issue.message}`;
}

export function jsonError(error) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: zodErrorMessage(error), issues: error.issues }, { status: 422 });
  }

  if (error?.name === "ValidationError") {
    return NextResponse.json({ error: "Invalid document." }, { status: 422 });
  }

  if (error?.code === 11000) {
    return NextResponse.json({ error: "A record with this unique field already exists." }, { status: 409 });
  }

  if (error?.status) {
    const message = error.status >= 500 ? "SYSTEM IS DOWN, TRY AGAIN LATER" : error.message;
    return NextResponse.json({ error: message }, { status: error.status });
  }

  if (isMongoConnectionError(error)) {
    return NextResponse.json({ error: friendlyMongoError(error), degraded: true }, { status: 503 });
  }

  console.error(error);
  return NextResponse.json({ error: "SYSTEM IS DOWN, TRY AGAIN LATER" }, { status: 500 });
}

export async function requireMongo() {
  if (!hasMongoConfig()) {
    const error = new Error("MONGODB_URI or DATABASE_URL is not configured.");
    error.status = 503;
    throw error;
  }

  return connectMongoDB();
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export function submittedFields(raw, parsed) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};

  return Object.fromEntries(
    Object.entries(parsed).filter(([key]) => Object.prototype.hasOwnProperty.call(source, key))
  );
}

export async function requireAuthenticated(request) {
  if (request?.headers?.get?.("authorization")) {
    const mobileUser = await mobileUserFromRequest(request);
    if (mobileUser) return { user: mobileUser };
  }
  const session = await auth();

  if (!session?.user) {
    const error = new Error("Authentication required.");
    error.status = 401;
    throw error;
  }

  return session;
}

export async function requireRole(_request, allowedRoles = ["admin"]) {
  const session = await requireAuthenticated(_request);
  const role = String(session.user.role ?? "").toLowerCase();
  const validatedRoles = Array.isArray(session.user.validatedRoles)
    ? session.user.validatedRoles.map((item) => String(item).toLowerCase())
    : [];

  if (session.user.accountStatus === "suspended") {
    const error = new Error("Account is suspended.");
    error.status = 403;
    throw error;
  }

  const allowed = allowedRoles.map((item) => String(item).toLowerCase());
  const hasAllowedRole =
    role === "admin" ||
    allowed.includes(role) ||
    allowed.some((allowedRole) => validatedRoles.includes(allowedRole));

  if (!hasAllowedRole) {
    const error = new Error("You do not have permission to perform this action.");
    error.status = 403;
    throw error;
  }

  return session;
}

export function mongoIdOrSlug(value) {
  return isValidObjectId(value) ? { _id: value } : { slug: value };
}

export function parsePagination(request) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") ?? 24)));
  const skip = (page - 1) * limit;

  return { page, limit, skip, q: searchParams.get("q")?.trim() };
}

export async function uniqueSlugFor(Model, baseSlug, excludeId) {
  let slug = baseSlug;
  let index = 2;

  while (await Model.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    slug = `${baseSlug}-${index}`;
    index += 1;
  }

  return slug;
}
