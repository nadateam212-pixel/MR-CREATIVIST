import { describe, expect, it } from "vitest";
import {
  billingAddressIsComplete,
  formatBillingAddress,
  normalizeBillingAddress
} from "@/lib/billing-address";

describe("billing address", () => {
  it("normalizes and formats a structured client address", () => {
    const address = normalizeBillingAddress({
      addressLine1: "KG 640 St",
      city: "Kigali",
      country: "Rwanda",
      postalCode: "0000"
    });

    expect(billingAddressIsComplete(address)).toBe(true);
    expect(formatBillingAddress(address)).toBe(
      "KG 640 St, Kigali, 0000, Rwanda"
    );
  });

  it("accepts an explicitly captured live location", () => {
    const address = normalizeBillingAddress({
      addressLine1: "Live location",
      city: "Current location",
      country: "Rwanda",
      latitude: -1.9441,
      longitude: 30.0619
    });

    expect(billingAddressIsComplete(address)).toBe(true);
    expect(formatBillingAddress(address)).toContain("-1.944100, 30.061900");
  });

  it("rejects an empty address", () => {
    expect(
      billingAddressIsComplete(
        normalizeBillingAddress({
          addressLine1: "",
          city: "",
          country: ""
        })
      )
    ).toBe(false);
  });
});
