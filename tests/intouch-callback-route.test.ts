import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const applyIntouchCallback = vi.fn();

vi.mock("@/lib/platform-ledger", () => ({ applyIntouchCallback }));

const originalEnv = { ...process.env };

beforeEach(() => {
  delete process.env.INTOUCH_CALLBACK_USERNAME;
  delete process.env.INTOUCH_CALLBACK_PASSWORD;
  applyIntouchCallback.mockReset();
});

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("IntouchPay callback route", () => {
  it("enforces configured HTTP Basic Auth credentials", async () => {
    process.env.INTOUCH_CALLBACK_USERNAME = "provider";
    process.env.INTOUCH_CALLBACK_PASSWORD = "callback-secret";
    const { POST } = await import("@/app/api/intouchpay/callback/route");

    const response = await POST(
      new Request("https://mrcreativist.ca/api/intouchpay/callback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requesttransactionid: "MRC-TEST" })
      })
    );

    expect(response.status).toBe(401);
    expect(applyIntouchCallback).not.toHaveBeenCalled();
  });

  it("acknowledges a valid authenticated callback in the documented format", async () => {
    process.env.INTOUCH_CALLBACK_USERNAME = "provider";
    process.env.INTOUCH_CALLBACK_PASSWORD = "callback-secret";
    applyIntouchCallback.mockResolvedValue({
      requestTransactionId: "MRC-TEST",
      referenceId: "MRC-TEST"
    });
    const { POST } = await import("@/app/api/intouchpay/callback/route");
    const authorization = Buffer.from(
      "provider:callback-secret",
      "utf8"
    ).toString("base64");

    const response = await POST(
      new Request("https://mrcreativist.ca/api/intouchpay/callback", {
        method: "POST",
        headers: {
          Authorization: `Basic ${authorization}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          jsonpayload: {
            requesttransactionid: "MRC-TEST",
            responsecode: "01"
          }
        })
      })
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      message: "success",
      success: true,
      request_id: "MRC-TEST"
    });
  });

  it("returns an error so IntouchPay can retry a transient processing failure", async () => {
    applyIntouchCallback.mockRejectedValue(new Error("Database unavailable"));
    const { POST } = await import("@/app/api/intouchpay/callback/route");

    const response = await POST(
      new Request("https://mrcreativist.ca/api/intouchpay/callback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonpayload: {
            requesttransactionid: "MRC-TEST",
            responsecode: "01"
          }
        })
      })
    );

    expect(response.status).toBe(500);
  });
});
