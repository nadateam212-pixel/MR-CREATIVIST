import { apiOk } from "@/lib/api";
import { env, hasWrappingQuotes } from "@/lib/env";
import {
  connectMongoDB,
  friendlyMongoError,
  getMongoConnectionEnvName,
  hasMongoConfig
} from "@/lib/mongodb";
import { sqlPing, verifyMigrationAudit } from "@/lib/sql-db";
import { getSiteUrl } from "@/lib/site-url";
import { verifyEmailTransport } from "@/lib/email";
import {
  getCourses,
  getFreelancers,
  getJobPosts,
  getProducts,
  getShopProfiles
} from "@/lib/platform-db";
import { renderPaymentBillPdf } from "@/lib/billing";

function hasValue(name: string) {
  return Boolean(env(name));
}

function paypalMode() {
  return env("PAYPAL_MODE", "sandbox").toLowerCase() === "live"
    ? "live"
    : "sandbox";
}

function supportNotificationDomain() {
  const address = env("SUPPORT_NOTIFICATION_EMAIL") || env("EMAIL_REPLY_TO");
  return address.includes("@") ? address.split("@").pop() || null : null;
}

function quotedEnvKeys() {
  return [
    "AUTH_SECRET",
    "NEXTAUTH_SECRET",
    "AUTH_TRUST_HOST",
    "AUTH_URL",
    "NEXTAUTH_URL",
    "NEXT_PUBLIC_APP_URL",
    "DATABASE_URL",
    "SQL_PASSWORD",
    "NEXT_PUBLIC_FIREBASE_API_KEY",
    "GOOGLE_GENERATIVE_AI_API_KEY",
    "GEMINI_API_KEY"
  ].filter(hasWrappingQuotes);
}

async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<T>((resolve) => {
    timeout = setTimeout(() => resolve(fallback), ms);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

async function databasePing() {
  if (!hasMongoConfig()) {
    return { ok: false, message: "MariaDB is not configured." };
  }

  return withTimeout(
    connectMongoDB()
      .then(async () => {
        await sqlPing();
        return { ok: true, message: "MariaDB ping succeeded." };
      })
      .catch((error) => ({ ok: false, message: friendlyMongoError(error) })),
    4500,
    { ok: false, message: "MariaDB ping timed out." }
  );
}

async function intouchReachability() {
  const baseUrl = env(
    "INTOUCH_BASE_URL",
    "https://www.intouchpay.co.rw"
  ).replace(/\/+$/, "");
  try {
    const response = await fetch(`${baseUrl}/api/getbalance/`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "MR-Creativist-Health/1.0"
      },
      body: "",
      signal: AbortSignal.timeout(10_000),
      cache: "no-store"
    });
    return {
      ok: response.status < 500,
      status: response.status,
      message: "InTouchPay host is reachable without initiating a payment."
    };
  } catch (error) {
    return {
      ok: false,
      status: null,
      message:
        error instanceof Error
          ? error.message
          : "InTouchPay host is unreachable."
    };
  }
}

async function publicContentCheck() {
  const [courses, products, freelancers, jobs, businesses] = await Promise.all([
    getCourses({ limit: 2, noCache: true }),
    getProducts({ limit: 2, noCache: true }),
    getFreelancers({ limit: 2, noCache: true }),
    getJobPosts({ limit: 2, noCache: true }),
    getShopProfiles({ limit: 2, noCache: true })
  ]);

  const counts = {
    courses: courses.length,
    products: products.length,
    freelancers: freelancers.length,
    jobs: jobs.length,
    businesses: businesses.length
  };

  return {
    ok: counts.courses > 0 && counts.products > 0,
    counts,
    message:
      "Public content queries completed through the same data layer used by rendered pages."
  };
}

async function billingDocumentCheck() {
  const pdf = await renderPaymentBillPdf({
    billNo: "MRC-HEALTH",
    title: "Payment bill health check",
    buyerName: "MR Creativist Customer",
    buyerEmail: "health-check@mrcreativist.ca",
    buyerContact: "Not provided",
    buyerAddress: "Kigali, Rwanda",
    productName: "System verification item",
    courseName: "",
    amount: 1,
    currency: "FRW",
    status: "completed",
    paymentMethod: "System check",
    reference: "HEALTH-CHECK",
    paidAt: new Date(),
    items: [{ name: "System verification item", quantity: 1, amount: 1 }]
  });

  return {
    ok: pdf.length > 1000 && pdf.subarray(0, 4).toString() === "%PDF",
    bytes: pdf.length,
    message:
      "Payment bill PDF rendered successfully and is ready for email attachment."
  };
}

export async function GET(request: Request) {
  const deep = new URL(request.url).searchParams.get("deep") === "1";

  return apiOk({
    ok: true,
    service: "mr-creativist-nextjs",
    timestamp: new Date().toISOString(),
    deployment: {
      nodeEnv: process.env.NODE_ENV ?? null,
      host:
        env("DIRECTADMIN_HOST") || env("HOSTNAME") || "myhosting2.zubahost.com",
      siteUrl: getSiteUrl(),
      appGeneration: env("APPGEN") || null,
      sourceRevision: env(
        "APP_SOURCE_REVISION",
        "automatic-course-watch-resume-directadmin-20260729"
      )
    },
    env: {
      authSecret: hasValue("AUTH_SECRET") || hasValue("NEXTAUTH_SECRET"),
      authTrustHost:
        env("AUTH_TRUST_HOST").toLowerCase() === "true" ||
        process.env.NODE_ENV === "production",
      authUrl: hasValue("AUTH_URL") || hasValue("NEXTAUTH_URL"),
      publicAppUrl: hasValue("NEXT_PUBLIC_APP_URL"),
      database: hasMongoConfig(),
      databaseSource: getMongoConnectionEnvName(),
      email:
        hasValue("RESEND_API_KEY") ||
        (hasValue("SMTP_HOST") &&
          hasValue("SMTP_USER") &&
          hasValue("SMTP_PASSWORD")),
      supportNotification: {
        configured: hasValue("SUPPORT_NOTIFICATION_EMAIL"),
        domain: supportNotificationDomain()
      },
      firebasePublic:
        hasValue("NEXT_PUBLIC_FIREBASE_API_KEY") &&
        hasValue("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN") &&
        hasValue("NEXT_PUBLIC_FIREBASE_PROJECT_ID") &&
        hasValue("NEXT_PUBLIC_FIREBASE_APP_ID"),
      gemini:
        hasValue("GOOGLE_GENERATIVE_AI_API_KEY") || hasValue("GEMINI_API_KEY"),
      directAdminMedia:
        hasValue("DIRECTADMIN_MEDIA_DIR") || hasValue("MEDIA_UPLOAD_DIR"),
      cloudinary:
        hasValue("CLOUDINARY_CLOUD_NAME") &&
        hasValue("CLOUDINARY_API_KEY") &&
        hasValue("CLOUDINARY_API_SECRET"),
      vimeo:
        hasValue("VIMEO_CLIENT_ID") &&
        hasValue("VIMEO_CLIENT_SECRET") &&
        hasValue("VIMEO_ACCESS_TOKEN"),
      intouch: {
        mode: "direct",
        credentials:
          hasValue("INTOUCH_USERNAME") &&
          hasValue("INTOUCH_ACCOUNT_NO") &&
          hasValue("INTOUCH_PARTNER_PASSWORD"),
        callback:
          hasValue("INTOUCH_CALLBACK_URL") ||
          (hasValue("NEXT_PUBLIC_APP_URL") && hasValue("INTOUCH_CALLBACK_PATH"))
      },
      paypal: {
        mode: paypalMode(),
        credentials:
          paypalMode() === "live"
            ? hasValue("PAYPAL_LIVE_CLIENT_ID") &&
              hasValue("PAYPAL_LIVE_CLIENT_SECRET")
            : hasValue("PAYPAL_SANDBOX_CLIENT_ID") &&
              hasValue("PAYPAL_SANDBOX_CLIENT_SECRET")
      },
      wallet: true
    },
    warnings: {
      quotedEnvKeys: quotedEnvKeys()
    },
    checks: deep
      ? {
          database: await databasePing(),
          migration: await verifyMigrationAudit().catch((error) => ({
            ok: false,
            message: friendlyMongoError(error)
          })),
          email: await withTimeout(verifyEmailTransport(), 10_000, {
            ok: false,
            provider: "smtp",
            message: "Email transport verification timed out."
          }),
          content: await withTimeout(publicContentCheck(), 20_000, {
            ok: false,
            counts: {
              courses: 0,
              products: 0,
              freelancers: 0,
              jobs: 0,
              businesses: 0
            },
            message: "Public content verification timed out."
          }),
          billing: await withTimeout(billingDocumentCheck(), 10_000, {
            ok: false,
            bytes: 0,
            message: "Payment bill rendering timed out."
          }),
          intouch: await intouchReachability()
        }
      : undefined
  });
}
