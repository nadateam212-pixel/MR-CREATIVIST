"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Award, Bell, BookOpen, BriefcaseBusiness, Building2, ChevronRight, Download, Gift, GraduationCap, Headphones, Home, Image, LayoutDashboard, Lock, Menu, MessageSquare, Newspaper, Palette, ReceiptText, Settings, ShoppingBag, ShoppingCart, Sparkles, UserRound, Users, Wallet, X } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";

type Entry = { href: string; label: string; icon?: React.ComponentType<{ className?: string }> };
const publicLinks: Entry[] = [
  { href: "/", label: "Home", icon: Home }, { href: "/courses", label: "Courses", icon: GraduationCap },
  { href: "/marketplace", label: "Marketplace", icon: ShoppingBag }, { href: "/freelancers", label: "Freelancers", icon: Users },
  { href: "/freelancers", label: "Creative services", icon: Palette }, { href: "/jobs", label: "Jobs", icon: BriefcaseBusiness },
  { href: "/business-directory", label: "Businesses", icon: Building2 }, { href: "/consulting", label: "Consulting", icon: Users },
  { href: "/ai-tools", label: "AI tools", icon: Sparkles }, { href: "/blog", label: "Articles", icon: Newspaper },
];
const accountLinks: Entry[] = [
  { href: "/profile", label: "Profile", icon: UserRound }, { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/my-courses", label: "My learning", icon: BookOpen }, { href: "/dashboard/orders", label: "Orders", icon: ReceiptText },
  { href: "/dashboard/certificates", label: "Certificates", icon: Award }, { href: "/dashboard/downloads", label: "Downloads", icon: Download },
  { href: "/dashboard/wallet", label: "Wallet", icon: Wallet }, { href: "/dashboard/referrals", label: "Referrals", icon: Gift },
  { href: "/studio", label: "Creator studio", icon: Sparkles }, { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/notifications", label: "Notifications", icon: Bell }, { href: "/settings", label: "Settings", icon: Settings },
  { href: "/profile/settings", label: "Account security", icon: Lock }, { href: "/delete-account", label: "Delete account", icon: UserRound },
];

export function MobilePageMenu({ workspaceItems = [] }: { workspaceItems?: Entry[] }) {
  const { data: session } = useSession();
  const user = session?.user;
  const pathname = usePathname();
  const router = useRouter();
  const primaryPages = ["/", "/courses", "/marketplace", "/jobs", "/profile"];
  const isPrimaryPage = primaryPages.includes(pathname);
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dismiss = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", dismiss);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", dismiss); };
  }, [open]);
  function rows(entries: Entry[]) {
    return entries.map(({ href, label, icon: Icon = Home }) => <Link key={label + href} href={href} onClick={() => setOpen(false)} aria-current={pathname === href ? "page" : undefined} className="flex min-h-14 items-center gap-4 border-b border-[hsl(var(--border))] py-3 text-sm font-semibold">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[hsl(var(--muted))] text-[hsl(var(--primary))]"><Icon className="size-5"/></span><span className="flex-1">{label}</span><ChevronRight size={18} className="text-[hsl(var(--muted-foreground))]"/>
    </Link>);
  }
  return <>
    <button type="button" aria-label={isPrimaryPage ? "Open menu" : "Go back"} aria-expanded={isPrimaryPage && open} onClick={() => isPrimaryPage ? setOpen(true) : (window.history.length > 1 ? router.back() : router.push("/"))} className="grid size-11 shrink-0 place-items-center rounded-xl text-[hsl(var(--foreground))] lg:hidden">{isPrimaryPage ? <Menu size={26}/> : <ArrowLeft size={24}/>}</button>
    {open && createPortal(<div className="fixed inset-0 z-[100] bg-black/45" onClick={() => setOpen(false)}>
      <section role="dialog" aria-modal="true" aria-label="Navigation menu" onClick={(event) => event.stopPropagation()} className="relative flex h-[100dvh] w-full max-w-lg flex-col overflow-hidden bg-[hsl(var(--background))] text-[hsl(var(--foreground))] shadow-2xl">
        <header className="relative flex h-16 shrink-0 items-center border-b border-[hsl(var(--border))] px-5"><button autoFocus type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="grid size-10 place-items-center"><X size={25}/></button><h2 className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-lg font-extrabold">Menu</h2></header>
        <div className="flex-1 overflow-auto px-5 pb-8">
          <Link href={user ? "/profile" : "/login"} onClick={() => setOpen(false)} className="my-5 flex items-center gap-4 rounded-2xl bg-[hsl(var(--primary))] p-5 text-[hsl(var(--primary-foreground))]"><span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-white/20">{user?.image ? <img src={user.image} alt="" className="size-full object-cover"/> : <UserRound size={29}/>}</span><span className="min-w-0 flex-1"><span className="block truncate text-base font-bold">{user?.name ?? "MR Creativist"}</span><span className="block truncate text-xs">{user?.email ?? "Sign in or create an account"}</span></span><ChevronRight/></Link>
          {rows(publicLinks)}
          <p className="mb-1 mt-6 text-xs font-bold uppercase tracking-widest text-[hsl(var(--muted-foreground))]">Account</p>
          {rows([{ href: "/marketplace/cart", label: "Cart", icon: ShoppingCart }, ...(user ? accountLinks : [{ href: "/login", label: "Sign in", icon: UserRound }, { href: "/register", label: "Register", icon: Users }])])}
          {user?.role === "admin" && rows([{ href: "/admin/dashboard", label: "Admin dashboard", icon: LayoutDashboard }, { href: "/admin/offers", label: "Manage offers", icon: Image }])}
          {workspaceItems.length > 0 && <><p className="mb-1 mt-6 text-xs font-bold uppercase tracking-widest text-[hsl(var(--muted-foreground))]">Workspace</p>{rows(workspaceItems)}</>}
          {rows([{ href: "/support", label: "Help & support", icon: Headphones }, { href: "/contact", label: "Contact", icon: MessageSquare }])}
          {user && <LogoutButton variant="ghost" onBeforeLogout={() => setOpen(false)} className="mt-3 w-full justify-start text-red-600">Log out</LogoutButton>}
        </div>
      </section>
    </div>, document.body)}
  </>;
}
