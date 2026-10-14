import { describe, expect, it } from "vitest";
import {
  describeCourseAccess,
  isValidGrantEmail,
  learnerNameFromEmail,
  normalizeGrantEmail
} from "@/lib/admin-course-access";

describe("admin course access helpers", () => {
  it("normalizes and validates grant emails", () => {
    expect(normalizeGrantEmail(" Student@Example.COM ")).toBe(
      "student@example.com"
    );
    expect(isValidGrantEmail("student@example.com")).toBe(true);
    expect(isValidGrantEmail("not-an-email")).toBe(false);
  });

  it("creates a readable learner name for an invited email", () => {
    expect(learnerNameFromEmail("joseph.mbabazi+course@example.com")).toBe(
      "Joseph Mbabazi Course"
    );
  });

  it("keeps verified payment higher priority than an admin label", () => {
    expect(
      describeCourseAccess({ accessSource: "payment", paidAmount: 15_000 })
    ).toEqual({
      accessSource: "payment",
      paymentStatus: "paid",
      paymentLabel: "Payment verified"
    });
  });

  it("distinguishes manual, free, and unpaid access", () => {
    expect(describeCourseAccess({ accessSource: "admin_grant" })).toEqual({
      accessSource: "admin_grant",
      paymentStatus: "not_paid",
      paymentLabel: "Admin grant"
    });
    expect(
      describeCourseAccess({ accessSource: "free_enrollment" }).paymentLabel
    ).toBe("Free access");
    expect(describeCourseAccess(null).paymentLabel).toBe("Not paid");
  });
});
