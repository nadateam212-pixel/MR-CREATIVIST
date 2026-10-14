"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "next-auth/react";
import { useEffect, useState } from "react";
import { FirebaseNotificationProvider } from "@/components/notifications/firebase-notification-provider";
import { useUserPreferences } from "@/hooks/use-user-preferences";

function PreferenceDocumentSync() {
  const preferences = useUserPreferences();

  useEffect(() => {
    document.documentElement.lang = preferences.language;
    document.documentElement.dataset.currency = preferences.currency;
    document.documentElement.dataset.language = preferences.language;
  }, [preferences.currency, preferences.language]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false
          }
        }
      })
  );

  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <PreferenceDocumentSync />
        <FirebaseNotificationProvider />
        {children}
      </QueryClientProvider>
    </SessionProvider>
  );
}
