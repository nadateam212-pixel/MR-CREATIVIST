import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk, requireMongo } from "@/lib/mongo-api";
import { getCertificateCredentials } from "@/lib/platform-ledger";
import Enrollment from "@/models/Enrollment";
import Order from "@/models/Order";
import Booking from "@/models/Booking";
import Course from "@/models/Course";

export async function GET(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    const [enrollments, orders, bookings, certificates] = await Promise.all([
      Enrollment.find({ learnerEmail: user.email.toLowerCase() }).sort({ updatedAt: -1 }).limit(100).lean(),
      Order.find({ $or: [{ buyerId: user.id }, { buyerEmail: user.email }] }).sort({ createdAt: -1 }).limit(100).lean(),
      Booking.find({ clientEmail: user.email.toLowerCase() }).sort({ createdAt: -1 }).limit(100).lean(),
      getCertificateCredentials(user)
    ]);
    const courseIds = enrollments.map((enrollment) => String(enrollment.courseId));
    const courses = await Course.find({ _id: { $in: courseIds } }).select("title slug image").lean();
    const courseById = new Map(courses.map((course) => [String(course._id), course]));
    return jsonOk({
      enrollments: enrollments.map((enrollment) => ({ ...enrollment, course: courseById.get(String(enrollment.courseId)) ?? null })),
      orders,
      bookings,
      certificates
    });
  } catch (error) {
    return jsonError(error);
  }
}
