"use client";

import type { Session } from "next-auth";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Archive,
  Award,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Bell,
  ChevronDown,
  CreditCard,
  GraduationCap,
  HandCoins,
  Headphones,
  Home,
  LayoutDashboard,
  MessageSquare,
  Newspaper,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Upload,
  UserRound,
  Users,
  Wallet
} from "lucide-react";
import { MobilePageMenu } from "@/components/layout/mobile-page-menu";
import { LogoutButton } from "@/components/auth/logout-button";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/mode-toggle";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import type { NavItem } from "@/types";

const normalNavItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/my-courses", label: "My courses", icon: BookOpen },
  { href: "/dashboard/certificates", label: "Certificates", icon: Award },
  { href: "/dashboard/downloads", label: "Downloads", icon: Package },
  { href: "/dashboard/orders", label: "Orders", icon: ReceiptText },
  { href: "/dashboard/wallet", label: "Wallet", icon: Wallet },
  { href: "/dashboard/earnings", label: "Earnings", icon: HandCoins },
  { href: "/dashboard/referrals", label: "Referrals", icon: HandCoins },
  { href: "/profile", label: "Profile", icon: Users }
];

const studioNavItems: NavItem[] = [
  { href: "/studio", label: "MrC. Studio", icon: Sparkles },
  { href: "/instructor/courses", label: "Courses", icon: BookOpen },
  { href: "/seller/products", label: "Products", icon: Package },
  { href: "/seller/shop", label: "Business", icon: ShoppingBag },
  { href: "/freelancer/gigs", label: "Gigs", icon: BriefcaseBusiness },
  { href: "/studio/jobs", label: "Jobs", icon: BriefcaseBusiness },
  { href: "/consultant/profile", label: "Consulting", icon: CalendarDays },
  { href: "/instructor/resources", label: "Uploads", icon: Upload },
  { href: "/instructor/earnings", label: "Earnings", icon: Wallet }
];

const adminNavItems: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/account-applications", label: "Account applications", icon: ShieldCheck },
  { href: "/admin/messages", label: "Messages", icon: MessageSquare },
  { href: "/admin/instructors", label: "Instructors", icon: GraduationCap },
  { href: "/admin/freelancers", label: "Freelancers", icon: BriefcaseBusiness },
  { href: "/admin/courses", label: "Courses", icon: GraduationCap },
  { href: "/admin/shops", label: "Businesses", icon: ShoppingBag },
  { href: "/admin/marketplace/products", label: "Products", icon: ShoppingBag },
  { href: "/admin/jobs", label: "Jobs", icon: BriefcaseBusiness },
  { href: "/admin/blogs", label: "Blogs", icon: Newspaper },
  { href: "/admin/marketplace/orders", label: "Orders", icon: ReceiptText },
  { href: "/admin/consulting/bookings", label: "Consulting", icon: CalendarDays },
  { href: "/admin/certificates", label: "Certificates", icon: Award },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/earnings", label: "Earnings", icon: HandCoins },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/support", label: "Support", icon: Headphones },
  { href: "/admin/health", label: "Health", icon: Activity },
  { href: "/admin/backups", label: "Backups", icon: Archive },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/offers", label: "Home offers", icon: Sparkles },
  { href: "/admin/account-deletion", label: "Account deletion requests", icon: ShieldCheck }
];

const adminSidebarGroups = [
  { title: "Overview", items: adminNavItems.slice(0, 1) },
  { title: "Management", items: adminNavItems.slice(1, 11) },
  { title: "Finance", items: adminNavItems.slice(11, 17) },
  { title: "Moderation", items: adminNavItems.slice(17, 19) },
  { title: "System", items: adminNavItems.slice(19) }
];

const utilityNavItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/studio", label: "MrC. Studio", icon: Sparkles },
  { href: "/profile", label: "Profile", icon: UserRound },
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings }
];

const mobilePrimaryItems: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/courses", label: "Learn", icon: BookOpen },
  { href: "/marketplace", label: "Market", icon: ShoppingBag },
  { href: "/jobs", label: "Work", icon: BriefcaseBusiness },
  { href: "/profile", label: "Profile", icon: UserRound }
];

const navGroups = [
  { key: "normal", title: "Dashboard", base: ["/dashboard", "/user", "/profile"], items: normalNavItems },
  { key: "studio", title: "MrC. Studio", base: ["/studio", "/seller", "/instructor", "/consultant", "/freelancer"], items: studioNavItems },
  { key: "admin", title: "Admin dashboard", base: ["/admin"], items: adminNavItems }
];

function getWorkspaceGroup(pathname: string) {
  return (
    navGroups.find((group) =>
      group.base.some((basePath) => pathname === basePath || pathname.startsWith(`${basePath}/`))
    ) ?? navGroups[0]
  );
}

function NavGroup({ title, items, collapsed = false }: { title: string; items: NavItem[]; collapsed?: boolean }) {
  return (
    <div>
      <p className={collapsed ? "sr-only" : "px-3 pt-4 text-xs font-semibold uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]"}>
        {title}
      </p>
      <SidebarNav items={items} collapsed={collapsed} />
    </div>
  );
}

function MobileBottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 grid rounded-t-[22px] border-t border-[hsl(var(--border))] bg-[hsl(var(--card))]/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-2xl shadow-black/10 backdrop-blur-xl lg:hidden"
      style={{ gridTemplateColumns: "repeat(5, minmax(0, 1fr))", width: "100vw" }}
    >
      {items.slice(0, 5).map((item) => {
        const exactOnly = ["/dashboard", "/seller", "/instructor", "/consultant", "/freelancer"].includes(item.href);
        const active = pathname === item.href || (!exactOnly && item.href !== "/" && pathname.startsWith(`${item.href}/`));
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={
              active
                ? "flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-md bg-[hsl(var(--primary))]/10 px-1 text-[11px] font-black text-[hsl(var(--primary))]"
                : "flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 text-[11px] font-black text-[hsl(var(--muted-foreground))] transition-colors hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]"
            }
          >
            {Icon ? <Icon className="size-5 shrink-0" /> : null}
            <span className="max-w-full truncate">{item.label.split(" ")[0]}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function AccountProfileMenu({ user }: { user: Session["user"] }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isAdmin = user.role === "admin" || user.validatedRoles?.includes("admin");
  const initials = (user.name ?? user.email ?? "MC")
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const menuItems = [
    ...utilityNavItems,
    ...(isAdmin ? [{ href: "/admin/dashboard", label: "Admin", icon: ShieldCheck }] : [])
  ];

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (menuRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-2 text-sm font-semibold text-[hsl(var(--foreground))] transition hover:bg-[hsl(var(--muted))]"
      >
        <span
          className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-[hsl(var(--primary))]/15 text-xs font-black text-[hsl(var(--primary))]"
          style={user.image ? { backgroundImage: `url(${user.image})`, backgroundPosition: "center", backgroundSize: "cover" } : undefined}
          aria-hidden="true"
        >
          {user.image ? null : initials || <UserRound className="size-4" />}
        </span>
        <span className="hidden max-w-36 truncate sm:inline">{user.name ?? "Account"}</span>
        <ChevronDown className={open ? "size-4 rotate-180 text-[hsl(var(--muted-foreground))] transition" : "size-4 text-[hsl(var(--muted-foreground))] transition"} />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Account tools"
          className="fixed inset-x-3 top-[4.5rem] z-50 overflow-hidden rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-2 shadow-xl sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-64"
        >
          <div className="border-b border-[hsl(var(--border))] px-3 py-3">
            <p className="truncate text-sm font-black">{user.name ?? "MR Creativist"}</p>
            <p className="mt-1 truncate text-xs text-[hsl(var(--muted-foreground))]">{user.email}</p>
          </div>
          <div className="py-2">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold text-[hsl(var(--foreground))] transition hover:bg-[hsl(var(--muted))]"
                >
                  {Icon ? <Icon className="size-4 text-[hsl(var(--primary))]" /> : null}
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="border-t border-[hsl(var(--border))] p-2">
            <div className="mb-2 flex items-center justify-between rounded-md px-3 py-2 text-sm font-semibold">
              <span>Theme</span>
              <ModeToggle />
            </div>
            <LogoutButton className="w-full" onBeforeLogout={() => setOpen(false)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function DashboardShell({ children, user }: { children: React.ReactNode; user: Session["user"] }) {
  const pathname = usePathname();
  const workspaceGroup = getWorkspaceGroup(pathname);
  const sidebarGroups = workspaceGroup.key === "admin" ? adminSidebarGroups : [workspaceGroup];
  const bottomNavItems = mobilePrimaryItems;
  const [messageCount, setMessageCount] = useState(0);
  const [notificationCount, setNotificationCount] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setSidebarCollapsed(window.localStorage.getItem("mrc:sidebar-collapsed") === "1"),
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
    let cancelled = false;

    async function loadCounts() {
      try {
        const [messagesResponse, notificationsResponse] = await Promise.all([
          fetch("/api/messages?summary=1", { cache: "no-store" }),
          fetch("/api/notifications?summary=1", { cache: "no-store" })
        ]);
        const [messagesPayload, notificationsPayload] = await Promise.all([
          messagesResponse.ok ? messagesResponse.json() : Promise.resolve({ unreadCount: 0 }),
          notificationsResponse.ok ? notificationsResponse.json() : Promise.resolve({ unreadCount: 0 })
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
  }, []);

  return (
    <div className="min-h-screen bg-[hsl(var(--muted))]/25 pb-24 lg:pb-0">
      <aside className={sidebarCollapsed ? "fixed inset-y-0 left-0 z-30 hidden w-20 border-r border-[hsl(var(--border))] bg-[hsl(var(--card))] transition-[width] lg:block" : "fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-[hsl(var(--border))] bg-[hsl(var(--card))] transition-[width] lg:block"}>
        <div className="flex h-full flex-col">
          <div className={sidebarCollapsed ? "border-b border-[hsl(var(--border))] p-3" : "border-b border-[hsl(var(--border))] px-5 py-5"}>
            <div className="flex items-center justify-between gap-2">
              <div className={sidebarCollapsed ? "sr-only" : "min-w-0"}>
                <p className="text-lg font-semibold">MR Creativist</p>
                <p className="mt-1 truncate text-sm text-[hsl(var(--muted-foreground))]">{user.email}</p>
              </div>
              <Button type="button" variant="ghost" size="icon" onClick={toggleSidebar} aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>
                {sidebarCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
              </Button>
            </div>
            <Button asChild variant="outline" size={sidebarCollapsed ? "icon" : "sm"} className={sidebarCollapsed ? "mt-3 w-full" : "mt-4 w-full justify-start"}>
              <Link href="/">
                <Home className="size-4" />
                <span className={sidebarCollapsed ? "sr-only" : undefined}>Back to Home</span>
              </Link>
            </Button>
          </div>
          <div className={sidebarCollapsed ? "flex-1 overflow-y-auto px-2 pb-4" : "flex-1 overflow-y-auto px-3 pb-4"}>
            {sidebarGroups.map((group) => (
              <NavGroup key={group.title} title={group.title} items={group.items} collapsed={sidebarCollapsed} />
            ))}
          </div>
          <div className={sidebarCollapsed ? "border-t border-[hsl(var(--border))] p-2" : "border-t border-[hsl(var(--border))] p-4"}>
            <LogoutButton className="w-full justify-center" title="Log out">
              <span className={sidebarCollapsed ? "sr-only" : undefined}>Log out</span>
            </LogoutButton>
          </div>
        </div>
      </aside>

      <div className={sidebarCollapsed ? "transition-[padding] lg:pl-20" : "transition-[padding] lg:pl-72"}>
        <header className="sticky top-0 z-20 rounded-b-2xl flex h-16 items-center justify-between gap-2 border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/90 px-3 backdrop-blur sm:px-6">
          <MobilePageMenu workspaceItems={workspaceGroup.items} />
          <span className="pointer-events-none absolute left-1/2 max-w-[52%] -translate-x-1/2 truncate text-center text-base font-extrabold lg:hidden">{workspaceGroup.items.find((item) => item.href === pathname)?.label || workspaceGroup.title}</span>
          <div className="hidden min-w-0 lg:block">
            <p className="text-sm text-[hsl(var(--muted-foreground))]">{workspaceGroup.title}</p>
            <p className="truncate font-medium">{user.name ?? "Creative operator"}</p>
          </div>
          <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
            <Button asChild variant="outline" size="icon" className="inline-flex" title="Home">
              <Link href="/">
                <Home className="size-4" />
                <span className="sr-only">Home</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="icon" className="relative hidden lg:inline-flex">
              <Link href="/messages" aria-label="Messages">
                <MessageSquare className="size-4" />
                {messageCount ? (
                  <span className="absolute -right-2 -top-2 flex min-w-5 items-center justify-center rounded-full bg-[hsl(var(--primary))] px-1 text-[0.65rem] font-black text-[hsl(var(--primary-foreground))]">
                    {messageCount > 99 ? "99+" : messageCount}
                  </span>
                ) : null}
              </Link>
            </Button>
            <Button asChild variant="outline" size="icon" className="relative hidden lg:inline-flex">
              <Link href="/notifications" aria-label="Notifications">
                <Bell className="size-4" />
                {notificationCount ? (
                  <span className="absolute -right-2 -top-2 flex min-w-5 items-center justify-center rounded-full bg-[hsl(var(--primary))] px-1 text-[0.65rem] font-black text-[hsl(var(--primary-foreground))]">
                    {notificationCount > 99 ? "99+" : notificationCount}
                  </span>
                ) : null}
              </Link>
            </Button>
            <ModeToggle className="hidden lg:inline-flex" />
            <div className="hidden lg:block"><AccountProfileMenu user={user} /></div>
          </div>
        </header>
        <main className="p-3 sm:p-6 xl:p-8">{children}</main>
      </div>
      <MobileBottomNav items={bottomNavItems} />
    </div>
  );
}
