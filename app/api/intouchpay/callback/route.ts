import crypto from "node:crypto";
import { applyIntouchCallback } from "@/lib/platform-ledger";
import { env } from "@/lib/env";

const MAX_CALLBACK_BYTES = 64 * 1024;

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function callbackAuthorized(request: Request) {
  const expectedUsername = env("INTOUCH_CALLBACK_USERNAME");
  const expectedPassword = env("INTOUCH_CALLBACK_PASSWORD");
  if (!expectedUsername && !expectedPassword) return true;
  if (!expectedUsername || !expectedPassword) return false;

  const authorization = request.headers.get("authorization") ?? "";
  if (!authorization.startsWith("Basic ")) return false;

  try {
    const decoded = Buffer.from(authorization.slice(6), "base64").toString("utf8");
    const separator = decoded.indexOf(":");
    if (separator < 0) return false;
    return (
      safeEqual(decoded.slice(0, separator), expectedUsername) &&
      safeEqual(decoded.slice(separator + 1), expectedPassword)
    );
  } catch {
    return false;
  }
}

async function readCallbackPayload(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_CALLBACK_BYTES) {
    throw new Error("IntouchPay callback payload is too large.");
  }

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return request.json();
  }

  if (contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data")) {
    const formData = (await request.formData()) as unknown as {
      entries(): IterableIterator<[string, FormDataEntryValue]>;
    };
    const payload = Object.fromEntries(formData.entries());
    const wrapped = payload.jsonpayload;

    if (typeof wrapped === "string") {
      try {
        return { ...payload, jsonpayload: JSON.parse(wrapped) };
      } catch {
        return payload;
      }
    }

    return payload;
  }

  const text = await request.text();
  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

export async function POST(request: Request) {
  if (!callbackAuthorized(request)) {
    return Response.json(
      { message: "Unauthorized", success: false },
      {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="IntouchPay callback"' }
      }
    );
  }

  try {
    const payload = await readCallbackPayload(request);
    const transaction = await applyIntouchCallback(payload);

    return Response.json({
      message: "success",
      success: true,
      request_id: transaction.requestTransactionId ?? transaction.referenceId
    });
  } catch (error) {
    console.error("[intouchpay:callback] Failed to apply callback", error);

    return Response.json(
      { message: "Callback could not be applied.", success: false },
      { status: 500 }
    );
  }
}

export async function GET() {
  return Response.json({ status: "ready", provider: "intouchpay", timestamp: new Date().toISOString() });
}
