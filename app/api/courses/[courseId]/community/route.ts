import { auth } from "@/auth";
import Course from "@/models/Course";
import CourseCommunityLike from "@/models/CourseCommunityLike";
import CourseCommunityMessage from "@/models/CourseCommunityMessage";
import User from "@/models/User";
import { isValidObjectId, newObjectId } from "@/lib/sql-model";
import {
  jsonError,
  jsonOk,
  mongoIdOrSlug,
  readJson,
  requireMongo
} from "@/lib/mongo-api";
import { revalidatePublicContent } from "@/lib/public-revalidation";

type LeanCommunityMessage = Record<string, unknown> & {
  likedBy?: unknown[];
  parentId?: unknown;
  likeCount?: number;
};

type SerializedCommunityMessage = {
  id: string;
  courseId: string;
  courseSlug: unknown;
  parentId: string | null;
  senderId: string;
  senderName: unknown;
  senderEmail: unknown;
  senderRole: unknown;
  senderImage: string;
  content: unknown;
  likes: number;
  liked: boolean;
  replies: SerializedCommunityMessage[];
  replyCount: number;
  isInstructor: boolean;
  isPinned: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canPin: boolean;
  editedAt: unknown;
  createdAt: unknown;
};

type CommunityAuthor = {
  _id?: unknown;
  name?: unknown;
  email?: unknown;
  profileImage?: unknown;
};

type CommunityViewer = {
  id: string;
  email: string;
  isInstructor: boolean;
};

function firstReadableText(...values: unknown[]) {
  for (const value of values) {
    const text = String(value ?? "").trim();
    if (text && text !== "undefined" && text !== "null") return text;
  }

  return "";
}

function userLiked(message: LeanCommunityMessage, userId?: string) {
  if (!userId || !Array.isArray(message.likedBy)) return false;
  return message.likedBy.some((item) => String(item) === String(userId));
}

function userObjectId(value?: unknown) {
  const id = String(value ?? "");
  return isValidObjectId(id) ? newObjectId(id) : null;
}

function isCourseInstructor(
  course: Record<string, unknown>,
  user?: { id?: unknown; name?: unknown; role?: unknown }
) {
  if (!user) return false;

  return Boolean(
    String(course.instructorId ?? "") === String(user.id ?? "") ||
      String(course.instructorName ?? "").toLowerCase() ===
        String(user.name ?? "").toLowerCase() ||
      ["admin", "instructor"].includes(String(user.role ?? ""))
  );
}

function ownsMessage(message: LeanCommunityMessage, viewer: CommunityViewer) {
  const senderId = firstReadableText(message.senderId);
  const senderEmail = firstReadableText(message.senderEmail).toLowerCase();

  return Boolean(
    (senderId && senderId === viewer.id) ||
      (senderEmail && senderEmail === viewer.email)
  );
}

function authorForMessage(
  message: LeanCommunityMessage,
  authorsById: Map<string, CommunityAuthor>,
  authorsByEmail: Map<string, CommunityAuthor>
) {
  const senderId = firstReadableText(message.senderId);
  const senderEmail = firstReadableText(message.senderEmail).toLowerCase();

  return authorsById.get(senderId) ?? authorsByEmail.get(senderEmail);
}

function serializeMessage(
  message: LeanCommunityMessage,
  userId?: string,
  likedMessageIds = new Set<string>(),
  replies: SerializedCommunityMessage[] = [],
  authorsById = new Map<string, CommunityAuthor>(),
  authorsByEmail = new Map<string, CommunityAuthor>(),
  viewer?: CommunityViewer
): SerializedCommunityMessage {
  const author = authorForMessage(message, authorsById, authorsByEmail);
  const owner = viewer ? ownsMessage(message, viewer) : false;
  const parentId = message.parentId ? String(message.parentId) : null;

  return {
    id: String(message._id ?? message.id),
    courseId: String(message.courseId),
    courseSlug: message.courseSlug,
    parentId,
    senderId: firstReadableText(message.senderId),
    senderName: firstReadableText(
      author?.name,
      message.senderName,
      message.userName,
      message.name,
      message.senderEmail,
      "Learner"
    ),
    senderEmail: message.senderEmail,
    senderRole: message.senderRole,
    senderImage: firstReadableText(author?.profileImage, message.senderImage),
    content:
      firstReadableText(
        message.content,
        message.message,
        message.text,
        message.body
      ) || "This earlier comment was saved without readable text.",
    likes: Number(message.likeCount ?? message.likedBy?.length ?? 0),
    liked:
      likedMessageIds.has(String(message._id ?? message.id)) ||
      userLiked(message, userId),
    replies,
    replyCount: replies.length,
    isInstructor: Boolean(message.isInstructor),
    isPinned: Boolean(message.isPinned),
    canEdit: owner,
    canDelete: owner,
    canPin: Boolean(!parentId && viewer?.isInstructor),
    editedAt: message.editedAt,
    createdAt: message.createdAt
  };
}

async function loadCommunityAuthors(messages: LeanCommunityMessage[]) {
  const senderIds = [
    ...new Set(
      messages
        .map((message) => firstReadableText(message.senderId))
        .filter((id) => isValidObjectId(id))
    )
  ];
  const senderEmails = [
    ...new Set(
      messages
        .map((message) =>
          firstReadableText(message.senderEmail).toLowerCase()
        )
        .filter(Boolean)
    )
  ];
  if (!senderIds.length && !senderEmails.length) {
    return {
      authorsById: new Map<string, CommunityAuthor>(),
      authorsByEmail: new Map<string, CommunityAuthor>()
    };
  }

  const authors = (await User.find({
    $or: [
      ...(senderIds.length ? [{ _id: { $in: senderIds } }] : []),
      ...(senderEmails.length ? [{ email: { $in: senderEmails } }] : [])
    ]
  })
    .select("name email profileImage")
    .lean()) as CommunityAuthor[];

  return {
    authorsById: new Map(
      authors.map((author) => [String(author._id ?? ""), author])
    ),
    authorsByEmail: new Map(
      authors
        .filter((author) => firstReadableText(author.email))
        .map((author) => [
          firstReadableText(author.email).toLowerCase(),
          author
        ])
    )
  };
}

function activeMessageFilter(courseId: unknown) {
  return {
    courseId,
    $or: [{ deletedAt: { $exists: false } }, { deletedAt: null }]
  };
}

async function ensureLegacyMessageLikes(message: LeanCommunityMessage) {
  if (!Array.isArray(message.likedBy) || !message.likedBy.length) return;

  const operations = message.likedBy
    .map((item) => userObjectId(item))
    .filter(Boolean)
    .map((userId) => ({
      updateOne: {
        filter: { messageId: message._id, userId },
        update: {
          $setOnInsert: {
            courseId: message.courseId,
            messageId: message._id,
            userId
          }
        },
        upsert: true
      }
    }));

  if (operations.length) {
    await CourseCommunityLike.bulkWrite(operations, { ordered: false }).catch(
      () => undefined
    );
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    await requireMongo();
    const session = await auth();

    const { courseId } = await params;
    const course = await Course.findOne(mongoIdOrSlug(courseId))
      .select("_id slug title instructorId instructorName")
      .lean();
    if (!course) return jsonOk({ error: "Course not found." }, 404);

    const messages = await CourseCommunityMessage.find(
      activeMessageFilter(course._id)
    )
      .sort({ isPinned: -1, createdAt: 1 })
      .limit(200)
      .lean();
    const userId = String(session?.user?.id ?? "");
    const isInstructor = isCourseInstructor(course, session?.user);
    const viewer: CommunityViewer | undefined = session?.user
      ? {
          id: userId,
          email: String(session.user.email ?? "").toLowerCase(),
          isInstructor
        }
      : undefined;
    const { authorsById, authorsByEmail } = await loadCommunityAuthors(
      messages
    );
    const userIdObject = userObjectId(userId);
    const messageIds = messages.map((message) => message._id);
    const likedMessageIds = new Set(
      userIdObject
        ? (
            await CourseCommunityLike.find({
              messageId: { $in: messageIds },
              userId: userIdObject
            })
              .select("messageId")
              .lean()
          ).map((item) => String(item.messageId))
        : []
    );
    const replyBuckets = new Map<string, SerializedCommunityMessage[]>();
    const roots: SerializedCommunityMessage[] = [];

    for (const message of messages) {
      if (!message.parentId) continue;
      const parentKey = String(message.parentId);
      const replies = replyBuckets.get(parentKey) ?? [];
      replies.push(
        serializeMessage(
          message,
          userId,
          likedMessageIds,
          [],
          authorsById,
          authorsByEmail,
          viewer
        )
      );
      replyBuckets.set(parentKey, replies);
    }

    for (const message of messages) {
      if (message.parentId) continue;
      const id = String(message._id ?? message.id);
      roots.push(
        serializeMessage(
          message,
          userId,
          likedMessageIds,
          replyBuckets.get(id) ?? [],
          authorsById,
          authorsByEmail,
          viewer
        )
      );
    }

    for (const item of roots) {
      item.replies.sort(
        (left, right) =>
          new Date(String(left.createdAt ?? 0)).getTime() -
          new Date(String(right.createdAt ?? 0)).getTime()
      );
    }
    roots.sort((left, right) => {
      if (left.isPinned !== right.isPinned) return left.isPinned ? -1 : 1;
      return (
        new Date(String(right.createdAt ?? 0)).getTime() -
        new Date(String(left.createdAt ?? 0)).getTime()
      );
    });

    return jsonOk({
      course: {
        id: String(course._id),
        slug: course.slug,
        title: course.title
      },
      isInstructor,
      items: roots
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    await requireMongo();
    const session = await auth();
    if (!session?.user)
      return jsonOk({ error: "Authentication required." }, 401);

    const { courseId } = await params;
    const body = await readJson(request);
    const content = String(body?.content ?? "").trim();
    if (!content)
      return jsonOk({ error: "Write a message before sending." }, 422);
    if (content.length > 3000)
      return jsonOk(
        { error: "Community messages must stay under 3000 characters." },
        422
      );
    const parentId = body?.parentId ? String(body.parentId) : "";
    if (parentId && !isValidObjectId(parentId)) {
      return jsonOk({ error: "Reply target is invalid." }, 422);
    }

    const course = await Course.findOne(mongoIdOrSlug(courseId))
      .select("_id slug title instructorId instructorName")
      .lean();
    if (!course) return jsonOk({ error: "Course not found." }, 404);

    const parentMessage = parentId
      ? await CourseCommunityMessage.findOne({
          _id: parentId,
          courseId: course._id,
          $or: [{ deletedAt: { $exists: false } }, { deletedAt: null }]
        })
          .select("_id")
          .lean()
      : null;
    if (parentId && !parentMessage)
      return jsonOk({ error: "Reply target was not found." }, 404);

    const learnerEmail = String(session.user.email ?? "").toLowerCase();
    const isInstructor = isCourseInstructor(course, session.user);

    const message = await CourseCommunityMessage.create({
      courseId: course._id,
      courseSlug: course.slug,
      parentId: parentMessage?._id,
      senderId: session.user.id,
      senderName: session.user.name ?? learnerEmail,
      senderEmail: learnerEmail,
      senderRole: session.user.role,
      senderImage: session.user.image ?? "",
      content,
      isInstructor,
      isPinned: Boolean(body?.isPinned && isInstructor && !parentMessage)
    });
    await Course.updateOne(
      { _id: course._id },
      {
        $inc: {
          commentCount: 1,
          ...(parentMessage ? { replyCount: 1 } : {})
        }
      }
    );
    revalidatePublicContent("course", course.slug);

    const viewer: CommunityViewer = {
      id: String(session.user.id ?? ""),
      email: learnerEmail,
      isInstructor
    };
    const author: CommunityAuthor = {
      _id: session.user.id,
      name: session.user.name,
      email: learnerEmail,
      profileImage: session.user.image
    };

    return jsonOk(
      serializeMessage(
        message.toObject(),
        viewer.id,
        new Set<string>(),
        [],
        new Map([[viewer.id, author]]),
        new Map([[viewer.email, author]]),
        viewer
      ),
      201
    );
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    await requireMongo();
    const session = await auth();
    if (!session?.user)
      return jsonOk({ error: "Authentication required." }, 401);

    const { courseId } = await params;
    const body = await readJson(request);
    const action = String(body?.action ?? "");
    const messageId = String(body?.messageId ?? "");

    if (!["toggle_like", "edit", "toggle_pin"].includes(action))
      return jsonOk({ error: "Unsupported community action." }, 422);
    if (!isValidObjectId(messageId))
      return jsonOk({ error: "Message is invalid." }, 422);

    const course = await Course.findOne(mongoIdOrSlug(courseId))
      .select("_id slug instructorId instructorName")
      .lean();
    if (!course) return jsonOk({ error: "Course not found." }, 404);

    const message = await CourseCommunityMessage.findOne({
      _id: messageId,
      ...activeMessageFilter(course._id)
    });
    if (!message) return jsonOk({ error: "Message not found." }, 404);

    const viewer: CommunityViewer = {
      id: String(session.user.id ?? ""),
      email: String(session.user.email ?? "").toLowerCase(),
      isInstructor: isCourseInstructor(course, session.user)
    };

    if (action === "edit") {
      if (!ownsMessage(message.toObject(), viewer)) {
        return jsonOk({ error: "You can only edit your own comments." }, 403);
      }
      const content = String(body?.content ?? "").trim();
      if (!content) {
        return jsonOk({ error: "A comment cannot be empty." }, 422);
      }
      if (content.length > 3000) {
        return jsonOk(
          { error: "Community messages must stay under 3000 characters." },
          422
        );
      }

      await CourseCommunityMessage.updateOne(
        { _id: message._id },
        { $set: { content, editedAt: new Date() } }
      );
      revalidatePublicContent("course", course.slug);
      return jsonOk({
        id: String(message._id),
        content,
        editedAt: new Date().toISOString()
      });
    }

    if (action === "toggle_pin") {
      if (!viewer.isInstructor || message.parentId) {
        return jsonOk(
          { error: "Only the course instructor can pin top-level comments." },
          403
        );
      }
      const isPinned = !Boolean(message.isPinned);
      await CourseCommunityMessage.updateOne(
        { _id: message._id },
        { $set: { isPinned, pinnedAt: isPinned ? new Date() : null } }
      );
      revalidatePublicContent("course", course.slug);
      return jsonOk({ id: String(message._id), isPinned });
    }

    const userId = userObjectId(session.user.id);
    if (!userId) return jsonOk({ error: "Authentication required." }, 401);
    await ensureLegacyMessageLikes(message.toObject());
    const existing = await CourseCommunityLike.findOne({
      messageId: message._id,
      userId
    })
      .select("_id")
      .lean();

    if (existing) {
      await CourseCommunityLike.deleteOne({ _id: existing._id });
    } else {
      await CourseCommunityLike.create({
        courseId: course._id,
        messageId: message._id,
        userId,
        userEmail: String(session.user.email ?? "").toLowerCase()
      });
    }
    const likeCount = await CourseCommunityLike.countDocuments({
      messageId: message._id
    });
    await CourseCommunityMessage.updateOne(
      { _id: message._id },
      { $set: { likeCount } }
    );

    return jsonOk({
      id: String(message._id),
      liked: !existing,
      likes: likeCount
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    await requireMongo();
    const session = await auth();
    if (!session?.user) {
      return jsonOk({ error: "Authentication required." }, 401);
    }

    const { courseId } = await params;
    const body = await readJson(request);
    const messageId = String(body?.messageId ?? "");
    if (!isValidObjectId(messageId)) {
      return jsonOk({ error: "Message is invalid." }, 422);
    }

    const course = await Course.findOne(mongoIdOrSlug(courseId))
      .select("_id slug instructorId instructorName")
      .lean();
    if (!course) return jsonOk({ error: "Course not found." }, 404);

    const message = await CourseCommunityMessage.findOne({
      _id: messageId,
      ...activeMessageFilter(course._id)
    });
    if (!message) return jsonOk({ error: "Message not found." }, 404);

    const viewer: CommunityViewer = {
      id: String(session.user.id ?? ""),
      email: String(session.user.email ?? "").toLowerCase(),
      isInstructor: isCourseInstructor(course, session.user)
    };
    if (!ownsMessage(message.toObject(), viewer)) {
      return jsonOk(
        { error: "You can only delete comments you wrote." },
        403
      );
    }

    const replyRecords = message.parentId
      ? []
      : await CourseCommunityMessage.find({
          courseId: course._id,
          parentId: message._id
        })
          .select("_id")
          .lean();
    const deletedIds = [message._id, ...replyRecords.map((reply) => reply._id)];

    await Promise.all([
      CourseCommunityLike.deleteMany({ messageId: { $in: deletedIds } }),
      CourseCommunityMessage.deleteMany({ _id: { $in: deletedIds } })
    ]);

    const [commentCount, replyCount] = await Promise.all([
      CourseCommunityMessage.countDocuments(activeMessageFilter(course._id)),
      CourseCommunityMessage.countDocuments({
        ...activeMessageFilter(course._id),
        parentId: { $exists: true, $ne: null }
      })
    ]);
    await Course.updateOne(
      { _id: course._id },
      { $set: { commentCount, replyCount } }
    );
    revalidatePublicContent("course", course.slug);

    return jsonOk({
      id: String(message._id),
      deletedIds: deletedIds.map(String),
      deletedCount: deletedIds.length
    });
  } catch (error) {
    return jsonError(error);
  }
}
