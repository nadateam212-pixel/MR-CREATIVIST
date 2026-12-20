import type { Metadata } from "next";
import { DeleteAccountForm } from "./request-form";

export const metadata: Metadata = { title: "Delete your MR Creativist account" };

export default function DeleteAccountPage() {
  return <main className="mx-auto max-w-lg space-y-5 px-4 py-8"><h1 className="text-2xl font-black">Delete your MR Creativist account</h1><p className="text-sm leading-6 text-[hsl(var(--muted-foreground))]">Request permanent deletion of your account and associated personal data. Sign in to verify ownership and submit your request. Our support team will review the request, remove account information and related personal data, and contact you about any outstanding purchases or records that must be retained for legal, security or dispute-resolution purposes.</p><DeleteAccountForm/><p className="text-sm">If you cannot access your account, <a className="underline" href="/contact">contact MR Creativist support</a> to request assistance verifying your identity.</p><a className="text-sm underline" href="/privacy">Privacy policy</a></main>;
}
