"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Ban,
  Bookmark,
  EllipsisVertical,
  EyeOff,
  Flag,
  Share2
} from "lucide-react";
import { toast } from "sonner";

export function CourseCardActions({
  title,
  href
}: {
  title: string;
  href: string;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);

  function closeMenu() {
    setOpen(false);
  }

  function placeMenu() {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = 208;
    const menuHeight = 250;
    const left = Math.min(
      window.innerWidth - menuWidth - 8,
      Math.max(8, rect.right - menuWidth)
    );
    const below = rect.bottom + 8;
    const top =
      below + menuHeight <= window.innerHeight
        ? below
        : Math.max(8, rect.top - menuHeight - 8);
    setPosition({ top, left });
  }

  function toggleMenu() {
    cardRef.current =
      triggerRef.current?.closest<HTMLElement>("[data-course-card]") ?? null;
    placeMenu();
    setOpen((current) => !current);
  }

  useEffect(() => {
    if (!open) return undefined;

    function closeOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        closeMenu();
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") closeMenu();
    }

    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", placeMenu);
    window.addEventListener("scroll", placeMenu, true);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", placeMenu);
      window.removeEventListener("scroll", placeMenu, true);
    };
  }, [open]);

  async function share() {
    const url = new URL(href, window.location.origin).toString();
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Course link copied.");
      }
    } catch {
      // Closing the native share sheet is not an error that needs a warning.
    } finally {
      closeMenu();
    }
  }

  function save() {
    try {
      const saved = new Set<string>(
        JSON.parse(localStorage.getItem("mrcreativist:saved-courses") ?? "[]")
      );
      saved.add(href);
      localStorage.setItem(
        "mrcreativist:saved-courses",
        JSON.stringify([...saved])
      );
      toast.success("Course saved.");
    } catch {
      toast.error("Course could not be saved on this device.");
    }
    closeMenu();
  }

  function hide(message: string) {
    cardRef.current?.setAttribute("hidden", "true");
    toast.success(message);
    closeMenu();
  }

  const itemClass =
    "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-semibold hover:bg-[hsl(var(--muted))]";

  const menu = open ? (
    <div
      ref={menuRef}
      role="menu"
      className="fixed z-[100] w-52 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-1.5 text-[hsl(var(--foreground))] shadow-2xl"
      style={{ top: position.top, left: position.left }}
    >
      <button
        type="button"
        role="menuitem"
        className={itemClass}
        onClick={() => void share()}
      >
        <Share2 className="size-4" />
        Share
      </button>
      <button
        type="button"
        role="menuitem"
        className={itemClass}
        onClick={save}
      >
        <Bookmark className="size-4" />
        Save
      </button>
      <button
        type="button"
        role="menuitem"
        className={itemClass}
        onClick={() => hide("We will show fewer courses like this.")}
      >
        <Ban className="size-4" />
        Not interested
      </button>
      <button
        type="button"
        role="menuitem"
        className={itemClass}
        onClick={() => hide("Course hidden.")}
      >
        <EyeOff className="size-4" />
        Hide course
      </button>
      <a
        role="menuitem"
        className={itemClass}
        href={`/support?subject=${encodeURIComponent(`Report course: ${title}`)}`}
        onClick={closeMenu}
      >
        <Flag className="size-4" />
        Report
      </a>
    </div>
  ) : null;

  return (
    <div className="relative z-20 shrink-0">
      <button
        ref={triggerRef}
        type="button"
        className="grid size-9 cursor-pointer list-none place-items-center rounded-md border border-transparent hover:border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))] [&::-webkit-details-marker]:hidden"
        aria-label={`Course actions for ${title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggleMenu}
      >
        <EllipsisVertical className="size-5" />
      </button>
      {menu && typeof document !== "undefined"
        ? createPortal(menu, document.body)
        : null}
    </div>
  );
}
