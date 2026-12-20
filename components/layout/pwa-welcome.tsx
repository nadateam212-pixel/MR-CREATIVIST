"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Download, Home, Share, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";

type InstallPrompt = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
const intro = [
  { title: "Learn new skills", detail: "Build your future with courses and certificates.", image: "/images/offers/mrc-offer-01.webp" },
  { title: "Discover opportunities", detail: "Find work, talent and creative resources.", image: "/images/offers/mrc-offer-03.webp" },
  { title: "Create with confidence", detail: "Bring your ideas to life with AI and Studio.", image: "/images/offers/mrc-offer-04.webp" }
];
export function PwaWelcome() {
  const pathname = usePathname();
  const { status } = useSession();
  const [phase, setPhase] = useState<"none" | "intro" | "loading" | "install">("none");
  const [step, setStep] = useState(0);
  const [apple, setApple] = useState(false);
  const [guide, setGuide] = useState(false);
  const prompt = useRef<InstallPrompt | null>(null);
  const initialized = useRef(false);
  const standalone = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
  useEffect(() => {
    const capture = (event: Event) => { event.preventDefault(); prompt.current = event as InstallPrompt; };
    const installed = () => { setPhase("none"); localStorage.setItem("mrc.install.seen", "yes"); };
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", installed);
    return () => { window.removeEventListener("beforeinstallprompt", capture); window.removeEventListener("appinstalled", installed); };
  }, []);
  useEffect(() => {
    if (initialized.current || status === "loading" || pathname !== "/" ) return;
    initialized.current = true;
    setApple(/iPad|iPhone|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    const seen = localStorage.getItem("mrc.onboarding.v2");
    if (!seen && status !== "authenticated" && window.matchMedia("(max-width: 900px)").matches) setPhase("intro");
    else { localStorage.setItem("mrc.onboarding.v2", "yes"); setPhase("loading"); }
  }, [pathname, status]);
  useEffect(() => {
    if (phase !== "loading") return;
    const timer = setTimeout(() => setPhase(!standalone() && !localStorage.getItem("mrc.install.seen") && (prompt.current || window.matchMedia("(max-width: 900px)").matches) ? "install" : "none"), 650);
    return () => clearTimeout(timer);
  }, [phase]);
  function finish() { localStorage.setItem("mrc.onboarding.v2", "yes"); setPhase("loading"); }
  function dismiss() { localStorage.setItem("mrc.install.seen", "yes"); setPhase("none"); }
  async function install() {
    if (!prompt.current) { setGuide(true); return; }
    await prompt.current.prompt();
    await prompt.current.userChoice;
    prompt.current = null;
    dismiss();
  }
  if (phase === "none") return null;
  if (phase === "loading") return <div className="fixed inset-0 z-[150] grid place-items-center bg-[hsl(var(--background))]"><div className="animate-pulse text-center"><img src="/icons/icon.png" alt="MR Creativist" className="mx-auto size-20 rounded-3xl"/><p className="mt-4 font-black">MR Creativist</p></div></div>;
  if (phase === "intro") return <div className="fixed inset-0 z-[150] flex flex-col overflow-hidden bg-[hsl(var(--background))] p-5 text-[hsl(var(--foreground))]">
    <button onClick={finish} className="self-end rounded-full px-3 py-2 text-sm font-bold text-[hsl(var(--primary))]">Skip</button>
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-5">
      <img key={step} src={intro[step].image} alt="" className="max-h-[40dvh] w-full rounded-[28px] object-cover shadow-lg"/>
      <h1 className="text-center text-3xl font-black tracking-tight">{intro[step].title}</h1><p className="text-center text-sm text-[hsl(var(--muted-foreground))]">{intro[step].detail}</p>
      <div className="flex gap-2">{intro.map((_, i) => <span key={i} className={i === step ? "h-2 w-8 rounded-full bg-[hsl(var(--primary))]" : "size-2 rounded-full bg-[hsl(var(--border))]"}/>)}</div>
    </div>
    {step < 2 ? <button onClick={() => setStep(step + 1)} className="mx-auto flex w-full max-w-md items-center justify-center gap-2 rounded-2xl bg-[hsl(var(--primary))] p-4 font-bold text-white">Continue <ArrowRight size={19}/></button> : <div className="mx-auto grid w-full max-w-md gap-2"><Link href="/register" onClick={finish} className="rounded-2xl bg-[hsl(var(--primary))] p-4 text-center font-bold text-white">Create account</Link><Link href="/login" onClick={finish} className="rounded-2xl border p-3 text-center font-bold">Sign in</Link><button onClick={finish} className="p-2 text-sm font-semibold">Explore as guest</button></div>}
  </div>;
  return <div className="fixed inset-0 z-[150] grid items-end bg-black/40 p-3 sm:place-items-center"><section role="dialog" aria-modal="true" aria-label="Install MR Creativist" className="relative mx-auto w-full max-w-md rounded-[26px] bg-[hsl(var(--card))] p-6 text-center shadow-xl">
    <button className="absolute right-4 top-4" aria-label="Close" onClick={dismiss}><X size={23}/></button><img src="/icons/icon.png" alt="" className="mx-auto size-16 rounded-2xl"/>
    <h2 className="mt-4 text-xl font-black">{apple ? "Add to your Home Screen" : "Install MR Creativist"}</h2><p className="my-3 text-sm text-[hsl(var(--muted-foreground))]">Access courses, opportunities and chats directly from your device.</p>
    {(apple || guide) && <div className="mb-4 flex items-center justify-center gap-2 rounded-xl bg-[hsl(var(--muted))] p-3 text-sm">{apple ? <Share size={20}/> : <Home size={20}/>} {apple ? "Tap Share, then Add to Home Screen" : "Open your browser menu and choose Install app"}</div>}
    <button onClick={apple ? dismiss : () => void install()} className="flex w-full justify-center gap-2 rounded-xl bg-[hsl(var(--primary))] p-3 font-bold text-white"><Download size={19}/>{apple ? "Got it" : "Install app"}</button><button onClick={dismiss} className="mt-3 text-sm font-semibold">Maybe later</button>
  </section></div>;
}
