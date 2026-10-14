"use client";

import { useActionState, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { MailCheck, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { verifyOtpAction, type OtpFormState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/forms/submit-button";

const initialState: OtpFormState = {
  ok: false,
  message: ""
};

export function OtpVerificationForm({
  email,
  mode,
  callbackUrl = "",
  canSkip = false
}: {
  email: string;
  mode: "login" | "register";
  callbackUrl?: string;
  canSkip?: boolean;
}) {
  const [verifyState, verifyAction] = useActionState(verifyOtpAction, {
    ...initialState,
    email
  });
  const [resendState, setResendState] = useState<OtpFormState>({
    ...initialState,
    email
  });
  const [resending, setResending] = useState(false);

  async function handleResend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResending(true);
    setResendState({ ok: false, email, message: "" });

    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: mode, action: "send" })
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
      } | null;
      const ok = response.ok && payload?.ok !== false;
      const message =
        payload?.message ||
        payload?.error ||
        (ok
          ? "A new OTP was accepted by the email provider."
          : "The email provider could not deliver a new OTP. Try again shortly.");

      setResendState({ ok, email, message });
    } catch {
      setResendState({
        ok: false,
        email,
        message:
          "The OTP request could not reach the server. Refresh this page and try again."
      });
    } finally {
      setResending(false);
    }
  }

  useEffect(() => {
    if (verifyState.message) {
      toast[verifyState.ok ? "success" : "error"](verifyState.message);
    }
    if (verifyState.ok && verifyState.redirectTo) {
      // A document navigation waits for the Server Action response (including
      // its Set-Cookie session header) before loading the protected page.
      window.location.replace(verifyState.redirectTo);
    }
  }, [verifyState]);

  useEffect(() => {
    if (resendState.message) {
      toast[resendState.ok ? "success" : "error"](resendState.message);
    }
  }, [resendState]);

  return (
    <div className="space-y-5">
      <div className="rounded-md border border-[hsl(var(--primary))]/25 bg-[hsl(var(--primary))]/10 p-4 text-sm text-[hsl(var(--foreground))]">
        <MailCheck className="mb-3 size-5 text-[hsl(var(--primary))]" />
        Enter the 6-digit OTP sent to <span className="font-bold">{email}</span>
        . Use the newest code if you request another one.
      </div>

      <form action={verifyAction} className="space-y-4">
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="mode" value={mode} />
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <div className="space-y-2">
          <Label htmlFor="code">OTP code</Label>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            pattern="[0-9]{6}"
            placeholder="123456"
            className="text-center text-2xl font-black tracking-[0.28em]"
            required
          />
        </div>
        <SubmitButton>
          {mode === "register" ? "Verify account" : "Verify and sign in"}
        </SubmitButton>
      </form>

      {canSkip ? (
        <Button
          asChild
          variant="outline"
          className="w-full border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
        >
          <Link href={callbackUrl || "/dashboard"}>
            {mode === "register" ? "Skip for now" : "Continue to dashboard"}
          </Link>
        </Button>
      ) : null}

      <form onSubmit={handleResend}>
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="mode" value={mode} />
        <Button
          type="submit"
          variant="outline"
          className="w-full border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
          disabled={resending}
        >
          <RefreshCw className={resending ? "size-4 animate-spin" : "size-4"} />
          Send a new OTP
        </Button>
      </form>

      {resendState.message ? (
        <p
          role="status"
          className={`rounded-md border px-4 py-3 text-sm ${
            resendState.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-300"
          }`}
        >
          {resendState.message}
        </p>
      ) : null}

      <p className="text-center text-xs leading-5 text-[hsl(var(--muted-foreground))]">
        Email not arriving? Request a new OTP or{" "}
        <Link
          href="/forgot-password"
          className="font-bold text-[hsl(var(--primary))] hover:text-[hsl(var(--foreground))]"
        >
          reset your password
        </Link>
        .
      </p>
    </div>
  );
}
