import { z } from "zod";
import {
  describeCourseAccess,
  isValidGrantEmail,
  learnerNameFromEmail,
  normalizeGrantEmail
} from "@/lib/admin-course-access";
import { hasActiveCourseAccess } from "@/lib/course-access";
import {
  jsonError,
  jsonOk,
  mongoIdOrSlug,
  readJson,
  requireMongo,
  requireRole
} from "@/lib/mongo-api";
import Course from "@/models/Course";
import Enrollment from "@/models/Enrollment";
import Notification from "@/models/Notification";
import User from "@/models/User";
import WorkspaceRecord from "@/models/WorkspaceRecord";
import { studioTrackId } from "@/lib/studio-identity";

const grantSchema = z
  .object({
    userId: z
      .string()
      .regex(/^[a-f\d]{24}$/i, "Choose a valid registered user.")
      .optional(),
    email: z.string().email("Enter a valid email address.").max(254).optional(),
    learnerName: z.string().trim().min(2).max(120).optional()
  })
  .refine((value) => Boolean(value.userId || value.email), {
    message: "Choose a registered user or enter an email address."
  });

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function publicEnrollment(enrollment: Record<string, unknown>) {
  const access = describeCourseAccess(enrollment);

  return {
    id: String(enrollment._id ?? enrollment.id ?? ""),
    userId: enrollment.userId ? String(enrollment.userId) : undefined,
    learnerName: String(enrollment.learnerName ?? "Learner"),
    learnerEmail: String(enrollment.learnerEmail ?? ""),
    status: String(enrollment.status ?? "active"),
    progressPercent: Number(enrollment.progressPercent ?? 0),
    grantedAt: enrollment.grantedAt ? String(enrollment.grantedAt) : undefined,
    registered: Boolean(enrollment.userId),
    ...access
  };
}

async function findCourse(courseId: string) {
  return Course.findOne(mongoIdOrSlug(courseId))
    .select("_id title slug enrolledCount instructorId instructorName studioId")
    .lean();
}

function normalizedOwner(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function canManageCourse(
  course: Record<string, unknown>,
  user: { id?: string | null; name?: string | null; email?: string | null }
) {
  const ownsById =
    course.instructorId &&
    user.id &&
    String(course.instructorId) === String(user.id);
  const ownsByStudio =
    course.studioId && String(course.studioId) === studioTrackId(user);
  const legacyOwner = normalizedOwner(course.instructorName);
  const ownsLegacyCourse =
    !course.instructorId &&
    !course.studioId &&
    [normalizedOwner(user.name), normalizedOwner(user.email)].includes(
      legacyOwner
    );
  return Boolean(ownsById || ownsByStudio || ownsLegacyCourse);
}

function assertCourseManager(
  course: Record<string, unknown>,
  session: {
    user: {
      role?: string | null;
      id?: string | null;
      name?: string | null;
      email?: string | null;
    };
  }
) {
  if (session.user.role === "admin" || canManageCourse(course, session.user))
    return;
  const error = new Error(
    "You can only manage students in courses created by your Studio account."
  );
  (error as Error & { status: number }).status = 403;
  throw error;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ courseId: string }> }
) {
  try {
    await requireMongo();
    const session = await requireRole(request, ["admin", "instructor"]);
    const { courseId } = await context.params;
    const course = await findCourse(courseId);
    if (!course) return jsonOk({ error: "Course not found." }, 404);
    assertCourseManager(course as Record<string, unknown>, session);

    const { searchParams } = new URL(request.url);
    const query = String(searchParams.get("q") ?? "").trim();
    const safeQuery = escapeRegex(query);
    const [courseEnrollments, users] = await Promise.all([
      Enrollment.find({
        courseId: course._id
      })
        .sort({ updatedAt: -1 })
        .limit(1_000)
        .lean(),
      query.length >= 2
        ? User.find({
            $or: [
              { name: new RegExp(safeQuery, "i") },
              { email: new RegExp(safeQuery, "i") }
            ]
          })
            .select("_id name email accountStatus createdAt")
            .sort({ name: 1 })
            .limit(20)
            .lean()
        : Promise.resolve([])
    ]);

    const enrollments = courseEnrollments.filter((item) =>
      hasActiveCourseAccess(item)
    );
    const enrollmentByEmail = new Map<string, Record<string, unknown>>();
    for (const enrollment of courseEnrollments) {
      const email = normalizeGrantEmail(enrollment.learnerEmail);
      if (!email || enrollmentByEmail.has(email)) continue;
      enrollmentByEmail.set(email, enrollment as Record<string, unknown>);
    }

    const activeEmails = enrollments
      .map((item) => normalizeGrantEmail(item.learnerEmail))
      .filter(Boolean);
    const activeAccounts = activeEmails.length
      ? await User.find({ email: { $in: activeEmails } })
          .select("_id email")
          .limit(1_000)
          .lean()
      : [];
    const registeredEmails = new Set(
      activeAccounts.map((item) => normalizeGrantEmail(item.email))
    );
    const enrolledEmails = new Set(
      enrollments.map((item) => normalizeGrantEmail(item.learnerEmail))
    );
    const publicUsers = users.map((user) => {
      const email = normalizeGrantEmail(user.email);
      const access = describeCourseAccess(enrollmentByEmail.get(email));

      return {
        id: String(user._id),
        name: String(user.name ?? "User"),
        email,
        registered: true,
        accountStatus: String(user.accountStatus ?? "active"),
        enrolled: enrolledEmails.has(email),
        ...access
      };
    });

    const normalizedQuery = normalizeGrantEmail(query);
    const exactRegisteredMatch = publicUsers.some(
      (user) => user.email === normalizedQuery
    );
    if (isValidGrantEmail(normalizedQuery) && !exactRegisteredMatch) {
      const access = describeCourseAccess(
        enrollmentByEmail.get(normalizedQuery)
      );
      publicUsers.unshift({
        id: "",
        name:
          String(enrollmentByEmail.get(normalizedQuery)?.learnerName ?? "") ||
          learnerNameFromEmail(normalizedQuery),
        email: normalizedQuery,
        registered: false,
        accountStatus: "not_registered",
        enrolled: enrolledEmails.has(normalizedQuery),
        ...access
      });
    }

    return jsonOk({
      course: {
        id: String(course._id),
        title: course.title,
        slug: course.slug
      },
      enrollments: enrollments.map((enrollment) => ({
        ...publicEnrollment(enrollment as Record<string, unknown>),
        registered:
          Boolean(enrollment.userId) ||
          registeredEmails.has(normalizeGrantEmail(enrollment.learnerEmail))
      })),
      users: publicUsers
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ courseId: string }> }
) {
  try {
    await requireMongo();
    const session = await requireRole(request, ["admin", "instructor"]);
    const { courseId } = await context.params;
    const body = grantSchema.parse(await readJson(request));
    const [course, selectedUser] = await Promise.all([
      findCourse(courseId),
      body.userId
        ? User.findById(body.userId)
            .select("_id name email accountStatus")
            .lean()
        : Promise.resolve(null)
    ]);

    if (!course) return jsonOk({ error: "Course not found." }, 404);
    assertCourseManager(course as Record<string, unknown>, session);
    if (body.userId && !selectedUser)
      return jsonOk({ error: "Registered user not found." }, 404);
    const emailLookup = normalizeGrantEmail(body.email);
    const user =
      selectedUser ??
      (emailLookup
        ? await User.findOne({ email: emailLookup })
            .select("_id name email accountStatus")
            .lean()
        : null);
    if (user?.accountStatus === "suspended")
      return jsonOk(
        {
          error:
            "Suspended users cannot be granted course access. Activate the account first."
        },
        422
      );

    const learnerEmail = normalizeGrantEmail(user?.email ?? emailLookup);
    if (!learnerEmail)
      return jsonOk(
        { error: "The selected user does not have an email address." },
        422
      );
    if (!isValidGrantEmail(learnerEmail))
      return jsonOk({ error: "Enter a valid learner email address." }, 422);
    const learnerName = String(
      user?.name ?? body.learnerName ?? learnerNameFromEmail(learnerEmail)
    ).trim();
    const existing = await Enrollment.findOne({
      courseId: course._id,
      learnerEmail
    }).lean();
    if (hasActiveCourseAccess(existing)) {
      return jsonOk({
        enrollment: publicEnrollment(existing as Record<string, unknown>),
        created: false,
        message: "This learner already has active course access."
      });
    }
    const activated = !hasActiveCourseAccess(existing);
    const now = new Date();
    const enrollmentSet: Record<string, unknown> = {
      courseId: course._id,
      learnerName,
      learnerEmail,
      status: existing?.status === "completed" ? "completed" : "active",
      accessSource: "admin_grant",
      registrationStatus: user ? "registered" : "invited",
      grantedAt: now,
      grantedById: session.user.id,
      grantedByName: session.user.name ?? session.user.email
    };
    if (user?._id) enrollmentSet.userId = user._id;

    const enrollment = await Enrollment.findOneAndUpdate(
      { courseId: course._id, learnerEmail },
      {
        $set: enrollmentSet,
        $setOnInsert: { progressPercent: 0 }
      },
      { returnDocument: "after", upsert: true, runValidators: true }
    );

    await Promise.all([
      activated
        ? Course.findByIdAndUpdate(course._id, { $inc: { enrolledCount: 1 } })
        : null,
      user?._id
        ? User.findByIdAndUpdate(user._id, {
            $addToSet: { validatedRoles: { $each: ["client", "student"] } }
          })
        : null,
      WorkspaceRecord.create({
        userId: user?._id,
        userEmail: learnerEmail,
        role: "student",
        pathname: `/courses/${course.slug}`,
        module: "course-access",
        title: `${course.title} access granted`,
        description: `Administrative course access granted to ${learnerName}${user ? "" : " before account registration"}.`,
        kind: "admin_course_grant",
        status: "active",
        activity: [
          {
            action: "Grant access",
            actorEmail: session.user.email,
            note: "Payment bypass authorized by administrator."
          }
        ],
        metadata: {
          courseId: String(course._id),
          enrollmentId: String(enrollment._id),
          grantedById: session.user.id,
          registrationStatus: user ? "registered" : "invited",
          paymentBypassed: true
        }
      }),
      user?._id
        ? Notification.create({
            userId: user._id,
            title: "Course access granted",
            body: `You can now study ${course.title}.`,
            type: "course",
            metadata: {
              courseId: String(course._id),
              courseSlug: course.slug,
              url: `/courses/${course.slug}`
            }
          })
        : null
    ]);

    return jsonOk(
      {
        enrollment: {
          ...publicEnrollment(enrollment),
          registered: Boolean(user)
        },
        created: activated,
        message: user
          ? "Course access granted."
          : "Course access reserved. The learner can use it after registering with this email."
      },
      activated ? 201 : 200
    );
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ courseId: string }> }
) {
  try {
    await requireMongo();
    const session = await requireRole(request, ["admin", "instructor"]);
    const { courseId } = await context.params;
    const course = await findCourse(courseId);
    if (!course) return jsonOk({ error: "Course not found." }, 404);
    assertCourseManager(course as Record<string, unknown>, session);

    const enrollmentId = String(
      new URL(request.url).searchParams.get("enrollmentId") ?? ""
    );
    if (!/^[a-f\d]{24}$/i.test(enrollmentId))
      return jsonOk({ error: "Enrollment id is required." }, 422);
    const existing = await Enrollment.findById(enrollmentId).lean();
    if (!existing || String(existing.courseId) !== String(course._id))
      return jsonOk({ error: "Enrollment not found for this course." }, 404);

    const wasActive = hasActiveCourseAccess(existing);
    const enrollment = await Enrollment.findByIdAndUpdate(
      enrollmentId,
      {
        status: "cancelled",
        revokedAt: new Date(),
        revokedById: session.user.id,
        revokedByName: session.user.name ?? session.user.email
      },
      { returnDocument: "after" }
    );

    if (wasActive) {
      await Course.findByIdAndUpdate(course._id, {
        enrolledCount: Math.max(0, Number(course.enrolledCount ?? 0) - 1)
      });
    }

    await WorkspaceRecord.create({
      userId: existing.userId,
      userEmail: existing.learnerEmail,
      role: "student",
      pathname: `/courses/${course.slug}`,
      module: "course-access",
      title: `${course.title} access removed`,
      description: `Administrative course access removed from ${existing.learnerName}. Progress was preserved.`,
      kind: "admin_course_revoke",
      status: "completed",
      activity: [
        {
          action: "Revoke access",
          actorEmail: session.user.email,
          note: "Enrollment retained for audit and progress recovery."
        }
      ],
      metadata: { courseId: String(course._id), enrollmentId }
    });

    return jsonOk({
      enrollment: publicEnrollment(enrollment),
      message: "Course access removed; progress preserved."
    });
  } catch (error) {
    return jsonError(error);
  }
}
