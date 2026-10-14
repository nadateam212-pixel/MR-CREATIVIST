export const COURSE_INSTRUCTOR_SHARE_RATE = 0.7;
export const COURSE_PLATFORM_SHARE_RATE = 0.3;
export const COURSE_REFERRAL_COMMISSION_RATE = 0.1;
export const PRODUCT_SELLER_SHARE_RATE = 1;
export const REFERRAL_MINIMUM_WITHDRAWAL_FRW = 2_000;

function wholeFrw(value: number) {
  return Math.max(0, Math.round(Number.isFinite(value) ? value : 0));
}

export function courseRevenueAllocationFrw(grossAmount: number) {
  const gross = wholeFrw(grossAmount);
  const instructor = wholeFrw(gross * COURSE_INSTRUCTOR_SHARE_RATE);

  return {
    gross,
    instructor,
    platform: Math.max(0, gross - instructor)
  };
}

export function courseReferralCommissionFrw(grossAmount: number) {
  return wholeFrw(wholeFrw(grossAmount) * COURSE_REFERRAL_COMMISSION_RATE);
}

export function courseSettlementFrw(
  grossAmount: number,
  referralEligible: boolean
) {
  const allocation = courseRevenueAllocationFrw(grossAmount);
  const referral = referralEligible
    ? courseReferralCommissionFrw(allocation.gross)
    : 0;

  return {
    ...allocation,
    referral,
    platformNet: Math.max(0, allocation.platform - referral)
  };
}

export function productSellerEarningFrw(grossAmount: number) {
  return wholeFrw(wholeFrw(grossAmount) * PRODUCT_SELLER_SHARE_RATE);
}
