export const runtime = "edge";

const defaultTargets = [
  "http://194.163.174.55/~mrcreati/intouch-pay/index.php",
  "http://myhosting.zubahost.com/~mrcreati/intouch-pay/index.php",
  "https://myhosting.zubahost.com/~mrcreati/intouch-pay/index.php"
];

function cleanValue(value?: string | null) {
  return String(value ?? "").trim().replace(/^["']|["']$/g, "").trim();
}

function cleanProxySecret(value?: string | null) {
  return cleanValue(value).replace(/^(?:INTOUCH_PROXY_SECRET|PROXY_SECRET)\s*=\s*/i, "").trim();
}

function splitTargets(value?: string | null) {
  return cleanValue(value)
    .split(/[\n,]+/)
    .map((item) => item.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

function targets() {
  const configured = splitTargets(process.env.INTOUCH_EDGE_PROXY_TARGETS);
  return Array.from(new Set([...(configured.length ? configured : defaultTargets)]));
}

function json(payload: unknown, status = 200) {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow"
    }
  });
}

function looksLikeHtml(value: string) {
  return /<!doctype html|<html[\s>]|<body[\s>]|<script[\s>]|<form[\s>]/i.test(value);
}

async function forwardToTarget(target: string, body: string, secret: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  const startedAt = Date.now();

  try {
    const response = await fetch(target, {
      method: "POST",
      headers: {
        Accept: "application/json, text/plain;q=0.9, */*;q=0.8",
        "Cache-Control": "no-cache",
        "Content-Type": "application/json",
        "User-Agent": "MR-Creativist-IntouchPay-Edge-Relay/1.0",
        "X-Intouch-Proxy-Secret": secret
      },
      body,
      signal: controller.signal
    });
    const text = await response.text();

    return {
      ok: response.ok && !looksLikeHtml(text),
      status: response.status,
      text,
      target,
      elapsedMs: Date.now() - startedAt
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      text: error instanceof Error ? error.message : "Edge relay fetch failed.",
      target,
      elapsedMs: Date.now() - startedAt
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  const secret = cleanProxySecret(process.env.INTOUCH_PROXY_SECRET);
  const providedSecret = cleanProxySecret(request.headers.get("x-intouch-proxy-secret"));

  if (!secret || !providedSecret || secret !== providedSecret) {
    return json({ success: false, responsecode: "edge-unauthorized", message: "Unauthorized edge proxy request." }, 401);
  }

  const body = await request.text();
  const attempts = [];

  for (const target of targets()) {
    const result = await forwardToTarget(target, body, secret);
    attempts.push({
      url: target,
      status: result.status || undefined,
      ok: result.ok,
      elapsedMs: result.elapsedMs
    });

    if (result.ok) {
      return new Response(result.text, {
        status: result.status,
        headers: {
          "Cache-Control": "no-store",
          "Content-Type": "application/json; charset=utf-8",
          "X-Robots-Tag": "noindex, nofollow"
        }
      });
    }
  }

  return json({
    success: false,
    responsecode: "edge-proxy-failed",
    message: "Edge relay could not reach a clean IntouchPay cPanel proxy response.",
    attempts
  }, 502);
}
