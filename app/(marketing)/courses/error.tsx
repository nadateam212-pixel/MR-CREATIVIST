"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const RECOVERY_KEY = "mrc:courses:error-recovery";
const RECOVERY_COOLDOWN_MS = 30_000;

export default function CoursesError({ reset }: { reset: () => void }) {
  const [recovering, setRecovering] = useState(true);

  useEffect(() => {
    const now = Date.now();
    let lastRecovery = now;

    try {
      lastRecovery = Number(
        window.sessionStorage.getItem(RECOVERY_KEY) ?? 0
      );
    } catch {
      const timer = window.setTimeout(() => setRecovering(false), 0);
      return () => window.clearTimeout(timer);
    }

    if (
      !Number.isFinite(lastRecovery) ||
      now - lastRecovery > RECOVERY_COOLDOWN_MS
    ) {
      try {
        window.sessionStorage.setItem(RECOVERY_KEY, String(now));
      } catch {
        const timer = window.setTimeout(() => setRecovering(false), 0);
        return () => window.clearTimeout(timer);
      }
      const timer = window.setTimeout(() => window.location.reload(), 150);
      return () => window.clearTimeout(timer);
    }

    const timer = window.setTimeout(() => setRecovering(false), 0);
    return () => window.clearTimeout(timer);
  }, []);

  function retryWithFreshPage() {
    try {
      window.sessionStorage.removeItem(RECOVERY_KEY);
    } catch {
      // A direct reload still works when storage is unavailable.
    }
    reset();
    window.location.reload();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-3xl font-semibold">
        {recovering ? "Refreshing courses" : "Courses need a fresh page"}
      </h1>
      <p className="mt-3 text-[hsl(var(--muted-foreground))]">
        {recovering
          ? "Restoring the latest course experience..."
          : "Your account is safe. Reload the latest course files and continue."}
      </p>
      <Button className="mt-6" onClick={retryWithFreshPage} disabled={recovering}>
        {recovering ? "Refreshing..." : "Reload courses"}
      </Button>
    </div>
  );
}
