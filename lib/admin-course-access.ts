const PAYMENT_ACCESS_SOURCES = new Set(["payment", "paid", "purchase"]);

export type CourseAccessDescriptor = {
  accessSource: "payment" | "admin_grant" | "free_enrollment" | "none";
  paymentStatus: "paid" | "not_paid";
  paymentLabel: "Payment verified" | "Admin grant" | "Free access" | "Not paid";
};

function normalized(value: unknown) {
  return String(value ?? "").trim().toLowerCase();
}

export function normalizeGrantEmail(value: unknown) {
  return normalized(value);
}

export function isValidGrantEmail(value: unknown) {
  const email = normalizeGrantEmail(value);

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function learnerNameFromEmail(value: unknown) {
  const localPart = normalizeGrantEmail(value).split("@")[0] ?? "";
  const name = localPart
    .replace(/[._+-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return name
    ? name.replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "Invited learner";
}

export function describeCourseAccess(
  enrollment?: Record<string, unknown> | null
): CourseAccessDescriptor {
  if (!enrollment) {
    return {
      accessSource: "none",
      paymentStatus: "not_paid",
      paymentLabel: "Not paid"
    };
  }

  const source = normalized(enrollment.accessSource);
  const paymentState = normalized(
    enrollment.paymentStatus ?? enrollment.statusPayment
  );
  const paidAmount = Number(enrollment.paidAmount ?? enrollment.amount ?? 0);
  const paymentVerified =
    PAYMENT_ACCESS_SOURCES.has(source) ||
    ["paid", "completed", "verified"].includes(paymentState) ||
    paidAmount > 0 ||
    Boolean(
      enrollment.paymentTransactionId ??
        enrollment.providerTransactionId ??
        enrollment.transactionId
    );

  if (paymentVerified) {
    return {
      accessSource: "payment",
      paymentStatus: "paid",
      paymentLabel: "Payment verified"
    };
  }

  if (source === "admin_grant") {
    return {
      accessSource: "admin_grant",
      paymentStatus: "not_paid",
      paymentLabel: "Admin grant"
    };
  }

  if (source === "free_enrollment") {
    return {
      accessSource: "free_enrollment",
      paymentStatus: "not_paid",
      paymentLabel: "Free access"
    };
  }

  return {
    accessSource: "none",
    paymentStatus: "not_paid",
    paymentLabel: "Not paid"
  };
}
