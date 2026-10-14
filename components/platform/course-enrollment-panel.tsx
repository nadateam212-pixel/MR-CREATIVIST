"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Check,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Loader2,
  MapPin,
  ShieldCheck,
  Smartphone,
  UserRound,
  Wallet
} from "lucide-react";
import { BillingAddressFields } from "@/components/forms/billing-address-fields";
import {
  PaymentMethodSelector,
  type CheckoutPaymentDetails,
  type CheckoutPaymentMethod
} from "@/components/platform/payment-method-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  billingAddressIsComplete,
  emptyBillingAddress,
  formatBillingAddress,
  type BillingAddressValue
} from "@/lib/billing-address";
import {
  convertMoney,
  formatConvertedAmount,
  isFreePrice,
  parseMoney
} from "@/lib/currency";
import { titleFromCourseSlug } from "@/lib/course-media";
import { publicPaymentErrorMessage } from "@/lib/payment-errors";
import { useI18n } from "@/hooks/use-i18n";
import { usePlatformStore } from "@/hooks/use-platform-store";
import { useUserPreferences } from "@/hooks/use-user-preferences";

type EnrollmentCourse = {
  id?: string;
  title: string;
  slug: string;
  level: string;
  certificate: string;
  price: string;
  outcomes: string[];
};

const paymentMethodLabels: Record<CheckoutPaymentMethod, string> = {
  mtn_momo: "MTN MoMo",
  paypal: "PayPal",
  stripe: "Stripe",
  wallet: "MR wallet"
};

export function CourseEnrollmentPanel({
  slug,
  course,
  returnTo: requestedReturnTo = ""
}: {
  slug: string;
  course?: EnrollmentCourse | null;
  returnTo?: string;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const [paymentMethod, setPaymentMethod] =
    useState<CheckoutPaymentMethod>("mtn_momo");
  const [paymentDetails, setPaymentDetails] = useState<CheckoutPaymentDetails>({
    mobilePhone: "",
    paypalEmail: "",
    cardNumber: "",
    cardName: "",
    cardExpiry: "",
    cardCvc: ""
  });
  const [complete, setComplete] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState("");
  const [pendingPayment, setPendingPayment] = useState(false);
  const [walletBalanceFrw, setWalletBalanceFrw] = useState(0);
  const [billingAddress, setBillingAddress] =
    useState<BillingAddressValue>(emptyBillingAddress);
  const preferences = useUserPreferences();
  const { t } = useI18n();
  const enrollCourse = usePlatformStore((state) => state.enrollCourse);
  const createdCourses = usePlatformStore((state) => state.createdCourses);
  const localCourse = createdCourses.find((item) => item.slug === slug);
  const resolvedCourse =
    course ??
    (localCourse
      ? {
          id: localCourse.slug,
          title: localCourse.title,
          slug: localCourse.slug,
          level: localCourse.level,
          certificate: localCourse.certificate,
          price: localCourse.price,
          outcomes: localCourse.outcomes
        }
      : {
          id: slug,
          title: titleFromCourseSlug(slug),
          slug,
          level: "Beginner",
          certificate: "Completion certificate",
          price: "$0",
          outcomes: [
            "Start learning",
            "Complete practice tasks",
            "Earn certificate-ready proof"
          ]
        });
  const resolvedCourseId = resolvedCourse.id ?? resolvedCourse.slug;
  const resolvedCourseSlug = resolvedCourse.slug;
  const [serverEnrollment, setServerEnrollment] = useState({
    email: "",
    enrolled: false
  });
  const sessionEmail = session?.user?.email?.toLowerCase() ?? "";
  const alreadyEnrolled =
    serverEnrollment.email === sessionEmail && serverEnrollment.enrolled;
  const parsedPrice = parseMoney(resolvedCourse.price ?? "$0");
  const subtotal = parsedPrice
    ? convertMoney(
        parsedPrice.amount,
        parsedPrice.currency,
        "USD",
        preferences.usdToFrw
      )
    : 0;
  const total = subtotal;
  const freeCourse = isFreePrice(resolvedCourse.price ?? "$0");
  const displayMoney = (amount: number) =>
    formatConvertedAmount(
      amount,
      "USD",
      preferences.currency,
      preferences.usdToFrw
    );
  const displayFrw = (amount: number) =>
    formatConvertedAmount(amount, "FRW", "FRW", preferences.usdToFrw);
  const displayCourseMoney = (amount: number) =>
    amount <= 0 ? "Free" : displayMoney(amount);
  const highlights = resolvedCourse.outcomes.filter(Boolean).slice(0, 3);
  const selectedPaymentLabel = freeCourse
    ? "Free enrollment"
    : paymentMethodLabels[paymentMethod];
  const billingSummary = formatBillingAddress(billingAddress);
  const learnerName = session?.user?.name || "Signed-in learner";
  const enrollmentActive = complete || alreadyEnrolled;
  const returnTo =
    requestedReturnTo.startsWith("/") && !requestedReturnTo.startsWith("//")
      ? requestedReturnTo
      : `/courses/${encodeURIComponent(resolvedCourse.slug)}`;

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      try {
        const [walletResponse, profileResponse] = await Promise.all([
          fetch("/api/wallet", { cache: "no-store" }),
          fetch("/api/profile", { cache: "no-store" })
        ]);
        const [walletPayload, profilePayload] = await Promise.all([
          walletResponse.json().catch(() => ({})),
          profileResponse.json().catch(() => ({}))
        ]);
        if (active && walletResponse.ok) {
          setWalletBalanceFrw(Number(walletPayload.balance ?? 0));
        }
        if (active && profileResponse.ok) {
          if (profilePayload.billingAddress) {
            setBillingAddress({
              ...emptyBillingAddress,
              ...profilePayload.billingAddress
            });
          }
          const savedPhone = String(profilePayload.phone ?? "").trim();
          if (savedPhone) {
            setPaymentDetails((current) =>
              current.mobilePhone
                ? current
                : { ...current, mobilePhone: savedPhone }
            );
          }
        }
      } catch {
        if (active) setWalletBalanceFrw(0);
      }
    }

    void loadAccount();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!sessionEmail) return undefined;

    let active = true;
    void fetch(
      `/api/enrollments?courseId=${encodeURIComponent(resolvedCourseId)}`,
      { cache: "no-store" }
    )
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (active) {
          setServerEnrollment({
            email: sessionEmail,
            enrolled: Boolean(response.ok && payload.item)
          });
        }
      })
      .catch(() => {
        if (active) {
          setServerEnrollment({ email: sessionEmail, enrolled: false });
        }
      });
    return () => {
      active = false;
    };
  }, [resolvedCourseId, sessionEmail]);

  useEffect(() => {
    if (!pendingPayment) return undefined;

    let active = true;
    async function checkEnrollment() {
      try {
        await fetch("/api/wallet?sync=intouch", { cache: "no-store" });
        const response = await fetch(
          `/api/enrollments?courseId=${encodeURIComponent(resolvedCourseId)}`,
          { cache: "no-store" }
        );
        const payload = await response.json().catch(() => ({}));
        if (!active || !response.ok || !payload.item) return;

        enrollCourse(resolvedCourseSlug);
        setComplete(true);
        setPendingPayment(false);
        window.location.replace(returnTo);
      } catch {
        // Keep polling while the provider callback or status endpoint settles.
      }
    }

    void checkEnrollment();
    const timer = window.setInterval(() => void checkEnrollment(), 8_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [
    enrollCourse,
    pendingPayment,
    resolvedCourseId,
    resolvedCourseSlug,
    returnTo
  ]);

  async function completeEnrollment() {
    if (submitting || pendingPayment) return;
    if (!session?.user) {
      const enrollmentUrl = `/courses/${resolvedCourse.slug}/enroll?returnTo=${encodeURIComponent(returnTo)}`;
      router.push(`/login?callbackUrl=${encodeURIComponent(enrollmentUrl)}`);
      return;
    }

    if (!freeCourse && paymentMethod === "stripe") {
      setStatus(
        "Stripe card payments are coming soon. Choose MTN MoMo, PayPal, or Wallet."
      );
      return;
    }
    if (
      !freeCourse &&
      paymentMethod === "mtn_momo" &&
      !paymentDetails.mobilePhone.trim()
    ) {
      setStatus("Enter the MTN Mobile Money number that will approve payment.");
      return;
    }
    if (!freeCourse && !billingAddressIsComplete(billingAddress)) {
      setStatus(
        "Enter your billing address or use the live location button before payment."
      );
      return;
    }

    setSubmitting(true);
    setStatus(freeCourse ? "Saving enrollment..." : "Processing payment...");

    try {
      const response = await fetch(
        freeCourse ? "/api/enrollments" : "/api/checkout/course",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseId: resolvedCourse.id ?? resolvedCourse.slug,
            paidAmount: total,
            paymentMethod,
            paymentDetails,
            buyerName: session.user.name,
            buyerEmail: session.user.email,
            billingAddress
          })
        }
      );
      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.error ?? "Enrollment could not be saved.");
      }

      if (payload.approvalUrl) {
        setStatus("Redirecting to PayPal...");
        globalThis.location.assign(payload.approvalUrl);
        return;
      }

      setStatus(payload.message ?? "Enrollment saved.");
      if (payload.status === "pending") {
        setPendingPayment(true);
        setStatus(
          `${payload.message ?? "Payment is pending."} This page will open your course automatically after MTN confirms payment.`
        );
        setSubmitting(false);
        return;
      }

      enrollCourse(resolvedCourse.slug);
      setComplete(true);
      router.replace(returnTo);
      router.refresh();
    } catch (error) {
      setStatus(
        publicPaymentErrorMessage(
          error,
          "Enrollment could not be completed. Please review the details and try again."
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_32rem]">
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap gap-2">
              <Badge>{resolvedCourse.level}</Badge>
              <Badge>{resolvedCourse.certificate}</Badge>
              {freeCourse ? (
                <Badge className="border-emerald-500/45 text-emerald-500">
                  Free
                </Badge>
              ) : null}
            </div>
            <h1 className="mt-4 max-w-3xl text-2xl font-black leading-tight sm:text-3xl">
              {resolvedCourse.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">
              Review the course, confirm your payment details, and unlock your
              learning dashboard.
            </p>
          </div>

          {enrollmentActive ? (
            <div className="border-t border-[hsl(var(--border))] bg-emerald-500/5 p-5 sm:p-6">
              <p className="flex items-center gap-2 text-lg font-semibold text-emerald-500">
                <CheckCircle2 className="size-5" />
                Enrollment active
              </p>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">
                Your lessons, progress tracking, assessments, and certificate
                eligibility are ready.
              </p>
              {status ? (
                <p className="mt-3 text-sm font-medium">{status}</p>
              ) : null}
              <Button asChild className="mt-4">
                <a href={returnTo}>
                  <GraduationCap className="size-4" />
                  Continue learning
                </a>
              </Button>
            </div>
          ) : (
            <div className="border-t border-[hsl(var(--border))] p-5 sm:p-6">
              <p className="text-xs font-black uppercase tracking-[0.14em] text-[hsl(var(--primary))]">
                Course includes
              </p>
              <div className="mt-4 grid gap-3">
                {highlights.map((outcome) => (
                  <div key={outcome} className="flex items-start gap-3">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]">
                      <Check className="size-3.5" />
                    </span>
                    <p className="text-sm leading-6">{outcome}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 grid gap-3 border-t border-[hsl(var(--border))] pt-5 sm:grid-cols-3">
                <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))]">
                  <ShieldCheck className="size-4 text-[hsl(var(--primary))]" />
                  Secure checkout
                </div>
                <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))]">
                  <GraduationCap className="size-4 text-[hsl(var(--primary))]" />
                  Learning access
                </div>
                <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))]">
                  <CheckCircle2 className="size-4 text-[hsl(var(--primary))]" />
                  Progress saved
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="overflow-hidden xl:sticky xl:top-24">
        <CardHeader className="border-b border-[hsl(var(--border))] bg-[hsl(var(--muted))]/20">
          <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.14em] text-[hsl(var(--primary))]">
            <ShieldCheck className="size-4" />
            Secure checkout
          </p>
          <CardTitle className="pt-1 text-xl">Enrollment summary</CardTitle>
          <p className="text-sm leading-6 text-[hsl(var(--muted-foreground))]">
            Everything needed to complete enrollment is in this panel.
          </p>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <div className="rounded-lg border border-[hsl(var(--border))] p-4">
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[hsl(var(--muted-foreground))]">
                  {t("commerce.coursePrice")}
                </span>
                <span className="font-semibold">
                  {displayCourseMoney(subtotal)}
                </span>
              </div>
              <div className="border-t border-[hsl(var(--border))] pt-3 text-base font-black">
                <div className="flex items-center justify-between gap-4">
                  <span>{t("commerce.total")}</span>
                  <span>{displayCourseMoney(total)}</span>
                </div>
              </div>
              {!freeCourse ? (
                <div className="flex items-center justify-between gap-4 border-t border-[hsl(var(--border))] pt-3 text-xs">
                  <span className="flex items-center gap-2 text-[hsl(var(--muted-foreground))]">
                    <Wallet className="size-3.5" />
                    Wallet balance
                  </span>
                  <span>{displayFrw(walletBalanceFrw)}</span>
                </div>
              ) : null}
            </div>
          </div>

          {!enrollmentActive && !freeCourse ? (
            <>
              <section>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className="text-sm font-bold">Payment method</p>
                  <span className="text-xs text-[hsl(var(--muted-foreground))]">
                    Required
                  </span>
                </div>
                <PaymentMethodSelector
                  value={paymentMethod}
                  onChange={setPaymentMethod}
                  details={paymentDetails}
                  onDetailsChange={setPaymentDetails}
                  walletBalance={displayFrw(walletBalanceFrw)}
                />
              </section>

              <section className="rounded-lg border border-[hsl(var(--border))] p-4">
                <BillingAddressFields
                  value={billingAddress}
                  onChange={setBillingAddress}
                  disabled={submitting || pendingPayment}
                  compact
                  showPostalCode={false}
                />
                <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-[hsl(var(--muted-foreground))]">
                  <MapPin className="mt-0.5 size-3.5 shrink-0" />
                  This address appears on your payment bill. You can enter it or
                  capture your live location.
                </p>
              </section>
            </>
          ) : null}

          {!enrollmentActive ? (
            <div className="rounded-lg bg-[hsl(var(--muted))]/35 p-4 text-sm">
              <p className="mb-3 text-xs font-black uppercase tracking-[0.12em] text-[hsl(var(--muted-foreground))]">
                Review details
              </p>
              <dl className="grid gap-3">
                <div className="flex items-start justify-between gap-4">
                  <dt className="flex items-center gap-2 text-[hsl(var(--muted-foreground))]">
                    <UserRound className="size-4" />
                    Learner
                  </dt>
                  <dd className="max-w-[60%] break-words text-right font-medium">
                    {learnerName}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="flex items-center gap-2 text-[hsl(var(--muted-foreground))]">
                    <CreditCard className="size-4" />
                    Payment
                  </dt>
                  <dd className="text-right font-medium">
                    {selectedPaymentLabel}
                  </dd>
                </div>
                {!freeCourse && paymentMethod === "mtn_momo" ? (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="flex items-center gap-2 text-[hsl(var(--muted-foreground))]">
                      <Smartphone className="size-4" />
                      Phone number
                    </dt>
                    <dd className="max-w-[60%] break-words text-right font-medium">
                      {paymentDetails.mobilePhone.trim() || "Not entered"}
                    </dd>
                  </div>
                ) : null}
                {!freeCourse ? (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="flex items-center gap-2 text-[hsl(var(--muted-foreground))]">
                      <MapPin className="size-4" />
                      Address
                    </dt>
                    <dd className="max-w-[62%] break-words text-right font-medium">
                      {billingSummary || "Not completed"}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>
          ) : null}

          {status ? (
            <p
              role="status"
              className="rounded-lg border border-[hsl(var(--primary))]/25 bg-[hsl(var(--primary))]/5 p-3 text-sm leading-6"
            >
              {status}
            </p>
          ) : null}

          {enrollmentActive ? (
            <Button asChild className="w-full">
              <a href={returnTo}>
                <GraduationCap className="size-4" />
                Open course
              </a>
            </Button>
          ) : (
            <Button
              className="w-full"
              disabled={submitting || pendingPayment}
              onClick={completeEnrollment}
            >
              {submitting || pendingPayment ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CreditCard className="size-4" />
              )}
              {submitting
                ? "Processing enrollment"
                : pendingPayment
                  ? "Waiting for MTN approval"
                  : freeCourse
                    ? "Start free course"
                    : "Pay and enroll"}
            </Button>
          )}
          {!enrollmentActive ? (
            <p className="text-center text-xs leading-5 text-[hsl(var(--muted-foreground))]">
              Course access unlocks automatically after payment confirmation.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
