import { describe, expect, it } from "vitest";
import {
  paymentMethodLabel,
  renderPaymentBillPdf,
  resolveBillingCustomerName
} from "@/lib/billing";

describe("payment bill PDF", () => {
  it("uses the real account name before an old transaction fallback", () => {
    expect(
      resolveBillingCustomerName({
        profileName: "MBABAZI JOSEPH",
        relatedName: "lilvess88"
      })
    ).toBe("MBABAZI JOSEPH");
  });

  it("shows public payment-provider names instead of internal database keys", () => {
    expect(paymentMethodLabel("mtn_momo")).toBe("MTN Mobile Money");
    expect(paymentMethodLabel("wallet")).toBe("MR Creativist Wallet");
    expect(paymentMethodLabel("paypal")).toBe("PayPal");
  });

  it("renders a valid PDF attachment for automatic receipt emails", async () => {
    const pdf = await renderPaymentBillPdf({
      billNo: "MRC-TEST0001",
      title: "Test payment bill",
      buyerName: "MR Creativist Customer",
      buyerEmail: "customer@example.com",
      buyerContact: "+250 788 000 000",
      buyerAddress: "Kigali, Rwanda",
      productName: "Creator product",
      courseName: "",
      amount: 5000,
      currency: "FRW",
      status: "completed",
      paymentMethod: "MTN Mobile Money",
      reference: "TEST-REFERENCE",
      paidAt: new Date("2026-07-21T09:00:00Z"),
      items: [{ name: "Creator product", quantity: 1, amount: 5000 }]
    });

    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(1000);
  });
});
