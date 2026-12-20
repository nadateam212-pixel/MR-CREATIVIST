import { z } from "zod";
import Course from "@/models/Course";
import Enrollment from "@/models/Enrollment";
import WalletTransaction from "@/models/WalletTransaction";
import { hasActiveCourseAccess } from "@/lib/course-access";
import { convertMoney } from "@/lib/currency";
import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk, mongoIdOrSlug, readJson, requireMongo } from "@/lib/mongo-api";
import { processCourseCheckout } from "@/lib/payment-checkout";
import { publicPaymentErrorMessage } from "@/lib/payment-errors";

const schema = z.object({ courseId: z.string().min(1), paymentMethod: z.enum(["mtn_momo", "wallet", "paypal"]), phone: z.string().optional(), billingAddress: z.object({ addressLine1: z.string(), city: z.string(), country: z.string() }) });
async function getCourse(id: string) {
  return Course.findOne({ ...mongoIdOrSlug(id), status: "published" }).select("title slug image price currency pricingType").lean();
}
async function state(courseId: string, email: string) {
  const [enrollment, pending] = await Promise.all([
    Enrollment.findOne({ courseId, learnerEmail: email }).select("status").lean(),
    WalletTransaction.findOne({ userEmail: email, status: "pending", "metadata.payableType": "course_enrollment", "metadata.courseId": courseId }).sort({ createdAt: -1 }).lean()
  ]);
  return { enrolled: hasActiveCourseAccess(enrollment), pending: pending ? { reference: pending.requestTransactionId ?? pending.referenceId, approvalUrl: pending.metadata?.approvalUrl, status: pending.status } : null };
}
export async function GET(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    const course = await getCourse(new URL(request.url).searchParams.get("courseId") ?? "");
    if (!course) return jsonOk({ error: "Course not found." }, 404);
    const total = Math.round(convertMoney(Number(course.price ?? 0), course.currency === "USD" ? "USD" : "FRW", "FRW"));
    return jsonOk({ id: String(course._id), title: course.title, image: course.image, total, currency: "FRW", pricingType: course.pricingType, ...await state(String(course._id), user.email) });
  } catch (error) { return jsonError(error); }
}
export async function POST(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    const body = schema.parse(await readJson(request));
    const course = await getCourse(body.courseId);
    if (!course) return jsonOk({ error: "Course not found." }, 404);
    if (["manual", "subscription"].includes(String(course.pricingType))) return jsonOk({ error: "This course requires a separate access arrangement." }, 422);
    const current = await state(String(course._id), user.email);
    if (current.enrolled) return jsonOk({ status: "paid", message: "You already have course access." });
    if (current.pending) return jsonOk({ ...current.pending, status: "pending", message: "A payment is already pending." });
    return jsonOk(await processCourseCheckout({ user }, { ...body, courseId: String(course._id), paymentDetails: { mobilePhone: body.phone } }), 201);
  } catch (error) { return Response.json({ error: publicPaymentErrorMessage(error, "Course payment could not be processed.") }, { status: (error as { status?: number }).status === 401 ? 401 : 422 }); }
}
