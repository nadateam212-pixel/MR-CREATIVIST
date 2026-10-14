import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatRwandaMobilePhone,
  getIntouchBalance,
  getIntouchTransactionStatus,
  isPaymentPending,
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

describe("direct IntouchPay requests from DirectAdmin", () => {
  it("normalizes only valid MTN Rwanda Mobile Money numbers", () => {
    expect(formatRwandaMobilePhone("0788819111")).toBe("250788819111");
    expect(formatRwandaMobilePhone("788819111")).toBe("250788819111");
    expect(formatRwandaMobilePhone("250788819111")).toBe("250788819111");
    expect(formatRwandaMobilePhone("1000")).toBe("");
    expect(formatRwandaMobilePhone("250788819111000")).toBe("");
  });

  it("posts requestpayment with the live gateway mobilephone field", async () => {
    configureIntouchEnv();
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

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "https://www.intouchpay.co.rw/api/requestpayment/"
    );
    const body = fetchMock.mock.calls[0]?.[1]?.body;
    expect(body).toBeInstanceOf(URLSearchParams);
    const params = body as URLSearchParams;
    expect(params.get("mobilephone")).toBe("250788819111");
    expect(params.get("mobilephoneno")).toBeNull();
    expect(params.get("requesttransactionid")).toBe("MRC-RCV-TEST");
    expect(params.get("callbackurl")).toBe(
      "https://mrcreativist.ca/api/intouchpay/callback"
    );
  });

  it("posts requestdeposit with the live gateway fields", async () => {
    configureIntouchEnv();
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

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "https://www.intouchpay.co.rw/api/requestdeposit/"
    );
    const params = fetchMock.mock.calls[0]?.[1]?.body as URLSearchParams;
    expect(params.get("mobilephone")).toBe("250788819111");
    expect(params.get("mobilephoneno")).toBeNull();
    expect(params.get("withdrawcharge")).toBe("1");
    expect(params.get("sid")).toBe("1");
    expect(params.get("reason")).toBe("MR Creativist payout");
  });

  it("recognizes response code 1000 as pending rather than failed", () => {
    expect(
      isPaymentPending({
        ok: true,
        code: "1000",
        message: "Transaction Pending",
        data: {},
        raw: ""
      })
    ).toBe(true);
  });

  it("preserves endpoint-specific provider messages when codes are reused", async () => {
    configureIntouchEnv();
    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      jsonResponse({
        success: false,
        responsecode: 3000,
        message: "Missing Mobile Phone Information"
      })
    );

    const response = await requestIntouchPayment({
      amount: 500,
      mobilePhone: "0788819111",
      requestTransactionId: "MRC-RCV-TEST"
    });

    expect(response.message).toBe("Missing Mobile Phone Information");
  });

  it("requires both request and provider transaction IDs before status sync", async () => {
    configureIntouchEnv();
    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(
      getIntouchTransactionStatus({ requestTransactionId: "MRC-ORD-TEST" })
    ).rejects.toThrow(
      /both the request transaction ID and provider transaction ID/i
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends both transaction IDs in a direct JSON status request", async () => {
    configureIntouchEnv();
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      jsonResponse({
        success: true,
        responsecode: "1000",
        status: "Pending"
      })
    );

    await getIntouchTransactionStatus({
      requestTransactionId: "MRC-ORD-TEST",
      transactionId: "1425"
    });

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "https://www.intouchpay.co.rw/api/gettransactionstatus/"
    );
    const payload = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(payload.requesttransactionid).toBe("MRC-ORD-TEST");
    expect(payload.transactionid).toBe("1425");
  });

  it("queries balance directly from IntouchPay", async () => {
    configureIntouchEnv();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() =>
        jsonResponse({ success: true, balance: "12500" })
      );

    const response = await getIntouchBalance();

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "https://www.intouchpay.co.rw/api/getbalance/"
    );
    expect(response.balance).toBe(12500);
  });

  it("rejects swapped amount and phone values before sending", async () => {
    configureIntouchEnv({ INTOUCH_MAX_AMOUNT_FRW: "5000000" });
    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(
      requestIntouchPayment({
        amount: 250788819111,
        mobilePhone: "0788819111",
        requestTransactionId: "MRC-RCV-TEST"
      })
    ).rejects.toThrow(/amount is too high/i);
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
