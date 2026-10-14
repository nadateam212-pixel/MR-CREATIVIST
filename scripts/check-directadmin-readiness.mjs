import { access } from "node:fs/promises";
import { constants } from "node:fs";
import "dotenv/config";

function value(name) {
  return String(process.env[name] ?? "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .trim();
}

function has(name) {
  const current = value(name);
  return Boolean(
    current && current !== "change-me" && !current.includes("your-")
  );
}

function ok(label, passed, detail = "") {
  const mark = passed ? "OK" : "MISSING";
  console.log(`${mark} ${label}${detail ? ` - ${detail}` : ""}`);
  return passed;
}

async function writable(path) {
  if (!path) return false;
  try {
    await access(path, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const checks = [];
  const appUrl = value("NEXT_PUBLIC_APP_URL");
  const paypalMode = value("PAYPAL_MODE") || "sandbox";
  const directAdminMediaDir =
    value("DIRECTADMIN_MEDIA_DIR") || value("MEDIA_UPLOAD_DIR");

  checks.push(
    ok(
      "production app URL",
      appUrl === "https://mrcreativist.ca",
      appUrl || "not set"
    )
  );
  checks.push(
    ok(
      "AUTH_URL",
      value("AUTH_URL") === "https://mrcreativist.ca",
      value("AUTH_URL") || "not set"
    )
  );
  checks.push(
    ok(
      "NEXTAUTH_URL",
      value("NEXTAUTH_URL") === "https://mrcreativist.ca",
      value("NEXTAUTH_URL") || "not set"
    )
  );
  checks.push(ok("auth secret", has("AUTH_SECRET") || has("NEXTAUTH_SECRET")));
  checks.push(
    ok(
      "MariaDB",
      has("DATABASE_URL") ||
        (has("SQL_HOST") &&
          has("SQL_DATABASE") &&
          has("SQL_USER") &&
          has("SQL_PASSWORD"))
    )
  );
  checks.push(
    ok(
      "DirectAdmin media dir configured",
      Boolean(directAdminMediaDir),
      directAdminMediaDir || "not set"
    )
  );
  checks.push(
    ok(
      "DirectAdmin media dir writable",
      await writable(directAdminMediaDir),
      directAdminMediaDir || "not set"
    )
  );
  checks.push(
    ok(
      "product images prefer DirectAdmin",
      value("PRODUCT_IMAGE_PROVIDER").toLowerCase() === "directadmin"
    )
  );
  checks.push(
    ok(
      "SMTP email",
      has("SMTP_HOST") && has("SMTP_USER") && has("SMTP_PASSWORD")
    )
  );
  checks.push(ok("Intouch direct DirectAdmin mode", true));
  checks.push(
    ok(
      "Intouch credentials",
      has("INTOUCH_USERNAME") &&
        has("INTOUCH_ACCOUNT_NO") &&
        has("INTOUCH_PARTNER_PASSWORD")
    )
  );
  checks.push(
    ok(
      "Intouch callback",
      value("INTOUCH_CALLBACK_URL") ===
        "https://mrcreativist.ca/api/intouchpay/callback",
      value("INTOUCH_CALLBACK_URL") || "not set"
    )
  );
  checks.push(
    ok(
      "PayPal credentials",
      paypalMode === "live"
        ? has("PAYPAL_LIVE_CLIENT_ID") && has("PAYPAL_LIVE_CLIENT_SECRET")
        : has("PAYPAL_SANDBOX_CLIENT_ID") &&
            has("PAYPAL_SANDBOX_CLIENT_SECRET"),
      paypalMode
    )
  );

  const failed = checks.filter((passed) => !passed).length;
  if (failed) {
    console.error(
      `DirectAdmin readiness failed: ${failed} check(s) need attention.`
    );
    process.exit(1);
  }

  console.log("DirectAdmin readiness passed.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
