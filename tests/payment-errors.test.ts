import { describe, expect, it } from "vitest";
import { publicPaymentErrorMessage } from "@/lib/payment-errors";

describe("publicPaymentErrorMessage", () => {
  it("explains IntouchPay allowlist failures without exposing raw proxy noise", () => {
    const message = publicPaymentErrorMessage(
      "IntouchPay proxy endpoints failed. https://mrcreativist.ca/intouch-pay/index.php: proxy-curl Proxy could not reach IntouchPay from the cPanel server. Connection timed out after 60001 milliseconds"
    );

    expect(message).toContain("IntouchPay server allowlist");
    expect(message).toContain("194.163.174.55");
    expect(message).not.toContain("proxy-curl");
  });

  it("keeps pending provider-reference guidance separate from infrastructure failures", () => {
    expect(publicPaymentErrorMessage("Missing transaction ID information.")).toBe(
      "Payment request is pending with MTN MoMo. Confirm the prompt on your phone, then sync again when the provider reference arrives."
    );
  });
});
