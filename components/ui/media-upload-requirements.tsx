import { Image as ImageIcon } from "lucide-react";

const presets = {
  product: "Square 1600×1600 px recommended · JPG, PNG or WebP · maximum 8 MB · clear sRGB image",
  portrait: "Square 1200×1200 px recommended · JPG, PNG or WebP · maximum 8 MB · face centered",
  cover: "Landscape 1920×1080 px recommended · JPG, PNG or WebP · maximum 8 MB · 16:9 ratio",
  course: "Landscape 1600×900 px recommended · JPG, PNG or WebP · maximum 8 MB · readable at small size"
} as const;

export function MediaUploadRequirements({ kind = "cover" }: { kind?: keyof typeof presets }) {
  return (
    <p className="flex items-start gap-2 rounded-md border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--muted))]/35 p-2.5 text-xs font-semibold leading-5 text-[hsl(var(--muted-foreground))]">
      <ImageIcon className="mt-0.5 size-4 shrink-0 text-[hsl(var(--primary))]" />
      {presets[kind]}
    </p>
  );
}
