import crypto from "node:crypto";
import { env, envNumber } from "@/lib/env";
import { absoluteUrl } from "@/lib/site-url";

type IntouchPayload = Record<string, unknown>;

export type IntouchResponse = {
  ok: boolean;
  code: string;
  message: string;
  data: IntouchPayload;
  raw: string;
};

export type IntouchPaymentInput = {
  amount: number;
  mobilePhone: string;
  requestTransactionId?: string;
  callbackUrl?: string;
};

export type IntouchDepositInput = {
  amount: number;
  mobilePhone: string;
  reason?: string;
  requestTransactionId?: string;
};

export type IntouchStatusInput = {
  requestTransactionId?: string;
  transactionId?: string;
};

const paymentRequestSuccessCodes = new Set(["1000", "01"]);
const completedPaymentCodes = new Set(["01"]);
const completedDepositCodes = new Set(["2001"]);
const successfulResponseCodes = new Set([
  ...paymentRequestSuccessCodes,
  ...completedPaymentCodes,
  ...completedDepositCodes
]);

const responseCodeDescriptions: Record<string, string> = {
  "01": "Transaction successful.",
  "1000": "Transaction pending. Waiting for subscriber approval.",
  "2001": "Deposit request successful.",
  "0002": "Missing username information.",
  "0003": "Missing password information.",
  "0004": "Missing date information.",
  "0005": "Invalid IntouchPay password.",
  "0006": "User does not have an IntouchPay account.",
  "0007": "No such IntouchPay user.",
  "0008": "Failed to authenticate with IntouchPay.",
  "1002": "Mobile number is not registered on mobile money.",
  "1005": "Failed due to insufficient funds.",
  "1008": "General failure from IntouchPay.",
  "1100": "Number is not supported on this Mobile Money network.",
  "1101": "Service ID not recognized.",
  "1102": "Invalid mobile phone number.",
  "1103": "Payment above allowed maximum.",
  "1104": "Payment below allowed minimum.",
  "1105": "Network not supported.",
  "1106": "Operation not permitted.",
  "1107": "Payment account not configured.",
  "1108": "Insufficient IntouchPay account balance.",
  "1110": "Duplicate remit ID.",
  "1200": "Invalid number.",
  "1300": "Failed to complete transaction.",
  "2000": "General failure from IntouchPay.",
  "2003": "Transaction not allowed.",
  "2100": "Amount should be greater than zero.",
  "2102": "Subscriber could not be identified.",
  "2105": "Non-existent mobile account.",
  "2106": "Own mobile account provided.",
  "2107": "Invalid amount format.",
  "2108": "Insufficient funds on source account.",
  "2109": "Daily limit exceeded.",
  "2110": "Source account is not active.",
  "2111": "Mobile account is not active.",
  "2200": "Amount below minimum.",
  "2300": "Amount above maximum.",
  "2400": "Duplicate transaction ID.",
  "2500": "IntouchPay service failure.",
  "2510": "Service temporarily unavailable.",
  "2518": "Could not perform operation.",
  "2520": "Incorrect account password.",
  "2522": "Invalid amount.",
  "2525": "Resource is not active.",
  "2600": "Network failure or request timed out.",
  "2700": "Failed to complete transaction.",
  "2800": "Deposit channel failure.",
  "3000": "Missing transaction ID information.",
  "3100": "Transaction does not exist.",
  "3200": "Missing request transaction ID information.",
  "403": "IntouchPay rejected this server IP address."
};

const htmlResponseMessage =
  "IntouchPay returned an HTML page instead of JSON. Check the IntouchPay URL, credentials, or DirectAdmin server IP allowlist.";
const defaultMaxIntouchAmountFrw = 5_000_000;

function looksLikeHtmlResponse(value: string) {
  return /<!doctype html|<html[\s>]|<body[\s>]|<script[\s>]|<form[\s>]/i.test(
    value
  );
}

function stripSlashes(value: string) {
  return value.replace(/\/+$/, "");
}

function intouchBaseUrl() {
  return stripSlashes(env("INTOUCH_BASE_URL", "https://www.intouchpay.co.rw"));
}

function intouchConfig() {
  return {
    baseUrl: intouchBaseUrl(),
    username: env("INTOUCH_USERNAME"),
    accountNo: env("INTOUCH_ACCOUNT_NO"),
    partnerPassword: env("INTOUCH_PARTNER_PASSWORD"),
    timeoutMs: Math.max(80_000, envNumber("INTOUCH_TIMEOUT_MS", 20_000))
  };
}

function assertConfig() {
  const config = intouchConfig();
  const missing = [
    ["INTOUCH_USERNAME", config.username],
    ["INTOUCH_ACCOUNT_NO", config.accountNo],
    ["INTOUCH_PARTNER_PASSWORD", config.partnerPassword]
  ].filter(([, value]) => !value);

  if (missing.length) {
    throw new Error(
      `IntouchPay is not configured. Missing ${missing.map(([name]) => name).join(", ")}.`
    );
  }

  return config;
}

function timestampUtc(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, "0");

  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds())
  ].join("");
}

function passwordHash(
  username: string,
  accountNo: string,
  partnerPassword: string,
  timestamp: string
) {
  return crypto
    .createHash("sha256")
    .update(`${username}${accountNo}${partnerPassword}${timestamp}`)
    .digest("hex");
}

function signedFields() {
  const config = assertConfig();
  const timestamp = timestampUtc();

  return {
    username: config.username,
    timestamp,
    accountno: config.accountNo,
    password: passwordHash(
      config.username,
      config.accountNo,
      config.partnerPassword,
      timestamp
    )
  };
}

function asString(value: unknown) {
  return String(value ?? "").trim();
}

function safeProviderDetail(value: unknown) {
  const detail = asString(value);
  return looksLikeHtmlResponse(detail) ? htmlResponseMessage : detail;
}

function transportFailure(
  transport: "direct",
  error: unknown,
  timeoutMs: number
): IntouchResponse {
  const timedOut = error instanceof Error && error.name === "AbortError";
  const detail =
    error instanceof Error ? error.message : "Network request failed.";

  return {
    ok: false,
    code: timedOut ? `${transport}-timeout` : `${transport}-network`,
    message: timedOut
      ? `IntouchPay request timed out after ${timeoutMs} ms.`
      : `IntouchPay could not be reached. ${detail}`,
    data: { transport },
    raw: ""
  };
}

function truthy(value: unknown) {
  if (value === true) return true;
  const normalized = asString(value).toLowerCase();
  return [
    "true",
    "1",
    "yes",
    "ok",
    "success",
    "successful",
    "successfull"
  ].includes(normalized);
}

function field(payload: IntouchPayload, ...keys: string[]) {
  for (const key of keys) {
    const direct = payload[key];
    if (typeof direct !== "undefined" && direct !== null) return direct;
  }

  return undefined;
}

function nestedPayload(payload: IntouchPayload): IntouchPayload {
  const wrapped = payload.jsonpayload;
  return wrapped && typeof wrapped === "object" && !Array.isArray(wrapped)
    ? (wrapped as IntouchPayload)
    : payload;
}

function normalizeResponse(
  payload: IntouchPayload,
  raw: string
): IntouchResponse {
  const data = nestedPayload(payload);
  const code = asString(
    field(data, "responsecode", "code", "statuscode", "statusCode")
  );
  const detail = safeProviderDetail(
    field(
      data,
      "message",
      "detail",
      "error",
      "error_description",
      "statusdesc",
      "description",
      "desc",
      "status"
    )
  );
  const message =
    detail ||
    (code && responseCodeDescriptions[code]) ||
    (code ? `IntouchPay response ${code}` : "IntouchPay response received.");

  return {
    ok:
      truthy(field(data, "success")) ||
      Boolean(code && successfulResponseCodes.has(code)) ||
      field(data, "balance", "availablebalance", "availableBalance") !==
        undefined,
    code,
    message,
    data,
    raw
  };
}

async function readIntouchResponse(
  response: Response
): Promise<IntouchResponse> {
  const raw = await response.text();
  let payload: IntouchPayload = {};

  try {
    payload = raw ? (JSON.parse(raw) as IntouchPayload) : {};
  } catch {
    if (looksLikeHtmlResponse(raw)) {
      const code = response.ok ? "html" : String(response.status);
      return {
        ok: false,
        code,
        message: explainIntouchFailure(raw, code),
        data: {},
        raw
      };
    }

    payload = { message: raw };
  }

  const normalized = normalizeResponse(payload, raw);

  if (!response.ok && !normalized.code) {
    const code = String(response.status);
    return {
      ok: false,
      code,
      message: explainIntouchFailure(normalized.message, code),
      data: normalized.data,
      raw
    };
  }

  return {
    ...normalized,
    message: explainIntouchFailure(normalized.message, normalized.code)
  };
}

function explainIntouchFailure(message: string, code?: string) {
  // IntouchPay reuses some numeric codes across endpoints. Keep the
  // endpoint-specific provider message when one is present and use the
  // static table only as a fallback.
  const fallback = message || (code && responseCodeDescriptions[code]);
  const ipMatch = message.match(
    /IP\s+([0-9a-f:.]+)\s+is\s+Not\s+Allowed\s+to\s+Perform\s+this\s+Operation/i
  );

  if (ipMatch) {
    return `IntouchPay rejected server IP ${ipMatch[1]}. Ask IntouchPay to whitelist this IP for the MR Creativist account, or deploy from an already-approved server.`;
  }

  if (looksLikeHtmlResponse(message)) {
    return (code && responseCodeDescriptions[code]) || htmlResponseMessage;
  }

  return fallback || "IntouchPay response received.";
}

async function postForm(path: string, fields: Record<string, string>) {
  const config = assertConfig();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = await fetch(`${config.baseUrl}${path}`, {
      method: "POST",
      headers: {
        Accept: "application/json, text/plain;q=0.9, */*;q=0.8",
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "MR-Creativist-Intouch/1.0"
      },
      body: new URLSearchParams(fields),
      signal: controller.signal
    });

    return readIntouchResponse(response);
  } catch (error) {
    return transportFailure("direct", error, config.timeoutMs);
  } finally {
    clearTimeout(timeout);
  }
}

async function postJson(path: string, fields: Record<string, string>) {
  const config = assertConfig();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = await fetch(`${config.baseUrl}${path}`, {
      method: "POST",
      headers: {
        Accept: "application/json, text/plain;q=0.9, */*;q=0.8",
        "Content-Type": "application/json",
        "User-Agent": "MR-Creativist-Intouch/1.0"
      },
      body: JSON.stringify(fields),
      signal: controller.signal
    });

    return readIntouchResponse(response);
  } catch (error) {
    return transportFailure("direct", error, config.timeoutMs);
  } finally {
    clearTimeout(timeout);
  }
}

export function getIntouchCallbackUrl() {
  return (
    env("INTOUCH_CALLBACK_URL") ||
    absoluteUrl(env("INTOUCH_CALLBACK_PATH", "/api/intouchpay/callback"))
  );
}

export function createIntouchRequestId(prefix = "MRC") {
  const stamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `${prefix}-${stamp}-${random}`;
}

export function formatRwandaMobilePhone(value: string) {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (!digits) return "";

  if (/^2507[89]\d{7}$/.test(digits)) return digits;
  if (/^07[89]\d{7}$/.test(digits)) return `25${digits}`;
  if (/^7[89]\d{7}$/.test(digits)) return `250${digits}`;

  return "";
}

function intouchMaxAmountFrw() {
  const raw = env("INTOUCH_MAX_AMOUNT_FRW");
  const parsed = raw ? Number(raw) : defaultMaxIntouchAmountFrw;

  return Math.max(
    1,
    Math.round(Number.isFinite(parsed) ? parsed : defaultMaxIntouchAmountFrw)
  );
}

function formatIntouchAmount(value: number) {
  const amount = Math.round(Number(value));
  const maxAmount = intouchMaxAmountFrw();

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Enter an amount greater than zero.");
  }

  if (amount > maxAmount) {
    throw new Error(
      `Amount is too high. Enter the FRW amount, not the MTN phone number. Maximum is FRW ${maxAmount.toLocaleString("en-US")}.`
    );
  }

  return String(amount);
}

export function isPaymentRequestAccepted(response: IntouchResponse) {
  return paymentRequestSuccessCodes.has(response.code);
}

export function isPaymentCompleted(response: IntouchResponse) {
  return completedPaymentCodes.has(response.code);
}

export function isPaymentPending(response: IntouchResponse) {
  return response.code === "1000";
}

export function isDepositCompleted(response: IntouchResponse) {
  return completedDepositCodes.has(response.code);
}

export function callbackCode(payload: IntouchPayload) {
  const data = nestedPayload(payload);
  return asString(
    field(data, "responsecode", "code", "statuscode", "statusCode")
  );
}

export function callbackRequestTransactionId(payload: IntouchPayload) {
  const data = nestedPayload(payload);
  return asString(
    field(
      data,
      "requesttransactionid",
      "requestTransactionId",
      "request_transaction_id"
    )
  );
}

export function callbackProviderTransactionId(payload: IntouchPayload) {
  const data = nestedPayload(payload);
  return asString(
    field(data, "transactionid", "transactionId", "transaction_id")
  );
}

export function callbackReferenceNo(payload: IntouchPayload) {
  const data = nestedPayload(payload);
  return asString(
    field(data, "referenceno", "referenceNo", "referenceid", "referenceId")
  );
}

export function callbackStatusMessage(payload: IntouchPayload) {
  const data = nestedPayload(payload);
  return asString(
    field(data, "status", "statusdesc", "message", "description")
  );
}

function isTemporaryServiceFailure(response: IntouchResponse): boolean {
  return (
    !response.ok &&
    (response.code === "2510" || // Service temporarily unavailable
      /temporarily unavailable|temporary|service unavailable|connection.*being restored/i.test(
        response.message
      ))
  );
}

function isIntouchResponse(value: unknown): value is IntouchResponse {
  if (!value || typeof value !== "object") return false;
  const response = value as Partial<IntouchResponse>;

  return (
    typeof response.ok === "boolean" &&
    typeof response.code === "string" &&
    typeof response.message === "string" &&
    response.data !== null &&
    typeof response.data === "object" &&
    typeof response.raw === "string"
  );
}

async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxAttempts = 3,
  baseDelayMs = 1000
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const result = await fn();

      // Check if response indicates temporary failure
      if (isIntouchResponse(result) && isTemporaryServiceFailure(result)) {
        if (attempt < maxAttempts - 1) {
          const delayMs = baseDelayMs * Math.pow(2, attempt);
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          continue;
        }
      }

      return result;
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts - 1) {
        const delayMs = baseDelayMs * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  throw lastError || new Error("Max retry attempts reached");
}

export async function requestIntouchPayment(input: IntouchPaymentInput) {
  const mobilePhone = formatRwandaMobilePhone(input.mobilePhone);
  if (!mobilePhone)
    throw new Error(
      "Enter a valid MTN Rwanda Mobile Money number, for example 078xxxxxxx or 079xxxxxxx."
    );

  const requestTransactionId =
    input.requestTransactionId || createIntouchRequestId("MRC-RCV");
  const requestFields = {
    amount: formatIntouchAmount(input.amount),
    // The parameter table in the PDF says mobilephoneno, but both working
    // provider examples and the live gateway require mobilephone.
    mobilephone: mobilePhone,
    requesttransactionid: requestTransactionId,
    callbackurl: input.callbackUrl || getIntouchCallbackUrl()
  };

  return retryWithBackoff(
    async () => {
      const response = await postForm("/api/requestpayment/", {
        ...signedFields(),
        ...requestFields
      });
      return {
        ...response,
        requestTransactionId,
        mobilePhone
      };
    },
    3,
    1500
  );
}

export async function requestIntouchDeposit(input: IntouchDepositInput) {
  const mobilePhone = formatRwandaMobilePhone(input.mobilePhone);
  if (!mobilePhone)
    throw new Error(
      "Enter a valid MTN Rwanda Mobile Money number, for example 078xxxxxxx or 079xxxxxxx."
    );

  const requestTransactionId =
    input.requestTransactionId || createIntouchRequestId("MRC-SND");
  const requestFields = {
    amount: formatIntouchAmount(input.amount),
    withdrawcharge: "1",
    reason: input.reason || "MR Creativist payout",
    sid: "1",
    mobilephone: mobilePhone,
    requesttransactionid: requestTransactionId
  };

  return retryWithBackoff(
    async () => {
      const response = await postForm("/api/requestdeposit/", {
        ...signedFields(),
        ...requestFields
      });
      return {
        ...response,
        requestTransactionId,
        mobilePhone
      };
    },
    3,
    1500
  );
}

export async function getIntouchTransactionStatus(input: IntouchStatusInput) {
  if (!input.requestTransactionId || !input.transactionId) {
    throw new Error(
      "IntouchPay status sync requires both the request transaction ID and provider transaction ID."
    );
  }

  const requestFields = {
    requesttransactionid: input.requestTransactionId,
    transactionid: input.transactionId
  };

  return retryWithBackoff(
    () =>
      postJson("/api/gettransactionstatus/", {
        ...signedFields(),
        ...requestFields
      }),
    3,
    1500
  );
}

export async function getIntouchBalance() {
  return retryWithBackoff(
    async () => {
      const fields = signedFields();
      const response = await postForm("/api/getbalance/", fields);
      const balance = Number(
        field(
          response.data,
          "balance",
          "availablebalance",
          "availableBalance"
        ) ?? 0
      );

      return {
        ...response,
        balance: Number.isFinite(balance) ? balance : 0
      };
    },
    3,
    1500
  );
}
