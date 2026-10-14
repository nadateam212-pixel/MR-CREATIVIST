"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  CircleDollarSign,
  Loader2,
  MailPlus,
  Search,
  ShieldCheck,
  UserMinus,
  UserPlus,
  UserRoundCheck,
  UserRoundX,
  X
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type CourseAccessUser = {
  id: string;
  name: string;
  email: string;
  enrolled: boolean;
  registered: boolean;
  accountStatus: string;
  paymentStatus: "paid" | "not_paid";
  paymentLabel: string;
  accessSource: string;
};

type CourseEnrollment = {
  id: string;
  userId?: string;
  learnerName: string;
  learnerEmail: string;
  status: string;
  progressPercent: number;
  grantedAt?: string;
  registered: boolean;
  paymentStatus: "paid" | "not_paid";
  paymentLabel: string;
  accessSource: string;
};

function paymentBadgeClass(paymentStatus: CourseAccessUser["paymentStatus"]) {
  return paymentStatus === "paid"
    ? "border-emerald-500/40 text-emerald-500"
    : "border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]";
}

export function AdminCourseAccessManager({
  course,
  onClose
}: {
  course: { id: string; title: string };
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<CourseAccessUser[]>([]);
  const [enrollments, setEnrollments] = useState<CourseEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  const loadAccess = useCallback(
    async (search = "") => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("q", search.trim());
        const response = await fetch(
          `/api/admin/courses/${encodeURIComponent(course.id)}/access?${params.toString()}`,
          { cache: "no-store" }
        );
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(
            payload.error ?? "Course access could not be loaded."
          );
        }
        setUsers(payload.users ?? []);
        setEnrollments(payload.enrollments ?? []);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Course access could not be loaded."
        );
      } finally {
        setLoading(false);
      }
    },
    [course.id]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void loadAccess(), 0);
    return () => window.clearTimeout(timer);
  }, [loadAccess]);

  async function grantAccess(user: CourseAccessUser) {
    const userKey = user.id || user.email;
    setBusy(userKey);
    try {
      const response = await fetch(
        `/api/admin/courses/${encodeURIComponent(course.id)}/access`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            user.registered
              ? { userId: user.id }
              : { email: user.email, learnerName: user.name }
          )
        }
      );
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          payload.error ?? "Course access could not be granted."
        );
      }
      toast.success(
        payload.message ?? `${user.name} can now access this course.`
      );
      await loadAccess(query);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Course access could not be granted."
      );
    } finally {
      setBusy("");
    }
  }

  async function revokeAccess(enrollment: CourseEnrollment) {
    if (
      !window.confirm(
        `Remove ${enrollment.learnerName}'s access to ${course.title}? Their saved learning progress will be preserved.`
      )
    ) {
      return;
    }

    setBusy(enrollment.id);
    try {
      const params = new URLSearchParams({ enrollmentId: enrollment.id });
      const response = await fetch(
        `/api/admin/courses/${encodeURIComponent(course.id)}/access?${params.toString()}`,
        { method: "DELETE" }
      );
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          payload.error ?? "Course access could not be removed."
        );
      }
      toast.success(`${enrollment.learnerName}'s course access was removed.`);
      await loadAccess(query);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Course access could not be removed."
      );
    } finally {
      setBusy("");
    }
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void loadAccess(query);
  }

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-access-title"
    >
      <section className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-2xl">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[hsl(var(--border))] bg-[hsl(var(--card))]/95 p-5 backdrop-blur">
          <div>
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.14em] text-[hsl(var(--primary))]">
              <ShieldCheck className="size-4" />
              Admin course access
            </div>
            <h2
              id="course-access-title"
              className="mt-2 text-xl font-black"
            >
              Manage students
            </h2>
            <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
              {course.title}
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Close course access manager"
            onClick={onClose}
          >
            <X className="size-4" />
          </Button>
        </header>

        <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
          <section className="space-y-3">
            <div>
              <h3 className="font-black">Grant course access</h3>
              <p className="mt-1 text-xs leading-5 text-[hsl(var(--muted-foreground))]">
                Search a registered learner by name or email. For someone new,
                enter their complete email to reserve access before registration.
              </p>
            </div>
            <div className="rounded-lg border border-[hsl(var(--primary))]/25 bg-[hsl(var(--primary))]/5 p-3 text-xs leading-5 text-[hsl(var(--muted-foreground))]">
              <p className="flex items-center gap-2 font-bold text-[hsl(var(--foreground))]">
                <ShieldCheck className="size-4 text-[hsl(var(--primary))]" />
                Administrator-only payment override
              </p>
              <p className="mt-1">
                Normal learners must complete payment for paid courses. A manual
                grant changes course access only; it never records a payment.
              </p>
            </div>
            <form
              className="grid gap-2 sm:grid-cols-[1fr_auto]"
              onSubmit={submitSearch}
            >
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Full name or email address"
                aria-label="Search users by name or email"
              />
              <Button
                type="submit"
                variant="outline"
                disabled={loading || query.trim().length < 2}
              >
                {loading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Search className="size-4" />
                )}
                Search
              </Button>
            </form>
            <div className="grid gap-2" aria-live="polite">
              {users.map((user) => {
                const userKey = user.id || user.email;

                return (
                  <article
                    key={userKey}
                    className="grid gap-3 rounded-lg border border-[hsl(var(--border))] p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-[hsl(var(--muted-foreground))]">
                        {user.email}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Badge
                          className={
                            user.registered
                              ? "border-sky-500/40 text-sky-500"
                              : "border-amber-500/40 text-amber-500"
                          }
                        >
                          {user.registered ? (
                            <UserRoundCheck className="size-3" />
                          ) : (
                            <UserRoundX className="size-3" />
                          )}
                          {user.registered ? "Registered" : "Not registered"}
                        </Badge>
                        <Badge className={paymentBadgeClass(user.paymentStatus)}>
                          <CircleDollarSign className="size-3" />
                          {user.paymentLabel}
                        </Badge>
                        {user.accountStatus === "suspended" ? (
                          <Badge className="border-red-500/40 text-red-500">
                            Suspended
                          </Badge>
                        ) : null}
                      </div>
                      {!user.registered ? (
                        <p className="mt-2 text-xs leading-5 text-[hsl(var(--muted-foreground))]">
                          Access activates when this person registers and signs in
                          with the exact email above.
                        </p>
                      ) : null}
                    </div>
                    {user.enrolled ? (
                      <Badge className="shrink-0 border-emerald-500/40 text-emerald-500">
                        <CheckCircle2 className="size-3" />
                        Access active
                      </Badge>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void grantAccess(user)}
                        disabled={
                          busy === userKey ||
                          user.accountStatus === "suspended"
                        }
                      >
                        {busy === userKey ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : user.registered ? (
                          <UserPlus className="size-4" />
                        ) : (
                          <MailPlus className="size-4" />
                        )}
                        {user.registered ? "Grant access" : "Reserve access"}
                      </Button>
                    )}
                  </article>
                );
              })}
              {!loading && query.trim().length >= 2 && users.length === 0 ? (
                <p className="rounded-md border border-dashed border-[hsl(var(--border))] p-4 text-sm text-[hsl(var(--muted-foreground))]">
                  No account matches. Enter a complete email address to reserve
                  manual access for an unregistered learner.
                </p>
              ) : null}
              {!query.trim() ? (
                <p className="rounded-md border border-dashed border-[hsl(var(--border))] p-4 text-sm text-[hsl(var(--muted-foreground))]">
                  Enter at least two characters to find a learner account.
                </p>
              ) : null}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-black">Current access</h3>
                <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">
                  Paid and administrator-granted learners
                </p>
              </div>
              <Badge>{enrollments.length} students</Badge>
            </div>
            <div className="grid gap-2">
              {enrollments.map((enrollment) => (
                <article
                  key={enrollment.id}
                  className="grid gap-3 rounded-lg border border-[hsl(var(--border))] p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {enrollment.learnerName}
                    </p>
                    <p className="truncate text-xs text-[hsl(var(--muted-foreground))]">
                      {enrollment.learnerEmail}
                    </p>
                    <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">
                      {Math.round(enrollment.progressPercent)}% complete · {enrollment.status}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge
                        className={
                          enrollment.registered
                            ? "border-sky-500/40 text-sky-500"
                            : "border-amber-500/40 text-amber-500"
                        }
                      >
                        {enrollment.registered
                          ? "Registered"
                          : "Awaiting registration"}
                      </Badge>
                      <Badge
                        className={paymentBadgeClass(
                          enrollment.paymentStatus
                        )}
                      >
                        {enrollment.paymentLabel}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label={`Remove ${enrollment.learnerName}'s course access`}
                    onClick={() => void revokeAccess(enrollment)}
                    disabled={busy === enrollment.id}
                  >
                    {busy === enrollment.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <UserMinus className="size-4" />
                    )}
                  </Button>
                </article>
              ))}
              {!loading && enrollments.length === 0 ? (
                <p className="rounded-md border border-dashed border-[hsl(var(--border))] p-4 text-sm text-[hsl(var(--muted-foreground))]">
                  No students have active access yet.
                </p>
              ) : null}
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
