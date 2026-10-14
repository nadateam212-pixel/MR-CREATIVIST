"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { createAndSendAuthOtp, type AuthOtpPurpose } from "@/lib/auth-otp";
import connectMongoDB from "@/lib/mongodb";
import {
  createAndSendPasswordReset,
  resetPasswordWithToken
} from "@/lib/password-reset";
import { rateLimit } from "@/lib/rate-limit";
import { envBoolean } from "@/lib/env";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema
} from "@/lib/validations";
import ReferralProfile from "@/models/ReferralProfile";
import User from "@/models/User";

const defaultValidatedRoles = [
  "client",
  "student",
  "instructor",
  "seller",
  "freelancer",
  "consultant"
];

export type FormState = {
  ok: boolean;
  message: string;
};

export type OtpFormState = FormState & {
  email?: string;
  redirectTo?: string;
};

export type PasswordResetFormState = FormState & {
  email?: string;
};

function sanitizeRedirectTarget(value: unknown) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed.startsWith("/")) return "";
  if (trimmed.startsWith("//")) return "";
  if (trimmed.includes("://")) return "";
  return trimmed;
}

function normalizeReferralCode(value?: unknown) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";

  try {
    const url = new URL(raw);
    return (
      url.searchParams.get("referral") ||
      url.searchParams.get("ref") ||
      url.searchParams.get("code") ||
      ""
    )
      .trim()
      .toUpperCase();
  } catch {
    return raw.replace(/[^a-z0-9-]+/gi, "").toUpperCase();
  }
}

function referralCodeFor(email: string) {
  const local =
    email
      .split("@")[0]
      ?.replace(/[^a-z0-9]+/gi, "")
      .slice(0, 8)
      .toUpperCase() || "MRC";
  return `MRC-${local}`;
}

export async function loginAction(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  const raw = Object.fromEntries(formData);
  const callbackUrl = sanitizeRedirectTarget(raw.callbackUrl);
  const parsed = loginSchema.safeParse(raw);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid login details."
    };
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const limit = rateLimit(`login:${normalizedEmail}`, 8, 15 * 60_000);
  if (!limit.success) {
    return { ok: false, message: "Too many login attempts. Try again later." };
  }

  let redirectTo = callbackUrl || "/dashboard";
  let nextRedirect = "";

  try {
    await connectMongoDB();
    const user = await User.findOne({ email: normalizedEmail })
      .select("+passwordHash _id name role accountStatus")
      .lean();
    if (!user?.passwordHash || user.accountStatus === "suspended") {
      return { ok: false, message: "Email or password is incorrect." };
    }

    const validPassword = await bcrypt.compare(
      parsed.data.password,
      user.passwordHash
    );
    if (!validPassword) {
      return { ok: false, message: "Email or password is incorrect." };
    }

    const role = String(user?.role ?? "client").toLowerCase();
    const isAdmin = role === "admin";

    if (isAdmin || !envBoolean("AUTH_REQUIRE_LOGIN_OTP", true)) {
      redirectTo = isAdmin
        ? callbackUrl.startsWith("/admin")
          ? callbackUrl
          : "/admin/dashboard"
        : callbackUrl || "/dashboard";
      try {
        await signIn("credentials", {
          email: normalizedEmail,
          password: parsed.data.password,
          redirect: false,
          redirectTo
        });
      } catch (error) {
        if (error instanceof AuthError) {
          return { ok: false, message: "Email or password is incorrect." };
        }

        throw error;
      }
      nextRedirect = redirectTo;
    } else {
      const otp = await createAndSendAuthOtp(normalizedEmail, "login", {
        userId: String(user._id),
        name: user.name
      });

      if (!otp.delivery.ok) {
        return { ok: false, message: otp.delivery.message };
      }
      nextRedirect = `/verify-otp?email=${encodeURIComponent(normalizedEmail)}&mode=login&callbackUrl=${encodeURIComponent(redirectTo)}`;
    }
  } catch {
    return {
      ok: false,
      message: "Sign in could not finish. Check your connection and try again."
    };
  }

  redirect(nextRedirect);
}

export async function registerAction(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  const raw = Object.fromEntries(formData);
  const callbackUrl = sanitizeRedirectTarget(raw.callbackUrl);
  const redirectTo = callbackUrl || "/dashboard";
  const parsed = registerSchema.safeParse(raw);

  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Invalid registration details."
    };
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const limit = rateLimit(`register:${normalizedEmail}`, 5, 60 * 60_000);
  if (!limit.success) {
    return {
      ok: false,
      message: "Too many registration attempts. Try again later."
    };
  }

  await connectMongoDB();
  const referralCode = normalizeReferralCode(parsed.data.referral);
  const referrer = referralCode
    ? await ReferralProfile.findOne({ code: referralCode, status: "active" })
        .select("userId userEmail code")
        .lean()
    : null;
  const existingUser = await User.findOne({ email: normalizedEmail })
    .select("+passwordHash emailVerifiedAt name")
    .lean();

  if (existingUser) {
    if (!existingUser.emailVerifiedAt && existingUser.passwordHash) {
      const validPassword = await bcrypt.compare(
        parsed.data.password,
        existingUser.passwordHash
      );
      if (validPassword) {
        if (!envBoolean("AUTH_REQUIRE_REGISTRATION_OTP", true)) {
          redirect(`/login?callbackUrl=${encodeURIComponent(redirectTo)}`);
        }
        const otp = await createAndSendAuthOtp(normalizedEmail, "register", {
          userId: String(existingUser._id),
          name: existingUser.name
        });
        if (!otp.delivery.ok) {
          return { ok: false, message: otp.delivery.message };
        }
        redirect(
          `/verify-otp?email=${encodeURIComponent(normalizedEmail)}&mode=register&callbackUrl=${encodeURIComponent(redirectTo)}`
        );
      }
    }

    return { ok: false, message: "An account already exists for this email." };
  }

  const hashedPassword = await bcrypt.hash(parsed.data.password, 12);
  const user = await User.create({
    name: parsed.data.name.trim(),
    email: normalizedEmail,
    passwordHash: hashedPassword,
    role: "client",
    validatedRoles: defaultValidatedRoles,
    authProviders: ["credentials"],
    ...(referrer && referrer.userEmail !== normalizedEmail
      ? {
          referredByUserId: referrer.userId,
          referredByEmail: referrer.userEmail,
          referredByCode: referrer.code,
          referredAt: new Date()
        }
      : {})
  });

  await ReferralProfile.findOneAndUpdate(
    { userEmail: normalizedEmail },
    {
      $setOnInsert: {
        userId: user._id,
        userEmail: normalizedEmail,
        code: referralCodeFor(normalizedEmail),
        commissionRate: 0.1,
        metadata: { source: "registration" }
      }
    },
    { upsert: true }
  );

  if (!envBoolean("AUTH_REQUIRE_REGISTRATION_OTP", true)) {
    redirect(`/login?callbackUrl=${encodeURIComponent(redirectTo)}`);
  }

  const otp = await createAndSendAuthOtp(user.email, "register", {
    userId: String(user._id),
    name: user.name
  });
  if (!otp.delivery.ok) return { ok: false, message: otp.delivery.message };

  redirect(
    `/verify-otp?email=${encodeURIComponent(user.email)}&mode=register&callbackUrl=${encodeURIComponent(redirectTo)}`
  );
}

export async function verifyOtpAction(
  _state: OtpFormState,
  formData: FormData
): Promise<OtpFormState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const code = String(formData.get("code") ?? "").trim();
  const purpose = (
    formData.get("mode") === "register" ? "register" : "login"
  ) as AuthOtpPurpose;
  const callbackUrl = sanitizeRedirectTarget(formData.get("callbackUrl"));

  if (!email || !/^\d{6}$/.test(code)) {
    return {
      ok: false,
      email,
      message: "Enter the 6-digit OTP sent to your email."
    };
  }

  try {
    await signIn("email-otp", {
      email,
      code,
      purpose,
      redirect: false
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        ok: false,
        email,
        message: "The OTP code is invalid or expired."
      };
    }

    console.error("[auth:otp] Sign-in failed after OTP verification", error);
    return {
      ok: false,
      email,
      message:
        "Your code was accepted, but the secure session could not start. Request a new OTP and try again."
    };
  }

  let redirectTo = callbackUrl || "/dashboard";

  try {
    await connectMongoDB();
    const user = await User.findOne({ email }).select("role").lean();
    if (String(user?.role ?? "client") === "admin") {
      redirectTo = callbackUrl.startsWith("/admin")
        ? callbackUrl
        : "/admin/dashboard";
    }
  } catch {
    redirectTo = callbackUrl || "/dashboard";
  }

  return {
    ok: true,
    email,
    redirectTo,
    message: "OTP verified. Redirecting..."
  };
}

export async function resendOtpAction(
  _state: OtpFormState,
  formData: FormData
): Promise<OtpFormState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const purpose = (
    formData.get("mode") === "register" ? "register" : "login"
  ) as AuthOtpPurpose;

  if (!email) {
    return { ok: false, message: "Email is required to resend the OTP." };
  }

  const limit = rateLimit(`resend-otp:${purpose}:${email}`, 3, 10 * 60_000);
  if (!limit.success) {
    return {
      ok: false,
      email,
      message: "Too many OTP requests. Wait a few minutes and try again."
    };
  }

  try {
    await connectMongoDB();
    const user = await User.findOne({ email }).select("_id name").lean();
    if (!user) {
      return { ok: false, email, message: "No account exists for this email." };
    }

    const otp = await createAndSendAuthOtp(email, purpose, {
      userId: String(user._id),
      name: user.name
    });

    if (!otp.delivery.ok) {
      return {
        ok: false,
        email,
        message: otp.delivery.message
      };
    }

    return {
      ok: true,
      email,
      message: "A new OTP was accepted by the email provider."
    };
  } catch (error) {
    console.error("[auth:otp] Resend request failed", error);
    return {
      ok: false,
      email,
      message:
        "The email service could not process this OTP request. Refresh the page and try again."
    };
  }
}

export async function requestPasswordResetAction(
  _state: PasswordResetFormState,
  formData: FormData
): Promise<PasswordResetFormState> {
  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Enter a valid email address."
    };
  }

  const email = parsed.data.email.toLowerCase();
  const limit = rateLimit(`password-reset:${email}`, 4, 60 * 60_000);
  if (!limit.success) {
    return {
      ok: false,
      email,
      message: "Too many reset requests. Try again later."
    };
  }

  const result = await createAndSendPasswordReset(email);

  if (!result.delivery.ok) {
    return {
      ok: false,
      email,
      message: `${result.delivery.message} Try again after email delivery is configured.`
    };
  }

  const message =
    result.delivery.provider === "console"
      ? "A reset link was created in the development server console."
      : "If an account exists for this email, a reset link has been sent.";

  return { ok: true, email, message };
}

export async function resetPasswordAction(
  _state: PasswordResetFormState,
  formData: FormData
): Promise<PasswordResetFormState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Enter a valid new password."
    };
  }

  const result = await resetPasswordWithToken(
    parsed.data.token,
    parsed.data.password
  );
  if (!result.ok) {
    return { ok: false, message: result.message ?? "Password reset failed." };
  }

  try {
    await signIn("credentials", {
      email: result.email,
      password: parsed.data.password,
      redirect: false
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        ok: true,
        message: "Password updated. Sign in with your new password."
      };
    }

    throw error;
  }

  redirect("/dashboard");
}
