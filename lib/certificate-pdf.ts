import fs from "node:fs";
import path from "node:path";
import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage
} from "pdf-lib";
import QRCode from "qrcode";

// ISO 216 A4 landscape dimensions in PostScript points.
export const A4_LANDSCAPE_WIDTH = 841.89;
export const A4_LANDSCAPE_HEIGHT = 595.28;

export type AcademicCertificateInput = {
  student: string;
  course: string;
  code: string;
  issuedAt: string;
  instructor: string;
  template: string;
  hours: string;
  result: string;
  verifyUrl: string;
  level: string;
  category: string;
  lessons: string;
  organization?: string;
};

function color(hex: string) {
  const normalized = hex.replace("#", "");
  const value = Number.parseInt(normalized, 16);
  return rgb(
    ((value >> 16) & 255) / 255,
    ((value >> 8) & 255) / 255,
    (value & 255) / 255
  );
}

function yFromTop(top: number, height = 0) {
  return A4_LANDSCAPE_HEIGHT - top - height;
}

function drawRect(
  page: PDFPage,
  top: number,
  left: number,
  width: number,
  height: number,
  options: { fill?: string; border?: string; borderWidth?: number } = {}
) {
  page.drawRectangle({
    x: left,
    y: yFromTop(top, height),
    width,
    height,
    color: options.fill ? color(options.fill) : undefined,
    borderColor: options.border ? color(options.border) : undefined,
    borderWidth: options.borderWidth ?? (options.border ? 1 : undefined)
  });
}

function drawText(
  page: PDFPage,
  text: string,
  x: number,
  top: number,
  size: number,
  font: PDFFont,
  hex = "#172554"
) {
  page.drawText(text, {
    x,
    y: yFromTop(top, size),
    size,
    font,
    color: color(hex)
  });
}

function fitFontSize(
  text: string,
  font: PDFFont,
  preferred: number,
  maximumWidth: number,
  minimum = 12
) {
  let size = preferred;
  while (size > minimum && font.widthOfTextAtSize(text, size) > maximumWidth) {
    size -= 0.5;
  }
  return size;
}

function drawCentered(
  page: PDFPage,
  text: string,
  top: number,
  size: number,
  font: PDFFont,
  hex = "#172554",
  centerX = A4_LANDSCAPE_WIDTH / 2
) {
  const width = font.widthOfTextAtSize(text, size);
  drawText(page, text, centerX - width / 2, top, size, font, hex);
}

function wrapText(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
  maxLines = 3
) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }

  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawRecordField(
  page: PDFPage,
  label: string,
  value: string,
  x: number,
  width: number,
  bold: PDFFont
) {
  drawText(page, label.toUpperCase(), x, 400, 7.2, bold, "#64748b");
  const valueSize = fitFontSize(value, bold, 10.2, width, 7.5);
  const lines = wrapText(value, bold, valueSize, width, 2);
  lines.forEach((line, index) =>
    drawText(page, line, x, 416 + index * 11, valueSize, bold, "#172554")
  );
}

export async function buildAcademicCertificatePdf(
  input: AcademicCertificateInput
) {
  const organization = input.organization || "MR Creativist";
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${input.course} - Certificate of Completion`);
  pdf.setAuthor(organization);
  pdf.setSubject(
    `Verified academic course completion credential for ${input.student}`
  );
  pdf.setKeywords([
    "certificate",
    "course completion",
    "academic record",
    input.course,
    input.code
  ]);
  pdf.setProducer("MR Creativist Credential Service");
  pdf.setCreator("MR Creativist");

  const page = pdf.addPage([A4_LANDSCAPE_WIDTH, A4_LANDSCAPE_HEIGHT]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const oblique = await pdf.embedFont(StandardFonts.HelveticaOblique);
  const logoPath = path.join(process.cwd(), "public", "icons", "logo.png");
  const logoBuffer = fs.existsSync(logoPath) ? fs.readFileSync(logoPath) : null;
  const logoImage = logoBuffer
    ? await pdf.embedPng(new Uint8Array(logoBuffer))
    : null;
  const qrBuffer = await QRCode.toBuffer(input.verifyUrl, {
    errorCorrectionLevel: "H",
    margin: 1,
    width: 256,
    color: { dark: "#172554", light: "#ffffff" }
  });
  const qrImage = await pdf.embedPng(new Uint8Array(qrBuffer));

  drawRect(page, 0, 0, A4_LANDSCAPE_WIDTH, A4_LANDSCAPE_HEIGHT, {
    fill: "#fffdf8"
  });
  drawRect(page, 22, 22, A4_LANDSCAPE_WIDTH - 44, A4_LANDSCAPE_HEIGHT - 44, {
    border: "#172554",
    borderWidth: 2.4
  });
  drawRect(page, 31, 31, A4_LANDSCAPE_WIDTH - 62, A4_LANDSCAPE_HEIGHT - 62, {
    border: "#c79a32",
    borderWidth: 0.9
  });
  drawRect(page, 32, 32, A4_LANDSCAPE_WIDTH - 64, 82, {
    fill: "#172554"
  });
  drawRect(page, 32, 32, 8, 82, { fill: "#c79a32" });

  drawRect(page, 46, 56, 56, 54, {
    fill: "#ffffff",
    border: "#dbeafe",
    borderWidth: 0.8
  });
  if (logoImage) {
    page.drawImage(logoImage, {
      x: 62,
      y: yFromTop(53, 40),
      width: 40,
      height: 40
    });
  } else {
    drawText(page, "MC", 68, 63, 17, bold, "#172554");
  }

  drawText(page, organization.toUpperCase(), 128, 50, 17, bold, "#ffffff");
  drawText(
    page,
    "ACADEMIC AND PROFESSIONAL LEARNING",
    128,
    76,
    8.5,
    bold,
    "#e8c979"
  );
  drawText(
    page,
    "Official digitally issued completion credential",
    128,
    93,
    8.5,
    regular,
    "#dbeafe"
  );

  drawText(page, "ACADEMIC RECORD", 646, 49, 8, bold, "#e8c979");
  drawText(page, `Credential: ${input.code}`, 582, 70, 8.5, bold, "#ffffff");
  drawText(page, "Status: VERIFIED AND ISSUED", 622, 91, 8, bold, "#86efac");

  drawCentered(
    page,
    "CERTIFICATE OF COURSE COMPLETION",
    137,
    16,
    bold,
    "#172554"
  );
  drawCentered(page, "This is to certify that", 171, 10.5, regular, "#475569");

  const studentSize = fitFontSize(input.student, bold, 32, 650, 20);
  drawCentered(page, input.student, 197, studentSize, bold, "#0f172a");
  page.drawLine({
    start: { x: 238, y: yFromTop(243) },
    end: { x: 604, y: yFromTop(243) },
    thickness: 1.3,
    color: color("#c79a32")
  });

  drawCentered(
    page,
    "has successfully satisfied the published requirements for",
    257,
    10.5,
    regular,
    "#475569"
  );
  const courseSize = fitFontSize(input.course, bold, 25, 650, 16);
  const courseLines = wrapText(input.course, bold, courseSize, 650, 2);
  courseLines.forEach((line, index) =>
    drawCentered(
      page,
      line,
      283 + index * (courseSize + 3),
      courseSize,
      bold,
      "#0f766e"
    )
  );
  const statementTop = courseLines.length > 1 ? 348 : 327;
  drawCentered(
    page,
    "The learner completed all required lessons and demonstrated successful course completion.",
    statementTop,
    9.2,
    oblique,
    "#475569"
  );

  drawRect(page, 386, 54, 590, 67, {
    fill: "#f8fafc",
    border: "#cbd5e1",
    borderWidth: 0.8
  });
  const recordFields = [
    ["Program level", input.level],
    ["Learning area", input.category],
    ["Instructional time", input.hours],
    ["Lessons", input.lessons],
    ["Completion result", input.result]
  ];
  recordFields.forEach(([label, value], index) =>
    drawRecordField(page, label, value, 70 + index * 115, 101, bold)
  );

  page.drawLine({
    start: { x: 72, y: yFromTop(496) },
    end: { x: 266, y: yFromTop(496) },
    thickness: 0.8,
    color: color("#64748b")
  });
  const instructorSize = fitFontSize(input.instructor, bold, 9.5, 194, 7.5);
  drawCentered(
    page,
    input.instructor,
    502,
    instructorSize,
    bold,
    "#172554",
    169
  );
  drawCentered(page, "Course Instructor", 519, 7.5, regular, "#64748b", 169);

  page.drawLine({
    start: { x: 334, y: yFromTop(496) },
    end: { x: 528, y: yFromTop(496) },
    thickness: 0.8,
    color: color("#64748b")
  });
  drawCentered(page, organization, 502, 9.5, bold, "#172554", 431);
  drawCentered(
    page,
    "Academic Office - Digital Authority",
    519,
    7.5,
    regular,
    "#64748b",
    431
  );

  drawText(page, `Issued: ${input.issuedAt}`, 72, 549, 7.8, regular, "#475569");
  drawText(
    page,
    `Document ID: ${input.code}`,
    334,
    549,
    7.8,
    regular,
    "#475569"
  );
  drawText(page, input.template.toUpperCase(), 540, 549, 7.2, bold, "#0f766e");

  drawRect(page, 461, 671, 111, 111, {
    fill: "#ffffff",
    border: "#cbd5e1",
    borderWidth: 0.8
  });
  page.drawImage(qrImage, {
    x: 681,
    y: yFromTop(469, 76),
    width: 76,
    height: 76
  });
  drawCentered(page, "SCAN TO VERIFY", 548, 7.2, bold, "#172554", 726.5);
  drawCentered(page, input.code, 559, 6.6, regular, "#475569", 726.5);

  return pdf.save();
}
