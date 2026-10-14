"use client";

import {
  BookOpen, BriefcaseBusiness, Building2, Code2, GraduationCap, HeartPulse,
  Megaphone, Music2, Palette, PenTool, Plane, ShoppingBag, Sparkles, Utensils, Video
} from "lucide-react";
import { cn } from "@/lib/utils";

const icons = [Sparkles, Palette, Video, Code2, BriefcaseBusiness, Megaphone, PenTool, Music2, GraduationCap, HeartPulse, Utensils, Plane, Building2, ShoppingBag, BookOpen];

function iconFor(label: string, index: number) {
  const value = label.toLowerCase();
  if (value.includes("food") || value.includes("hospital")) return Utensils;
  if (value.includes("design") || value.includes("creative")) return Palette;
  if (value.includes("video") || value.includes("film")) return Video;
  if (value.includes("program") || value.includes("tech") || value.includes("ai")) return Code2;
  if (value.includes("job") || value.includes("business") || value.includes("finance")) return BriefcaseBusiness;
  if (value.includes("market") || value.includes("social")) return Megaphone;
  if (value.includes("health")) return HeartPulse;
  return icons[index % icons.length];
}

export function CategoryGrid({ categories, active, onSelect, className }: {
  categories: string[];
  active?: string;
  onSelect?: (category: string) => void;
  className?: string;
}) {
  const unique = Array.from(new Set(categories.filter(Boolean)));
  if (!unique.length) return null;
  return (
    <div className={cn("category-icon-grid", className)} aria-label="Categories">
      {unique.map((category, index) => {
        const Icon = iconFor(category, index);
        const selected = active === category;
        return (
          <button
            key={category}
            type="button"
            onClick={() => onSelect?.(category)}
            className={cn("category-icon-card", selected && "category-icon-card-active")}
            aria-pressed={selected}
          >
            <span><Icon className="size-4 sm:size-5" /></span>
            <strong title={category}>{category}</strong>
          </button>
        );
      })}
    </div>
  );
}
