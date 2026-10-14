import { buildAcademicCertificatePdf } from "@/lib/certificate-pdf";
import {
  certificateVerificationPath,
  normalizeCertificateCode
} from "@/lib/certificate-url";
import connectMongoDB from "@/lib/mongodb";
import { absoluteUrl } from "@/lib/site-url";
import CertificateCredential from "@/models/CertificateCredential";
import Course from "@/models/Course";
import Enrollment from "@/models/Enrollment";
import LearningProgress from "@/models/LearningProgress";

export const runtime = "nodejs";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, max-age=0, must-revalidate",
  Expires: "0",
  Pragma: "no-cache"
};

function jsonNoStore(payload: Record<string, unknown>, status: number) {
  return Response.json(payload, {
    status,
    headers: NO_STORE_HEADERS
  });
}

function normalizeText(value: string | null, fallback: string, limit = 140) {
  return (value?.trim() || fallback)
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, limit);
}

function formatCertificateDate(value: string | null) {
  const date = value ? new Date(value) : new Date();

  if (Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(
      new Date()
    );
  }

  return new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(date);
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function courseSummary(course: Record<string, unknown>) {
  const modules = Array.isArray(course.modules) ? course.modules : [];
  let lessonCount = 0;
  const totalMinutes = modules.reduce((courseTotal, rawModule) => {
    const courseModule = record(rawModule);
    const lessons = Array.isArray(courseModule.lessons)
      ? courseModule.lessons
      : [];
    lessonCount += lessons.length;

    return (
      courseTotal +
      lessons.reduce((lessonTotal, rawLesson) => {
        const lesson = record(rawLesson);
        return lessonTotal + Math.max(0, Number(lesson.durationMinutes ?? 0));
      }, 0)
    );
  }, 0);

  return {
    hours:
      totalMinutes > 0
        ? `${Math.max(1, Math.ceil(totalMinutes / 60))} academic hour${totalMinutes > 60 ? "s" : ""}`
        : String(course.duration ?? "Self-paced"),
    lessons: lessonCount > 0 ? `${lessonCount} completed` : "All completed"
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = normalizeCertificateCode(searchParams.get("code"));

  if (!code) {
    return jsonNoStore(
      { error: "Certificate verification code is required." },
      400
    );
  }

  try {
    await connectMongoDB();
    const credential = await CertificateCredential.findOne({
      verificationCode: code
    }).lean();

    if (!credential) {
      return jsonNoStore({ error: "Certificate not found." }, 404);
    }

    let credentialStatus = String(credential.status ?? "").toLowerCase();
    if (credentialStatus === "revoked") {
      return jsonNoStore(
        { error: "This certificate is no longer valid." },
        410
      );
    }

    if (credentialStatus !== "issued") {
      const completionFilter = {
        courseId: credential.courseId,
        learnerEmail: String(credential.userEmail ?? "").toLowerCase()
      };
      const canCheckCompletion =
        Boolean(completionFilter.courseId) &&
        Boolean(completionFilter.learnerEmail);
      const [progress, enrollment] = canCheckCompletion
        ? await Promise.all([
            LearningProgress.findOne(completionFilter)
              .select("progressPercent status")
              .lean(),
            Enrollment.findOne(completionFilter)
              .select("progressPercent status")
              .lean()
          ])
        : [null, null];
      const completed =
        String(progress?.status ?? "").toLowerCase() === "completed" ||
        String(enrollment?.status ?? "").toLowerCase() === "completed" ||
        Math.max(
          Number(progress?.progressPercent ?? 0),
          Number(enrollment?.progressPercent ?? 0)
        ) >= 100;

      if (!completed && !credential.issuedAt) {
        return jsonNoStore(
          { error: "This certificate is no longer valid." },
          410
        );
      }

      await CertificateCredential.updateOne(
        { _id: credential._id },
        { $set: { status: "issued" } }
      );
      credentialStatus = "issued";
    }

    let course: Record<string, unknown> = {};
    if (credential.courseId) {
      course = record(
        await Course.findById(credential.courseId)
          .select(
            "title slug instructorName duration modules level category certificate"
          )
          .lean()
      );
    }
    if (!Object.keys(course).length && credential.courseSlug) {
      course = record(
        await Course.findOne({ slug: credential.courseSlug })
          .select(
            "title slug instructorName duration modules level category certificate"
          )
          .lean()
      );
    }

    const metadata = record(credential.metadata);
    const summary = courseSummary(course);
    const bytes = await buildAcademicCertificatePdf({
      student: normalizeText(
        String(credential.learnerName ?? ""),
        "MR Creativist Learner"
      ),
      course: normalizeText(
        String(credential.courseTitle ?? course.title ?? ""),
        "Professional Learning Program",
        180
      ),
      code,
      issuedAt: normalizeText(
        formatCertificateDate(String(credential.issuedAt ?? "")),
        formatCertificateDate(null)
      ),
      instructor: normalizeText(
        String(metadata.instructor ?? course.instructorName ?? ""),
        "MR Creativist Instructor"
      ),
      template: normalizeText(
        String(credential.template ?? course.certificate ?? ""),
        "Professional Certificate"
      ),
      hours: normalizeText(
        String(metadata.hours ?? summary.hours),
        "Self-paced"
      ),
      result: normalizeText(
        String(metadata.result ?? metadata.score ?? "Requirements satisfied"),
        "Requirements satisfied"
      ),
      level: normalizeText(
        String(metadata.level ?? course.level ?? ""),
        "Professional"
      ),
      category: normalizeText(
        String(metadata.category ?? course.category ?? ""),
        "Professional Development"
      ),
      lessons: normalizeText(
        String(metadata.lessons ?? summary.lessons),
        "All completed"
      ),
      verifyUrl: absoluteUrl(certificateVerificationPath(code))
    });
    const body = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer;
    const fileName = `${code.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;
    const disposition =
      searchParams.get("download") === "1" ? "attachment" : "inline";

    return new Response(body, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${disposition}; filename="${fileName}"`,
        ...NO_STORE_HEADERS,
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    console.error("Certificate PDF generation failed", error);
    return jsonNoStore({ error: "Certificate could not be generated." }, 500);
  }
}
