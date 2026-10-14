const paymentInfrastructurePatterns = [
  /connection timed out/i,
  /server IP .*whitelist|IP .*Not Allowed/i,
  /Ask IntouchPay to whitelist/i
];

const pendingProviderReferencePatterns = [
  /Missing transaction ID information/i,
  /Status sync is waiting for IntouchPay/i,
  /requires both the request transaction ID and provider transaction ID/i
];

export function publicPaymentErrorMessage(
  error: unknown,
  fallback = "Payment could not be processed."
) {
  const message =
    error instanceof Error ? error.message : String(error ?? "").trim();

  if (!message) return fallback;

  if (
    pendingProviderReferencePatterns.some((pattern) => pattern.test(message))
  ) {
    return "This IntouchPay record has no provider transaction ID and cannot be synced. Start a new MTN request; do not wait for a phone prompt from this record.";
  }

  if (paymentInfrastructurePatterns.some((pattern) => pattern.test(message))) {
    return "MTN MoMo is blocked by the IntouchPay server allowlist. Ask IntouchPay to whitelist the MR Creativist DirectAdmin server IP 69.10.42.26, then try again. Use PayPal or Wallet meanwhile.";
  }

  return message.length > 260 ? fallback : message;
}
