import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import {
  A4_LANDSCAPE_HEIGHT,
  A4_LANDSCAPE_WIDTH,
  buildAcademicCertificatePdf
} from "@/lib/certificate-pdf";

describe("academic certificate PDF", () => {
  it("creates one A4 landscape page with document metadata", async () => {
    const bytes = await buildAcademicCertificatePdf({
      student: "IRIZA TASTE",
      course: "WEB TECHNOLOGY WITH CODEX",
      code: "MRC-WEBT-2026-9529",
      issuedAt: "October 9, 2026",
      instructor: "IRIZA TASTE",
      template: "Professional Certificate",
      hours: "2 academic hours",
      result: "Requirements satisfied",
      verifyUrl:
        "https://mrcreativist.ca/certificates/verify/MRC-WEBT-2026-9529",
      level: "Beginner",
      category: "Web Technology",
      lessons: "11 completed"
    });
    const pdf = await PDFDocument.load(bytes);
    const [page] = pdf.getPages();

    expect(pdf.getPageCount()).toBe(1);
    expect(page.getWidth()).toBeCloseTo(A4_LANDSCAPE_WIDTH, 1);
    expect(page.getHeight()).toBeCloseTo(A4_LANDSCAPE_HEIGHT, 1);
    expect(page.getWidth()).toBeGreaterThan(page.getHeight());
    expect(pdf.getTitle()).toContain("WEB TECHNOLOGY WITH CODEX");
    expect(pdf.getAuthor()).toBe("MR Creativist");
  });
});
