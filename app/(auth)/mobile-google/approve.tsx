"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function MobileGoogleApprove({ id, name }: { id: string; name: string }) {
  const [message, setMessage] = useState("");
  const [approved, setApproved] = useState(false);
  async function confirm() {
    try {
      const response = await fetch("/api/mobile/auth/google", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "approve", id }) });
      const result = await response.json();
      setApproved(response.ok);
      setMessage(response.ok ? "Approved. Return to the MR Creativist app." : String(result.error));
    } catch { setMessage("Unable to complete sign-in. Try again."); }
  }
  return <main className="grid min-h-[100dvh] place-items-center p-5"><section className="max-w-sm rounded-3xl border bg-[hsl(var(--card))] p-6 text-center"><h1 className="text-xl font-black">Connect MR Creativist</h1><p className="my-4 text-sm">Continue as {name} on your mobile device.</p><Button disabled={approved} onClick={() => void confirm()}>Approve sign-in</Button><p role="status" className="mt-3 text-sm">{message}</p></section></main>;
}
