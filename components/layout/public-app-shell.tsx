"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Bell,
  Bot,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  Clock3,
  GraduationCap,
  Headphones,
  Home,
  LayoutDashboard,
  MessageSquare,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  User,
  Users
} from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { LanguageCurrencySettings } from "@/components/layout/language-currency-settings";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { ContextualSearch } from "@/components/layout/contextual-search";
import { ModeToggle } from "@/components/mode-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/use-i18n";
import { usePlatformStore } from "@/hooks/use-platform-store";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";

const tools = [
  { href: "/", labelKey: "nav.home", fallback: "Home", icon: Home },
  {
    href: "/courses",
    labelKey: "nav.courses",
    fallback: "Courses",
    icon: GraduationCap
  },
  {
    href: "/freelancers",
    labelKey: "nav.freelancers",
    fallback: "Freelancers",
    icon: Users
  },
  {
    href: "/marketplace",
    labelKey: "nav.marketplace",
    fallback: "Marketplace",
    icon: ShoppingBag
  },
  {
    href: "/business-directory",
    labelKey: "nav.businesses",
    fallback: "Businesses",
    icon: Building2
  },
  {
    href: "/jobs",
    labelKey: "nav.jobs",
    fallback: "Jobs",
    icon: BriefcaseBusiness
  },
  { href: "/blog", labelKey: "nav.blogs", fallback: "Blogs", icon: Newspaper },
  {
    href: "/ai-tools",
    labelKey: "nav.aiTools",
    fallback: "AI Tools",
    icon: Bot
  },
  {
    href: "/messages",
    labelKey: "nav.messages",
    fallback: "Messages",
    icon: MessageSquare
  },
  {
    href: "/support",
    labelKey: "nav.support",
    fallback: "Support",
    icon: Headphones
  },
  { href: "/profile", labelKey: "nav.profile", fallback: "Profile", icon: User }
];

const activityItems = [
  "New job published for AI Workflow Specialist",
  "Business profile updated with new services",
  "Course certificate verified",
  "Product inquiry moved to messages",
  "MrCreativist.AI generation completed"
];

const mobileNavItems = [
  { href: "/", labelKey: "nav.home", fallback: "Home", icon: Home },
  {
    href: "/courses",
    labelKey: "nav.courses",
    fallback: "Learn",
    icon: GraduationCap
  },
  {
    href: "/marketplace",
    labelKey: "nav.marketplace",
    fallback: "Market",
    icon: ShoppingBag
  },
  {
    href: "/jobs",
    labelKey: "nav.jobs",
    fallback: "Work",
    icon: BriefcaseBusiness
  },
  { href: "/profile", labelKey: "nav.profile", fallback: "Profile", icon: User }
];

const mobileNavLabels: Record<string, string> = {
  "/": "Home",
  "/courses": "Learn",
  "/marketplace": "Market",
  "/jobs": "Work",
  "/profile": "Profile"
};

function mobilePageName(pathname: string) {
  if (pathname === "/") return "Home";
  if (pathname.startsWith("/courses")) return "Courses";
  if (pathname.startsWith("/marketplace")) return "Marketplace";
  if (pathname.startsWith("/jobs")) return "Jobs";
  if (pathname.startsWith("/ai-tools")) return "MR Creativist AI";
  if (pathname.startsWith("/profile")) return "My Profile";
  if (pathname.startsWith("/freelancers")) return "Freelancers";
  if (pathname.startsWith("/business-directory")) return "Businesses";
  return "MR Creativist";
}

const createItems = [
  {
    href: "/instructor/courses/create",
    label: "Create Course",
    helper: "Publish lessons and learning content",
    icon: GraduationCap
  },
  {
    href: "/seller/products/create",
    label: "Add Product",
    helper: "Sell digital or physical products",
    icon: ShoppingBag
  },
  {
    href: "/freelancer/gigs",
    label: "Create Gig",
    helper: "Offer services to clients",
    icon: Sparkles
  },
  {
    href: "/studio/jobs",
    label: "Post Job",
    helper: "Publish hiring opportunities",
    icon: BriefcaseBusiness
  },
  {
    href: "/seller/shop",
    label: "Business Listing",
    helper: "Manage your public storefront",
    icon: Building2
  },
  {
    href: "/studio",
    label: "Creator Studio",
    helper: "Manage everything you publish",
    icon: Bot
  }
];

function initials(value?: string | null) {
  return (value ?? "MC")
    .split(" ")
    .map((item) => item[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function CreateActionsPanel({ onSelect }: { onSelect?: () => void }) {
  return (
    <div className="grid gap-1">
      {createItems.map((item) => {
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onSelect}
            className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-[hsl(var(--muted))]"
          >
            <span className="grid size-10 place-items-center rounded-md bg-[hsl(var(--primary))]/12 text-[hsl(var(--primary))]">
              <Icon className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-black text-[hsl(var(--foreground))]">
                {item.label}
              </span>
              <span className="mt-0.5 hidden truncate text-xs font-semibold text-[hsl(var(--muted-foreground))] sm:block">
                {item.helper}
              </span>
            </span>
            <ChevronDown className="-rotate-90 size-4 text-[hsl(var(--muted-foreground))]" />
          </Link>
        );
      })}
    </div>
  );
}

function MobileBottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid border-t border-[hsl(var(--border))] bg-[hsl(var(--card))]/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-2xl shadow-black/10 backdrop-blur-xl lg:hidden"
      style={{ gridTemplateColumns: "repeat(5, minmax(0, 1fr))" }}
    >
      {mobileNavItems.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href !== "/" && pathname.startsWith(item.href));

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 text-[10px] font-black leading-none transition-colors",
              active
                ? "bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]"
                : "text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]"
            )}
          >
            <Icon className="size-5 shrink-0" />
            <span className="max-w-full truncate">
              {mobileNavLabels[item.href] ??
                t(item.labelKey, item.fallback).split(" ")[0]}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export function PublicAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user;
  const { t } = useI18n();
  const cartCount = usePlatformStore((state) => state.cartCount);
  const [profileOpen, setProfileOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [messageCount, setMessageCount] = useState(0);
  const [notificationCount, setNotificationCount] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const activityMenuRef = useRef<HTMLDivElement | null>(null);
  const createMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(
      () =>
        setSidebarCollapsed(
          window.localStorage.getItem("mrc:sidebar-collapsed") === "1"
        ),
      0
    );
    return () => window.clearTimeout(timer);
  }, []);

  function toggleSidebar() {
    setSidebarCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem("mrc:sidebar-collapsed", next ? "1" : "0");
      return next;
    });
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setProfileOpen(false);
      setActivityOpen(false);
      setCreateOpen(false);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    function closeOpenMenus(event: PointerEvent) {
      const target = event.target as Node;

      if (
        profileOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(target)
      ) {
        setProfileOpen(false);
      }

      if (
        activityOpen &&
        activityMenuRef.current &&
        !activityMenuRef.current.contains(target)
      ) {
        setActivityOpen(false);
      }

      if (
        createOpen &&
        createMenuRef.current &&
        !createMenuRef.current.contains(target)
      ) {
        setCreateOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileOpen(false);
        setActivityOpen(false);
        setCreateOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOpenMenus);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOpenMenus);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [activityOpen, createOpen, profileOpen]);

  useEffect(() => {
    if (!user) {
      const timer = window.setTimeout(() => {
        setMessageCount(0);
        setNotificationCount(0);
      }, 0);

      return () => window.clearTimeout(timer);
    }

    let cancelled = false;

    async function loadCounts() {
      try {
        const [messagesResponse, notificationsResponse] = await Promise.all([
          fetch("/api/messages?summary=1", { cache: "no-store" }),
          fetch("/api/notifications?summary=1", { cache: "no-store" })
        ]);
        const [messagesPayload, notificationsPayload] = await Promise.all([
          messagesResponse.ok
            ? messagesResponse.json()
            : Promise.resolve({ unreadCount: 0 }),
          notificationsResponse.ok
            ? notificationsResponse.json()
            : Promise.resolve({ unreadCount: 0 })
        ]);
        if (!cancelled) {
          setMessageCount(Number(messagesPayload.unreadCount ?? 0));
          setNotificationCount(Number(notificationsPayload.unreadCount ?? 0));
        }
      } catch {
        if (!cancelled) {
          setMessageCount(0);
          setNotificationCount(0);
        }
      }
    }

    void loadCounts();
    const interval = window.setInterval(loadCounts, 30000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [user]);

  return (
    <div className="public-theme-shell min-h-screen overflow-x-hidden bg-[hsl(var(--background))] pb-20 text-[hsl(var(--foreground))] lg:pb-0">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden border-r border-[hsl(var(--border))] bg-[hsl(var(--card))] transition-[width] lg:block",
          sidebarCollapsed ? "w-20" : "w-64"
        )}
      >
        <Button
          type="button"
          size="icon"
          variant="outline"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-4 top-24 z-10 size-8 rounded-full bg-[hsl(var(--card))]"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="size-4" />
          ) : (
            <PanelLeftClose className="size-4" />
          )}
        </Button>
        <div className="flex h-full flex-col">
          <Link
            href="/"
            className={cn(
              "flex items-center gap-3 py-7",
              sidebarCollapsed ? "justify-center px-2" : "px-5"
            )}
            aria-label={`${brand.name} home`}
          >
            <span
              className="relative flex size-16 shrink-0 overflow-hidden rounded-md bg-white p-1 shadow-lg"
              style={{ boxShadow: "0 16px 45px hsl(var(--primary) / 0.1)" }}
            >
              <Image
                src={brand.logo}
                alt={brand.name}
                fill
                sizes="64px"
                className="object-contain p-1"
                priority
              />
            </span>
            <span className={sidebarCollapsed ? "sr-only" : "min-w-0"}>
              <span className="block truncate text-lg font-black uppercase tracking-wide">
                MR CREATIVIST
              </span>
              <span className="mt-1 block text-[0.65rem] font-bold uppercase tracking-[0.22em] text-[hsl(var(--muted-foreground))]">
                Create. Learn. Sell.
              </span>
            </span>
          </Link>

          <nav
            className={cn(
              "flex-1 overflow-y-auto pb-4",
              sidebarCollapsed ? "px-2" : "px-3"
            )}
          >
            <div className="grid gap-1">
              {tools.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    style={
                      active
                        ? {
                            background: "var(--gradient-primary)",
                            boxShadow: "0 14px 32px hsl(var(--primary) / 0.22)",
                            color: "#fff"
                          }
                        : undefined
                    }
                    className={cn(
                      "flex h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold transition-colors",
                      sidebarCollapsed && "justify-center px-2",
                      active
                        ? "text-white"
                        : "text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]"
                    )}
                    title={
                      sidebarCollapsed
                        ? t(item.labelKey, item.fallback)
                        : undefined
                    }
                    aria-label={
                      sidebarCollapsed
                        ? t(item.labelKey, item.fallback)
                        : undefined
                    }
                  >
                    <Icon className="size-5" />
                    <span className={sidebarCollapsed ? "sr-only" : undefined}>
                      {t(item.labelKey, item.fallback)}
                    </span>
                  </Link>
                );
              })}
            </div>

            <div
              className={cn(
                "mt-5 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/40 p-3",
                sidebarCollapsed && "hidden"
              )}
            >
              <p className="mb-3 text-xs font-black uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">
                {t("settings.languageCurrency")}
              </p>
              <LanguageCurrencySettings compact />
            </div>
          </nav>

          <div
            className={cn(
              "border-t border-[hsl(var(--border))]",
              sidebarCollapsed ? "p-2" : "p-4"
            )}
          >
            <Button
              asChild
              variant="outline"
              className={cn(
                "w-full border-[hsl(var(--primary))]/35 bg-[hsl(var(--primary))]/10 text-[hsl(var(--foreground))] hover:bg-[hsl(var(--primary))]/20",
                sidebarCollapsed && "px-2"
              )}
            >
              <Link href="/profile">
                {user ? (
                  <User className="size-4" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                <span className={sidebarCollapsed ? "sr-only" : undefined}>
                  {user ? "Profile" : t("nav.createProfile")}
                </span>
              </Link>
            </Button>
          </div>
        </div>
      </aside>

      <div
        className={
          sidebarCollapsed
            ? "transition-[padding] lg:pl-20"
            : "transition-[padding] lg:pl-64"
        }
      >
        <header className="sticky top-0 z-30 border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/90 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="mx-auto flex w-full max-w-[120rem] items-center gap-3">
            <Link
              href="/"
              className="relative flex size-11 shrink-0 overflow-hidden rounded-md bg-white p-1 lg:hidden"
            >
              <Image
                src={brand.logo}
                alt={brand.name}
                fill
                sizes="44px"
                className="object-contain p-1"
              />
            </Link>

            <span className="mobile-page-heading min-w-0 flex-1 truncate text-base font-black text-[hsl(var(--foreground))] lg:hidden">
              {mobilePageName(pathname)}
            </span>

            <ContextualSearch />

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Button
                asChild
                size="icon"
                variant="outline"
                className="mobile-header-search border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] sm:hidden"
              >
                <Link href="/search" aria-label="Search">
                  <Search className="size-4" />
                </Link>
              </Button>
              <div className="relative hidden sm:block" ref={createMenuRef}>
                <Button
                  type="button"
                  variant="outline"
                  className="border-[hsl(var(--primary))]/40 bg-[hsl(var(--primary))]/10 font-black text-[hsl(var(--foreground))] hover:bg-[hsl(var(--primary))]/20"
                  onClick={() => setCreateOpen((current) => !current)}
                >
                  <Plus className="size-4" />
                  Create
                </Button>
                {createOpen ? (
                  <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-2 shadow-2xl shadow-black/15">
                    <CreateActionsPanel onSelect={() => setCreateOpen(false)} />
                  </div>
                ) : null}
              </div>
              <Button
                asChild
                size="icon"
                variant="outline"
                className="relative hidden border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] sm:inline-flex"
              >
                <Link href="/marketplace/cart" aria-label="Shopping cart">
                  <ShoppingCart className="size-4" />
                  {cartCount ? (
                    <span className="absolute -right-2 -top-2 flex min-w-5 items-center justify-center rounded-full bg-[hsl(var(--primary))] px-1 text-[0.65rem] font-black text-[hsl(var(--primary-foreground))]">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  ) : null}
                </Link>
              </Button>
              <Button
                asChild
                size="icon"
                variant="outline"
                className="relative hidden border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] sm:inline-flex"
              >
                <Link href="/messages" aria-label="Messages">
                  <MessageSquare className="size-4" />
                  {messageCount ? (
                    <span className="absolute -right-2 -top-2 flex min-w-5 items-center justify-center rounded-full bg-[hsl(var(--primary))] px-1 text-[0.65rem] font-black text-[hsl(var(--primary-foreground))]">
                      {messageCount > 99 ? "99+" : messageCount}
                    </span>
                  ) : null}
                </Link>
              </Button>
              <Button
                asChild
                size="icon"
                variant="outline"
                className="relative hidden border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] sm:inline-flex"
              >
                <Link href="/notifications" aria-label="Notifications">
                  <Bell className="size-4" />
                  {notificationCount ? (
                    <span className="absolute -right-2 -top-2 flex min-w-5 items-center justify-center rounded-full bg-[hsl(var(--primary))] px-1 text-[0.65rem] font-black text-[hsl(var(--primary-foreground))]">
                      {notificationCount > 99 ? "99+" : notificationCount}
                    </span>
                  ) : null}
                </Link>
              </Button>
              <ModeToggle className="hidden border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] sm:inline-flex" />

              {user ? (
                <div className="relative" ref={profileMenuRef}>
                  <button
                    type="button"
                    onClick={() => setProfileOpen((current) => !current)}
                    className="flex h-11 items-center gap-2 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-2 text-left hover:bg-[hsl(var(--muted))]"
                  >
                    <span className="relative flex size-8 items-center justify-center overflow-hidden rounded-full bg-[hsl(var(--primary))] text-xs font-black text-[hsl(var(--primary-foreground))]">
                      {user.image ? (
                        <img
                          src={user.image}
                          alt={user.name ?? "Profile"}
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        initials(user.name)
                      )}
                    </span>
                    <span className="hidden max-w-28 truncate text-sm font-semibold sm:block">
                      {user.name ?? "Profile"}
                    </span>
                    <ChevronDown className="hidden size-4 text-[hsl(var(--muted-foreground))] sm:block" />
                  </button>

                  {profileOpen ? (
                    <div className="fixed inset-x-3 top-[4.5rem] z-50 overflow-hidden rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-2 shadow-2xl shadow-black/15 sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-56">
                      {[
                        {
                          href: "/dashboard",
                          label: "Dashboard",
                          icon: LayoutDashboard
                        },
                        { href: "/studio", label: "MrC. Studio", icon: Bot },
                        { href: "/profile", label: "Profile", icon: User },
                        {
                          href: "/messages",
                          label: "Messages",
                          icon: MessageSquare
                        },
                        {
                          href: "/notifications",
                          label: "Notifications",
                          icon: Bell
                        }
                      ].map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]"
                        >
                          <item.icon className="size-4" />
                          {item.label}
                        </Link>
                      ))}
                      <div className="mt-1 border-t border-[hsl(var(--border))] pt-1">
                        <LogoutButton
                          variant="ghost"
                          onBeforeLogout={() => setProfileOpen(false)}
                          className="h-auto w-full justify-start px-3 py-2 text-sm font-semibold text-[hsl(var(--destructive))] hover:bg-[hsl(var(--destructive))]/10"
                        >
                          Logout
                        </LogoutButton>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <Button asChild>
                  <Link href="/login">Sign in</Link>
                </Button>
              )}
            </div>
          </div>
        </header>

        <div className="hidden border-b border-[hsl(var(--border))] px-4 py-2 lg:hidden">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {tools.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="shrink-0 rounded-md border border-[hsl(var(--border))] px-3 py-2 text-xs font-bold text-[hsl(var(--foreground))]"
              >
                {t(item.labelKey, item.fallback)}
              </Link>
            ))}
          </div>
        </div>

        <main>{children}</main>
        <div className="hidden lg:block">
          <MarketingFooter />
        </div>
      </div>

      <MobileBottomNav />

      <div
        className="fixed bottom-24 right-5 z-50 hidden lg:block lg:bottom-5"
        ref={activityMenuRef}
      >
        {activityOpen ? (
          <div className="mb-3 w-80 max-w-[calc(100vw-2.5rem)] rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 text-[hsl(var(--foreground))] shadow-2xl shadow-black/15">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-black uppercase tracking-wide">
                {t("common.liveActivity")}
              </p>
              <Badge className="border-[hsl(var(--primary))] text-[hsl(var(--primary))]">
                {t("common.recent")}
              </Badge>
            </div>
            <div className="grid gap-2">
              {activityItems.map((item, index) => (
                <div
                  key={item}
                  className="flex gap-3 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/35 p-3 text-sm text-[hsl(var(--muted-foreground))]"
                >
                  <Clock3 className="mt-0.5 size-4 shrink-0 text-[hsl(var(--primary))]" />
                  <span>{item}</span>
                  <span className="ml-auto shrink-0 text-xs text-[hsl(var(--muted-foreground))]">
                    {index + 2}m
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => setActivityOpen((current) => !current)}
          className="flex size-14 items-center justify-center rounded-full text-white"
          style={{
            background: "var(--gradient-primary)",
            boxShadow: "0 22px 55px hsl(var(--primary) / 0.25)"
          }}
          aria-label="Live activity"
        >
          <Sparkles className="size-6" />
        </button>
      </div>
    </div>
  );
}
