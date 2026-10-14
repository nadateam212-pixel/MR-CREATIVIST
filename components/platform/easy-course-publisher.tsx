"use client";

/* eslint-disable @next/next/no-img-element */

import { useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleDollarSign,
  FileArchive,
  Image as ImageIcon,
  LayoutList,
  Link2,
  ListChecks,
  PlayCircle,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
  Video
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { courseCategories } from "@/lib/course-categories";
import {
  normalizedExternalVideoUrl
} from "@/lib/video-sources";
import { cn } from "@/lib/utils";

const steps = [
  { title: "Basic Information", icon: BookOpen },
  { title: "Curriculum", icon: LayoutList },
  { title: "Preview Settings", icon: PlayCircle },
  { title: "Pricing", icon: CircleDollarSign },
  { title: "Resources", icon: FileArchive },
  { title: "Review", icon: ListChecks }
];

type LessonDraft = {
  title: string;
  type: "video" | "article" | "image" | "quiz" | "assignment" | "download";
  description: string;
  videoUrl: string;
  durationMinutes: string;
  freePreview: boolean;
  previewStartSeconds: string;
  previewEndSeconds: string;
};

type SectionDraft = {
  title: string;
  description: string;
  lessons: LessonDraft[];
};

type ResourceDraft = {
  title: string;
  type: string;
  url: string;
  accessRule: "enrolled" | "free";
  attachLevel: "course" | "lesson";
  downloadable: boolean;
};

export type EditableCourseRecord = {
  id?: string;
  _id?: string;
  slug?: string;
  title?: string;
  shortDescription?: string;
  description?: string;
  category?: string;
  subcategory?: string;
  level?: string;
  language?: string;
  image?: string;
  instructorName?: string;
  outcomes?: string[];
  targetAudience?: string;
  tags?: string[];
  trailerUrl?: string;
  previewType?: string;
  defaultPreviewDuration?: number;
  previewApplyTo?: string;
  paywallMessage?: string;
  pricingType?: string;
  price?: number;
  compareAtPrice?: number;
  currency?: string;
  resources?: Array<Partial<ResourceDraft> & { label?: string }>;
  modules?: Array<{
    title?: string;
    description?: string;
    lessons?: Array<{
      title?: string;
      type?: "video" | "article" | "image" | "quiz" | "assignment" | "download";
      summary?: string;
      videoUrl?: string;
      durationMinutes?: number;
      durationSeconds?: number;
      freePreview?: boolean;
      isPreview?: boolean;
      previewStartSeconds?: number;
      previewEndSeconds?: number;
    }>;
  }>;
  status?: string;
};

function minutesToDuration(minutes: number) {
  if (minutes <= 0) return "Self-paced";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return hours ? `${hours}h ${rest ? `${rest}m` : ""}`.trim() : `${minutes}m`;
}

function splitTags(value: string) {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function friendlyCourseError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (/outcomes?\.\d+|180 characters/i.test(message)) {
    return "Each learning outcome must be 180 characters or less. Shorten the highlighted content and try again.";
  }
  return message || "The course could not be saved. Try again.";
}

function isSupportedVideoLink(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function firstLesson(sections: SectionDraft[]) {
  return sections.flatMap((section) => section.lessons)[0];
}

function readImageAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Image could not be read."));
    reader.readAsDataURL(file);
  });
}

function savedLessonCount(payload: {
  lessons?: unknown;
  lessonsCount?: unknown;
  modules?: Array<{ lessons?: unknown[] }>;
}) {
  const moduleLessons = Array.isArray(payload.modules)
    ? payload.modules.reduce(
        (total, module) =>
          total + (Array.isArray(module.lessons) ? module.lessons.length : 0),
        0
      )
    : 0;
  const reportedLessons = Number(payload.lessons ?? payload.lessonsCount ?? 0);

  return Math.max(
    moduleLessons,
    Number.isFinite(reportedLessons) ? reportedLessons : 0
  );
}

function FieldLabel({
  children,
  required
}: {
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <span className="text-xs font-black uppercase tracking-[0.12em] text-[hsl(var(--muted-foreground))]">
      {children}
      {required ? <span className="text-[hsl(var(--primary))]"> *</span> : null}
    </span>
  );
}

function StudioPanel({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 shadow-sm sm:p-5",
        className
      )}
    >
      {children}
    </div>
  );
}

function CheckRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <CheckCircle2
        className={cn(
          "size-4",
          ok
            ? "text-[hsl(var(--primary))]"
            : "text-[hsl(var(--muted-foreground))]"
        )}
      />
      <span
        className={ok ? "font-semibold" : "text-[hsl(var(--muted-foreground))]"}
      >
        {label}
      </span>
    </div>
  );
}

export function EasyCoursePublisher({
  instructorName = "MR Creativist Instructor",
  initialCourse
}: {
  instructorName?: string;
  initialCourse?: EditableCourseRecord;
}) {
  const [step, setStep] = useState(0);
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [message, setMessage] = useState("");
  const [courseId, setCourseId] = useState(
    String(initialCourse?.id ?? initialCourse?._id ?? "")
  );
  const [publicSlug, setPublicSlug] = useState(initialCourse?.slug ?? "");
  const [publicationState, setPublicationState] = useState(
    initialCourse?.status ?? "draft"
  );
  const [basic, setBasic] = useState({
    title: initialCourse?.title ?? "",
    shortDescription: initialCourse?.shortDescription ?? "",
    description: initialCourse?.description ?? "",
    category: initialCourse?.category ?? "",
    subcategory: initialCourse?.subcategory ?? "",
    level: initialCourse?.level ?? "Beginner",
    language: initialCourse?.language ?? "English",
    thumbnail: initialCourse?.image ?? "",
    instructor: initialCourse?.instructorName ?? instructorName,
    outcomes: (initialCourse?.outcomes ?? []).join("\n"),
    audience: initialCourse?.targetAudience ?? "",
    tags: (initialCourse?.tags ?? []).join(", ")
  });
  const [sections, setSections] = useState<SectionDraft[]>(() => {
    if (initialCourse?.modules?.length) {
      return initialCourse.modules.map((module) => ({
        title: module.title ?? "",
        description: module.description ?? "",
        lessons: (module.lessons ?? []).map((lesson) => ({
          title: lesson.title ?? "",
          type: lesson.type ?? "video",
          description: lesson.summary ?? "",
          videoUrl: lesson.videoUrl ?? "",
          durationMinutes: String(
            lesson.durationMinutes ??
              Math.ceil(Number(lesson.durationSeconds ?? 0) / 60) ??
              ""
          ),
          freePreview: Boolean(lesson.freePreview ?? lesson.isPreview),
          previewStartSeconds: String(lesson.previewStartSeconds ?? 0),
          previewEndSeconds: String(
            lesson.previewEndSeconds ?? initialCourse.defaultPreviewDuration ?? 90
          )
        }))
      }));
    }

    return [
      {
        title: "",
        description: "",
        lessons: [
          {
            title: "",
            type: "video",
            description: "",
            videoUrl: "",
            durationMinutes: "",
            freePreview: false,
            previewStartSeconds: "0",
            previewEndSeconds: "90"
          }
        ]
      }
    ];
  });
  const [preview, setPreview] = useState({
    type:
      initialCourse?.previewType === "custom"
        ? "timed"
        : initialCourse?.previewType ?? "smart",
    duration: String(
      Math.min(90, Math.max(45, Number(initialCourse?.defaultPreviewDuration ?? 90)))
    ),
    applyTo: initialCourse?.previewApplyTo ?? "first",
    paywallMessage:
      initialCourse?.paywallMessage ??
      "This is a preview. Enroll now to continue watching the full lesson.",
    customPreviewUrl: initialCourse?.trailerUrl ?? ""
  });
  const [pricing, setPricing] = useState({
    type:
      initialCourse?.pricingType ??
      (initialCourse && Number(initialCourse.price ?? 0) === 0 ? "free" : "paid"),
    price: initialCourse ? String(initialCourse.price ?? 0) : "",
    compareAtPrice: initialCourse?.compareAtPrice
      ? String(initialCourse.compareAtPrice)
      : "",
    currency: initialCourse?.currency ?? "USD"
  });
  const [resourcesEnabled, setResourcesEnabled] = useState(
    Boolean(initialCourse?.resources?.length)
  );
  const [resources, setResources] = useState<ResourceDraft[]>(() =>
    (initialCourse?.resources ?? []).map((resource) => ({
      title: resource.title ?? resource.label ?? "",
      type: resource.type ?? "PDF",
      url: resource.url ?? "",
      accessRule: resource.accessRule ?? "enrolled",
      attachLevel: resource.attachLevel ?? "course",
      downloadable: resource.downloadable ?? true
    }))
  );
  const [aiBusy, setAiBusy] = useState(false);
  const [showValidation, setShowValidation] = useState(false);

  async function writeCourseWithAI() {
    if (basic.title.trim().length < 3) {
      setSaveState("error");
      setMessage("Enter a course title first, then ask AI to prepare the course.");
      return;
    }
    setAiBusy(true);
    setMessage("AI is preparing editable course content...");
    try {
      const response = await fetch("/api/ai-tools/course", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: basic.title, level: basic.level.toLowerCase() })
      });
      const result = await response.json();
      if (!response.ok || result.error) throw new Error(result.error || "AI generation failed");
      const description = String(result.description || "").trim();
      setBasic((current) => ({
        ...current,
        shortDescription: description.slice(0, 180),
        description,
        outcomes: Array.isArray(result.learningOutcomes) ? result.learningOutcomes.join("\n") : current.outcomes
      }));
      setSaveState("idle");
      setMessage("AI descriptions and learning outcomes added. Your chapters and lessons were not changed.");
    } catch {
      setSaveState("error");
      setMessage("SYSTEM IS DOWN, TRY AGAIN LATER");
    } finally {
      setAiBusy(false);
    }
  }

  const allLessons = sections.flatMap((section) => section.lessons);
  const totalMinutes = allLessons.reduce(
    (total, lesson) => total + (Number(lesson.durationMinutes) || 0),
    0
  );
  const previewLesson =
    allLessons.find(
      (lesson) => lesson.type === "video" && lesson.videoUrl.trim()
    ) ??
    firstLesson(sections);
  const previewSource = normalizedExternalVideoUrl(
    preview.customPreviewUrl || previewLesson?.videoUrl || ""
  );
  const linkedVideoCount = allLessons.filter((lesson) =>
    lesson.type === "video" && isSupportedVideoLink(lesson.videoUrl)
  ).length;

  const checks = (() => {
    const basicComplete =
      basic.title.trim().length >= 3 &&
      Boolean(
        basic.category && basic.level && basic.language && basic.thumbnail
      );
    const curriculumComplete = sections.length > 0 && allLessons.length > 0 &&
      sections.every((section) => section.title.trim().length >= 2 && section.lessons.length > 0 &&
        section.lessons.every((lesson) => lesson.title.trim().length >= 2 && (lesson.type !== "video" || isSupportedVideoLink(lesson.videoUrl)) && Number(lesson.durationMinutes) > 0));
    const previewDuration = Number(preview.duration);
    const previewComplete =
      preview.type === "none" ||
      (["timed", "smart"].includes(preview.type) &&
        previewDuration >= 45 &&
        previewDuration <= 90);
    const pricingComplete = pricing.type === "free" || Number(pricing.price) > 0;
    const resourcesComplete = true;

    return {
      basicComplete,
      curriculumComplete,
      previewComplete,
      pricingComplete,
      resourcesComplete,
      reviewReady:
        basicComplete &&
        curriculumComplete &&
        previewComplete &&
        pricingComplete &&
        resourcesComplete
    };
  })();

  const stepHasError = [!checks.basicComplete, !checks.curriculumComplete, !checks.previewComplete, !checks.pricingComplete, false, !checks.reviewReady];
  const missingCount = [
    basic.title.trim().length < 3,
    !basic.category,
    !basic.thumbnail,
    ...sections.flatMap((section) => [
      section.title.trim().length < 2,
      section.lessons.length === 0,
      ...section.lessons.flatMap((lesson) => [lesson.title.trim().length < 2, lesson.type === "video" && !isSupportedVideoLink(lesson.videoUrl), Number(lesson.durationMinutes) <= 0])
    ]),
    !checks.previewComplete,
    !checks.pricingComplete
  ].filter(Boolean).length;

  function focusFirstInvalid() {
    window.setTimeout(() => {
      const field = document.querySelector<HTMLElement>('[aria-invalid="true"]');
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  }

  function goNext() {
    if (step < stepHasError.length - 1 && stepHasError[step]) {
      setShowValidation(true);
      setSaveState("error");
      setMessage(
        step === 0
          ? "Complete the required course information before opening the curriculum. You can still save a draft."
          : step === 1
            ? "Finish the chapter and lesson fields marked in red before continuing."
            : step === 2
              ? "Choose a valid preview setup before continuing."
              : "Complete this step before continuing."
      );
      focusFirstInvalid();
      return;
    }

    setMessage("");
    setSaveState("idle");
    setStep((current) => Math.min(steps.length - 1, current + 1));
  }

  function updateBasic(field: keyof typeof basic, value: string) {
    setBasic((current) => ({ ...current, [field]: value }));
    setSaveState("idle");
  }

  async function uploadThumbnail(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setSaveState("error");
      setMessage("Choose an image file for the course thumbnail.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setSaveState("error");
      setMessage("Thumbnail image must be 5 MB or smaller.");
      return;
    }

    try {
      const data = new FormData();
      data.set("file", file);
      data.set("kind", "image");
      data.set("ownerType", "course");
      data.set("metadata", JSON.stringify({ module: "course-thumbnail" }));

      const response = await fetch("/api/upload", {
        method: "POST",
        body: data
      });
      const payload = await response.json();
      const hostedImage = payload.asset?.secureUrl ?? payload.asset?.url;

      if (!response.ok || !hostedImage) {
        throw new Error(payload.error ?? "Thumbnail upload failed.");
      }

      updateBasic("thumbnail", hostedImage);
      setMessage("Thumbnail uploaded and preview updated.");
    } catch {
      try {
        const image = await readImageAsDataUrl(file);
        updateBasic("thumbnail", image);
        setMessage("Thumbnail uploaded and preview updated.");
      } catch (error) {
        setSaveState("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "Thumbnail could not be uploaded."
        );
      }
    }
  }

  function updateSection(sectionIndex: number, patch: Partial<SectionDraft>) {
    setSections((current) =>
      current.map((section, index) =>
        index === sectionIndex ? { ...section, ...patch } : section
      )
    );
    setSaveState("idle");
  }

  function updateLesson(
    sectionIndex: number,
    lessonIndex: number,
    patch: Partial<LessonDraft>
  ) {
    setSections((current) =>
      current.map((section, index) =>
        index === sectionIndex
          ? {
              ...section,
              lessons: section.lessons.map((lesson, innerIndex) =>
                innerIndex === lessonIndex ? { ...lesson, ...patch } : lesson
              )
            }
          : section
      )
    );
    setSaveState("idle");
  }

  function addSection() {
    setSections((current) => [
      ...current,
      {
        title: "",
        description: "",
        lessons: []
      }
    ]);
  }

  function addLesson(sectionIndex: number) {
    updateSection(sectionIndex, {
      lessons: [
        ...sections[sectionIndex].lessons,
        {
          title: "",
          type: "video",
          description: "",
          videoUrl: "",
          durationMinutes: "10",
          freePreview: false,
          previewStartSeconds: "0",
          previewEndSeconds: preview.duration
        }
      ]
    });
  }

  function removeLesson(sectionIndex: number, lessonIndex: number) {
    setSections((current) =>
      current.map((section, index) =>
        index === sectionIndex
          ? {
              ...section,
              lessons: section.lessons.filter(
                (_, innerIndex) => innerIndex !== lessonIndex
              )
            }
          : section
      )
    );
  }

  function removeSection(sectionIndex: number) {
    const section = sections[sectionIndex];
    if (section.lessons.length > 0) {
      const confirmed = window.confirm(
        `Delete "${section.title || `Section ${sectionIndex + 1}`}" and its ${section.lessons.length} lesson${section.lessons.length === 1 ? "" : "s"}?`
      );
      if (!confirmed) return;
    }

    setSections((current) =>
      current.filter((_, index) => index !== sectionIndex)
    );
    setSaveState("idle");
  }

  function addResource() {
    setResourcesEnabled(true);
    setResources((current) => [
      ...current,
      {
        title: "",
        type: "PDF",
        url: "",
        accessRule: "enrolled",
        attachLevel: "course",
        downloadable: true
      }
    ]);
  }

  function buildPayload(
    status: "draft" | "published" | "unlisted" | "archived"
  ) {
    const title = basic.title.trim() || "Untitled course";
    const shortDescription =
      basic.shortDescription.trim() ||
      `${title} gives learners a clear, practical path to complete the topic.`;
    const description =
      basic.description.trim() ||
      `${title} is a practical MR Creativist course with guided lessons, resources, and a simple completion path for learners.`;
    const mappedSections = sections.map((section) => ({
      title: section.title.trim() || "Untitled section",
      description: section.description,
      status: "ready",
      lessons: section.lessons.map((lesson) => {
        const normalized = normalizedExternalVideoUrl(lesson.videoUrl);
        const sourceUrl = lesson.videoUrl.trim();
        const videoUrl = lesson.type === "video" ? sourceUrl : "";

        return {
          title: lesson.title.trim() || "Untitled lesson",
          type: lesson.type,
          sourceType: videoUrl
            ? normalized.provider === "google-drive"
              ? "google-drive"
              : "external-link"
            : "text",
          durationMinutes: Number(lesson.durationMinutes) || 0,
          durationSeconds: (Number(lesson.durationMinutes) || 0) * 60,
          summary: lesson.description,
          videoUrl: videoUrl || undefined,
          imageUrl: lesson.type === "image" ? sourceUrl || undefined : undefined,
          videoProvider: videoUrl ? normalized.provider : undefined,
          freePreview: lesson.freePreview,
          isPreview: lesson.freePreview,
          previewStartSeconds: Number(lesson.previewStartSeconds) || 0,
          previewEndSeconds:
            Number(lesson.previewEndSeconds) || Number(preview.duration) || 90,
          resources: []
        };
      })
    }));

    return {
      title,
      shortDescription,
      description,
      instructorName: basic.instructor.trim() || instructorName,
      category: basic.category || "Uncategorized",
      subcategory: basic.subcategory,
      level: basic.level,
      language: basic.language,
      price: pricing.type === "free" ? 0 : Number(pricing.price) || 0,
      compareAtPrice: Number(pricing.compareAtPrice) || undefined,
      currency: pricing.currency,
      image: basic.thumbnail,
      trailerUrl:
        preview.type === "timed" && preview.customPreviewUrl.trim()
          ? preview.customPreviewUrl
          : undefined,
      duration: minutesToDuration(totalMinutes),
      lessonsCount: allLessons.length,
      outcomes: basic.outcomes
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),
      tools: [
        "Google Drive video",
        "Smart preview",
        "Resources",
        "Certificate"
      ],
      tags: splitTags(basic.tags).length
        ? splitTags(basic.tags)
        : [basic.category, basic.level].filter((item) => item.trim().length >= 2),
      modules: mappedSections,
      previewType: preview.type,
      defaultPreviewDuration: Number(preview.duration) || 90,
      previewApplyTo: preview.applyTo,
      paywallMessage:
        preview.paywallMessage.trim() ||
        "Enroll to continue watching the full course.",
      pricingType: pricing.type,
      targetAudience: basic.audience,
      resources: resourcesEnabled
        ? resources
            .filter((resource) => resource.url.trim())
            .map((resource) => ({
              ...resource,
              label: resource.title,
              downloadable: resource.downloadable
            }))
        : [],
      status,
      isFeatured: false
    };
  }

  async function saveCourse(
    status: "draft" | "published" | "unlisted" | "archived"
  ) {
    setSaveState("saving");
    setMessage("");

    if (status === "published") {
      setShowValidation(true);
      if (!checks.reviewReady) {
        const firstInvalidStep = stepHasError.findIndex(Boolean);
        setSaveState("error");
        setStep(firstInvalidStep >= 0 && firstInvalidStep < 5 ? firstInvalidStep : 0);
        setMessage(`${missingCount} required ${missingCount === 1 ? "item is" : "items are"} missing. Complete the red fields, then publish again.`);
        focusFirstInvalid();
        return;
      }
      const invalidOutcome = basic.outcomes
        .split("\n")
        .map((item) => item.trim())
        .find((item) => item.length > 180);
      if (invalidOutcome) {
        setSaveState("error");
        setStep(0);
        setMessage("Each learning outcome must be 180 characters or less. Shorten the highlighted content and try again.");
        focusFirstInvalid();
        return;
      }
    }

    try {
      const payloadToSave = buildPayload(status);
      const response = await fetch(
        courseId ? `/api/courses/${courseId}` : "/api/courses",
        {
          method: courseId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payloadToSave)
        }
      );
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Course could not be saved.");
      }
      const expectedLessons = Number(payloadToSave.lessonsCount ?? 0);
      const persistedLessons = savedLessonCount(payload);

      if (persistedLessons < expectedLessons) {
        throw new Error(
          `Publish validation failed: MongoDB saved ${persistedLessons} of ${expectedLessons} lessons. Please try again before leaving this page.`
        );
      }

      setCourseId(String(payload.id ?? payload._id ?? courseId));
      setPublicSlug(String(payload.slug ?? publicSlug));
      setPublicationState(status);
      setSaveState("saved");
      setMessage(
        status === "published"
          ? "Course published to the public catalog."
          : status === "archived"
            ? "Course archived."
            : "Draft saved."
      );
    } catch (error) {
      setSaveState("error");
      setMessage(friendlyCourseError(error));
    }
  }

  return (
    <div className="content-frame space-y-6" data-publisher-version="guided-2026">
      <div
        className="mobile-step-strip rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3"
        aria-label={initialCourse ? "Course editing steps" : "Course creation steps"}
      >
        <div className="mb-3 flex items-center justify-between px-1 text-xs font-bold uppercase tracking-[0.18em] text-[hsl(var(--muted-foreground))]">
          <span>Step {step + 1} of {steps.length}</span>
          <span className="flex items-center gap-2">
            <Badge>{saveState === "saving" ? "Saving" : publicationState === "published" ? "Live" : publicationState === "archived" ? "Archived" : "Draft"}</Badge>
            {publicSlug ? <Link href={`/courses/${publicSlug}`} className="normal-case tracking-normal text-[hsl(var(--primary))]">View course</Link> : null}
          </span>
        </div>
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-[hsl(var(--muted))]">
          <div className="h-full rounded-full bg-[hsl(var(--primary))] transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
        </div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        {steps.map((item, index) => {
          const Icon = item.icon;
          const done = [
              checks.basicComplete,
              checks.curriculumComplete,
              checks.previewComplete,
              checks.pricingComplete,
              checks.resourcesComplete,
              checks.reviewReady
            ][index];

          return (
            <button
              key={item.title}
              type="button"
              onClick={() => setStep(index)}
              className={cn(
                "flex min-h-12 items-center gap-2 rounded-xl border border-transparent bg-[hsl(var(--muted))]/45 px-3 text-left text-sm font-bold transition-all",
              showValidation && stepHasError[index] && "border-red-500 bg-red-500/10 text-red-400",
              step === index &&
                  "border-[hsl(var(--primary))] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-sm"
              )}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[hsl(var(--muted))]">
                {done ? (
                  <CheckCircle2 className="size-4" />
                ) : (
                  <Icon className="size-4" />
                )}
              </span>
              <span className="leading-tight">{item.title}</span>
            </button>
          );
        })}
        </div>
      </div>

      {message ? (
        <p
          role={saveState === "error" ? "alert" : "status"}
          className={cn(
            "px-1 text-sm font-semibold",
            saveState === "error" ? "text-[hsl(var(--destructive))]" : "text-[hsl(var(--primary))]"
          )}
        >
          {message}
        </p>
      ) : null}

      <section className="grid gap-5 xl:grid-cols-[1fr_24rem]">
        <div className="space-y-5">
          {step === 0 ? (
            <StudioPanel>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3"><BookOpen className="size-5 text-[hsl(var(--primary))]" /><h2 className="text-xl font-black">Basic Information</h2></div>
                <Button type="button" variant="outline" onClick={() => void writeCourseWithAI()} disabled={aiBusy}>
                  <Sparkles className={cn("size-4", aiBusy && "animate-pulse")} />
                  {aiBusy ? "Writing descriptions..." : "AI assist descriptions"}
                </Button>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-2 md:col-span-2">
                  <FieldLabel required>Course title</FieldLabel>
                  <Input
                    aria-invalid={showValidation && basic.title.trim().length < 3}
                    className={showValidation && basic.title.trim().length < 3 ? "border-red-500 bg-red-500/5" : undefined}
                    value={basic.title}
                    onChange={(event) =>
                      updateBasic("title", event.target.value)
                    }
                    maxLength={100}
                    placeholder="Video Editing with Premiere Pro"
                  />
                  {showValidation && basic.title.trim().length < 3 ? <span className="text-xs font-bold text-red-500">Enter at least 3 characters.</span> : null}
                </label>
                <label className="grid gap-2 md:col-span-2">
                  <FieldLabel>Short description</FieldLabel>
                  <Input
                    value={basic.shortDescription}
                    onChange={(event) =>
                      updateBasic("shortDescription", event.target.value)
                    }
                    maxLength={180}
                    placeholder="A clear one-line promise for the course card"
                  />
                </label>
                <label className="grid gap-2 md:col-span-2">
                  <FieldLabel>Full description</FieldLabel>
                  <textarea
                    value={basic.description}
                    onChange={(event) =>
                      updateBasic("description", event.target.value)
                    }
                    className="min-h-32 rounded-md border border-[hsl(var(--border))] bg-transparent p-3 outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
                    placeholder="What students will learn, who it is for, and the outcome."
                  />
                </label>
                <label className="grid gap-2">
                  <FieldLabel required>Category</FieldLabel>
                  <select
                    value={basic.category}
                    onChange={(event) =>
                      updateBasic("category", event.target.value)
                    }
                    aria-invalid={showValidation && !basic.category}
                    className={cn("h-10 rounded-md border bg-transparent px-3", showValidation && !basic.category ? "border-red-500 bg-red-500/5" : "border-[hsl(var(--border))]")}
                  >
                    <option value="" disabled>
                      Select a category
                    </option>
                    {courseCategories.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                  {showValidation && !basic.category ? <span className="text-xs font-bold text-red-500">Select a category.</span> : null}
                </label>
                <label className="grid gap-2">
                  <FieldLabel>Subcategory</FieldLabel>
                  <Input
                    value={basic.subcategory}
                    onChange={(event) =>
                      updateBasic("subcategory", event.target.value)
                    }
                    placeholder="Premiere Pro, APIs, Branding..."
                  />
                </label>
                <label className="grid gap-2">
                  <FieldLabel required>Level</FieldLabel>
                  <select
                    value={basic.level}
                    onChange={(event) =>
                      updateBasic("level", event.target.value)
                    }
                    className="h-10 rounded-md border border-[hsl(var(--border))] bg-transparent px-3"
                  >
                    {[
                      "Beginner",
                      "Intermediate",
                      "Advanced",
                      "All levels",
                      "Expert"
                    ].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2">
                  <FieldLabel required>Language</FieldLabel>
                  <select
                    value={basic.language}
                    onChange={(event) =>
                      updateBasic("language", event.target.value)
                    }
                    className="h-10 rounded-md border border-[hsl(var(--border))] bg-transparent px-3"
                  >
                    {["English", "Kinyarwanda", "French", "Other"].map(
                      (item) => (
                        <option key={item}>{item}</option>
                      )
                    )}
                  </select>
                </label>
                <div className="grid gap-2 md:col-span-2">
                  <FieldLabel required>Thumbnail</FieldLabel>
                  <div className={cn("grid gap-3 rounded-md border p-3 sm:grid-cols-[12rem_1fr] sm:items-center", showValidation && !basic.thumbnail ? "border-red-500 bg-red-500/5" : "border-[hsl(var(--border))]")}>
                    <div className="overflow-hidden rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--muted))]">
                      {basic.thumbnail ? (
                        <img
                          src={basic.thumbnail}
                          alt=""
                          className="aspect-video w-full object-cover"
                        />
                      ) : (
                        <span className="grid aspect-video place-items-center text-[hsl(var(--muted-foreground))]">
                          <ImageIcon className="size-6" />
                        </span>
                      )}
                    </div>
                    <div className="grid gap-2">
                      <p className="text-sm text-[hsl(var(--muted-foreground))]">
                        Upload a course cover. Only the preview is shown.
                      </p>
                      <Button
                        asChild
                        variant="outline"
                        className="shrink-0 cursor-pointer"
                      >
                        <label>
                          <ImageIcon className="size-4" />
                          Upload image
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={uploadThumbnail}
                          />
                        </label>
                      </Button>
                      {basic.thumbnail ? (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => updateBasic("thumbnail", "")}
                        >
                          <Trash2 className="size-4" />
                          Remove image
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  {showValidation && !basic.thumbnail ? <span className="text-xs font-bold text-red-500">Upload a course thumbnail.</span> : null}
                </div>
                <label className="grid gap-2">
                  <FieldLabel>Students will learn</FieldLabel>
                  <textarea
                    aria-invalid={basic.outcomes.split("\n").some((item) => item.trim().length > 180)}
                    aria-describedby="course-outcomes-help"
                    value={basic.outcomes}
                    onChange={(event) =>
                      updateBasic("outcomes", event.target.value)
                    }
                    className={cn(
                      "min-h-28 rounded-md border bg-transparent p-3 outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]",
                      basic.outcomes.split("\n").some((item) => item.trim().length > 180)
                        ? "border-red-500 bg-red-500/5"
                        : "border-[hsl(var(--border))]"
                    )}
                    placeholder="One outcome per line"
                  />
                  <p id="course-outcomes-help" className={cn("text-xs", basic.outcomes.split("\n").some((item) => item.trim().length > 180) ? "font-bold text-red-500" : "text-[hsl(var(--muted-foreground))]")}>
                    One outcome per line. Maximum 180 characters for each outcome.
                  </p>
                </label>
                <label className="grid gap-2">
                  <FieldLabel>Target audience</FieldLabel>
                  <textarea
                    value={basic.audience}
                    onChange={(event) =>
                      updateBasic("audience", event.target.value)
                    }
                    className="min-h-28 rounded-md border border-[hsl(var(--border))] bg-transparent p-3 outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
                    placeholder="Who should take this course?"
                  />
                </label>
                <label className="grid gap-2 md:col-span-2">
                  <FieldLabel>Tags</FieldLabel>
                  <Input
                    value={basic.tags}
                    onChange={(event) =>
                      updateBasic("tags", event.target.value)
                    }
                    placeholder="AI, video, business, creator"
                  />
                </label>
              </div>
            </StudioPanel>
          ) : null}

          {step === 1 ? (
            <StudioPanel>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <LayoutList className="size-5 text-[hsl(var(--primary))]" />
                  <h2 className="text-xl font-black">Curriculum</h2>
                </div>
                <Button type="button" onClick={addSection}>
                  <Plus className="size-4" />
                  Add Section
                </Button>
              </div>
              <div className="space-y-4">
                {sections.map((section, sectionIndex) => (
                  <div
                    key={sectionIndex}
                    className="rounded-md border border-[hsl(var(--border))] p-4"
                  >
                    <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
                      <label className="grid gap-2">
                        <FieldLabel required>Section title</FieldLabel>
                        <Input
                          aria-invalid={showValidation && section.title.trim().length < 2}
                          className={showValidation && section.title.trim().length < 2 ? "border-red-500 bg-red-500/5" : undefined}
                          value={section.title}
                          placeholder="Section title"
                          onChange={(event) =>
                            updateSection(sectionIndex, {
                              title: event.target.value
                            })
                          }
                        />
                        {showValidation && section.title.trim().length < 2 ? (
                          <span className="text-xs font-bold text-red-500">Enter a section title.</span>
                        ) : null}
                      </label>
                      <label className="grid gap-2">
                        <FieldLabel>Section description</FieldLabel>
                        <Input
                          value={section.description}
                          placeholder="Section description"
                          onChange={(event) =>
                            updateSection(sectionIndex, {
                              description: event.target.value
                            })
                          }
                        />
                      </label>
                      <div className="flex items-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => addLesson(sectionIndex)}
                        >
                          <Plus className="size-4" />
                          Lesson
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label={`Delete ${section.title || `section ${sectionIndex + 1}`}`}
                          title="Delete section"
                          onClick={() => removeSection(sectionIndex)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>

                    {showValidation && section.lessons.length === 0 ? (
                      <p className="mt-3 text-xs font-bold text-red-500">Add at least one lesson to this section.</p>
                    ) : null}

                    <div className="mt-4 space-y-3">
                      {section.lessons.map((lesson, lessonIndex) => (
                        <div
                          key={lessonIndex}
                          className="grid gap-3 rounded-md bg-[hsl(var(--muted))]/45 p-3 lg:grid-cols-[8rem_1.1fr_1.35fr_7rem_7rem_auto]"
                        >
                          <label className="grid gap-2">
                            <FieldLabel required>Type</FieldLabel>
                            <select
                              value={lesson.type}
                              onChange={(event) =>
                                updateLesson(sectionIndex, lessonIndex, {
                                  type: event.target.value as LessonDraft["type"]
                                })
                              }
                              className="h-10 rounded-md border border-[hsl(var(--border))] bg-transparent px-3 text-sm"
                            >
                              <option value="video">Video</option>
                              <option value="article">Article</option>
                              <option value="image">Image</option>
                              <option value="quiz">Quiz</option>
                              <option value="assignment">Assignment</option>
                              <option value="download">Download</option>
                            </select>
                          </label>
                          <label className="grid gap-2">
                            <FieldLabel required>Lesson title</FieldLabel>
                            <Input
                              aria-invalid={showValidation && lesson.title.trim().length < 2}
                              className={showValidation && lesson.title.trim().length < 2 ? "border-red-500 bg-red-500/5" : undefined}
                              value={lesson.title}
                              placeholder="Lesson title"
                              onChange={(event) =>
                                updateLesson(sectionIndex, lessonIndex, {
                                  title: event.target.value
                                })
                              }
                            />
                            {showValidation && lesson.title.trim().length < 2 ? (
                              <span className="text-xs font-bold text-red-500">Enter a lesson title.</span>
                            ) : null}
                          </label>
                          <label className="grid gap-2">
                            <FieldLabel required={lesson.type === "video"}>
                              {lesson.type === "video" ? "Video URL" : "Media URL (optional)"}
                            </FieldLabel>
                            <Input
                              aria-invalid={showValidation && lesson.type === "video" && !isSupportedVideoLink(lesson.videoUrl)}
                              className={showValidation && lesson.type === "video" && !isSupportedVideoLink(lesson.videoUrl) ? "border-red-500 bg-red-500/5" : undefined}
                              value={lesson.videoUrl}
                              onChange={(event) =>
                                updateLesson(sectionIndex, lessonIndex, {
                                  videoUrl: event.target.value
                                })
                              }
                              placeholder={
                                lesson.type === "video"
                                  ? "YouTube, Vimeo, Google Drive, MP4..."
                                  : lesson.type === "image"
                                    ? "Image URL (optional)"
                                    : "Optional supporting link"
                              }
                            />
                            {showValidation && lesson.type === "video" &&
                            !isSupportedVideoLink(lesson.videoUrl) ? (
                              <span className="text-xs font-bold text-red-500">
                                Paste a valid YouTube, Vimeo, Google Drive, or direct video URL.
                              </span>
                            ) : null}
                            {lesson.type === "video" && /drive\.google\.com|docs\.google\.com/i.test(lesson.videoUrl) ? (
                              <span className="text-xs text-amber-600">
                                Google Drive may not report exact playback time. YouTube, Vimeo, or MP4 gives the most reliable automatic tracking.
                              </span>
                            ) : null}
                          </label>
                          <label className="grid gap-2">
                            <FieldLabel required>Minutes</FieldLabel>
                            <Input
                              aria-invalid={showValidation && Number(lesson.durationMinutes) <= 0}
                              className={showValidation && Number(lesson.durationMinutes) <= 0 ? "border-red-500 bg-red-500/5" : undefined}
                              value={lesson.durationMinutes}
                              onChange={(event) =>
                                updateLesson(sectionIndex, lessonIndex, {
                                  durationMinutes: event.target.value
                                })
                              }
                              inputMode="numeric"
                            />
                            {showValidation && Number(lesson.durationMinutes) <= 0 ? (
                              <span className="text-xs font-bold text-red-500">Enter the lesson duration in minutes.</span>
                            ) : null}
                          </label>
                          <label className="flex items-center gap-2 pt-6 text-sm font-semibold">
                            <input
                              type="checkbox"
                              checked={lesson.freePreview}
                              onChange={(event) =>
                                updateLesson(sectionIndex, lessonIndex, {
                                  freePreview: event.target.checked
                                })
                              }
                            />
                            Preview
                          </label>
                          <div className="flex items-end">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              aria-label="Remove lesson"
                              onClick={() =>
                                removeLesson(sectionIndex, lessonIndex)
                              }
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                          <label className="grid gap-2 lg:col-span-full">
                            <FieldLabel>Lesson instructions or summary</FieldLabel>
                            <textarea
                              value={lesson.description}
                              onChange={(event) =>
                                updateLesson(sectionIndex, lessonIndex, {
                                  description: event.target.value
                                })
                              }
                              className="min-h-20 rounded-md border border-[hsl(var(--border))] bg-transparent p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
                              placeholder="Explain what the learner will watch, read, practice, or submit."
                            />
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </StudioPanel>
          ) : null}

          {step === 2 ? (
            <StudioPanel>
              <div className="mb-5 flex items-center gap-3">
                <PlayCircle className="size-5 text-[hsl(var(--primary))]" />
                <h2 className="text-xl font-black">Preview Settings</h2>
              </div>
              <div className="grid gap-4">
                {[
                  [
                    "smart",
                    "Smart Lesson Preview",
                    "Recommended. Student watches part of a real lesson before the paywall."
                  ],
                  [
                    "timed",
                    "Timed Preview",
                    "Play a controlled part of a real lesson, then show the correct access prompt."
                  ],
                  [
                    "none",
                    "No Preview",
                    "Course details only until enrollment."
                  ]
                ].map(([value, label, body]) => (
                  <label
                    key={value}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-md border border-[hsl(var(--border))] p-4",
                      preview.type === value &&
                        "border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/10"
                    )}
                  >
                    <input
                      type="radio"
                      name="previewType"
                      checked={preview.type === value}
                      onChange={() =>
                        setPreview((current) => ({ ...current, type: value }))
                      }
                    />
                    <span>
                      <span className="block font-black">{label}</span>
                      <span className="mt-1 block text-sm text-[hsl(var(--muted-foreground))]">
                        {body}
                      </span>
                    </span>
                  </label>
                ))}
                {preview.type === "timed" ? (
                  <label className="grid gap-2">
                    <FieldLabel required>
                      Optional trailer or lesson preview link
                    </FieldLabel>
                    <Input
                      value={preview.customPreviewUrl}
                      onChange={(event) =>
                        setPreview((current) => ({
                          ...current,
                          customPreviewUrl: event.target.value
                        }))
                      }
                      placeholder="https://drive.google.com/file/d/..."
                    />
                  </label>
                ) : null}
                {preview.type !== "none" ? (
                <div className="grid gap-4 md:grid-cols-3">
                  <label className="grid gap-2">
                    <FieldLabel>Default duration</FieldLabel>
                    <select
                      value={preview.duration}
                      onChange={(event) =>
                        setPreview((current) => ({
                          ...current,
                          duration: event.target.value
                        }))
                      }
                      className="h-10 rounded-md border border-[hsl(var(--border))] bg-transparent px-3"
                    >
                      {[
                        ["45", "45 seconds"],
                        ["60", "60 seconds"],
                        ["90", "90 seconds"]
                      ].map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-2 md:col-span-2">
                    <FieldLabel>Apply preview to</FieldLabel>
                    <select
                      value={preview.applyTo}
                      onChange={(event) =>
                        setPreview((current) => ({
                          ...current,
                          applyTo: event.target.value
                        }))
                      }
                      className="h-10 rounded-md border border-[hsl(var(--border))] bg-transparent px-3"
                    >
                      <option value="first">First lesson only</option>
                      <option value="selected">Selected preview lessons</option>
                      <option value="all">All lessons</option>
                    </select>
                  </label>
                </div>
                ) : null}
                {preview.type !== "none" ? (
                <label className="grid gap-2">
                  <FieldLabel>Paywall message</FieldLabel>
                  <Input
                    value={preview.paywallMessage}
                    onChange={(event) =>
                      setPreview((current) => ({
                        ...current,
                        paywallMessage: event.target.value
                      }))
                    }
                  />
                </label>
                ) : null}
              </div>
            </StudioPanel>
          ) : null}

          {step === 3 ? (
            <StudioPanel>
              <div className="mb-5 flex items-center gap-3">
                <CircleDollarSign className="size-5 text-[hsl(var(--primary))]" />
                <h2 className="text-xl font-black">Pricing</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                {[
                  ["paid", "Paid", "One-time payment"],
                  ["free", "Free", "Enroll without payment"],
                  ["subscription", "Subscription", "Active plan required"]
                ].map(([value, label, body]) => (
                  <label
                    key={value}
                    className={cn(
                      "cursor-pointer rounded-md border border-[hsl(var(--border))] p-4",
                      pricing.type === value &&
                        "border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/10"
                    )}
                  >
                    <input
                      className="mr-2"
                      type="radio"
                      name="pricingType"
                      checked={pricing.type === value}
                      onChange={() =>
                        setPricing((current) => ({ ...current, type: value }))
                      }
                    />
                    <span className="font-black">{label}</span>
                    <span className="mt-2 block text-sm text-[hsl(var(--muted-foreground))]">
                      {body}
                    </span>
                  </label>
                ))}
                <label className="grid gap-2">
                  <FieldLabel>Price</FieldLabel>
                  <Input
                    value={pricing.price}
                    disabled={pricing.type === "free"}
                    onChange={(event) =>
                      setPricing((current) => ({
                        ...current,
                        price: event.target.value
                      }))
                    }
                    inputMode="decimal"
                  />
                </label>
                <label className="grid gap-2">
                  <FieldLabel>Compare price</FieldLabel>
                  <Input
                    value={pricing.compareAtPrice}
                    disabled={pricing.type === "free"}
                    onChange={(event) =>
                      setPricing((current) => ({
                        ...current,
                        compareAtPrice: event.target.value
                      }))
                    }
                    inputMode="decimal"
                  />
                </label>
                <label className="grid gap-2">
                  <FieldLabel>Currency</FieldLabel>
                  <select
                    value={pricing.currency}
                    onChange={(event) =>
                      setPricing((current) => ({
                        ...current,
                        currency: event.target.value
                      }))
                    }
                    className="h-10 rounded-md border border-[hsl(var(--border))] bg-transparent px-3"
                  >
                    <option>USD</option>
                    <option>FRW</option>
                  </select>
                </label>
              </div>
            </StudioPanel>
          ) : null}

          {step === 4 ? (
            <StudioPanel>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <FileArchive className="size-5 text-[hsl(var(--primary))]" />
                  <h2 className="text-xl font-black">Resources</h2>
                </div>
                <Button type="button" onClick={addResource}>
                  <Plus className="size-4" />
                  Add Resource
                </Button>
              </div>
              <label className="mb-4 flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={resourcesEnabled}
                  onChange={(event) =>
                    setResourcesEnabled(event.target.checked)
                  }
                />
                Enable downloadable course resources
              </label>
              {resourcesEnabled ? (
                <div className="space-y-3">
                  {resources.map((resource, index) => (
                    <div
                      key={index}
                      className="grid gap-3 rounded-md border border-[hsl(var(--border))] p-3 lg:grid-cols-[1fr_8rem_1fr_9rem_9rem_10rem_auto]"
                    >
                      <Input
                        value={resource.title}
                        onChange={(event) =>
                          setResources((current) =>
                            current.map((item, innerIndex) =>
                              innerIndex === index
                                ? { ...item, title: event.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="Resource title"
                      />
                      <select
                        value={resource.type}
                        onChange={(event) =>
                          setResources((current) =>
                            current.map((item, innerIndex) =>
                              innerIndex === index
                                ? { ...item, type: event.target.value }
                                : item
                            )
                          )
                        }
                        className="h-10 rounded-md border border-[hsl(var(--border))] bg-transparent px-3"
                      >
                        {[
                          "PDF",
                          "ZIP",
                          "RAR",
                          "Template",
                          "Project File",
                          "Other"
                        ].map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
                      <Input
                        value={resource.url}
                        onChange={(event) =>
                          setResources((current) =>
                            current.map((item, innerIndex) =>
                              innerIndex === index
                                ? { ...item, url: event.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="Resource link"
                      />
                      <select
                        value={resource.accessRule}
                        onChange={(event) =>
                          setResources((current) =>
                            current.map((item, innerIndex) =>
                              innerIndex === index
                                ? {
                                    ...item,
                                    accessRule: event.target
                                      .value as ResourceDraft["accessRule"]
                                  }
                                : item
                            )
                          )
                        }
                        className="h-10 rounded-md border border-[hsl(var(--border))] bg-transparent px-3"
                      >
                        <option value="enrolled">Enrolled</option>
                        <option value="free">Free</option>
                      </select>
                      <select
                        value={resource.attachLevel}
                        onChange={(event) =>
                          setResources((current) =>
                            current.map((item, innerIndex) =>
                              innerIndex === index
                                ? {
                                    ...item,
                                    attachLevel: event.target
                                      .value as ResourceDraft["attachLevel"]
                                  }
                                : item
                            )
                          )
                        }
                        className="h-10 rounded-md border border-[hsl(var(--border))] bg-transparent px-3"
                      >
                        <option value="course">Course</option>
                        <option value="lesson">Lesson</option>
                      </select>
                      <label className="flex h-10 items-center gap-2 rounded-md border border-[hsl(var(--border))] px-3 text-sm font-semibold">
                        <input
                          type="checkbox"
                          checked={resource.downloadable}
                          onChange={(event) =>
                            setResources((current) =>
                              current.map((item, innerIndex) =>
                                innerIndex === index
                                  ? {
                                      ...item,
                                      downloadable: event.target.checked
                                    }
                                  : item
                              )
                            )
                          }
                        />
                        Download
                      </label>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() =>
                          setResources((current) =>
                            current.filter(
                              (_, innerIndex) => innerIndex !== index
                            )
                          )
                        }
                        aria-label="Remove resource"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-[hsl(var(--border))] p-6 text-sm text-[hsl(var(--muted-foreground))]">
                  Resources are optional. Continue to review when the course has
                  no files.
                </div>
              )}
            </StudioPanel>
          ) : null}

          {step === 5 ? (
            <StudioPanel>
              <div className="mb-5 flex items-center gap-3">
                <ListChecks className="size-5 text-[hsl(var(--primary))]" />
                <h2 className="text-xl font-black">Review</h2>
              </div>
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="space-y-3">
                  <CheckRow
                    label="Course title ready"
                    ok={checks.basicComplete}
                  />
                  <CheckRow
                    label="At least one lesson title"
                    ok={checks.curriculumComplete}
                  />
                  <CheckRow
                    label="Preview configured"
                    ok={checks.previewComplete}
                  />
                  <CheckRow
                    label="Pricing configured"
                    ok={checks.pricingComplete}
                  />
                  <CheckRow
                    label="Resources checked"
                    ok={checks.resourcesComplete}
                  />
                </div>
                <div className="rounded-md border border-[hsl(var(--border))] p-4">
                  <p className="text-sm font-black uppercase tracking-[0.12em] text-[hsl(var(--primary))]">
                    Course summary
                  </p>
                  <h3 className="mt-3 text-xl font-black">
                    {basic.title || "Untitled course"}
                  </h3>
                  <div className="mt-4 grid gap-2 text-sm text-[hsl(var(--muted-foreground))]">
                    <span>{sections.length} sections</span>
                    <span>{allLessons.length} lessons</span>
                    <span>{linkedVideoCount} video links</span>
                    <span>
                      {minutesToDuration(totalMinutes)} total duration
                    </span>
                    <span>
                      {pricing.type === "free"
                        ? "Free"
                        : `${pricing.currency} ${pricing.price || 0}`}
                    </span>
                  </div>
                </div>
              </div>
            </StudioPanel>
          ) : null}
        </div>

        <aside className="space-y-5">
          <StudioPanel>
            <div className="flex items-center gap-2">
              <ImageIcon className="size-5 text-[hsl(var(--primary))]" />
              <p className="font-black">Live Summary</p>
            </div>
            <div className="mt-4 overflow-hidden rounded-md border border-[hsl(var(--border))]">
              {basic.thumbnail ? (
                <img
                  src={basic.thumbnail}
                  alt=""
                  className="aspect-video w-full object-cover"
                />
              ) : (
                <span className="grid aspect-video place-items-center text-sm text-[hsl(var(--muted-foreground))]">
                  Course thumbnail preview
                </span>
              )}
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <CheckRow
                label={basic.title || "Course title"}
                ok={Boolean(basic.title)}
              />
              <CheckRow
                label={`${allLessons.length} lessons`}
                ok={allLessons.length > 0}
              />
              <CheckRow
                label={`${linkedVideoCount} video · ${Math.max(0, allLessons.length - linkedVideoCount)} other lesson types`}
                ok={checks.curriculumComplete}
              />
              <CheckRow
                label={`${pricing.type} access`}
                ok={checks.pricingComplete}
              />
            </div>
          </StudioPanel>

          <StudioPanel>
            <div className="flex items-center gap-2">
              <Video className="size-5 text-[hsl(var(--primary))]" />
              <p className="font-black">Video Preview</p>
            </div>
            {previewSource.embedUrl ? (
              <div className="relative mt-4 aspect-video overflow-hidden rounded-md border border-[hsl(var(--border))] bg-black">
                <iframe
                  src={previewSource.embedUrl}
                  title="Course video preview"
                  allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                  allowFullScreen
                  className={
                    previewSource.provider === "google-drive"
                      ? "absolute -top-[7%] left-0 h-[114%] w-full border-0"
                      : "absolute inset-0 h-full w-full border-0"
                  }
                />
              </div>
            ) : (
              <div className="mt-4 grid aspect-video place-items-center rounded-md border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 p-5 text-center text-sm text-[hsl(var(--muted-foreground))]">
                <div>
                  <Link2 className="mx-auto mb-2 size-6 text-[hsl(var(--primary))]" />
                  Paste a Google Drive lesson link to preview it here.
                </div>
              </div>
            )}
          </StudioPanel>

        </aside>
      </section>

      <div className="sticky bottom-0 z-10 flex flex-wrap justify-between gap-3 border-t border-[hsl(var(--border))] bg-[hsl(var(--background))]/95 py-3 backdrop-blur">
        <Button
          type="button"
          variant="outline"
          disabled={step === 0}
          onClick={() => setStep((current) => Math.max(0, current - 1))}
        >
          <ArrowLeft className="size-4" />
          Previous
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void saveCourse("draft")}
          >
            <Save className="size-4" />
            Save Draft
          </Button>
          {courseId ? (
            <Button
              type="button"
              variant="outline"
              disabled={saveState === "saving"}
              onClick={() => void saveCourse("archived")}
            >
              <FileArchive className="size-4" />
              Archive
            </Button>
          ) : null}
          {step < steps.length - 1 ? (
            <Button
              type="button"
              onClick={goNext}
            >
              Next
              <ArrowRight className="size-4" />
            </Button>
          ) : null}
          {step === steps.length - 1 ? (
            <Button
              type="button"
              disabled={saveState === "saving"}
              onClick={() => void saveCourse("published")}
            >
              Publish
              <Send className="size-4" />
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
