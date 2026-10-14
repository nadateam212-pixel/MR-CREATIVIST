import { afterEach, describe, expect, it, vi } from "vitest";
import {
  certificatePdfPath,
  certificateVerificationPath,
  normalizeCertificateCode
} from "@/lib/certificate-url";
import { absoluteUrl, getSiteUrl } from "@/lib/site-url";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("public certificate URLs", () => {
  it("uses a short code-only PDF path without learner data", () => {
    expect(certificatePdfPath("mrc-futu-2026-9652")).toBe(
      "/api/certificates/pdf?code=MRC-FUTU-2026-9652&layout=academic-v3"
    );
    expect(certificatePdfPath("MRC-FUTU-2026-9652", true)).toBe(
      "/api/certificates/pdf?code=MRC-FUTU-2026-9652&layout=academic-v3&download=1"
    );
  });

  it("normalizes untrusted certificate codes", () => {
    expect(normalizeCertificateCode(" mrc/futu?<script>-9652 ")).toBe(
      "MRCFUTUSCRIPT-9652"
    );
  });

  it("builds a public verification page path", () => {
    expect(certificateVerificationPath("mrc-webt-2026-9529")).toBe(
      "/certificates/verify/MRC-WEBT-2026-9529"
    );
  });

  it("never exposes the DirectAdmin bind address in production links", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://0.0.0.0:80");
    vi.stubEnv("AUTH_URL", "https://mrcreativist.ca");

    expect(getSiteUrl()).toBe("https://mrcreativist.ca");
    expect(absoluteUrl(certificatePdfPath("MRC-FUTU-2026-9652"))).toBe(
      "https://mrcreativist.ca/api/certificates/pdf?code=MRC-FUTU-2026-9652&layout=academic-v3"
    );
  });
});
