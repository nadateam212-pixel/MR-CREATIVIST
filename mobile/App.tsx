import "./global.css";
import { useEffect, useMemo } from "react";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, getStateFromPath, type LinkingOptions } from "@react-navigation/native";
import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppState } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { restoreCurrency, useCurrency } from "./src/currency";
import { apiFetch } from "./src/api/client";
import { useCart } from "./src/cart";
import { useRestoreLocale } from "./src/localization";
import { useAuthStore } from "./src/auth/store";
import type { RootStackParamList } from "./src/navigation/types";
import { resolveWebsiteRoute } from "./src/navigation/websiteRoutes";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { lightNavigationTheme, darkNavigationTheme, useIsDark, useRestoreAppearance } from "./src/theme";

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ["mrcreativist://", "https://mrcreativist.ca"],
  getStateFromPath(path, options) {
    if (typeof window !== "undefined" && typeof window.localStorage !== "undefined" && (path === "" || path === "/") && !window.localStorage.getItem("mrcreativist.onboarded")) return { routes: [{ name: "Welcome" }] };
    const target = resolveWebsiteRoute(path);
    if (!target) return getStateFromPath(path, options);
    if (target.name === "Tabs") return { routes: [{ name: "Tabs", state: { routes: [{ name: String(target.params?.screen ?? "Home") }] } }] };
    return { index: 1, routes: [{ name: "Tabs" }, target] };
  },
  config: {
    initialRouteName: "Tabs",
    screens: {
      Welcome: "welcome",
      Tabs: { screens: { Home: "", Learn: "learn", Market: "market", Work: "work", Profile: "profile" } },
      Courses: "courses",
      CourseDetail: "courses/:id",
      CoursePlayer: "dashboard/learning/:id",
      Marketplace: "marketplace",
      Cart: "marketplace/cart",
      OrderDetail: "marketplace/orders/:id",
      ProductDetail: "marketplace/product/:id",
      Jobs: "jobs",
      JobDetail: "jobs/:id",
      Freelancers: "freelancers",
      FreelancerProfile: "freelancers/:id",
      Businesses: "business-directory",
      BusinessDetail: "business-directory/:id",
      Services: "consulting",
      ServiceDetail: "consulting/:id",
      Articles: "blog",
      ArticleDetail: "blog/:id",
      Search: "search",
      Messages: "messages",
      Conversation: "messages/:userId",
      Notifications: "notifications",
      Downloads: "dashboard/downloads",
      Referrals: "dashboard/referrals",
      PublicProfile: "profile/:id",
      People: "people/:role",
      CertificateVerify: "certificates/verify/:code?",
      RecoverPassword: "forgot-password",
      ResetPassword: "reset-password/:token",
      Auth: "auth/:mode?"
    }
  }
};

export default function App() {
  useRestoreAppearance();
  useRestoreLocale();
  useEffect(() => { void restoreCurrency().catch(() => undefined); void apiFetch<{ usdToFrw: number }>("/api/exchange-rate").then(({ usdToFrw }) => { if (usdToFrw > 0) useCurrency.setState({ rate: usdToFrw }); }).catch(() => undefined); }, []);
  useEffect(() => { void useCart.getState().restore(); }, []);
  const dark = useIsDark();
  const accountId = useAuthStore((state) => state.user?.id);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      focusManager.setFocused(state === "active");
      if (state === "active" && !useAuthStore.getState().user && !useAuthStore.getState().busy) void useAuthStore.getState().restore();
    });
    return () => subscription.remove();
  }, []);
  const queryClient = useMemo(() => new QueryClient({ defaultOptions: { queries: { retry: 2, staleTime: 30_000 }, mutations: { retry: 0 } } }), [accountId]);
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <NavigationContainer theme={dark ? darkNavigationTheme : lightNavigationTheme} linking={linking}>
          <StatusBar style={dark ? "light" : "dark"} />
          <RootNavigator />
        </NavigationContainer>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
