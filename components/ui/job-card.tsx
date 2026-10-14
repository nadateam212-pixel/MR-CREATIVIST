"use client";

import Link from "next/link";
import { CalendarDays, ExternalLink, MapPin } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import { VerifiedMark } from "@/components/ui/verified-mark";

export type JobCardData = {
  id?: string;
  title?: string;
  slug?: string;
  companyName?: string;
  companyLogo?: string;
  location?: string;
  applicationDeadline?: string | Date;
  status?: string;
  isFeatured?: boolean;
};

export function jobCardIsClosed(job: JobCardData) {
  if (["closed", "archived"].includes(String(job.status ?? "").toLowerCase())) {
    return true;
  }
  if (!job.applicationDeadline) return false;
  const deadline = new Date(job.applicationDeadline);
  deadline.setHours(23, 59, 59, 999);
  return Number.isFinite(deadline.getTime()) && deadline.getTime() < Date.now();
}

function deadlineLabel(value?: string | Date) {
  if (!value) return "Open until filled";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Open until filled";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}

export function JobCard({
  job,
  onOpen,
  priority = false
}: {
  job: JobCardData;
  onOpen?: () => void;
  priority?: boolean;
}) {
  const closed = jobCardIsClosed(job);
  const href = job.slug ? `/jobs/${job.slug}` : "/jobs";

  return (
    <article
      data-job-card
      data-home-brand="Job"
      className="reference-card flex h-full min-w-0 flex-col overflow-hidden"
    >
      <Link href={href} className="reference-card-media relative block aspect-square">
        {job.companyLogo ? (
          <SafeImage
            src={job.companyLogo}
            alt={`${job.companyName || "Company"} job image`}
            fill
            sizes="(min-width: 1200px) 25vw, (min-width: 640px) 45vw, 92vw"
            priority={priority}
            fetchPriority={priority ? "high" : undefined}
            className="object-cover"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-5xl font-black text-[hsl(var(--primary))]">
            {job.companyName?.[0] ?? "M"}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2.5 p-3">
        <div className="min-w-0">
          <h3 className="reference-card-title line-clamp-2 min-h-10">
            <Link href={href} className="hover:text-[hsl(var(--primary))]">
              {job.title || "Open position"}
            </Link>
          </h3>
          <p className="reference-card-meta mt-1 flex min-w-0 items-center gap-1 font-bold">
            <span className="truncate">{job.companyName || "Hiring company"}</span>
            {job.isFeatured ? (
              <VerifiedMark label="Featured employer" className="size-3.5" />
            ) : null}
          </p>
        </div>
        <div className="reference-card-meta grid grid-cols-2 gap-2 border-t border-[hsl(var(--border))] pt-2">
          <span className="flex min-w-0 items-center gap-1">
            <MapPin className="size-3.5 shrink-0 text-[hsl(var(--primary))]" />
            <span className="truncate">{job.location || "Remote"}</span>
          </span>
          <span className="flex min-w-0 items-center justify-end gap-1 text-right">
            <CalendarDays className="size-3.5 shrink-0 text-[hsl(var(--primary))]" />
            <span className="truncate">{deadlineLabel(job.applicationDeadline)}</span>
          </span>
        </div>
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            className={`mt-auto inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg text-xs font-black tracking-[0.12em] text-white shadow-sm transition hover:-translate-y-0.5 ${
              closed ? "bg-red-600 hover:bg-red-700" : "bg-[hsl(var(--primary))] hover:opacity-90"
            }`}
          >
            <ExternalLink className="size-4" />
            {closed ? "CLOSED" : "APPLY"}
          </button>
        ) : (
          <Link
            href={href}
            className={`mt-auto inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg text-xs font-black tracking-[0.12em] text-white shadow-sm transition hover:-translate-y-0.5 ${
              closed ? "bg-red-600 hover:bg-red-700" : "bg-[hsl(var(--primary))] hover:opacity-90"
            }`}
          >
            <ExternalLink className="size-4" />
            {closed ? "CLOSED" : "VIEW & APPLY"}
          </Link>
        )}
      </div>
    </article>
  );
}
