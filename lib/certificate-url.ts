export function normalizeCertificateCode(value: unknown) {
  return String(value ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 64);
}

export function certificatePdfPath(code: unknown, download = false) {
  const normalizedCode = normalizeCertificateCode(code);
  const params = new URLSearchParams({
    code: normalizedCode,
    layout: "academic-v3"
  });

  if (download) params.set("download", "1");

  return `/api/certificates/pdf?${params.toString()}`;
}

export function certificateVerificationPath(code: unknown) {
  const normalizedCode = normalizeCertificateCode(code);
  return `/certificates/verify/${encodeURIComponent(normalizedCode)}`;
}
