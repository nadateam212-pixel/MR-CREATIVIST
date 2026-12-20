"use client";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function DeleteAccountForm() {
  const { status } = useSession();
  const [confirmed, setConfirmed] = useState(false);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    try {
      const response = await fetch("/api/account/deletion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmed, reason }) });
      const data = await response.json();
      setMessage(response.ok ? "Your deletion request has been received. Support will follow up with the account owner." : data.error);
    } catch { setMessage("Could not submit your request. Try again or contact support."); }
    finally { setBusy(false); }
  }
  if (status === "loading") return <p>Loading…</p>;
  if (status !== "authenticated") return <Button asChild className="w-full"><Link href="/login?callbackUrl=/delete-account">Sign in to request deletion</Link></Button>;
  return <section className="space-y-3 rounded-2xl border bg-[hsl(var(--card))] p-4"><label className="block text-sm font-semibold">Reason (optional)<textarea className="mt-2 min-h-24 w-full rounded-xl border bg-transparent p-3" maxLength={2000} value={reason} onChange={event => setReason(event.target.value)}/></label><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)}/> I understand the account and associated data will be permanently removed after the request is processed.</label><Button variant="destructive" disabled={!confirmed || busy} className="w-full" onClick={() => void submit()}>Request account deletion</Button><p role="status" className="text-sm">{message}</p></section>;
}
