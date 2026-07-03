import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatRwandaMobilePhone,
  getIntouchBalance,
  getIntouchTransactionStatus,
  requestIntouchDeposit,
  requestIntouchPayment
} from "@/lib/intouchpay";

const originalEnv = { ...process.env };

function configureIntouchEnv(overrides: Record<string, string> = {}) {
  process.env.INTOUCH_USERNAME = "test-user";
  process.env.INTOUCH_ACCOUNT_NO = "250260008842";
  process.env.INTOUCH_PARTNER_PASSWORD = "test-password";
  process.env.INTOUCH_BASE_URL = "https://www.intouchpay.co.rw";
  process.env.INTOUCH_TIMEOUT_MS = "20000";
  process.env.INTOUCH_ALLOW_DIRECT_FALLBACK = "false";

  for (const [key, value] of Object.entries(overrides)) {
    process.env[key] = value;
  }
}

function jsonResponse(payload: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(payload), {
      status,
      headers: { "Content-Type": "application/json" }
    })
  );
}

afterEach(() => {
  process.env = { ...originalEnv };
  vi.restoreAllMocks();
});

describe("IntouchPay request payloads", () => {
  it("normalizes only valid MTN Rwanda Mobile Money numbers", () => {
    expect(formatRwandaMobilePhone("0788819111")).toBe("250788819111");
    expect(formatRwandaMobilePhone("788819111")).toBe("250788819111");
    expect(formatRwandaMobilePhone("250788819111")).toBe("250788819111");
    expect(formatRwandaMobilePhone("1000")).toBe("");
    expect(formatRwandaMobilePhone("250788819111000")).toBe("");
  });

  it("sends the old-project Intouch mobilephoneno field to the cPanel proxy for customer payment requests", async () => {
    configureIntouchEnv({
      INTOUCH_USE_PROXY: "true",
      INTOUCH_PROXY_URL: "https://proxy.example.test/intouch-pay/index.php",
      INTOUCH_PROXY_SECRET: "secret"
    });

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() =>
        jsonResponse({ success: true, responsecode: "1000" })
      );

    await requestIntouchPayment({
      amount: 500,
      mobilePhone: "0788819111",
      requestTransactionId: "MRC-RCV-TEST",
      callbackUrl: "https://mrcreativist.ca/api/intouchpay/callback"
    });

    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body).toMatchObject({
      action: "requestpayment",
      amount: "500",
      mobilephoneno: "250788819111",
      requesttransactionid: "MRC-RCV-TEST",
      callbackurl: "https://mrcreativist.ca/api/intouchpay/callback"
    });
    expect(body.mobilephone).toBeUndefined();
  });

  it("tries the sibling cPanel proxy file when the configured endpoint is blocked", async () => {
    configureIntouchEnv({
      INTOUCH_USE_PROXY: "true",
      INTOUCH_PROXY_URL:
        "https://myhosting.zubahost.com/~mrcreati/intouch-pay/index.php",
      INTOUCH_PROXY_SECRET: "secret"
    });

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementationOnce(() =>
        Promise.resolve(
          new Response("<html><body>Bot verification</body></html>", {
            status: 200,
            headers: { "Content-Type": "text/html" }
          })
        )
      )
      .mockImplementationOnce(() =>
        jsonResponse({ success: true, responsecode: "1000" })
      );

    await requestIntouchPayment({
      amount: 500,
      mobilePhone: "0788819111",
      requestTransactionId: "MRC-RCV-TEST",
      callbackUrl: "https://mrcreativist.ca/api/intouchpay/callback"
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "https://myhosting.zubahost.com/~mrcreati/intouch-pay/index.php"
    );
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe(
      "https://myhosting.zubahost.com/~mrcreati/intouch-proxy.php"
    );
  });

  it("does not attach the configured host header to cPanel userdir proxy calls", async () => {
    configureIntouchEnv({
      INTOUCH_USE_PROXY: "true",
      INTOUCH_PROXY_URL:
        "https://myhosting.zubahost.com/~mrcreati/intouch-pay/index.php",
      INTOUCH_PROXY_HOST: "mrcreativist.ca",
      INTOUCH_PROXY_SECRET: "secret"
    });

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() =>
        jsonResponse({ success: true, responsecode: "1000" })
      );

    await requestIntouchPayment({
      amount: 500,
      mobilePhone: "0788819111",
      requestTransactionId: "MRC-RCV-TEST",
      callbackUrl: "https://mrcreativist.ca/api/intouchpay/callback"
    });

    expect(
      (fetchMock.mock.calls[0]?.[1]?.headers as Record<string, string>).Host
    ).toBeUndefined();
  });

  it("falls back directly after a retryable proxy failure and keeps proxy diagnostics", async () => {
    configureIntouchEnv({
      INTOUCH_USE_PROXY: "true",
      INTOUCH_ALLOW_DIRECT_FALLBACK: "true",
      INTOUCH_PROXY_URL: "https://myhosting.zubahost.com/~mrcreati/intouch-pay/index.php",
      INTOUCH_PROXY_SECRET: "secret"
    });

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementationOnce(() =>
        jsonResponse(
          {
            success: false,
            responsecode: "proxy-timeout",
            message: "IntouchPay proxy timed out after 10000 ms."
          },
          502
        )
      )
      .mockImplementationOnce(() =>
        jsonResponse(
          {
            success: false,
            responsecode: "proxy-timeout",
            message: "IntouchPay sibling proxy timed out after 10000 ms."
          },
          502
        )
      )
      .mockImplementationOnce(() =>
        jsonResponse({
          success: false,
          responsecode: "403",
          message: "IP 34.230.19.191 is Not Allowed"
        })
      );

    const response = await getIntouchBalance();

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain(
      "/api/getbalance/"
    );
    expect(response.ok).toBe(false);
    expect(response.message).toContain("Proxy attempts before direct fallback");
    expect(response.data.proxy_attempts).toHaveLength(2);
  });

  it("sends only the old-project Intouch mobilephoneno field directly when no proxy is configured", async () => {
    configureIntouchEnv({ INTOUCH_USE_PROXY: "false" });

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() =>
        jsonResponse({ success: true, responsecode: "2001" })
      );

    await requestIntouchDeposit({
      amount: 1000,
      mobilePhone: "0788819111",
      requestTransactionId: "MRC-SND-TEST",
      reason: "MR Creativist payout"
    });

    const body = fetchMock.mock.calls[0]?.[1]?.body;
    expect(body).toBeInstanceOf(URLSearchParams);
    const params = body as URLSearchParams;
    expect(params.get("mobilephone")).toBeNull();
    expect(params.get("mobilephoneno")).toBe("250788819111");
    expect(params.get("requesttransactionid")).toBe("MRC-SND-TEST");
  });

  it("accepts immediate successful requestpayment responses as started payments", async () => {
    configureIntouchEnv({
      INTOUCH_USE_PROXY: "true",
      INTOUCH_PROXY_URL: "https://proxy.example.test/intouch-pay/index.php",
      INTOUCH_PROXY_SECRET: "secret"
    });

    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      jsonResponse({ success: true, responsecode: "01", status: "Successful" })
    );

    const response = await requestIntouchPayment({
      amount: 500,
      mobilePhone: "0788819111",
      requestTransactionId: "MRC-RCV-TEST"
    });

    expect(response.ok).toBe(true);
    expect(response.code).toBe("01");
  });

  it("requires both request and provider transaction IDs before status sync", async () => {
    configureIntouchEnv({ INTOUCH_USE_PROXY: "false" });
    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(
      getIntouchTransactionStatus({ requestTransactionId: "MRC-ORD-TEST" })
    ).rejects.toThrow(/both the request transaction ID and provider transaction ID/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends both transaction IDs for direct status sync", async () => {
    configureIntouchEnv({ INTOUCH_USE_PROXY: "false" });

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() =>
        jsonResponse({ success: true, responsecode: "1000", status: "Pending" })
      );

    await getIntouchTransactionStatus({
      requestTransactionId: "MRC-ORD-TEST",
      transactionId: "1425"
    });

    const body = fetchMock.mock.calls[0]?.[1]?.body;
    expect(typeof body).toBe("string");
    const payload = JSON.parse(String(body));
    expect(payload.requesttransactionid).toBe("MRC-ORD-TEST");
    expect(payload.transactionid).toBe("1425");
  });

  it("rejects a swapped phone-like value as the payment amount", async () => {
    configureIntouchEnv({
      INTOUCH_USE_PROXY: "true",
      INTOUCH_PROXY_URL: "https://proxy.example.test/intouch-pay/index.php",
      INTOUCH_PROXY_SECRET: "secret",
      INTOUCH_MAX_AMOUNT_FRW: "5000000"
    });

    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(
      requestIntouchPayment({
        amount: 250788819111,
        mobilePhone: "0788819111",
        requestTransactionId: "MRC-RCV-TEST"
      })
    ).rejects.toThrow(/amount is too high/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects an amount typed into the MTN number field", async () => {
    configureIntouchEnv({
      INTOUCH_USE_PROXY: "true",
      INTOUCH_PROXY_URL: "https://proxy.example.test/intouch-pay/index.php",
      INTOUCH_PROXY_SECRET: "secret"
    });

    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(
      requestIntouchPayment({
        amount: 1000,
        mobilePhone: "1000",
        requestTransactionId: "MRC-RCV-TEST"
      })
    ).rejects.toThrow(/valid MTN Rwanda/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
