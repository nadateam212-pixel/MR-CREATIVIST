import { z } from "zod";
import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk, readJson, requireMongo } from "@/lib/mongo-api";
import { getCertificateCourseCatalog, getCertificateCredentials, issueCertificateCredential } from "@/lib/platform-ledger";
import Course from "@/models/Course";

export async function GET(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    const [courses, items] = await Promise.all([getCertificateCourseCatalog(user), getCertificateCredentials(user)]);
    return jsonOk({ courses, items });
  } catch (error) { return jsonError(error); }
}
export async function POST(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    const body = z.object({ courseSlug: z.string().min(1) }).parse(await readJson(request));
    if (!await Course.exists({ slug: body.courseSlug, status: { $ne: "archived" } })) return jsonOk({ error: "Course not found." }, 404);
    const courses = await getCertificateCourseCatalog(user);
    if (!courses.some((course: { slug: string; status?: string; progress: number }) => course.slug === body.courseSlug && (course.status === "completed" || course.progress >= 100))) return jsonOk({ error: "Complete the course before generating a certificate." }, 422);
    const item = await issueCertificateCredential(user, { courseSlug: body.courseSlug, template: "Professional" });
    return jsonOk({ item }, 201);
  } catch (error) { return jsonError(error); }
}
