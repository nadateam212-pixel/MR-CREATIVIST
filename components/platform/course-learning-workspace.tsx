"use client";

import {
  type SyntheticEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import Link from "next/link";
import NextImage from "next/image";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Bookmark,
  BookOpen,
  CalendarDays,
  Captions,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  CreditCard,
  Download,
  FileText,
  GraduationCap,
  Heart,
  Image as ImageIcon,
  Lock,
  Maximize2,
  MessageCircle,
  MoreHorizontal,
  Pause,
  Pencil,
  Pin,
  Play,
  QrCode,
  RotateCcw,
  RotateCw,
  Settings2,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Star,
  SkipBack,
  SkipForward,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
  Unlock,
  Users,
  Video
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SafeImage } from "@/components/ui/safe-image";
import { certificatePdfPath } from "@/lib/certificate-url";
import {
  coursePreviewPlaybackAllowed,
  publicCoursePreviewSeconds,
  shouldGateCoursePreview
} from "@/lib/course-access";
import { courseImageForCategory } from "@/lib/course-media";
import {
  ABSOLUTE_MAX_COURSE_VIDEO_WATCH_SECONDS,
  courseVideoWatchRequirementSeconds,
  videoWatchProgressPercent
} from "@/lib/course-tracking";
import {
  advanceAutomaticWatchClock,
  clampCourseWatchSeconds,
  courseWatchStorageKey,
  mergeCourseWatchSeconds,
  parseCourseWatchCache,
  serializeCourseWatchCache
} from "@/lib/course-watch-progress";
import {
  chapterTrackedProgress,
  isCourseLessonAccessible,
  nextSequentialLessonKey
} from "@/lib/course-sequencing";
import { videoSourceForUrl } from "@/lib/video-sources";

type CourseResource = {
  label: string;
  title?: string;
  type?: string;
  url: string;
  downloadable?: boolean;
  accessRule?: "enrolled" | "free" | string;
};

type CourseLesson = {
  key: string;
  title: string;
  type:
    | "video"
    | "article"
    | "image"
    | "quiz"
    | "assignment"
    | "download"
    | string;
  durationMinutes: number;
  durationSeconds?: number;
  videoUrl?: string;
  imageUrl?: string;
  quizQuestions?: {
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
  }[];
  resources: CourseResource[];
  isPreview: boolean;
  previewStartSeconds?: number;
  previewEndSeconds?: number;
  summary: string;
};

type CourseModule = {
  key: string;
  title: string;
  description: string;
  lessons: CourseLesson[];
};

type FlatLesson = CourseLesson & {
  moduleKey: string;
  moduleTitle: string;
  moduleIndex: number;
  lessonIndex: number;
};

type CourseStructure = {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  instructor: string;
  instructorId?: string;
  instructorImage?: string;
  instructorVerified?: boolean;
  instructorLabel?: string;
  level: string;
  category: string;
  certificate: string;
  pricingType?: string;
  accessType?: string;
  previewType?: string;
  defaultPreviewDuration?: number;
  previewApplyTo?: string;
  paywallMessage?: string;
  previewVideoUrl?: string;
  likes?: number;
  rating?: number;
  enrolledCount?: number;
  shareCount?: number;
  commentCount?: number;
  replyCount?: number;
  image?: string;
  outcomes: string[];
  tools: string[];
  resources?: CourseResource[];
  modules: CourseModule[];
  flatLessons: FlatLesson[];
  totalLessons: number;
  totalMinutes: number;
  publishedAt?: string | null;
  updatedAt?: string | null;
};

type LearningProgressSnapshot = {
  completedLessonKeys: string[];
  currentLessonKey: string;
  progressPercent: number;
  status: string;
  certificateIssuedAt?: string | null;
  events: {
    lessonKey?: string;
    lessonTitle?: string;
    moduleTitle?: string;
    action: string;
    seconds?: number;
    score?: number;
    createdAt?: string;
  }[];
  studySecondsByLesson?: Record<string, number>;
  lessonPositions?: Record<string, number>;
  watchedSecondsByLesson?: Record<string, number>;
  studySecondsByModule?: Record<string, number>;
  moduleRequiredSeconds?: Record<string, number>;
  totalStudySeconds?: number;
  quizAttempts?: Record<
    string,
    { score: number; passed: boolean; at?: string }
  >;
};

type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
};

type CertificateResult = {
  courseSlug: string;
  courseTitle: string;
  verificationCode: string;
  issuedAt: string;
  template: string;
};

type QuizResult = {
  score: number;
  correct: number;
  total: number;
  passingScore: number;
  passed: boolean;
  corrections: {
    id: string;
    selectedIndex: number | null;
    correctIndex: number;
    correctAnswer: string;
    explanation?: string;
  }[];
};

type CommunityMessage = {
  id: string;
  parentId?: string | null;
  senderId: string;
  senderName: string;
  senderRole?: string;
  senderImage?: string;
  content: string;
  likes?: number;
  liked?: boolean;
  replies?: CommunityMessage[];
  replyCount?: number;
  isInstructor?: boolean;
  isPinned?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canPin?: boolean;
  editedAt?: string;
  createdAt?: string;
};

type CourseEngagement = {
  likes: number;
  liked: boolean;
  shareCount: number;
  comments: number;
  replies: number;
  commentCount: number;
  rating: number;
  ratingCount: number;
  userRating: number;
};

function embeddedVideoClass() {
  return "absolute inset-0 h-full w-full border-0";
}

function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

function formatClock(seconds: number) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const rest = safeSeconds % 60;

  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function compactCount(value: number) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(Math.max(0, value));
}

function formatCourseDate(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

function communityInitials(name: string) {
  const parts = String(name ?? "Learner")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  return (parts.map((part) => part[0]).join("") || "L").toUpperCase();
}

function CommunityAvatar({
  name,
  image,
  size = "md"
}: {
  name: string;
  image?: string | null;
  size?: "sm" | "md";
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(image && !imageFailed);
  const sizeClass = size === "sm" ? "size-8 text-[0.65rem]" : "size-10 text-xs";

  return (
    <span
      className={`relative grid ${sizeClass} shrink-0 place-items-center overflow-hidden rounded-full bg-[hsl(var(--primary))]/12 font-black text-[hsl(var(--primary))] ring-1 ring-[hsl(var(--primary))]/15`}
      aria-label={`${name} profile photo`}
    >
      {showImage ? (
        <NextImage
          src={String(image)}
          alt=""
          fill
          sizes={size === "sm" ? "32px" : "40px"}
          className="object-cover"
          unoptimized
          onError={() => setImageFailed(true)}
        />
      ) : (
        communityInitials(name)
      )}
    </span>
  );
}

function formatCommunityDate(value?: string) {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";

  const elapsedSeconds = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 1000)
  );
  if (elapsedSeconds < 60) return "Just now";
  if (elapsedSeconds < 3600) return `${Math.floor(elapsedSeconds / 60)}m ago`;
  if (elapsedSeconds < 86_400)
    return `${Math.floor(elapsedSeconds / 3600)}h ago`;
  if (elapsedSeconds < 604_800)
    return `${Math.floor(elapsedSeconds / 86_400)}d ago`;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() === new Date().getFullYear() ? undefined : "numeric"
  });
}

function communityTotal(items: CommunityMessage[]) {
  return items.reduce(
    (total, item) => total + 1 + (item.replies?.length ?? 0),
    0
  );
}

function updateCommunityLike(
  items: CommunityMessage[],
  messageId: string,
  liked: boolean,
  likes: number
): CommunityMessage[] {
  return items.map((item) => {
    if (item.id === messageId) return { ...item, liked, likes };

    return {
      ...item,
      replies: item.replies?.length
        ? updateCommunityLike(item.replies, messageId, liked, likes)
        : item.replies
    };
  });
}

function updateCommunityMessage(
  items: CommunityMessage[],
  messageId: string,
  patch: Partial<CommunityMessage>
): CommunityMessage[] {
  return items.map((item) => {
    if (item.id === messageId) return { ...item, ...patch };

    return {
      ...item,
      replies: item.replies?.length
        ? updateCommunityMessage(item.replies, messageId, patch)
        : item.replies
    };
  });
}

function removeCommunityMessage(
  items: CommunityMessage[],
  messageId: string
): CommunityMessage[] {
  return items
    .filter((item) => item.id !== messageId)
    .map((item) => {
      const replies = item.replies?.filter((reply) => reply.id !== messageId);
      return replies?.length !== item.replies?.length
        ? { ...item, replies, replyCount: replies?.length ?? 0 }
        : item;
    });
}

function findCommunityMessage(
  items: CommunityMessage[],
  messageId: string
): CommunityMessage | null {
  for (const item of items) {
    if (item.id === messageId) return item;
    const reply = item.replies?.find((replyItem) => replyItem.id === messageId);
    if (reply) return reply;
  }

  return null;
}

function optimisticCommunityLike(items: CommunityMessage[], messageId: string) {
  const target = findCommunityMessage(items, messageId);
  if (!target) return items;

  const liked = !Boolean(target.liked);
  const likes = Math.max(0, Number(target.likes ?? 0) + (liked ? 1 : -1));

  return updateCommunityLike(items, messageId, liked, likes);
}

function lessonIcon(type: string) {
  if (type === "video") return Video;
  if (type === "image") return ImageIcon;
  if (type === "article") return FileText;
  if (type === "quiz") return ClipboardCheck;
  if (type === "assignment") return GraduationCap;
  if (type === "download") return Download;

  return BookOpen;
}

function certificatePdfUrl(certificate: CertificateResult, download = false) {
  return certificatePdfPath(certificate.verificationCode, download);
}

function fallbackQuizQuestions(
  course: CourseStructure,
  lesson?: FlatLesson
): QuizQuestion[] {
  if (lesson?.quizQuestions?.length) {
    return lesson.quizQuestions.map((question, index) => ({
      id: question.id || `lesson-question-${index}`,
      question: question.question,
      options: question.options,
      correctIndex: question.correctIndex
    }));
  }

  const seeds = course.outcomes.length
    ? course.outcomes
    : ["Apply the lesson", "Complete the practice", "Verify your result"];

  return seeds.slice(0, 4).map((outcome, index) => ({
    id: `fallback-${index}`,
    question: `Which action best proves "${outcome}"?`,
    options: [
      `Apply ${outcome.toLowerCase()} in a project`,
      "Skip practice",
      "Memorize only the title"
    ],
    correctIndex: 0
  }));
}

function parsePlayerMessage(data: unknown) {
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  return typeof data === "object" && data !== null
    ? (data as Record<string, unknown>)
    : null;
}

export function CourseLearningWorkspace({
  course,
  initialProgress,
  enrolled = true,
  learnerKey
}: {
  course: CourseStructure;
  initialProgress: LearningProgressSnapshot;
  enrolled?: boolean;
  learnerName: string;
  learnerKey: string;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const firstLessonKey = course.flatLessons[0]?.key ?? "";
  const initialActiveKey = initialProgress.currentLessonKey || firstLessonKey;
  const initialResumeSecond = Math.max(
    0,
    Number(initialProgress.lessonPositions?.[initialActiveKey] ?? 0)
  );
  const initialWatchedSecond = Math.max(
    0,
    Number(initialProgress.watchedSecondsByLesson?.[initialActiveKey] ?? 0)
  );
  const [completedLessonKeys, setCompletedLessonKeys] = useState(
    initialProgress.completedLessonKeys ?? []
  );
  const [activeKey, setActiveKey] = useState(initialActiveKey);
  const [serverProgressPercent, setServerProgressPercent] = useState(
    initialProgress.progressPercent ?? 0
  );
  const [savingKey, setSavingKey] = useState("");
  const [message, setMessage] = useState("");
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [assignmentDraft, setAssignmentDraft] = useState("");
  const [assignmentSubmitting, setAssignmentSubmitting] = useState(false);
  const [certificate, setCertificate] = useState<CertificateResult | null>(
    null
  );
  const [studySecondsByLesson, setStudySecondsByLesson] = useState<
    Record<string, number>
  >(initialProgress.studySecondsByLesson ?? {});
  const [lessonPositions, setLessonPositions] = useState<
    Record<string, number>
  >(initialProgress.lessonPositions ?? {});
  const [watchedSecondsByLesson, setWatchedSecondsByLesson] = useState<
    Record<string, number>
  >(initialProgress.watchedSecondsByLesson ?? {});
  const [activeStudySeconds, setActiveStudySeconds] = useState(0);
  const [communityMessages, setCommunityMessages] = useState<
    CommunityMessage[]
  >([]);
  const [communityDraft, setCommunityDraft] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingTo, setReplyingTo] = useState("");
  const [expandedReplyThreads, setExpandedReplyThreads] = useState<Set<string>>(
    () => new Set()
  );
  const [communitySort, setCommunitySort] = useState<"newest" | "top">(
    "newest"
  );
  const [communityLoading, setCommunityLoading] = useState(false);
  const [communityError, setCommunityError] = useState("");
  const [communityActionKey, setCommunityActionKey] = useState("");
  const [editingCommunityId, setEditingCommunityId] = useState("");
  const [editingCommunityDraft, setEditingCommunityDraft] = useState("");
  const [hasFullCourseAccess, setHasFullCourseAccess] = useState(enrolled);
  const [engagement, setEngagement] = useState<CourseEngagement>({
    likes: Number(course.likes ?? 0),
    liked: false,
    shareCount: Number(course.shareCount ?? 0),
    comments: Math.max(
      0,
      Number(course.commentCount ?? 0) - Number(course.replyCount ?? 0)
    ),
    replies: Number(course.replyCount ?? 0),
    commentCount: Number(course.commentCount ?? 0),
    rating: Number(course.rating ?? 0),
    ratingCount: 0,
    userRating: 0
  });
  const [engagementLoading, setEngagementLoading] = useState(false);
  const [ratingHover, setRatingHover] = useState(0);
  const [ratingSaving, setRatingSaving] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [savedCourse, setSavedCourse] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const playerFrameRef = useRef<HTMLDivElement | null>(null);
  const vimeoRef = useRef<HTMLIFrameElement | null>(null);
  const youtubeRef = useRef<HTMLIFrameElement | null>(null);
  const commentsSectionRef = useRef<HTMLDivElement | null>(null);
  const communityInputRef = useRef<HTMLTextAreaElement | null>(null);
  const studyDeltaRef = useRef(0);
  const watchedSecondsByLessonRef = useRef(
    initialProgress.watchedSecondsByLesson ?? {}
  );
  const automaticWatchTickAtRef = useRef<number | null>(null);
  const maxWatchedSecondRef = useRef(initialWatchedSecond);
  const lastMediaSecondRef = useRef(initialResumeSecond);
  const lastSavedPositionRef = useRef(initialResumeSecond);
  const lastSavedWatchedRef = useRef(initialWatchedSecond);
  const completionInFlightRef = useRef("");
  const [mediaPlaying, setMediaPlaying] = useState(false);
  const [mediaSeconds, setMediaSeconds] = useState(initialResumeSecond);
  const [mediaDuration, setMediaDuration] = useState(0);
  const [mediaMuted, setMediaMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [playerSettingsOpen, setPlayerSettingsOpen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [chaptersOpen, setChaptersOpen] = useState(true);
  const [paywallRequested, setPaywallRequested] = useState(false);
  const [paywallReason, setPaywallReason] = useState<"next" | "lesson">("next");
  const vimeoNonce = 0;
  const [previewElapsedSeconds, setPreviewElapsedSeconds] = useState(0);
  const accessType =
    course.accessType ??
    (course.pricingType === "subscription" || course.pricingType === "manual"
      ? "subscription"
      : course.pricingType === "free"
        ? "free"
        : "paid");
  const isFreeCourse = accessType === "free";
  const trackingEnabled = hasFullCourseAccess;
  const previewLesson =
    course.flatLessons.find((lesson) => lesson.key === activeKey) ??
    course.flatLessons[0];
  const previewType = String(course.previewType ?? "smart").toLowerCase();
  const previewGateActive = shouldGateCoursePreview({
    enrolled: hasFullCourseAccess,
    accessType
  });
  const activeIndexForAccess = course.flatLessons.findIndex(
    (lesson) => lesson.key === activeKey
  );
  const previewPlaybackAllowed = coursePreviewPlaybackAllowed({
    enrolled: hasFullCourseAccess,
    accessType,
    previewType,
    lessonIsPreview: previewLesson?.isPreview,
    isFirstLesson: activeIndexForAccess <= 0,
    applyTo: course.previewApplyTo
  });
  const timedPreviewActive =
    previewGateActive && !isFreeCourse && previewPlaybackAllowed;
  const previewSecondsLimit = publicCoursePreviewSeconds({
    lessonPreviewStartSeconds: previewLesson?.previewStartSeconds,
    lessonPreviewEndSeconds: previewLesson?.previewEndSeconds,
    courseDefaultSeconds: course.defaultPreviewDuration,
    fallbackSeconds: process.env.NEXT_PUBLIC_COURSE_PREVIEW_SECONDS
  });
  const previewBlocked =
    timedPreviewActive && previewElapsedSeconds >= previewSecondsLimit;
  const paywallVisible =
    previewGateActive && (previewBlocked || paywallRequested);
  const watchStorageKey = useMemo(
    () => courseWatchStorageKey(course.slug, learnerKey),
    [course.slug, learnerKey]
  );
  const watchLimitsByLesson = useMemo(
    () =>
      Object.fromEntries(
        course.flatLessons
          .filter((lesson) => lesson.type === "video")
          .map((lesson) => [
            lesson.key,
            ABSOLUTE_MAX_COURSE_VIDEO_WATCH_SECONDS
          ])
      ),
    [course.flatLessons]
  );
  const writeWatchCache = useCallback(
    (secondsByLesson: Record<string, number>) => {
      try {
        window.localStorage.setItem(
          watchStorageKey,
          serializeCourseWatchCache(
            clampCourseWatchSeconds(secondsByLesson, watchLimitsByLesson)
          )
        );
      } catch {
        // Server checkpoints remain authoritative if browser storage is blocked.
      }
    },
    [watchLimitsByLesson, watchStorageKey]
  );

  useEffect(() => {
    let cachedSeconds: Record<string, number> = {};
    try {
      cachedSeconds = parseCourseWatchCache(
        window.localStorage.getItem(watchStorageKey)
      );
    } catch {
      cachedSeconds = {};
    }

    const mergedSeconds = clampCourseWatchSeconds(
      mergeCourseWatchSeconds(
        initialProgress.watchedSecondsByLesson,
        watchedSecondsByLessonRef.current,
        cachedSeconds
      ),
      watchLimitsByLesson
    );
    watchedSecondsByLessonRef.current = mergedSeconds;
    setWatchedSecondsByLesson(mergedSeconds);
    maxWatchedSecondRef.current = Math.max(
      maxWatchedSecondRef.current,
      Number(mergedSeconds[initialActiveKey] ?? 0)
    );
    writeWatchCache(mergedSeconds);

    function handleStorage(event: StorageEvent) {
      if (event.key !== watchStorageKey || !event.newValue) return;

      const nextSeconds = clampCourseWatchSeconds(
        mergeCourseWatchSeconds(
          watchedSecondsByLessonRef.current,
          parseCourseWatchCache(event.newValue)
        ),
        watchLimitsByLesson
      );
      watchedSecondsByLessonRef.current = nextSeconds;
      setWatchedSecondsByLesson(nextSeconds);
      maxWatchedSecondRef.current = Math.max(
        maxWatchedSecondRef.current,
        Number(nextSeconds[activeKey] ?? 0)
      );
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [
    activeKey,
    initialActiveKey,
    initialProgress.watchedSecondsByLesson,
    watchLimitsByLesson,
    watchStorageKey,
    writeWatchCache
  ]);

  useEffect(() => {
    if (hasFullCourseAccess || !session?.user?.email) return undefined;

    let active = true;

    async function refreshCourseAccess() {
      try {
        const enrollmentResponse = await fetch(
          `/api/enrollments?courseId=${encodeURIComponent(course.slug)}`,
          { cache: "no-store" }
        );
        const enrollmentPayload = await enrollmentResponse
          .json()
          .catch(() => ({}));
        if (!active || !enrollmentResponse.ok || !enrollmentPayload.item)
          return;

        setHasFullCourseAccess(true);

        const progressResponse = await fetch(
          `/api/courses/${encodeURIComponent(course.slug)}/progress?mine=1`,
          { cache: "no-store" }
        );
        const progressPayload = await progressResponse.json().catch(() => ({}));
        if (!active || !progressResponse.ok || !progressPayload.progress)
          return;

        const savedProgress =
          progressPayload.progress as LearningProgressSnapshot;
        setCompletedLessonKeys(savedProgress.completedLessonKeys ?? []);
        setServerProgressPercent(savedProgress.progressPercent ?? 0);
        setStudySecondsByLesson(savedProgress.studySecondsByLesson ?? {});
        setLessonPositions(savedProgress.lessonPositions ?? {});
        const mergedWatchedSeconds = clampCourseWatchSeconds(
          mergeCourseWatchSeconds(
            watchedSecondsByLessonRef.current,
            savedProgress.watchedSecondsByLesson
          ),
          watchLimitsByLesson
        );
        watchedSecondsByLessonRef.current = mergedWatchedSeconds;
        setWatchedSecondsByLesson(mergedWatchedSeconds);
        writeWatchCache(mergedWatchedSeconds);
        if (savedProgress.currentLessonKey) {
          setActiveKey(savedProgress.currentLessonKey);
        }
      } catch {
        // The server-rendered access result remains authoritative if this
        // lightweight stale-navigation recovery check is unavailable.
      }
    }

    void refreshCourseAccess();
    return () => {
      active = false;
    };
  }, [
    course.slug,
    hasFullCourseAccess,
    session?.user?.email,
    watchLimitsByLesson,
    writeWatchCache
  ]);

  const completedSet = useMemo(
    () => new Set(completedLessonKeys),
    [completedLessonKeys]
  );
  const completedLessonCount = course.flatLessons.filter((lesson) =>
    completedSet.has(lesson.key)
  ).length;
  const completedPercent = course.totalLessons
    ? Math.round((completedLessonCount / course.totalLessons) * 100)
    : 0;
  const remainingLessonCount = Math.max(
    0,
    course.totalLessons - completedLessonCount
  );
  const progressPercent = Math.min(
    100,
    Math.max(serverProgressPercent, completedPercent)
  );
  const remainingProgressPercent = Math.max(0, 100 - progressPercent);
  const sortedCommunityMessages = useMemo(() => {
    return [...communityMessages].sort((left, right) => {
      if (Boolean(left.isPinned) !== Boolean(right.isPinned)) {
        return left.isPinned ? -1 : 1;
      }

      if (communitySort === "top") {
        const likeDifference =
          Number(right.likes ?? 0) - Number(left.likes ?? 0);
        if (likeDifference) return likeDifference;
      }

      return (
        new Date(right.createdAt ?? 0).getTime() -
        new Date(left.createdAt ?? 0).getTime()
      );
    });
  }, [communityMessages, communitySort]);
  const activeLesson =
    course.flatLessons.find((lesson) => lesson.key === activeKey) ??
    course.flatLessons[0];
  const visibleLessonResources = (activeLesson?.resources ?? []).filter(
    (resource) => hasFullCourseAccess || resource.accessRule === "free"
  );
  const visibleCourseResources = (course.resources ?? []).filter(
    (resource) => hasFullCourseAccess || resource.accessRule === "free"
  );
  const activeIndex = course.flatLessons.findIndex(
    (lesson) => lesson.key === activeLesson?.key
  );
  const previousLesson =
    activeIndex > 0 ? course.flatLessons[activeIndex - 1] : null;
  const nextLesson =
    activeIndex >= 0 ? (course.flatLessons[activeIndex + 1] ?? null) : null;
  const effectiveStudySecondsByLesson = {
    ...studySecondsByLesson,
    ...(activeLesson
      ? {
          [activeLesson.key]:
            (studySecondsByLesson[activeLesson.key] ?? 0) + activeStudySeconds
        }
      : {})
  };
  const allComplete =
    progressPercent >= 100 &&
    course.modules.every((module) => {
      const lessonsComplete = module.lessons.every((lesson) =>
        completedSet.has(lesson.key)
      );

      return lessonsComplete;
    });
  const activeVideoSource = useMemo(() => {
    return videoSourceForUrl(
      previewGateActive &&
        ["custom", "timed"].includes(previewType) &&
        course.previewVideoUrl
        ? course.previewVideoUrl
        : previewPlaybackAllowed
          ? activeLesson?.videoUrl
          : undefined,
      {
        controls: false,
        nonce: vimeoNonce,
        playerId: `mrc-vimeo-${activeLesson?.key ?? "lesson"}`,
        origin:
          typeof window === "undefined" ? undefined : window.location.origin
      }
    );
  }, [
    activeLesson?.key,
    activeLesson?.videoUrl,
    course.previewVideoUrl,
    previewGateActive,
    previewPlaybackAllowed,
    previewType,
    vimeoNonce
  ]);
  const videoRequiredSeconds = useCallback(
    (lesson: FlatLesson | null | undefined = activeLesson) => {
      if (!lesson || lesson.type !== "video") return 0;

      const measuredSeconds =
        lesson.key === activeLesson?.key ? Math.floor(mediaDuration) : 0;
      return courseVideoWatchRequirementSeconds({
        measuredDurationSeconds: measuredSeconds,
        durationMinutes: lesson.durationMinutes
      });
    },
    [activeLesson, mediaDuration]
  );
  const activeVideoRequiredSeconds = videoRequiredSeconds(activeLesson);
  const activeWatchedSeconds = activeLesson
    ? Number(watchedSecondsByLesson[activeLesson.key] ?? 0)
    : 0;
  const activeLessonProgressPercent =
    activeLesson?.type === "video"
      ? videoWatchProgressPercent({
          completed: completedSet.has(activeLesson.key),
          watchedSeconds: activeWatchedSeconds,
          requiredSeconds: activeVideoRequiredSeconds
        })
      : completedSet.has(activeLesson?.key ?? "")
        ? 100
        : 0;
  const activeAdvanceReady = Boolean(
    activeLesson &&
    (completedSet.has(activeLesson.key) ||
      (activeLesson.type === "video"
        ? activeLessonProgressPercent >= 100
        : !["quiz", "assignment"].includes(activeLesson.type)))
  );
  const videoWatchRemainingSeconds = Math.max(
    0,
    activeVideoRequiredSeconds - activeWatchedSeconds
  );
  const stopMedia = useCallback(() => {
    videoRef.current?.pause();
    if (activeVideoSource.provider === "youtube") {
      youtubeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func: "pauseVideo", args: [] }),
        "https://www.youtube-nocookie.com"
      );
    } else if (activeVideoSource.provider === "vimeo") {
      vimeoRef.current?.contentWindow?.postMessage(
        JSON.stringify({ method: "pause" }),
        "https://player.vimeo.com"
      );
    } else if (iframeRef.current && activeVideoSource.embedUrl) {
      iframeRef.current.src = activeVideoSource.embedUrl;
    }
  }, [activeVideoSource.embedUrl, activeVideoSource.provider]);

  function requestPaywall(reason: "next" | "lesson") {
    if (!previewGateActive) return;
    setPaywallReason(reason);
    setPaywallRequested(true);
    stopMedia();
    setMediaPlaying(false);
    setMessage(
      isFreeCourse
        ? "Enroll free to continue learning and save progress."
        : "Enroll or pay to unlock the complete course."
    );
  }

  useEffect(() => {
    if (!timedPreviewActive || previewBlocked || !mediaPlaying)
      return undefined;

    const timer = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      setPreviewElapsedSeconds((current) =>
        Math.min(previewSecondsLimit, current + 1)
      );
    }, 1000);

    return () => window.clearInterval(timer);
  }, [mediaPlaying, previewBlocked, previewSecondsLimit, timedPreviewActive]);

  useEffect(() => {
    if (!previewBlocked) return;
    stopMedia();
    const timer = window.setTimeout(() => setMediaPlaying(false), 0);
    return () => window.clearTimeout(timer);
  }, [previewBlocked, stopMedia]);

  function lessonUnlocked(key: string, completed = completedSet) {
    const lesson = course.flatLessons.find((item) => item.key === key);
    if (!lesson) return false;

    if (previewGateActive) return key === activeKey && previewPlaybackAllowed;

    const lessonIndex = course.flatLessons.findIndex(
      (item) => item.key === key
    );
    const isReadyImmediateNext =
      hasFullCourseAccess &&
      lessonIndex === activeIndex + 1 &&
      activeAdvanceReady;

    return (
      isReadyImmediateNext ||
      isCourseLessonAccessible({
        lessons: course.flatLessons,
        lessonKey: key,
        completedLessonKeys: completed,
        enrolled: hasFullCourseAccess,
        previewAllowed: false
      })
    );
  }

  function nextAvailableLesson(
    completed: Set<string>,
    fallbackKey = activeLesson?.key ?? firstLessonKey
  ) {
    return (
      nextSequentialLessonKey(course.flatLessons, completed) || fallbackKey
    );
  }

  function activateLesson(key: string) {
    const savedPosition = Math.max(0, Number(lessonPositions[key] ?? 0));
    setActiveKey(key);
    setMediaPlaying(false);
    setMediaSeconds(savedPosition);
    setMediaDuration(0);
    setCaptionsEnabled(false);
    setPlayerSettingsOpen(false);
    setActiveStudySeconds(0);
    maxWatchedSecondRef.current = Math.max(
      0,
      Number(watchedSecondsByLessonRef.current[key] ?? 0)
    );
    lastMediaSecondRef.current = savedPosition;
    lastSavedPositionRef.current = savedPosition;
    lastSavedWatchedRef.current = maxWatchedSecondRef.current;
    studyDeltaRef.current = 0;
    setQuizResult(null);
  }

  const recordAutomaticStudySeconds = useCallback(
    (elapsedSeconds: number) => {
      const seconds = Math.max(0, Math.floor(elapsedSeconds));
      if (!activeLesson || !trackingEnabled || seconds <= 0) return;

      setActiveStudySeconds((current) => current + seconds);
      studyDeltaRef.current += seconds;

      if (
        activeLesson.type !== "video" ||
        completedSet.has(activeLesson.key) ||
        activeVideoRequiredSeconds <= 0
      ) {
        return;
      }

      const previousSeconds = Math.max(
        0,
        Number(watchedSecondsByLessonRef.current[activeLesson.key] ?? 0)
      );
      const nextSeconds = Math.min(
        activeVideoRequiredSeconds,
        previousSeconds + seconds
      );
      if (nextSeconds <= previousSeconds) return;

      const nextMap = {
        ...watchedSecondsByLessonRef.current,
        [activeLesson.key]: nextSeconds
      };
      watchedSecondsByLessonRef.current = nextMap;
      maxWatchedSecondRef.current = Math.max(
        maxWatchedSecondRef.current,
        nextSeconds
      );
      setWatchedSecondsByLesson(nextMap);
      writeWatchCache(nextMap);
    },
    [
      activeLesson,
      activeVideoRequiredSeconds,
      completedSet,
      trackingEnabled,
      writeWatchCache
    ]
  );

  const settleAutomaticWatchClock = useCallback(
    (stop = false) => {
      const now = Date.now();
      const shouldTrack =
        !stop &&
        trackingEnabled &&
        (activeLesson?.type !== "video" || mediaPlaying) &&
        document.visibilityState === "visible";
      const clock = advanceAutomaticWatchClock(
        automaticWatchTickAtRef.current,
        now,
        shouldTrack
      );
      if (clock.elapsedSeconds > 0) {
        recordAutomaticStudySeconds(clock.elapsedSeconds);
      }
      automaticWatchTickAtRef.current = clock.nextTickAt;
    },
    [
      activeLesson?.type,
      mediaPlaying,
      recordAutomaticStudySeconds,
      trackingEnabled
    ]
  );

  useEffect(() => {
    if (!activeLesson) return undefined;

    function startOrResumeTracking() {
      settleAutomaticWatchClock(false);
    }

    function pauseTracking() {
      settleAutomaticWatchClock(true);
    }

    startOrResumeTracking();
    const timer = window.setInterval(startOrResumeTracking, 500);
    window.addEventListener("focus", startOrResumeTracking);
    window.addEventListener("blur", pauseTracking);
    window.addEventListener("pagehide", pauseTracking);
    document.addEventListener("visibilitychange", startOrResumeTracking);

    return () => {
      pauseTracking();
      window.clearInterval(timer);
      window.removeEventListener("focus", startOrResumeTracking);
      window.removeEventListener("blur", pauseTracking);
      window.removeEventListener("pagehide", pauseTracking);
      document.removeEventListener("visibilitychange", startOrResumeTracking);
    };
  }, [activeLesson, settleAutomaticWatchClock]);

  async function persistLesson(
    lesson: FlatLesson,
    action: LearningProgressSnapshot["events"][number]["action"],
    options: {
      seconds?: number;
      score?: number;
      complete?: boolean;
      position?: number;
      watchedSeconds?: number;
      duration?: number;
      silent?: boolean;
      keepalive?: boolean;
      advance?: boolean;
    } = {}
  ) {
    if (!trackingEnabled) {
      if (previewGateActive && (previewBlocked || options.complete !== false)) {
        setPreviewElapsedSeconds(previewSecondsLimit);
      }
      const trackingMessage = isFreeCourse
        ? "Enroll free to continue and save your learning progress."
        : "Unlock this course to continue learning and save progress.";
      setMessage(trackingMessage);
      toast.message(trackingMessage);

      return {
        completedLessonKeys,
        currentLessonKey: lesson.key,
        progressPercent,
        status: "preview",
        events: []
      };
    }

    if (!options.silent) {
      setSavingKey(lesson.key);
      setMessage("");
    }
    const shouldComplete = options.complete !== false;
    const optimisticCompleted = new Set(completedLessonKeys);
    if (shouldComplete) optimisticCompleted.add(lesson.key);
    const shouldAdvance = shouldComplete && options.advance === true;
    const optimisticNextKey = shouldAdvance
      ? nextAvailableLesson(optimisticCompleted, lesson.key)
      : lesson.key;

    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/progress`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: options.keepalive === true,
          body: JSON.stringify({
            lessonKey: lesson.key,
            currentLessonKey:
              shouldAdvance || action === "viewed"
                ? optimisticNextKey
                : undefined,
            action,
            seconds: options.seconds,
            position: options.position,
            watchedSeconds: options.watchedSeconds,
            duration: options.duration,
            score: options.score
          })
        }
      );
      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error ?? "Progress could not be saved.");
      }

      setCompletedLessonKeys(data.progress.completedLessonKeys ?? []);
      setServerProgressPercent(data.progress.progressPercent ?? 0);
      setStudySecondsByLesson(
        data.progress.studySecondsByLesson ?? studySecondsByLesson
      );
      setLessonPositions(data.progress.lessonPositions ?? lessonPositions);
      const mergedWatchedSeconds = clampCourseWatchSeconds(
        mergeCourseWatchSeconds(
          watchedSecondsByLessonRef.current,
          data.progress.watchedSecondsByLesson
        ),
        watchLimitsByLesson
      );
      watchedSecondsByLessonRef.current = mergedWatchedSeconds;
      setWatchedSecondsByLesson(mergedWatchedSeconds);
      maxWatchedSecondRef.current = Math.max(
        maxWatchedSecondRef.current,
        Number(mergedWatchedSeconds[lesson.key] ?? 0)
      );
      writeWatchCache(mergedWatchedSeconds);
      if (data.certificate) setCertificate(data.certificate);
      if (shouldAdvance) {
        activateLesson(data.progress.currentLessonKey || optimisticNextKey);
      }
      if (!options.silent)
        setMessage(
          options.complete === false
            ? "Activity saved."
            : "Lesson completed and saved."
        );
      if (options.complete !== false && !options.silent) {
        toast.success("Lesson completed and saved.");
      }

      return data.progress as LearningProgressSnapshot;
    } catch (error) {
      const detail = error instanceof Error ? error.message : "";
      const serverRejected =
        /enroll|payment|community|previous|required lesson|watch the full|quiz|assignment|permission|authentication/i.test(
          detail
        );
      if (serverRejected) {
        if (!options.silent) {
          setMessage(detail);
          toast.error(detail);
        }
        return {
          completedLessonKeys,
          currentLessonKey: activeKey,
          progressPercent,
          status: initialProgress.status,
          events: initialProgress.events
        };
      }

      const nextCompletedKeys = Array.from(optimisticCompleted);
      const nextPercent = course.totalLessons
        ? Math.round((nextCompletedKeys.length / course.totalLessons) * 100)
        : 0;

      setCompletedLessonKeys(nextCompletedKeys);
      setStudySecondsByLesson((current) => ({
        ...current,
        [lesson.key]: (current[lesson.key] ?? 0) + Number(options.seconds ?? 0)
      }));
      if (typeof options.position === "number") {
        setLessonPositions((current) => ({
          ...current,
          [lesson.key]: Math.max(0, Math.floor(options.position ?? 0))
        }));
      }
      if (typeof options.watchedSeconds === "number") {
        const mergedWatchedSeconds = clampCourseWatchSeconds(
          mergeCourseWatchSeconds(watchedSecondsByLessonRef.current, {
            [lesson.key]: Math.floor(options.watchedSeconds ?? 0)
          }),
          watchLimitsByLesson
        );
        watchedSecondsByLessonRef.current = mergedWatchedSeconds;
        setWatchedSecondsByLesson(mergedWatchedSeconds);
        writeWatchCache(mergedWatchedSeconds);
      }
      setServerProgressPercent(nextPercent);
      if (shouldAdvance) {
        activateLesson(optimisticNextKey);
      }
      const nextMessage = shouldComplete
        ? "Lesson completed locally. The course will sync when the database record is available."
        : error instanceof Error
          ? error.message
          : "Activity could not be saved.";
      if (!options.silent) setMessage(nextMessage);
      if (shouldComplete && !options.silent) {
        toast.success("Lesson completed locally.");
      } else if (error instanceof Error && !options.silent) {
        toast.error(error.message);
      }
      return {
        completedLessonKeys: nextCompletedKeys,
        currentLessonKey: optimisticNextKey,
        progressPercent: nextPercent,
        status: nextPercent >= 100 ? "completed" : "active",
        events: []
      };
    } finally {
      if (!options.silent) setSavingKey("");
    }
  }

  async function openLesson(lesson: FlatLesson) {
    if (previewGateActive && lesson.key !== activeKey) {
      requestPaywall("lesson");
      return;
    }

    if (previewBlocked) {
      requestPaywall("lesson");
      return;
    }

    if (!lessonUnlocked(lesson.key)) return;

    const openingImmediateNext = nextLesson?.key === lesson.key;
    if (
      openingImmediateNext &&
      trackingEnabled &&
      activeLesson &&
      !completedSet.has(activeLesson.key)
    ) {
      if (!activeAdvanceReady) {
        const nextMessage = `Keep watching this lesson. About ${formatClock(videoWatchRemainingSeconds)} of valid learning time remains.`;
        setMessage(nextMessage);
        toast.message(nextMessage);
        return;
      }

      const completionAction =
        activeLesson.type === "video"
          ? "watched"
          : activeLesson.type === "article"
            ? "read"
            : activeLesson.type === "download"
              ? "downloaded"
              : "completed";
      await completeActive(completionAction, undefined, true);
      return;
    }

    if (activeLesson?.type === "video") {
      await savePlaybackPosition({ force: true });
    }
    activateLesson(lesson.key);
    if (!completedSet.has(lesson.key)) {
      await persistLesson(lesson, "viewed", { complete: false });
    }
  }

  function currentPlaybackSnapshot() {
    const position = Math.max(
      0,
      Math.floor(videoRef.current?.currentTime ?? mediaSeconds)
    );
    const duration = Math.max(
      0,
      Math.floor(videoRef.current?.duration || mediaDuration || 0)
    );
    const watchedSeconds = activeLesson
      ? Math.max(
          Number(watchedSecondsByLesson[activeLesson.key] ?? 0),
          Number(watchedSecondsByLessonRef.current[activeLesson.key] ?? 0)
        )
      : 0;

    return { position, duration, watchedSeconds };
  }

  async function savePlaybackPosition(
    options: { force?: boolean; keepalive?: boolean } = {}
  ) {
    if (!activeLesson || activeLesson.type !== "video" || !trackingEnabled)
      return;

    const snapshot = currentPlaybackSnapshot();
    const positionDelta = Math.abs(
      snapshot.position - lastSavedPositionRef.current
    );
    const watchedDelta = Math.abs(
      snapshot.watchedSeconds - lastSavedWatchedRef.current
    );
    if (!options.force && positionDelta < 5 && watchedDelta < 5) return;
    if (!snapshot.position && !snapshot.watchedSeconds) return;

    lastSavedPositionRef.current = snapshot.position;
    lastSavedWatchedRef.current = snapshot.watchedSeconds;
    await persistLesson(activeLesson, "position", {
      complete: false,
      position: snapshot.position,
      watchedSeconds: snapshot.watchedSeconds,
      duration: snapshot.duration,
      silent: true,
      keepalive: options.keepalive
    });
  }

  useEffect(() => {
    if (!activeLesson || activeLesson.type !== "video" || !trackingEnabled)
      return undefined;

    const timer = window.setInterval(() => {
      void savePlaybackPosition();
    }, 5000);

    function flushPlaybackPosition() {
      settleAutomaticWatchClock(true);
      void savePlaybackPosition({ force: true, keepalive: true });
    }

    function flushWhenHidden() {
      if (document.visibilityState === "hidden") flushPlaybackPosition();
    }

    window.addEventListener("pagehide", flushPlaybackPosition);
    window.addEventListener("blur", flushPlaybackPosition);
    document.addEventListener("visibilitychange", flushWhenHidden);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", flushPlaybackPosition);
      window.removeEventListener("blur", flushPlaybackPosition);
      document.removeEventListener("visibilitychange", flushWhenHidden);
      flushPlaybackPosition();
    };
    // Save loop follows the active lesson and current playback refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLesson?.key, settleAutomaticWatchClock, trackingEnabled]);

  async function completeActive(
    action: LearningProgressSnapshot["events"][number]["action"],
    score?: number,
    advance = false
  ) {
    if (!activeLesson) return;
    if (!trackingEnabled) {
      if (previewGateActive) setPreviewElapsedSeconds(previewSecondsLimit);
      setMessage(
        isFreeCourse
          ? "Sign in to save progress and receive your free certificate."
          : accessType === "subscription"
            ? "Join this instructor's community to save progress and continue."
            : "Enroll or pay for this course to complete lessons and save progress."
      );
      toast.message("Enroll to unlock progress tracking.");
      return;
    }

    if (activeLesson.type === "quiz" && action !== "quiz_passed") {
      const nextMessage =
        "Submit the quiz and score at least 75% to complete this lesson.";
      setMessage(nextMessage);
      toast.error(nextMessage);
      return;
    }

    const playback = currentPlaybackSnapshot();
    const seconds = Math.max(
      studyDeltaRef.current,
      activeStudySeconds,
      Math.floor(mediaSeconds),
      playback.watchedSeconds
    );
    const progress = await persistLesson(activeLesson, action, {
      seconds,
      score,
      position: playback.position,
      watchedSeconds: playback.watchedSeconds,
      duration: playback.duration,
      advance
    });

    studyDeltaRef.current = 0;
    setActiveStudySeconds(0);
    setStudySecondsByLesson(progress.studySecondsByLesson ?? {});
  }

  async function continueToNextLesson() {
    if (!activeLesson) return;

    if (previewGateActive) {
      requestPaywall("next");
      return;
    }

    if (!activeAdvanceReady) {
      const nextMessage = `Keep watching this lesson. About ${formatClock(videoWatchRemainingSeconds)} of valid learning time remains.`;
      setMessage(nextMessage);
      toast.message(nextMessage);
      return;
    }

    if (trackingEnabled && !completedSet.has(activeLesson.key)) {
      const passiveCompletionAction =
        activeLesson.type === "video"
          ? "watched"
          : activeLesson.type === "article"
            ? "read"
            : activeLesson.type === "image"
              ? "completed"
              : activeLesson.type === "download"
                ? "downloaded"
                : null;

      if (passiveCompletionAction) {
        await completeActive(passiveCompletionAction, undefined, true);
        return;
      }
    }

    if (nextLesson) {
      const completedForAdvance = new Set(completedSet);
      completedForAdvance.add(activeLesson.key);
      if (!lessonUnlocked(nextLesson.key, completedForAdvance)) {
        const nextMessage =
          "This lesson is complete, but the next lesson could not be opened. Refresh once to restore the saved course sequence.";
        setMessage(nextMessage);
        toast.error(nextMessage);
        return;
      }
      await openLesson(nextLesson);
      return;
    }

    setMessage("Course complete. Your certificate is ready to generate.");
    toast.success("Course complete. Your certificate is ready.");
  }

  useEffect(() => {
    if (
      !trackingEnabled ||
      !activeLesson ||
      completedSet.has(activeLesson.key) ||
      !["article", "image"].includes(activeLesson.type)
    ) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      void completeActive(
        activeLesson.type === "article" ? "read" : "completed"
      );
    }, 5000);

    return () => window.clearTimeout(timer);
    // Completion follows the active content item after a valid focused view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLesson?.key, completedSet, trackingEnabled]);

  function sendVimeoCommand(method: string, value?: unknown) {
    vimeoRef.current?.contentWindow?.postMessage(
      JSON.stringify({
        method,
        ...(typeof value !== "undefined" ? { value } : {})
      }),
      "https://player.vimeo.com"
    );
  }

  function sendYouTubeCommand(func: string, args: unknown[] = []) {
    youtubeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }),
      "https://www.youtube-nocookie.com"
    );
  }

  function connectYouTubePlayer() {
    youtubeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "listening", id: "mrc-course-player" }),
      "https://www.youtube-nocookie.com"
    );
    sendYouTubeCommand("addEventListener", ["onStateChange"]);
  }

  async function markActiveVideoFinished(measuredDuration?: number) {
    if (
      !activeLesson ||
      activeLesson.type !== "video" ||
      !trackingEnabled ||
      completedSet.has(activeLesson.key) ||
      completionInFlightRef.current === activeLesson.key
    ) {
      return;
    }

    const duration = Math.max(
      1,
      Math.floor(
        Number(measuredDuration ?? 0) ||
          mediaDuration ||
          Number(activeLesson.durationSeconds ?? 0) ||
          Number(activeLesson.durationMinutes ?? 0) * 60 ||
          1
      )
    );
    const requiredSeconds = courseVideoWatchRequirementSeconds({
      measuredDurationSeconds: duration,
      durationMinutes: activeLesson.durationMinutes
    });
    const nextWatchedSeconds = Math.max(
      requiredSeconds,
      Number(watchedSecondsByLessonRef.current[activeLesson.key] ?? 0)
    );
    const nextMap = {
      ...watchedSecondsByLessonRef.current,
      [activeLesson.key]: nextWatchedSeconds
    };

    completionInFlightRef.current = activeLesson.key;
    watchedSecondsByLessonRef.current = nextMap;
    maxWatchedSecondRef.current = nextWatchedSeconds;
    setWatchedSecondsByLesson(nextMap);
    setLessonPositions((current) => ({
      ...current,
      [activeLesson.key]: duration
    }));
    setMediaSeconds(duration);
    setMediaDuration(duration);
    writeWatchCache(nextMap);

    try {
      await persistLesson(activeLesson, "watched", {
        seconds: nextWatchedSeconds,
        position: duration,
        watchedSeconds: nextWatchedSeconds,
        duration
      });
    } finally {
      completionInFlightRef.current = "";
    }
  }

  useEffect(() => {
    if (
      !activeLesson ||
      !activeVideoSource.isIframe ||
      !activeVideoSource.canUseToolbar
    )
      return undefined;

    const registerTimer = window.setTimeout(() => {
      if (activeVideoSource.provider === "vimeo") {
        ["play", "pause", "timeupdate", "finish", "ended"].forEach(
          (eventName) => {
            sendVimeoCommand("addEventListener", eventName);
          }
        );
      } else if (activeVideoSource.provider === "youtube") {
        connectYouTubePlayer();
      }
    }, 500);

    function handlePlayerMessage(event: MessageEvent) {
      if (
        ![
          "https://player.vimeo.com",
          "https://www.youtube.com",
          "https://www.youtube-nocookie.com"
        ].includes(event.origin)
      ) {
        return;
      }

      const payload = parsePlayerMessage(event.data);
      if (!payload) return;

      if (event.origin === "https://player.vimeo.com") {
        const eventName = String(payload.event ?? "");
        const data =
          typeof payload.data === "object" && payload.data !== null
            ? (payload.data as Record<string, unknown>)
            : {};
        const seconds = Number(data.seconds);
        const duration = Number(data.duration);

        if (Number.isFinite(seconds)) setMediaSeconds(seconds);
        if (Number.isFinite(duration) && duration > 0)
          setMediaDuration(Math.floor(duration));
        if (eventName === "play") setMediaPlaying(true);
        if (eventName === "pause") setMediaPlaying(false);
        if (eventName === "finish" || eventName === "ended") {
          setMediaPlaying(false);
          void markActiveVideoFinished(duration);
        }
        return;
      }

      const info =
        typeof payload.info === "object" && payload.info !== null
          ? (payload.info as Record<string, unknown>)
          : {};
      const currentTime = Number(info.currentTime);
      const duration = Number(info.duration);
      const playerState = Number(info.playerState ?? payload.info);

      if (Number.isFinite(currentTime)) setMediaSeconds(currentTime);
      if (Number.isFinite(duration) && duration > 0)
        setMediaDuration(Math.floor(duration));
      if (playerState === 1) setMediaPlaying(true);
      if (playerState === 2) setMediaPlaying(false);
      if (playerState === 0) {
        setMediaPlaying(false);
        void markActiveVideoFinished(duration);
      }
    }

    window.addEventListener("message", handlePlayerMessage);

    return () => {
      window.clearTimeout(registerTimer);
      window.removeEventListener("message", handlePlayerMessage);
    };
    // The handler intentionally follows the currently active iframe lesson.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeLesson?.key,
    activeVideoSource.embedUrl,
    activeVideoSource.isIframe,
    activeVideoSource.canUseToolbar,
    activeVideoSource.provider,
    completedSet
  ]);

  async function togglePlayback() {
    if (!activeVideoSource.canUseToolbar) return;

    if (videoRef.current) {
      if (videoRef.current.paused) {
        await videoRef.current.play();
        setMediaPlaying(true);
      } else {
        videoRef.current.pause();
        setMediaPlaying(false);
      }
      return;
    }

    if (activeVideoSource.provider === "youtube") {
      sendYouTubeCommand(mediaPlaying ? "pauseVideo" : "playVideo");
    } else if (activeVideoSource.provider === "vimeo") {
      sendVimeoCommand(mediaPlaying ? "pause" : "play");
    }

    if (!mediaPlaying && activeLesson && trackingEnabled) {
      void persistLesson(activeLesson, "played", { complete: false });
    }
    setMediaPlaying((current) => !current);
  }

  function seekRelative(seconds: number) {
    if (!activeVideoSource.canUseToolbar || previewBlocked) return;

    const estimatedDuration = Math.max(
      1,
      mediaDuration,
      Number(activeLesson?.durationSeconds ?? 0),
      Number(activeLesson?.durationMinutes ?? 0) * 60
    );
    const target = Math.min(
      estimatedDuration,
      Math.max(0, mediaSeconds + seconds)
    );

    if (videoRef.current) {
      videoRef.current.currentTime = target;
    } else if (activeVideoSource.provider === "youtube") {
      sendYouTubeCommand("seekTo", [target, true]);
    } else if (activeVideoSource.provider === "vimeo") {
      sendVimeoCommand("setCurrentTime", target);
    }

    setMediaSeconds(target);
  }

  function seekAbsolute(seconds: number) {
    const target = Math.max(0, Math.min(mediaDuration || seconds, seconds));
    if (videoRef.current) videoRef.current.currentTime = target;
    else if (activeVideoSource.provider === "youtube")
      sendYouTubeCommand("seekTo", [target, true]);
    else if (activeVideoSource.provider === "vimeo")
      sendVimeoCommand("setCurrentTime", target);
    setMediaSeconds(target);
  }

  function toggleMute() {
    const nextMuted = !mediaMuted;
    if (videoRef.current) videoRef.current.muted = nextMuted;
    else if (activeVideoSource.provider === "youtube")
      sendYouTubeCommand(nextMuted ? "mute" : "unMute");
    else if (activeVideoSource.provider === "vimeo")
      sendVimeoCommand("setVolume", nextMuted ? 0 : 1);
    setMediaMuted(nextMuted);
  }

  function cyclePlaybackRate() {
    const rates = [1, 1.25, 1.5, 2];
    const currentIndex = rates.indexOf(playbackRate);
    const nextRate = rates[(currentIndex + 1) % rates.length];
    setPlaybackSpeed(nextRate);
  }

  function setPlaybackSpeed(nextRate: number) {
    if (videoRef.current) videoRef.current.playbackRate = nextRate;
    else if (activeVideoSource.provider === "youtube")
      sendYouTubeCommand("setPlaybackRate", [nextRate]);
    else if (activeVideoSource.provider === "vimeo")
      sendVimeoCommand("setPlaybackRate", nextRate);
    setPlaybackRate(nextRate);
  }

  function toggleCaptions() {
    if (!activeVideoSource.canUseToolbar) return;

    const nextEnabled = !captionsEnabled;
    if (videoRef.current) {
      const tracks = Array.from(videoRef.current.textTracks ?? []);
      if (!tracks.length) {
        toast.message("No captions are attached to this video.");
        return;
      }
      tracks.forEach((track, index) => {
        track.mode = nextEnabled && index === 0 ? "showing" : "disabled";
      });
    } else if (activeVideoSource.provider === "youtube") {
      if (nextEnabled) {
        sendYouTubeCommand("loadModule", ["captions"]);
        sendYouTubeCommand("setOption", [
          "captions",
          "track",
          { languageCode: "en" }
        ]);
      } else {
        sendYouTubeCommand("setOption", ["captions", "track", {}]);
      }
    } else if (activeVideoSource.provider === "vimeo") {
      if (nextEnabled) sendVimeoCommand("enableTextTrack", "en");
      else sendVimeoCommand("disableTextTrack");
    }

    setCaptionsEnabled(nextEnabled);
    toast.success(nextEnabled ? "Captions enabled." : "Captions disabled.");
  }

  async function toggleFullscreen() {
    const player = playerFrameRef.current;
    if (!player) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await player.requestFullscreen();
      }
    } catch {
      toast.error("Fullscreen is not available in this browser.");
    }
  }

  function handleDirectLoadedMetadata(event: SyntheticEvent<HTMLVideoElement>) {
    if (!activeLesson) return;

    const node = event.currentTarget;
    const duration = Math.max(0, Math.floor(node.duration || 0));
    const savedPosition = Math.max(
      0,
      Number(lessonPositions[activeLesson.key] ?? 0)
    );
    const savedWatched = Math.max(
      0,
      Number(watchedSecondsByLessonRef.current[activeLesson.key] ?? 0)
    );
    const previewStart = Math.max(
      0,
      Number(activeLesson.previewStartSeconds ?? 0)
    );
    const resumeAt = previewGateActive
      ? Math.min(previewStart, Math.max(0, duration - 1))
      : completedSet.has(activeLesson.key)
        ? 0
        : Math.min(savedPosition, Math.max(0, duration - 1));

    setMediaDuration(duration);
    maxWatchedSecondRef.current = savedWatched;
    lastMediaSecondRef.current = resumeAt;
    setMediaSeconds(resumeAt);
    if (resumeAt > 0) node.currentTime = resumeAt;
  }

  function handleDirectSeeking(event: SyntheticEvent<HTMLVideoElement>) {
    const node = event.currentTarget;
    setMediaSeconds(Math.max(0, node.currentTime));
  }

  function handleDirectTimeUpdate(event: SyntheticEvent<HTMLVideoElement>) {
    if (!activeLesson) return;

    const node = event.currentTarget;
    const currentSecond = Math.max(0, node.currentTime);
    const duration = Math.max(
      0,
      Math.floor(node.duration || mediaDuration || 0)
    );
    lastMediaSecondRef.current = currentSecond;
    setMediaSeconds(currentSecond);
    if (duration > 0) setMediaDuration(duration);
    setLessonPositions((current) => ({
      ...current,
      [activeLesson.key]: Math.max(0, Math.floor(currentSecond))
    }));
    void savePlaybackPosition();
  }

  function handleDirectEnded(event: SyntheticEvent<HTMLVideoElement>) {
    if (!activeLesson) return;

    const node = event.currentTarget;
    const duration = Math.max(
      1,
      Math.floor(node.duration || mediaDuration || mediaSeconds || 1)
    );

    setMediaPlaying(false);
    setMediaSeconds(duration);
    setMediaDuration(duration);
    setLessonPositions((current) => ({
      ...current,
      [activeLesson.key]: duration
    }));
    void markActiveVideoFinished(duration);
  }

  useEffect(() => {
    if (!mediaPlaying || !controlsVisible) return undefined;
    const timer = window.setTimeout(() => setControlsVisible(false), 2200);
    return () => window.clearTimeout(timer);
  }, [controlsVisible, mediaPlaying]);

  useEffect(() => {
    if (
      !trackingEnabled ||
      !activeLesson ||
      activeLesson.type !== "video" ||
      completedSet.has(activeLesson.key) ||
      activeVideoRequiredSeconds <= 0 ||
      activeWatchedSeconds < activeVideoRequiredSeconds
    ) {
      return;
    }

    const timer = window.setTimeout(() => void completeActive("watched"), 0);
    return () => window.clearTimeout(timer);
    // Completion is triggered only when valid accumulated watch time reaches
    // the real lesson requirement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeLesson?.key,
    activeVideoRequiredSeconds,
    activeWatchedSeconds,
    completedSet,
    trackingEnabled
  ]);

  async function loadQuiz() {
    setQuizLoading(true);
    setMessage("");
    setQuizAnswers({});
    setQuizResult(null);

    try {
      const params = new URLSearchParams();
      if (activeLesson?.key) params.set("lessonKey", activeLesson.key);
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/quiz?${params.toString()}`
      );
      const data = await response.json();

      if (!response.ok || data.error)
        throw new Error(data.error ?? "Quiz could not be generated.");
      setQuizQuestions(data.questions ?? []);
      toast.success("Quiz ready.");
    } catch (error) {
      const fallback = fallbackQuizQuestions(course, activeLesson);

      setQuizQuestions(fallback);
      const nextMessage =
        error instanceof Error
          ? `${error.message} A local chapter quiz is ready.`
          : "A local chapter quiz is ready.";
      setMessage(nextMessage);
      toast.message("Local quiz ready.");
    } finally {
      setQuizLoading(false);
    }
  }

  async function submitQuiz() {
    const questions = quizQuestions.length
      ? quizQuestions
      : fallbackQuizQuestions(course, activeLesson);
    if (!quizQuestions.length) setQuizQuestions(questions);
    const missingAnswer = questions.find(
      (question) => typeof quizAnswers[question.id] !== "number"
    );

    if (missingAnswer) {
      const nextMessage = "Answer every quiz question before submitting.";
      setMessage(nextMessage);
      toast.error(nextMessage);
      return;
    }

    setQuizLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/quiz`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lessonKey: activeLesson.key,
            answers: quizAnswers
          })
        }
      );
      const data = await response.json();

      if (!response.ok || data.error)
        throw new Error(data.error ?? "Quiz could not be submitted.");
      setQuizResult(data);
      if (!data.passed) {
        await persistLesson(activeLesson, "quiz_failed", {
          seconds: Math.max(activeStudySeconds, 60),
          score: data.score,
          complete: false
        });
        const nextMessage = `Quiz score ${data.score}%. You need ${data.passingScore ?? 75}% or higher. Review the correct answers and try again.`;
        setMessage(nextMessage);
        toast.error(nextMessage);
        return;
      }
      await completeActive("quiz_passed", data.score);
      toast.success(
        `Quiz passed with ${data.score}%. Next chapter can unlock when study time is complete.`
      );
    } catch (error) {
      const nextMessage =
        error instanceof Error ? error.message : "Quiz could not be submitted.";
      setMessage(nextMessage);
      toast.error(nextMessage);
    } finally {
      setQuizLoading(false);
    }
  }

  async function submitAssignment() {
    if (!activeLesson || activeLesson.type !== "assignment") return;
    if (assignmentDraft.trim().length < 20) {
      const nextMessage =
        "Write at least 20 characters describing your completed assignment.";
      setMessage(nextMessage);
      toast.error(nextMessage);
      return;
    }

    setAssignmentSubmitting(true);
    setMessage("");
    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/assignments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lessonKey: activeLesson.key,
            submission: assignmentDraft.trim()
          })
        }
      );
      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error ?? "Assignment could not be submitted.");
      }

      await completeActive("assignment_submitted", 100);
      setMessage(data.message ?? "Assignment submitted and saved.");
      toast.success(data.message ?? "Assignment submitted and saved.");
    } catch (error) {
      const nextMessage =
        error instanceof Error
          ? error.message
          : "Assignment could not be submitted.";
      setMessage(nextMessage);
      toast.error(nextMessage);
    } finally {
      setAssignmentSubmitting(false);
    }
  }

  async function generateCertificate(
    options: { auto?: boolean; openPdf?: boolean } = {}
  ) {
    const pendingPdfWindow = options.openPdf
      ? window.open("about:blank", "_blank")
      : null;
    if (pendingPdfWindow) {
      pendingPdfWindow.opener = null;
      pendingPdfWindow.document.title = "Preparing certificate...";
      pendingPdfWindow.document.body.textContent =
        "Preparing your verified certificate...";
    }
    setMessage("");

    if (!allComplete) {
      pendingPdfWindow?.close();
      setMessage(
        "Mark every lesson complete to generate the certificate. No minimum watch time is required."
      );
      toast.error("Mark every lesson complete first.");
      return;
    }

    setSavingKey("certificate");

    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/certificate`,
        { method: "POST" }
      );
      const data = await response.json();

      if (!response.ok || data.error)
        throw new Error(data.error ?? "Certificate could not be generated.");

      setCertificate(data.certificate);
      setMessage("Verified certificate generated.");
      toast.success("Verified certificate generated.");
      if (options.openPdf) {
        const pdfUrl = certificatePdfUrl(data.certificate);
        if (pendingPdfWindow) {
          pendingPdfWindow.location.replace(pdfUrl);
        } else {
          window.location.assign(pdfUrl);
        }
      }
    } catch (error) {
      pendingPdfWindow?.close();
      const nextMessage =
        error instanceof Error
          ? error.message
          : "Certificate could not be generated.";
      setMessage(nextMessage);
      if (!options.auto) toast.error(nextMessage);
    } finally {
      setSavingKey("");
    }
  }

  useEffect(() => {
    if (allComplete && !certificate && savingKey !== "certificate") {
      const timer = window.setTimeout(() => {
        void generateCertificate({ auto: true });
      }, 0);

      return () => window.clearTimeout(timer);
    }
    return undefined;
    // generateCertificate intentionally stays outside deps; this effect only reacts to completion state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allComplete, certificate, savingKey]);

  async function loadEngagement() {
    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/engagement`,
        { cache: "no-store" }
      );
      const data = await response.json();

      if (!response.ok || data.error)
        throw new Error(data.error ?? "Course engagement could not load.");
      setEngagement(data);
    } catch {
      setEngagement((current) => ({
        ...current,
        likes: Number(course.likes ?? current.likes),
        shareCount: Number(course.shareCount ?? current.shareCount)
      }));
    }
  }

  async function loadCommunity(options: { silent?: boolean } = {}) {
    if (!options.silent) setCommunityLoading(true);
    setCommunityError("");

    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/community`,
        { cache: "no-store" }
      );
      const data = await response.json();

      if (!response.ok || data.error)
        throw new Error(data.error ?? "Community could not load.");
      setCommunityMessages(data.items ?? []);
    } catch (error) {
      setCommunityError(
        error instanceof Error ? error.message : "Community could not load."
      );
    } finally {
      if (!options.silent) setCommunityLoading(false);
    }
  }

  function focusCommunityComposer() {
    setCommentsOpen(true);
    window.setTimeout(() => {
      commentsSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
      communityInputRef.current?.focus();
    }, 100);
  }

  function requestAccount(action: string, hash = "") {
    const callbackUrl = `/courses/${course.slug}${hash}`;
    toast.message(`Sign in to ${action}. You will return to this lesson.`);
    router.push(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }

  function toggleSavedCourse() {
    if (!session?.user) {
      requestAccount("save this course");
      return;
    }

    const next = !savedCourse;
    setSavedCourse(next);
    try {
      const key = "mrc:saved-courses:v1";
      const current = JSON.parse(
        window.localStorage.getItem(key) || "[]"
      ) as string[];
      const saved = new Set(current);
      if (next) saved.add(course.slug);
      else saved.delete(course.slug);
      window.localStorage.setItem(key, JSON.stringify(Array.from(saved)));
    } catch {
      // The visible state still works when browser storage is unavailable.
    }
    toast.success(next ? "Course saved." : "Course removed from saved items.");
  }

  async function toggleCourseLike() {
    if (!session?.user) {
      requestAccount("like this course");
      return;
    }
    let previous: CourseEngagement | null = null;
    setEngagementLoading(true);
    setEngagement((current) => {
      previous = current;
      const liked = !current.liked;
      const likes = Math.max(0, Number(current.likes ?? 0) + (liked ? 1 : -1));

      return { ...current, liked, likes };
    });

    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/engagement`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "toggle_like" })
        }
      );
      const data = await response.json();

      if (!response.ok || data.error)
        throw new Error(data.error ?? "Like could not be saved.");
      setEngagement(data);
    } catch {
      if (previous) setEngagement(previous);
    } finally {
      setEngagementLoading(false);
    }
  }

  async function saveCourseRating(rating: number) {
    if (!session?.user) {
      requestAccount("rate this course", "#comments");
      return;
    }

    setRatingSaving(true);
    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/engagement`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "rate", rating })
        }
      );
      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error ?? "Rating could not be saved.");
      }

      setEngagement(data);
      toast.success(`Your ${rating}-star rating was saved.`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Rating could not be saved."
      );
    } finally {
      setRatingSaving(false);
    }
  }

  async function shareCourse() {
    const href =
      typeof window === "undefined"
        ? `/courses/${course.slug}`
        : `${window.location.origin}/courses/${course.slug}`;
    const nav:
      | (Navigator & { share?: (data: ShareData) => Promise<void> })
      | null = typeof window === "undefined" ? null : window.navigator;

    try {
      if (nav?.share) {
        await nav.share({
          title: course.title,
          text: course.shortDescription,
          url: href
        });
      } else if (nav?.clipboard) {
        await nav.clipboard.writeText(href);
        toast.success("Course link copied.");
      }

      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/engagement`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "share" })
        }
      );
      const data = await response.json();
      if (response.ok && !data.error) setEngagement(data);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Share could not be completed.");
    }
  }

  async function sendCommunityMessage(parentId?: string) {
    if (!session?.user) {
      requestAccount("join the discussion", "#comments");
      return;
    }
    const content = parentId
      ? replyDrafts[parentId]?.trim()
      : communityDraft.trim();
    if (!content) return;

    setCommunityActionKey(parentId ? `reply:${parentId}` : "comment");
    setCommunityLoading(true);
    setCommunityError("");

    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/community`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content, parentId })
        }
      );
      const data = await response.json();

      if (!response.ok || data.error)
        throw new Error(data.error ?? "Message could not be sent.");

      if (parentId) {
        setReplyDrafts((current) => {
          const next = { ...current };
          delete next[parentId];
          return next;
        });
        setExpandedReplyThreads((current) => {
          const next = new Set(current);
          next.add(parentId);
          return next;
        });
        setReplyingTo("");
        toast.success("Reply posted.");
      } else {
        setCommunityDraft("");
        toast.success("Comment posted.");
      }
      await Promise.all([loadCommunity({ silent: true }), loadEngagement()]);
    } catch (error) {
      const nextMessage =
        error instanceof Error ? error.message : "Message could not be sent.";
      setCommunityError(nextMessage);
      toast.error(nextMessage);
    } finally {
      setCommunityLoading(false);
      setCommunityActionKey("");
    }
  }

  async function toggleCommunityLike(messageId: string) {
    if (!session?.user) {
      requestAccount("like this comment", "#comments");
      return;
    }
    let previous: CommunityMessage[] | null = null;
    setCommunityActionKey(`like:${messageId}`);
    setCommunityMessages((current) => {
      previous = current;
      return optimisticCommunityLike(current, messageId);
    });

    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/community`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "toggle_like", messageId })
        }
      );
      const data = await response.json();

      if (!response.ok || data.error)
        throw new Error(data.error ?? "Comment like could not be saved.");
      setCommunityMessages((current) =>
        updateCommunityLike(current, data.id, data.liked, data.likes)
      );
    } catch {
      if (previous) setCommunityMessages(previous);
    } finally {
      setCommunityActionKey("");
    }
  }

  function beginEditingCommunityMessage(message: CommunityMessage) {
    setEditingCommunityId(message.id);
    setEditingCommunityDraft(message.content);
    setCommunityError("");
  }

  async function saveCommunityMessage(messageId: string) {
    const content = editingCommunityDraft.trim();
    if (!content) return;
    setCommunityActionKey(`edit:${messageId}`);
    setCommunityError("");

    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/community`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "edit", messageId, content })
        }
      );
      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error ?? "Comment could not be updated.");
      }

      setCommunityMessages((current) =>
        updateCommunityMessage(current, messageId, {
          content: data.content,
          editedAt: data.editedAt
        })
      );
      setEditingCommunityId("");
      setEditingCommunityDraft("");
      toast.success("Comment updated.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Comment could not be updated.";
      setCommunityError(message);
      toast.error(message);
    } finally {
      setCommunityActionKey("");
    }
  }

  async function toggleCommunityPin(message: CommunityMessage) {
    setCommunityActionKey(`pin:${message.id}`);
    setCommunityError("");

    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/community`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "toggle_pin",
            messageId: message.id
          })
        }
      );
      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error ?? "Comment pin could not be changed.");
      }

      setCommunityMessages((current) =>
        updateCommunityMessage(current, message.id, {
          isPinned: Boolean(data.isPinned)
        })
      );
      toast.success(data.isPinned ? "Comment pinned." : "Comment unpinned.");
    } catch (error) {
      const nextMessage =
        error instanceof Error
          ? error.message
          : "Comment pin could not be changed.";
      setCommunityError(nextMessage);
      toast.error(nextMessage);
    } finally {
      setCommunityActionKey("");
    }
  }

  async function deleteCommunityMessage(message: CommunityMessage) {
    const label = message.parentId ? "reply" : "comment";
    if (
      !window.confirm(
        `Delete this ${label}${message.replies?.length ? " and its replies" : ""}? This cannot be undone.`
      )
    ) {
      return;
    }

    setCommunityActionKey(`delete:${message.id}`);
    setCommunityError("");
    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(course.slug)}/community`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messageId: message.id })
        }
      );
      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error ?? "Comment could not be deleted.");
      }

      setCommunityMessages((current) =>
        removeCommunityMessage(current, message.id)
      );
      if (editingCommunityId === message.id) {
        setEditingCommunityId("");
        setEditingCommunityDraft("");
      }
      await loadEngagement();
      toast.success(`${label === "reply" ? "Reply" : "Comment"} deleted.`);
    } catch (error) {
      const nextMessage =
        error instanceof Error
          ? error.message
          : "Comment could not be deleted.";
      setCommunityError(nextMessage);
      toast.error(nextMessage);
    } finally {
      setCommunityActionKey("");
    }
  }

  function renderCommunityActions(message: CommunityMessage) {
    if (!message.canEdit && !message.canDelete && !message.canPin) return null;

    return (
      <details
        className="relative ml-auto shrink-0"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            event.currentTarget.removeAttribute("open");
          }
        }}
      >
        <summary
          className="grid size-8 cursor-pointer list-none place-items-center rounded-full text-[hsl(var(--muted-foreground))] transition hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] [&::-webkit-details-marker]:hidden"
          aria-label={`Actions for ${message.senderName}'s ${message.parentId ? "reply" : "comment"}`}
          title="Comment actions"
        >
          <MoreHorizontal className="size-5" />
        </summary>
        <div
          role="menu"
          className="absolute right-0 top-9 z-30 min-w-40 overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--popover))] p-1.5 text-[hsl(var(--popover-foreground))] shadow-xl"
        >
          {message.canPin ? (
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-[hsl(var(--muted))] disabled:opacity-50"
              disabled={communityActionKey === `pin:${message.id}`}
              onClick={(event) => {
                event.currentTarget.closest("details")?.removeAttribute("open");
                void toggleCommunityPin(message);
              }}
            >
              <Pin className="size-4" />
              {message.isPinned ? "Unpin comment" : "Pin comment"}
            </button>
          ) : null}
          {message.canEdit ? (
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-[hsl(var(--muted))]"
              onClick={(event) => {
                event.currentTarget.closest("details")?.removeAttribute("open");
                beginEditingCommunityMessage(message);
              }}
            >
              <Pencil className="size-4" />
              Edit
            </button>
          ) : null}
          {message.canDelete ? (
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-[hsl(var(--destructive))] hover:bg-[hsl(var(--destructive))]/10 disabled:opacity-50"
              disabled={communityActionKey === `delete:${message.id}`}
              onClick={(event) => {
                event.currentTarget.closest("details")?.removeAttribute("open");
                void deleteCommunityMessage(message);
              }}
            >
              <Trash2 className="size-4" />
              Delete
            </button>
          ) : null}
        </div>
      </details>
    );
  }

  function renderCommunityContent(message: CommunityMessage, compact = false) {
    if (editingCommunityId !== message.id) {
      return (
        <p
          className={`${compact ? "mt-1 text-sm" : "mt-1.5 text-[0.95rem]"} whitespace-pre-wrap break-words leading-6 text-[hsl(var(--foreground))]`}
        >
          {message.content}
          {message.editedAt ? (
            <span className="ml-1 text-xs text-[hsl(var(--muted-foreground))]">
              (edited)
            </span>
          ) : null}
        </p>
      );
    }

    return (
      <div className="mt-2">
        <textarea
          value={editingCommunityDraft}
          maxLength={3000}
          rows={2}
          autoFocus
          onChange={(event) => setEditingCommunityDraft(event.target.value)}
          aria-label="Edit comment"
          className="min-h-16 w-full resize-y rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm leading-6 text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary))]/15"
        />
        <div className="mt-2 flex justify-end gap-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setEditingCommunityId("");
              setEditingCommunityDraft("");
            }}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            className="rounded-full"
            disabled={
              !editingCommunityDraft.trim() ||
              communityActionKey === `edit:${message.id}`
            }
            onClick={() => void saveCommunityMessage(message.id)}
          >
            {communityActionKey === `edit:${message.id}` ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    );
  }

  useEffect(() => {
    const restoreUi = window.setTimeout(() => {
      try {
        const saved = JSON.parse(
          window.localStorage.getItem("mrc:saved-courses:v1") || "[]"
        ) as string[];
        setSavedCourse(saved.includes(course.slug));
      } catch {
        setSavedCourse(false);
      }
      if (window.location.hash === "#comments") setCommentsOpen(true);
    }, 0);
    const initialLoad = window.setTimeout(() => {
      void loadCommunity();
      void loadEngagement();
    }, 0);
    const timer = window.setInterval(() => {
      void loadCommunity({ silent: true });
      void loadEngagement();
    }, 30000);

    return () => {
      window.clearTimeout(restoreUi);
      window.clearTimeout(initialLoad);
      window.clearInterval(timer);
    };
    // Community polling follows the current course only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.slug]);

  if (!activeLesson) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <BookOpen className="mx-auto mb-4 size-8 text-[hsl(var(--primary))]" />
          <h1 className="text-2xl font-semibold">
            This course has no lessons yet
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[hsl(var(--muted-foreground))]">
            Ask the instructor to publish chapters, videos, readings,
            assignments, and quizzes for this course.
          </p>
          <Button asChild className="mt-5">
            <Link href="/dashboard/my-courses">Back to courses</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {paywallVisible ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="course-paywall-title"
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/55 p-3 backdrop-blur-sm sm:p-4"
        >
          <Card className="max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto">
            <CardHeader>
              <div className="mb-3 grid size-12 place-items-center rounded-md bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]">
                <Lock className="size-6" />
              </div>
              <CardTitle id="course-paywall-title">
                {isFreeCourse
                  ? "Enroll to continue learning for free"
                  : accessType === "subscription"
                    ? "Join the instructor community"
                    : "Unlock the full course"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-6 text-[hsl(var(--muted-foreground))]">
                {isFreeCourse
                  ? "Create or use your account to enroll free, continue to the next lesson, save every learning minute, and earn your certificate."
                  : previewBlocked
                    ? "The preview window has ended. Unlock the full course to continue watching lessons, save progress, and earn the certificate."
                    : paywallReason === "lesson"
                      ? "Enroll or pay to open another lesson, save learning progress, and earn the certificate."
                      : "Enroll or pay to continue to the next lesson and save this lesson as learned."}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button asChild>
                  <Link
                    href={`/courses/${course.slug}/enroll?returnTo=${encodeURIComponent(`/courses/${course.slug}`)}`}
                  >
                    {accessType === "subscription" ? (
                      <Users className="size-4" />
                    ) : (
                      <CreditCard className="size-4" />
                    )}
                    {isFreeCourse
                      ? "Enroll free"
                      : accessType === "subscription"
                        ? "Join Community"
                        : "Enroll or pay"}
                  </Link>
                </Button>
                {previewBlocked || !previewPlaybackAllowed ? (
                  <Button asChild variant="outline">
                    <Link href="/courses">Browse courses</Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPaywallRequested(false)}
                  >
                    Continue preview
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
      <Button
        type="button"
        variant="outline"
        className="w-full justify-between"
        onClick={() => setChaptersOpen((current) => !current)}
        aria-expanded={chaptersOpen}
      >
        <span className="inline-flex items-center gap-2">
          <BookOpen className="size-4" />
          Chapters and progress
        </span>
        {chaptersOpen ? (
          <ChevronUp className="size-4" />
        ) : (
          <ChevronDown className="size-4" />
        )}
      </Button>

      <section
        className={`grid gap-5 ${chaptersOpen ? "xl:grid-cols-[16rem_minmax(0,1fr)]" : "grid-cols-1"}`}
      >
        <Card
          className={`${chaptersOpen ? "block" : "hidden"} xl:sticky xl:top-24 xl:self-start`}
        >
          <CardHeader>
            <CardTitle>Chapters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {course.modules.map((module, moduleIndex) => {
              const chapterProgress = chapterTrackedProgress({
                lessons: module.lessons,
                completedLessonKeys: completedSet,
                studySecondsByLesson: effectiveStudySecondsByLesson,
                watchedSecondsByLesson
              });

              return (
                <div
                  key={module.key}
                  className="space-y-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/20 p-3 shadow-sm"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary))]">
                          Chapter {moduleIndex + 1}
                        </p>
                        <h2 className="mt-0.5 text-sm font-bold leading-5">
                          {module.title}
                        </h2>
                      </div>
                      <div className="flex shrink-0 items-center gap-1 text-[0.68rem] font-bold tabular-nums">
                        <span
                          className="rounded-full border border-[hsl(var(--primary))]/25 bg-[hsl(var(--primary))]/8 px-2 py-1 text-[hsl(var(--primary))]"
                          aria-label={`${chapterProgress.completedLessons} of ${chapterProgress.totalLessons} lessons complete`}
                        >
                          {chapterProgress.completedLessons}/
                          {chapterProgress.totalLessons}
                        </span>
                        <span className="rounded-full bg-[hsl(var(--primary))] px-2 py-1 text-[hsl(var(--primary-foreground))]">
                          {chapterProgress.percent}%
                        </span>
                      </div>
                    </div>
                    <Progress value={chapterProgress.percent} />
                    <div className="flex items-center justify-between gap-2 text-[0.68rem] font-medium text-[hsl(var(--muted-foreground))]">
                      <span>
                        {chapterProgress.completedLessons} lessons viewed
                      </span>
                      <span className="tabular-nums">
                        {formatClock(chapterProgress.trackedSeconds)} /{" "}
                        {formatClock(chapterProgress.requiredSeconds)}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {module.lessons.map((lesson) => {
                      const flatLesson = course.flatLessons.find(
                        (item) => item.key === lesson.key
                      );
                      if (!flatLesson) return null;

                      const Icon = lessonIcon(lesson.type);
                      const done = completedSet.has(lesson.key);
                      const unlocked = lessonUnlocked(lesson.key);
                      const active = lesson.key === activeLesson.key;

                      return (
                        <button
                          key={lesson.key}
                          type="button"
                          disabled={!unlocked && !previewGateActive}
                          onClick={() => void openLesson(flatLesson)}
                          className={`w-full rounded-md border p-3 text-left text-sm transition ${
                            active
                              ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.12)]"
                              : "border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]"
                          } disabled:cursor-not-allowed disabled:opacity-55`}
                          aria-label={
                            !unlocked && previewGateActive
                              ? `Unlock ${lesson.title}`
                              : lesson.title
                          }
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-2">
                              <Icon className="size-4 shrink-0 text-[hsl(var(--primary))]" />
                              <span className="truncate font-medium">
                                {lesson.title}
                              </span>
                            </span>
                            {done ? (
                              <CheckCircle2 className="size-4 shrink-0 text-[hsl(var(--primary))]" />
                            ) : unlocked ? (
                              <Unlock className="size-4 shrink-0 text-[hsl(var(--muted-foreground))]" />
                            ) : (
                              <Lock className="size-4 shrink-0 text-[hsl(var(--muted-foreground))]" />
                            )}
                          </span>
                          <span className="mt-2 block text-xs text-[hsl(var(--muted-foreground))]">
                            {lesson.type} -{" "}
                            {formatMinutes(lesson.durationMinutes)}
                            {!unlocked
                              ? " - locked until the previous lesson is complete"
                              : ""}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            <div className="rounded-xl border border-[hsl(var(--primary))]/20 bg-gradient-to-br from-[hsl(var(--primary))]/10 to-transparent p-3 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-black">
                  <GraduationCap className="size-4 text-[hsl(var(--primary))]" />
                  Certificate
                </span>
                <span className="whitespace-nowrap text-xs font-bold tabular-nums text-[hsl(var(--primary))]">
                  {progressPercent}% complete
                </span>
              </div>
              <Progress value={progressPercent} className="mt-3" />
              <p className="mt-2 text-xs leading-5 text-[hsl(var(--muted-foreground))]">
                {allComplete
                  ? "Your verified course certificate is ready."
                  : `${remainingLessonCount} ${remainingLessonCount === 1 ? "lesson" : "lessons"} and ${remainingProgressPercent}% remaining to generate.`}
              </p>
              <Button
                className="mt-3 w-full justify-center whitespace-nowrap"
                onClick={() => void generateCertificate({ openPdf: true })}
                disabled={!allComplete || savingKey === "certificate"}
              >
                <QrCode className="size-4 shrink-0" />
                {savingKey === "certificate"
                  ? "Generating..."
                  : certificate
                    ? "Open certificate"
                    : allComplete
                      ? "Generate certificate"
                      : `${remainingProgressPercent}% remaining`}
              </Button>
              {message ? (
                <p className="mt-3 text-xs leading-5 text-[hsl(var(--muted-foreground))]">
                  {message}
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card className="youtube-mobile-card min-w-0">
          <CardHeader className="youtube-desktop-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary))]">
                  Lesson {activeIndex + 1} of {course.totalLessons}
                </p>
                <CardTitle className="mt-2 leading-tight">
                  {activeLesson.title}
                </CardTitle>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Badge>{activeLesson.type}</Badge>
                {hasFullCourseAccess ? (
                  <Badge className="border-emerald-500/35 bg-emerald-500/10 text-emerald-600">
                    <CheckCircle2 className="mr-1 size-3.5" />
                    Enrolled - progress saves
                  </Badge>
                ) : null}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="mobile-video-stage rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-3 sm:p-4">
              {activeLesson.type === "video" ? (
                <div className="space-y-4">
                  <div className="course-player-shell w-full min-w-0 space-y-3">
                    <div
                      ref={playerFrameRef}
                      className="group relative w-full overflow-hidden rounded-md bg-black shadow-sm"
                      onPointerMove={() => setControlsVisible(true)}
                      onPointerDown={() => setControlsVisible(true)}
                      onFocusCapture={() => setControlsVisible(true)}
                    >
                      {activeVideoSource.provider === "direct" ? (
                        <video
                          ref={videoRef}
                          src={activeVideoSource.playbackUrl}
                          playsInline
                          controlsList="nodownload noremoteplayback"
                          className="aspect-video w-full bg-black object-contain"
                          onLoadedMetadata={handleDirectLoadedMetadata}
                          onPlay={() => {
                            setMediaPlaying(true);
                            if (trackingEnabled) {
                              void persistLesson(activeLesson, "played", {
                                complete: false,
                                silent: true
                              });
                            }
                          }}
                          onPause={() => {
                            setMediaPlaying(false);
                            void savePlaybackPosition({ force: true });
                          }}
                          onSeeking={handleDirectSeeking}
                          onTimeUpdate={handleDirectTimeUpdate}
                          onEnded={handleDirectEnded}
                        />
                      ) : activeVideoSource.isIframe ? (
                        <div className="relative aspect-video w-full overflow-hidden bg-black">
                          <iframe
                            key={activeVideoSource.embedUrl}
                            ref={(node) => {
                              iframeRef.current = node;
                              if (activeVideoSource.provider === "vimeo")
                                vimeoRef.current = node;
                              if (activeVideoSource.provider === "youtube")
                                youtubeRef.current = node;
                            }}
                            src={activeVideoSource.embedUrl}
                            title="Course video player"
                            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                            allowFullScreen
                            referrerPolicy="strict-origin-when-cross-origin"
                            sandbox="allow-same-origin allow-scripts allow-presentation"
                            onLoad={() => {
                              if (activeVideoSource.provider === "youtube")
                                window.setTimeout(connectYouTubePlayer, 150);
                              if (activeVideoSource.provider === "vimeo") {
                                [
                                  "play",
                                  "pause",
                                  "timeupdate",
                                  "finish",
                                  "ended"
                                ].forEach((eventName) =>
                                  sendVimeoCommand(
                                    "addEventListener",
                                    eventName
                                  )
                                );
                              }
                            }}
                            className={embeddedVideoClass()}
                          />
                          <div
                            className="pointer-events-auto absolute inset-x-0 top-0 z-20 h-[14%] cursor-default bg-transparent"
                            aria-hidden="true"
                          />
                          <div
                            className="pointer-events-auto absolute inset-x-0 bottom-2 z-20 h-[11%] cursor-default bg-transparent"
                            aria-hidden="true"
                          />
                        </div>
                      ) : previewGateActive && !previewPlaybackAllowed ? (
                        <button
                          type="button"
                          onClick={() => requestPaywall("lesson")}
                          className="flex aspect-video w-full flex-col items-center justify-center bg-[hsl(var(--muted))] p-6 text-center text-[hsl(var(--foreground))]"
                        >
                          <Lock className="mb-4 size-10 text-[hsl(var(--primary))]" />
                          <h2 className="text-lg font-semibold">
                            {isFreeCourse
                              ? "Enroll free to continue"
                              : "Enroll to watch this lesson"}
                          </h2>
                          <p className="mt-2 max-w-lg text-sm text-[hsl(var(--muted-foreground))]">
                            {isFreeCourse
                              ? "Enrollment is free and keeps your saved time, progress, and certificate connected to your account."
                              : "This course has no public preview for this lesson."}
                          </p>
                        </button>
                      ) : (
                        <div className="flex aspect-video flex-col items-center justify-center bg-[hsl(var(--muted))] p-6 text-center">
                          <Play className="mb-4 size-10 text-[hsl(var(--primary))]" />
                          <h2 className="text-lg font-semibold">
                            Video lesson
                          </h2>
                          <p className="mt-2 max-w-lg text-sm text-[hsl(var(--muted-foreground))]">
                            Add a YouTube, Vimeo, Google Drive, or hosted MP4
                            video in the instructor upload center.
                          </p>
                        </div>
                      )}
                      {activeVideoSource.canUseToolbar ? (
                        <div
                          className={`pointer-events-none absolute inset-0 z-30 grid place-items-center bg-black/10 transition-opacity duration-300 ${!mediaPlaying || controlsVisible ? "opacity-100" : "opacity-0"}`}
                          aria-hidden={mediaPlaying && !controlsVisible}
                        >
                          <div className="flex items-center gap-3 rounded-full bg-black/65 p-2 text-white shadow-lg backdrop-blur-sm">
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="pointer-events-auto rounded-full text-white hover:bg-white/20 hover:text-white"
                              aria-label="Previous lesson"
                              onClick={() =>
                                previousLesson &&
                                void openLesson(previousLesson)
                              }
                              disabled={!previousLesson}
                            >
                              <SkipBack className="size-5" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              className="pointer-events-auto size-12 rounded-full"
                              aria-label={
                                mediaPlaying ? "Pause video" : "Play video"
                              }
                              onClick={() => void togglePlayback()}
                            >
                              {mediaPlaying ? (
                                <Pause className="size-6" />
                              ) : (
                                <Play className="size-6" />
                              )}
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="pointer-events-auto rounded-full text-white hover:bg-white/20 hover:text-white"
                              aria-label="Next lesson"
                              onClick={() => void continueToNextLesson()}
                            >
                              <SkipForward className="size-5" />
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                    <div className="relative grid w-full gap-2 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-2 sm:grid-cols-[auto_minmax(8rem,1fr)_auto] sm:items-center sm:p-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          aria-label="Previous lesson"
                          title="Previous lesson"
                          onClick={() =>
                            previousLesson && void openLesson(previousLesson)
                          }
                          disabled={!previousLesson}
                        >
                          <SkipBack className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            previewPlaybackAllowed
                              ? void togglePlayback()
                              : requestPaywall("lesson")
                          }
                          disabled={
                            previewPlaybackAllowed &&
                            !activeVideoSource.canUseToolbar
                          }
                        >
                          {mediaPlaying ? (
                            <Pause className="size-4" />
                          ) : (
                            <Play className="size-4" />
                          )}
                          <span>{mediaPlaying ? "Pause" : "Play"}</span>
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          aria-label="Back 10 seconds"
                          title="Back 10 seconds"
                          onClick={() => seekRelative(-10)}
                          disabled={!activeVideoSource.canUseToolbar}
                        >
                          <RotateCcw className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          aria-label="Forward 10 seconds"
                          title="Forward 10 seconds"
                          onClick={() => seekRelative(10)}
                          disabled={!activeVideoSource.canUseToolbar}
                        >
                          <RotateCw className="size-4" />
                        </Button>
                      </div>
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="w-10 text-right text-[0.7rem] tabular-nums text-[hsl(var(--muted-foreground))]">
                          {formatClock(mediaSeconds)}
                        </span>
                        <input
                          type="range"
                          min="0"
                          max={Math.max(1, mediaDuration)}
                          step="1"
                          value={Math.min(
                            mediaSeconds,
                            Math.max(1, mediaDuration)
                          )}
                          onChange={(event) =>
                            seekAbsolute(Number(event.target.value))
                          }
                          disabled={
                            !activeVideoSource.canUseToolbar ||
                            mediaDuration <= 0
                          }
                          aria-label="Video timeline"
                          className="h-2 min-w-0 flex-1 cursor-pointer accent-[hsl(var(--primary))] disabled:cursor-not-allowed"
                        />
                        <span className="w-10 text-[0.7rem] tabular-nums text-[hsl(var(--muted-foreground))]">
                          {formatClock(mediaDuration)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          aria-label={
                            mediaMuted ? "Unmute video" : "Mute video"
                          }
                          title={mediaMuted ? "Unmute" : "Mute"}
                          onClick={toggleMute}
                          disabled={!activeVideoSource.canUseToolbar}
                        >
                          {mediaMuted ? (
                            <VolumeX className="size-4" />
                          ) : (
                            <Volume2 className="size-4" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant={captionsEnabled ? "default" : "outline"}
                          aria-label={
                            captionsEnabled
                              ? "Disable captions"
                              : "Enable captions"
                          }
                          title={
                            captionsEnabled ? "Disable captions" : "Captions"
                          }
                          onClick={toggleCaptions}
                          disabled={!activeVideoSource.canUseToolbar}
                        >
                          <Captions className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={cyclePlaybackRate}
                          disabled={!activeVideoSource.canUseToolbar}
                          aria-label="Change playback speed"
                          title="Playback speed"
                        >
                          {playbackRate}x
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant={playerSettingsOpen ? "default" : "outline"}
                          aria-label="Player settings"
                          title="Player settings"
                          aria-expanded={playerSettingsOpen}
                          onClick={() =>
                            setPlayerSettingsOpen((current) => !current)
                          }
                          disabled={!activeVideoSource.canUseToolbar}
                        >
                          <Settings2 className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          aria-label="Fullscreen video"
                          title="Fullscreen"
                          onClick={() => void toggleFullscreen()}
                        >
                          <Maximize2 className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void continueToNextLesson()}
                          disabled={
                            !previewGateActive &&
                            ((!nextLesson &&
                              completedSet.has(activeLesson.key)) ||
                              !activeAdvanceReady ||
                              Boolean(
                                nextLesson && !lessonUnlocked(nextLesson.key)
                              ))
                          }
                        >
                          <SkipForward className="size-4" />
                          <span className="hidden sm:inline">
                            {nextLesson ? "Next" : "Finish"}
                          </span>
                        </Button>
                      </div>
                      {playerSettingsOpen ? (
                        <div className="absolute bottom-[calc(100%+0.5rem)] right-2 z-50 w-52 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--popover))] p-2 text-[hsl(var(--popover-foreground))] shadow-xl">
                          <div className="px-2 pb-2 pt-1 text-xs font-bold uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
                            Playback speed
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
                              <button
                                key={rate}
                                type="button"
                                onClick={() => {
                                  setPlaybackSpeed(rate);
                                  setPlayerSettingsOpen(false);
                                }}
                                className={`rounded-lg px-2 py-2 text-xs font-bold transition hover:bg-[hsl(var(--muted))] ${playbackRate === rate ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]" : ""}`}
                              >
                                {rate}x
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              toggleCaptions();
                              setPlayerSettingsOpen(false);
                            }}
                            className="mt-2 flex w-full items-center justify-between rounded-lg px-2 py-2 text-sm font-semibold hover:bg-[hsl(var(--muted))]"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Captions className="size-4" /> Captions
                            </span>
                            <span>{captionsEnabled ? "On" : "Off"}</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                    {!activeVideoSource.canUseToolbar &&
                    activeVideoSource.isIframe ? (
                      <p className="px-1 text-xs leading-5 text-[hsl(var(--muted-foreground))]">
                        {activeVideoSource.label} keeps playback controls inside
                        the video. Fullscreen and lesson navigation remain
                        available in the course toolbar.
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-3">
                    <div>
                      <h1 className="text-xl font-black tracking-tight sm:text-2xl">
                        {course.title}
                      </h1>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] sm:text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          <Heart className="size-4 text-[hsl(var(--primary))]" />
                          {compactCount(engagement.likes)} likes
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Star className="size-4 text-[hsl(var(--primary))]" />
                          {Number(engagement.rating ?? 0).toFixed(1)} rating
                          {engagement.ratingCount
                            ? ` (${compactCount(engagement.ratingCount)})`
                            : ""}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="size-4 text-[hsl(var(--primary))]" />
                          {compactCount(Number(course.enrolledCount ?? 0))}{" "}
                          students
                        </span>
                        {course.publishedAt ? (
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="size-4 text-[hsl(var(--primary))]" />
                            Published {formatCourseDate(course.publishedAt)}
                          </span>
                        ) : null}
                        {course.updatedAt ? (
                          <span>
                            Updated {formatCourseDate(course.updatedAt)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[hsl(var(--border))] bg-gradient-to-r from-[hsl(var(--card))] to-[hsl(var(--muted))]/25 p-3 shadow-sm">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                        <div className="flex min-w-0 items-center gap-3 lg:flex-1">
                          {course.instructorImage ? (
                            <SafeImage
                              src={course.instructorImage}
                              fallbackSrc={courseImageForCategory(
                                course.category
                              )}
                              alt={course.instructor}
                              width={44}
                              height={44}
                              className="size-11 rounded-full object-cover"
                            />
                          ) : (
                            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[hsl(var(--primary))]/15 font-black text-[hsl(var(--primary))]">
                              {course.instructor.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-black">
                              {course.instructor}
                              {course.instructorVerified ? (
                                <CheckCircle2 className="ml-1 inline size-4 text-[hsl(var(--primary))]" />
                              ) : null}
                            </p>
                            <p className="truncate text-xs text-[hsl(var(--muted-foreground))]">
                              {course.instructorLabel || "Instructor"}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 lg:ml-auto lg:justify-end">
                          {hasFullCourseAccess ? (
                            <span className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-bold text-emerald-600">
                              <CheckCircle2 className="size-4" />
                              Enrollment active
                            </span>
                          ) : (
                            <Button asChild size="sm">
                              <Link
                                href={`/courses/${course.slug}/enroll?returnTo=${encodeURIComponent(`/courses/${course.slug}`)}`}
                              >
                                <Users className="size-4" />
                                {isFreeCourse ? "Enroll free" : "Enroll or pay"}
                              </Link>
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              session?.user
                                ? focusCommunityComposer()
                                : requestAccount(
                                    "join the course community",
                                    "#comments"
                                  )
                            }
                          >
                            <Users className="size-4" />
                            Join community
                          </Button>
                          <div
                            className="flex h-9 items-center gap-0.5 whitespace-nowrap rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2"
                            onMouseLeave={() => setRatingHover(0)}
                            aria-label="Rate this course"
                          >
                            <span className="mr-1 text-xs font-bold text-[hsl(var(--muted-foreground))]">
                              Rate
                            </span>
                            {[1, 2, 3, 4, 5].map((rating) => {
                              const selected =
                                rating <=
                                (ratingHover || engagement.userRating);

                              return (
                                <button
                                  key={rating}
                                  type="button"
                                  className="rounded-full p-1 text-amber-500 transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] disabled:cursor-wait disabled:opacity-60"
                                  onMouseEnter={() => setRatingHover(rating)}
                                  onFocus={() => setRatingHover(rating)}
                                  onBlur={() => setRatingHover(0)}
                                  onClick={() => void saveCourseRating(rating)}
                                  disabled={ratingSaving}
                                  aria-label={`Rate ${rating} star${rating === 1 ? "" : "s"}`}
                                  aria-pressed={
                                    engagement.userRating === rating
                                  }
                                >
                                  <Star
                                    className={`size-4 ${selected ? "fill-current" : ""}`}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mobile-video-actions flex flex-wrap items-center justify-between gap-2 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={engagement.liked ? "default" : "outline"}
                        onClick={() => void toggleCourseLike()}
                        disabled={engagementLoading}
                      >
                        <Heart
                          className={`size-4 ${engagement.liked ? "fill-current" : ""}`}
                        />
                        {compactCount(engagement.likes)}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          commentsOpen
                            ? setCommentsOpen(false)
                            : focusCommunityComposer()
                        }
                      >
                        <MessageCircle className="size-4" />
                        <span>
                          {compactCount(
                            communityTotal(communityMessages) ||
                              engagement.commentCount ||
                              engagement.comments + engagement.replies
                          )}
                        </span>
                        <span className="hidden sm:inline">comments</span>
                        {commentsOpen ? (
                          <ChevronUp className="size-4" />
                        ) : (
                          <ChevronDown className="size-4" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void shareCourse()}
                      >
                        <Share2 className="size-4" />
                        <span className="hidden sm:inline">Share</span>
                        {engagement.shareCount ? (
                          <span>{compactCount(engagement.shareCount)}</span>
                        ) : null}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={savedCourse ? "default" : "outline"}
                        onClick={toggleSavedCourse}
                      >
                        <Bookmark
                          className={`size-4 ${savedCourse ? "fill-current" : ""}`}
                        />
                        <span className="hidden sm:inline">Save</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          toast.message("More course options are coming soon.")
                        }
                      >
                        <MoreHorizontal className="size-4" />
                        <span className="hidden sm:inline">More</span>
                      </Button>
                    </div>
                  </div>
                </div>
              ) : null}

              {activeLesson.type === "article" ? (
                <div className="space-y-4">
                  <div className="rounded-md border border-[hsl(var(--border))] p-4">
                    <p className="text-sm leading-7 text-[hsl(var(--muted-foreground))]">
                      {activeLesson.summary} {course.description}
                    </p>
                  </div>
                </div>
              ) : null}

              {activeLesson.type === "image" ? (
                <div className="space-y-4">
                  <div className="relative aspect-video overflow-hidden rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--muted))]">
                    <SafeImage
                      src={
                        activeLesson.imageUrl ||
                        activeLesson.resources[0]?.url ||
                        course.image ||
                        courseImageForCategory(course.category)
                      }
                      fallbackSrc={courseImageForCategory(course.category)}
                      alt={activeLesson.title}
                      fill
                      sizes="(min-width: 1024px) 46vw, 100vw"
                      className="object-contain"
                    />
                  </div>
                  <div className="rounded-md border border-[hsl(var(--border))] p-4">
                    <p className="text-sm leading-7 text-[hsl(var(--muted-foreground))]">
                      {activeLesson.summary}
                    </p>
                  </div>
                </div>
              ) : null}

              {activeLesson.type === "quiz" ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      onClick={loadQuiz}
                      disabled={quizLoading}
                    >
                      <Sparkles className="size-4" />
                      {quizLoading ? "Generating..." : "Generate quiz"}
                    </Button>
                    <Button
                      onClick={submitQuiz}
                      disabled={quizLoading || savingKey === activeLesson.key}
                    >
                      <ClipboardCheck className="size-4" />
                      Submit quiz
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {(quizQuestions.length
                      ? quizQuestions
                      : fallbackQuizQuestions(course, activeLesson)
                    ).map((question, index) => (
                      <div
                        key={question.id}
                        className="rounded-md border border-[hsl(var(--border))] p-3"
                      >
                        <p className="text-sm font-semibold">
                          Question {index + 1}
                        </p>
                        <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
                          {question.question}
                        </p>
                        <div className="mt-3 grid gap-2">
                          {question.options.map((option, optionIndex) => {
                            const correction = quizResult?.corrections.find(
                              (item) => item.id === question.id
                            );
                            const isCorrect =
                              correction?.correctIndex === optionIndex;
                            const selectedWrong =
                              correction?.selectedIndex === optionIndex &&
                              correction.selectedIndex !==
                                correction.correctIndex;

                            return (
                              <label
                                key={`${question.id}-${option}`}
                                className={`flex cursor-pointer items-start gap-2 rounded-md border border-[hsl(var(--border))] p-3 text-sm ${
                                  isCorrect && quizResult
                                    ? "border-[hsl(var(--primary))]/50 bg-[hsl(var(--primary))]/10"
                                    : selectedWrong
                                      ? "border-[hsl(var(--destructive))]/50 bg-[hsl(var(--destructive))]/10"
                                      : "hover:bg-[hsl(var(--muted))]/45"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={question.id}
                                  checked={
                                    quizAnswers[question.id] === optionIndex
                                  }
                                  onChange={() =>
                                    setQuizAnswers((current) => ({
                                      ...current,
                                      [question.id]: optionIndex
                                    }))
                                  }
                                  className="mt-1"
                                />
                                <span>{option}</span>
                              </label>
                            );
                          })}
                        </div>
                        {quizResult ? (
                          <p className="mt-2 text-xs text-[hsl(var(--primary))]">
                            Correct answer:{" "}
                            {question.options[question.correctIndex]}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                  {quizResult ? (
                    <div className="rounded-md border border-[hsl(var(--border))] p-4 text-sm">
                      <p className="font-semibold">
                        Score: {quizResult.score}% ({quizResult.correct}/
                        {quizResult.total})
                      </p>
                      <p className="mt-1 text-[hsl(var(--muted-foreground))]">
                        {quizResult.passed
                          ? "Passed. This quiz can unlock progress."
                          : `Not passed. You need ${quizResult.passingScore}% or higher, then submit the quiz again.`}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {activeLesson.type === "assignment" ? (
                <div className="space-y-4">
                  <div className="rounded-md border border-[hsl(var(--border))] p-4">
                    <h2 className="font-semibold">Practical assignment</h2>
                    <p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">
                      {activeLesson.summary ||
                        "Follow the instructor's assignment instructions for this lesson."}
                    </p>
                  </div>
                  <textarea
                    value={assignmentDraft}
                    onChange={(event) => setAssignmentDraft(event.target.value)}
                    rows={6}
                    minLength={20}
                    maxLength={5_000}
                    placeholder="Describe your completed work, result, or submission link"
                    className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-3 text-sm outline-none transition focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary)/0.2)]"
                  />
                  <Button
                    onClick={() => void submitAssignment()}
                    disabled={
                      assignmentSubmitting ||
                      savingKey === activeLesson.key ||
                      assignmentDraft.trim().length < 20
                    }
                  >
                    <GraduationCap className="size-4" />
                    {assignmentSubmitting
                      ? "Submitting..."
                      : "Submit assignment"}
                  </Button>
                </div>
              ) : null}

              {activeLesson.type === "download" ? (
                <div className="space-y-4">
                  {visibleLessonResources.length ? (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {visibleLessonResources.map((resource) => (
                          <Link
                            key={resource.label}
                            href={resource.url}
                            target="_blank"
                            onClick={() => {
                              if (
                                trackingEnabled &&
                                !completedSet.has(activeLesson.key)
                              ) {
                                void completeActive("downloaded");
                              }
                            }}
                            className="rounded-md border border-[hsl(var(--border))] p-3 text-sm font-medium hover:bg-[hsl(var(--muted))]"
                          >
                            <Download className="mb-3 size-4 text-[hsl(var(--primary))]" />
                            {resource.label}
                          </Link>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="rounded-md border border-dashed border-[hsl(var(--border))] p-4 text-sm text-[hsl(var(--muted-foreground))]">
                      No downloadable resources are attached to this lesson yet.
                    </div>
                  )}
                </div>
              ) : null}

              {activeLesson.type !== "download" &&
              visibleLessonResources.length ? (
                <div className="mt-5 rounded-md border border-[hsl(var(--border))] p-4">
                  <h2 className="text-sm font-semibold">Lesson resources</h2>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {visibleLessonResources.map((resource) => (
                      <Link
                        key={`${resource.label}-${resource.url}`}
                        href={resource.url}
                        target="_blank"
                        className="rounded-md border border-[hsl(var(--border))] p-3 text-sm font-medium hover:bg-[hsl(var(--muted))]"
                      >
                        <Download className="mb-3 size-4 text-[hsl(var(--primary))]" />
                        {resource.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}

              {visibleCourseResources.length ? (
                <div className="mt-5 rounded-md border border-[hsl(var(--border))] p-4">
                  <h2 className="text-sm font-semibold">Course downloads</h2>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {visibleCourseResources.map((resource) => (
                      <a
                        key={`${resource.label}-${resource.url}`}
                        href={resource.url}
                        target="_blank"
                        rel="noreferrer"
                        download={resource.downloadable ? "" : undefined}
                        className="rounded-md border border-[hsl(var(--border))] p-3 text-sm font-medium hover:bg-[hsl(var(--muted))]"
                      >
                        <Download className="mb-3 size-4 text-[hsl(var(--primary))]" />
                        {resource.label}
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {!commentsOpen ? (
              <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 shadow-sm sm:p-5">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]">
                    <BookOpen className="size-5" />
                  </span>
                  <div>
                    <h2 className="font-black">About this course</h2>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">
                      Description and learning outcomes
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-sm font-semibold leading-6 text-[hsl(var(--foreground))]">
                  {course.shortDescription}
                </p>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[hsl(var(--muted-foreground))]">
                  {course.description}
                </p>
                {course.outcomes.length ? (
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {course.outcomes.slice(0, 6).map((outcome) => (
                      <div
                        key={outcome}
                        className="flex items-start gap-2 rounded-lg bg-[hsl(var(--muted))]/35 p-3 text-sm leading-5"
                      >
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[hsl(var(--primary))]" />
                        <span>{outcome}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </section>
            ) : null}

            <section
              id="comments"
              ref={commentsSectionRef}
              className={`${commentsOpen ? "block" : "hidden"} min-h-[26rem] scroll-mt-24 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 shadow-sm sm:p-6`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-black">
                    {compactCount(
                      communityTotal(communityMessages) ||
                        engagement.commentCount ||
                        engagement.comments + engagement.replies
                    )}{" "}
                    Comments
                  </h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setCommunitySort((current) =>
                        current === "newest" ? "top" : "newest"
                      )
                    }
                    aria-label={`Sort comments by ${communitySort === "newest" ? "top" : "newest"}`}
                  >
                    <SlidersHorizontal className="size-4" />
                    {communitySort === "newest" ? "Newest" : "Top"}
                  </Button>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setCommentsOpen(false)}
                >
                  <ChevronUp className="size-4" />
                  Description
                </Button>
              </div>

              <div className="mt-6 flex items-start gap-3">
                <CommunityAvatar
                  name={session?.user?.name ?? "You"}
                  image={session?.user?.image}
                />
                <div className="min-w-0 flex-1">
                  <textarea
                    ref={communityInputRef}
                    value={communityDraft}
                    maxLength={3000}
                    rows={1}
                    onChange={(event) => setCommunityDraft(event.target.value)}
                    aria-label="Write a course comment"
                    placeholder={
                      session?.user
                        ? "Add a comment..."
                        : "Sign in to join the discussion..."
                    }
                    className="min-h-10 w-full resize-y border-0 border-b border-[hsl(var(--border))] bg-transparent px-0 py-2 text-sm leading-6 text-[hsl(var(--foreground))] outline-none transition placeholder:text-[hsl(var(--muted-foreground))] focus:border-[hsl(var(--foreground))]"
                  />
                  <div className="mt-2 flex items-center justify-end gap-2">
                    {communityDraft ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setCommunityDraft("")}
                      >
                        Cancel
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-full"
                      onClick={() => void sendCommunityMessage()}
                      disabled={
                        communityLoading ||
                        !communityDraft.trim() ||
                        communityActionKey === "comment"
                      }
                    >
                      {communityActionKey === "comment"
                        ? "Posting..."
                        : "Comment"}
                    </Button>
                  </div>
                </div>
              </div>

              {communityError ? (
                <p className="mt-4 rounded-lg bg-[hsl(var(--destructive))]/8 p-3 text-sm font-medium text-[hsl(var(--destructive))]">
                  {communityError}
                </p>
              ) : null}

              <div className="mt-8 space-y-7">
                {communityLoading && communityMessages.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[hsl(var(--muted-foreground))]">
                    Loading comments...
                  </p>
                ) : null}
                {sortedCommunityMessages.map((item) => {
                  const repliesExpanded = expandedReplyThreads.has(item.id);

                  return (
                    <article key={item.id} className="flex items-start gap-3">
                      <CommunityAvatar
                        name={item.senderName}
                        image={item.senderImage}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="text-sm font-black text-[hsl(var(--foreground))]">
                            {item.senderName}
                          </p>
                          {item.isInstructor ? (
                            <Badge className="text-[0.65rem]">Instructor</Badge>
                          ) : null}
                          {item.isPinned ? (
                            <Badge className="text-[0.65rem]">Pinned</Badge>
                          ) : null}
                          <span className="text-xs text-[hsl(var(--muted-foreground))]">
                            {formatCommunityDate(item.createdAt)}
                          </span>
                          {renderCommunityActions(item)}
                        </div>
                        {renderCommunityContent(item)}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className={`rounded-full px-2 ${item.liked ? "text-[hsl(var(--primary))]" : ""}`}
                            onClick={() => void toggleCommunityLike(item.id)}
                            disabled={communityActionKey === `like:${item.id}`}
                            aria-label={
                              item.liked ? "Unlike comment" : "Like comment"
                            }
                            aria-pressed={Boolean(item.liked)}
                          >
                            <ThumbsUp
                              className={`size-4 ${item.liked ? "fill-current" : ""}`}
                            />
                            <span>{compactCount(Number(item.likes ?? 0))}</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="rounded-full px-3 font-bold"
                            onClick={() => {
                              setReplyingTo((current) =>
                                current === item.id ? "" : item.id
                              );
                              setExpandedReplyThreads((current) => {
                                const next = new Set(current);
                                next.add(item.id);
                                return next;
                              });
                            }}
                          >
                            Reply
                          </Button>
                        </div>

                        {replyingTo === item.id ? (
                          <div className="mt-3 flex items-start gap-2">
                            <CommunityAvatar
                              name={session?.user?.name ?? "You"}
                              image={session?.user?.image}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <textarea
                                value={replyDrafts[item.id] ?? ""}
                                maxLength={3000}
                                rows={1}
                                onChange={(event) =>
                                  setReplyDrafts((current) => ({
                                    ...current,
                                    [item.id]: event.target.value
                                  }))
                                }
                                aria-label={`Reply to ${item.senderName}`}
                                placeholder={`Reply to ${item.senderName}...`}
                                className="min-h-9 w-full resize-y border-0 border-b border-[hsl(var(--border))] bg-transparent py-1.5 text-sm leading-6 text-[hsl(var(--foreground))] outline-none focus:border-[hsl(var(--foreground))]"
                              />
                              <div className="mt-2 flex justify-end gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setReplyingTo("")}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  className="rounded-full"
                                  onClick={() =>
                                    void sendCommunityMessage(item.id)
                                  }
                                  disabled={
                                    communityLoading ||
                                    !replyDrafts[item.id]?.trim() ||
                                    communityActionKey === `reply:${item.id}`
                                  }
                                >
                                  {communityActionKey === `reply:${item.id}`
                                    ? "Replying..."
                                    : "Reply"}
                                </Button>
                              </div>
                            </div>
                          </div>
                        ) : null}

                        {item.replies?.length ? (
                          <div className="mt-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="rounded-full px-2 font-bold text-[hsl(var(--primary))]"
                              onClick={() =>
                                setExpandedReplyThreads((current) => {
                                  const next = new Set(current);
                                  if (next.has(item.id)) next.delete(item.id);
                                  else next.add(item.id);
                                  return next;
                                })
                              }
                              aria-expanded={repliesExpanded}
                            >
                              {repliesExpanded ? (
                                <ChevronUp className="size-4" />
                              ) : (
                                <ChevronDown className="size-4" />
                              )}
                              {item.replies.length}{" "}
                              {item.replies.length === 1 ? "reply" : "replies"}
                            </Button>
                            {repliesExpanded ? (
                              <div className="mt-3 space-y-5 border-l border-[hsl(var(--border))] pl-4 sm:pl-6">
                                {item.replies.map((reply) => (
                                  <div
                                    key={reply.id}
                                    className="flex items-start gap-3"
                                  >
                                    <CommunityAvatar
                                      name={reply.senderName}
                                      image={reply.senderImage}
                                      size="sm"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                        <p className="text-sm font-black text-[hsl(var(--foreground))]">
                                          {reply.senderName}
                                        </p>
                                        {reply.isInstructor ? (
                                          <Badge className="text-[0.65rem]">
                                            Instructor
                                          </Badge>
                                        ) : null}
                                        <span className="text-xs text-[hsl(var(--muted-foreground))]">
                                          {formatCommunityDate(reply.createdAt)}
                                        </span>
                                        {renderCommunityActions(reply)}
                                      </div>
                                      {renderCommunityContent(reply, true)}
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        className={`mt-1 rounded-full px-2 ${reply.liked ? "text-[hsl(var(--primary))]" : ""}`}
                                        onClick={() =>
                                          void toggleCommunityLike(reply.id)
                                        }
                                        disabled={
                                          communityActionKey ===
                                          `like:${reply.id}`
                                        }
                                        aria-label={
                                          reply.liked
                                            ? "Unlike reply"
                                            : "Like reply"
                                        }
                                        aria-pressed={Boolean(reply.liked)}
                                      >
                                        <ThumbsUp
                                          className={`size-4 ${reply.liked ? "fill-current" : ""}`}
                                        />
                                        <span>
                                          {compactCount(
                                            Number(reply.likes ?? 0)
                                          )}
                                        </span>
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
                {!communityLoading && communityMessages.length === 0 ? (
                  <div className="rounded-xl bg-[hsl(var(--muted))]/25 px-4 py-10 text-center">
                    <MessageCircle className="mx-auto size-7 text-[hsl(var(--primary))]" />
                    <p className="mt-3 font-bold">Start the conversation</p>
                    <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
                      Share a question, lesson note, or helpful takeaway.
                    </p>
                  </div>
                ) : null}
              </div>
            </section>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
