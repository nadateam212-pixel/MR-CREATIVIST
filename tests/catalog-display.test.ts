import { describe, expect, it } from "vitest";
import {
  businessDisplayRating,
  productDeliveryEstimate,
  productFulfillmentLabel
} from "@/lib/catalog-display";

describe("catalog display helpers", () => {
  it("keeps a valid seller delivery estimate", () => {
    expect(
      productDeliveryEstimate({
        name: "Chicken pizza",
        category: "Food Delivery",
        deliveryEstimate: "30min",
        stock: 4
      })
    ).toBe("30min");
  });

  it("derives bounded delivery windows by product type and location", () => {
    expect(
      productDeliveryEstimate({
        name: "Laptop computer",
        category: "Electronics",
        location: "Kigali, Rwanda",
        stock: 2
      })
    ).toBe("1–24 hrs");
    expect(
      productDeliveryEstimate({
        name: "Handmade chair",
        category: "Furniture",
        location: "Huye, Rwanda",
        stock: 8
      })
    ).toBe("24–48 hrs");
  });

  it("uses instant fulfillment for digital products", () => {
    const product = { name: "Logo template", type: "Digital", stock: 5 };
    expect(productDeliveryEstimate(product)).toBe("Instant");
    expect(productFulfillmentLabel(product)).toBe("Secure download");
  });

  it("does not promise delivery for unavailable stock", () => {
    expect(
      productDeliveryEstimate({
        name: "Phone",
        category: "Electronics",
        stock: 0
      })
    ).toBe("Unavailable");
  });

  it("keeps deterministic business scores between two and five", () => {
    const business = {
      name: "IRIZA TASTE",
      slug: "iriza-taste",
      category: "Food Delivery",
      description: "Fresh food and local delivery",
      logo: "/logo.png",
      city: "Kigali",
      country: "Rwanda",
      phone: "+250700000000",
      isVerified: true,
      productsOrServices: [{ name: "Pizza" }]
    };
    const score = businessDisplayRating(business);
    expect(score).toBeGreaterThanOrEqual(2);
    expect(score).toBeLessThanOrEqual(5);
    expect(businessDisplayRating(business)).toBe(score);
    expect(businessDisplayRating({ rating: 1 })).toBe(2);
    expect(businessDisplayRating({ rating: 9 })).toBe(5);
  });
});
