import { describe, expect, it } from "vitest";
import { publicPaymentErrorMessage } from "@/lib/payment-errors";

describe("publicPaymentErrorMessage", () => {
  it("explains IntouchPay allowlist failures without exposing raw proxy noise", () => {
    const message = publicPaymentErrorMessage(
      "IntouchPay rejected server IP 69.10.42.26. Ask IntouchPay to whitelist this IP for the MR Creativist account."
    );

    expect(message).toContain("IntouchPay server allowlist");
    expect(message).toContain("69.10.42.26");
  });

  it("does not misreport a missing provider ID as a pending phone prompt", () => {
    expect(
      publicPaymentErrorMessage("Missing transaction ID information.")
    ).toBe(
      "This IntouchPay record has no provider transaction ID and cannot be synced. Start a new MTN request; do not wait for a phone prompt from this record."
    );
  });
});
