import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk, requireMongo } from "@/lib/mongo-api";
import Enrollment from "@/models/Enrollment";
import Course from "@/models/Course";
import Order from "@/models/Order";
import { getCertificateCredentials } from "@/lib/platform-ledger";

export async function GET(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    const email = user.email.toLowerCase();
    const [enrollments, certificates, orders] = await Promise.all([
      Enrollment.find({ learnerEmail: email, status: { $in: ["active", "completed"] } }).select("courseId").lean(),
      getCertificateCredentials(user),
      Order.find({ buyerEmail: email, status: { $in: ["paid", "fulfilled"] } }).select("items status").sort({ createdAt: -1 }).limit(50).lean()
    ]);
    const courses = await Course.find({ _id: { $in: enrollments.map((item) => item.courseId) }, status: { $ne: "archived" } }).select("title slug resources modules").lean();
    const resources = courses.flatMap((course) => {
      const files = [...(course.resources ?? []), ...(course.modules ?? []).flatMap((module: { lessons?: { resources?: unknown[] }[] }) => (module.lessons ?? []).flatMap((lesson) => lesson.resources ?? []))];
      return files.filter((file: { url?: string; downloadable?: boolean }) => file?.url && file.downloadable !== false).map((file: { title?: string; label?: string; url: string; type?: string }) => ({ title: file.title ?? file.label ?? "Course resource", url: file.url, type: file.type, courseTitle: course.title, courseSlug: course.slug }));
    });
    return jsonOk({ resources, certificates, purchases: orders.flatMap((order) => (order.items ?? []).map((item: { name: string; slug: string }) => ({ name: item.name, slug: item.slug, orderId: String(order._id), status: order.status }))) });
  } catch (error) { return jsonError(error); }
}
