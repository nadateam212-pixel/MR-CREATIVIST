import Course from "@/models/Course";
import Enrollment from "@/models/Enrollment";
import User from "@/models/User";
import { hasActiveCourseAccess } from "@/lib/course-access";
import { mongoIdOrSlug } from "@/lib/mongo-api";

function courseRequiresPayment(course) {
  const pricingType = String(course?.pricingType ?? "").toLowerCase();
  const accessType = String(course?.accessType ?? "").toLowerCase();

  return (
    Number(course?.price ?? 0) > 0 ||
    ["paid", "premium", "subscription", "manual"].includes(pricingType) ||
    ["paid", "premium"].includes(accessType)
  );
}

export async function saveCourseEnrollment({
  courseId,
  enrollment,
  session,
  paymentVerified = false
}) {
  const course = await Course.findOne(mongoIdOrSlug(courseId)).lean();

  if (!course) {
    return { course: null, enrollment: null, created: false };
  }

  const learnerEmail = String(enrollment.learnerEmail ?? "")
    .trim()
    .toLowerCase();
  const sessionEmail = String(session?.user?.email ?? "")
    .trim()
    .toLowerCase();
  if (!sessionEmail || !learnerEmail || sessionEmail !== learnerEmail) {
    throw new Error("Sign in with the learner account before enrollment.");
  }
  if (courseRequiresPayment(course) && !paymentVerified) {
    throw new Error("Payment is required before this course can be enrolled.");
  }
  const learnerName = String(
    enrollment.learnerName ?? session?.user?.name ?? "Learner"
  ).trim();
  const account = session?.user?.id
    ? await User.findById(session.user.id).select("_id email").lean()
    : await User.findOne({ email: learnerEmail }).select("_id email").lean();

  const existing = await Enrollment.findOne({
    courseId: course._id,
    learnerEmail
  })
    .select("_id status")
    .lean();
  const created = !hasActiveCourseAccess(existing);

  const savedEnrollment = await Enrollment.findOneAndUpdate(
    { courseId: course._id, learnerEmail },
    {
      ...enrollment,
      courseId: course._id,
      userId: account?._id,
      learnerName,
      learnerEmail,
      status: "active",
      accessSource: paymentVerified ? "payment" : "free_enrollment"
    },
    { returnDocument: "after", upsert: true, runValidators: true }
  );

  await Promise.all([
    created
      ? Course.findByIdAndUpdate(course._id, { $inc: { enrolledCount: 1 } })
      : null,
    account
      ? User.findByIdAndUpdate(account._id, {
          $addToSet: { validatedRoles: { $each: ["client", "student"] } }
        })
      : null
  ]);

  return { course, enrollment: savedEnrollment, created };
}
