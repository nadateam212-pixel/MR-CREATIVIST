import { describe, expect, it } from "vitest";
import {
  COURSE_INSTRUCTOR_SHARE_RATE,
  COURSE_PLATFORM_SHARE_RATE,
  COURSE_REFERRAL_COMMISSION_RATE,
  PRODUCT_SELLER_SHARE_RATE,
  REFERRAL_MINIMUM_WITHDRAWAL_FRW,
  courseReferralCommissionFrw,
  courseRevenueAllocationFrw,
  courseSettlementFrw,
  productSellerEarningFrw
} from "@/lib/commerce-allocation";

describe("commerce allocation rules", () => {
  it("allocates a course payment 70% to the instructor and 30% to the platform", () => {
    expect(COURSE_INSTRUCTOR_SHARE_RATE).toBe(0.7);
    expect(COURSE_PLATFORM_SHARE_RATE).toBe(0.3);
    expect(courseRevenueAllocationFrw(10_000)).toEqual({
      gross: 10_000,
      instructor: 7_000,
      platform: 3_000
    });
  });

  it("pays the course referrer 10% and a product seller 100%", () => {
    expect(COURSE_REFERRAL_COMMISSION_RATE).toBe(0.1);
    expect(PRODUCT_SELLER_SHARE_RATE).toBe(1);
    expect(courseReferralCommissionFrw(10_000)).toBe(1_000);
    expect(productSellerEarningFrw(10_000)).toBe(10_000);
    expect(courseSettlementFrw(10_000, true)).toEqual({
      gross: 10_000,
      instructor: 7_000,
      platform: 3_000,
      referral: 1_000,
      platformNet: 2_000
    });
  });

  it("keeps the referral minimum withdrawal at FRW 2,000", () => {
    expect(REFERRAL_MINIMUM_WITHDRAWAL_FRW).toBe(2_000);
  });

  it("rounds allocations to whole non-negative FRW", () => {
    expect(courseRevenueAllocationFrw(101)).toEqual({
      gross: 101,
      instructor: 71,
      platform: 30
    });
    expect(courseReferralCommissionFrw(-20)).toBe(0);
    expect(productSellerEarningFrw(Number.NaN)).toBe(0);
  });
});
