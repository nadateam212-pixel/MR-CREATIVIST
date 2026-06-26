export const DEFAULT_COURSE_IMAGE =
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80";

export const DEFAULT_PREVIEW_VIDEO =
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

const COURSE_IMAGE_BY_CATEGORY = [
  {
    match: /ai|automation|technology|software|data/i,
    image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80"
  },
  {
    match: /business|marketing|commerce|sales|entrepreneur/i,
    image: "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=80"
  },
  {
    match: /video|media|production|studio|creative/i,
    image: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=900&q=80"
  },
  {
    match: /photo|camera|visual/i,
    image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80"
  }
];

const BROKEN_REMOTE_IMAGES = [/photo-1536240478700-b869070f9279/i];

export function courseImageForCategory(category) {
  const match = COURSE_IMAGE_BY_CATEGORY.find((item) => item.match.test(String(category ?? "")));

  return match?.image ?? DEFAULT_COURSE_IMAGE;
}

export function normalizeCourseImage(value, category) {
  const fallback = courseImageForCategory(category);
  const image = String(value ?? "").trim();

  if (!image || BROKEN_REMOTE_IMAGES.some((pattern) => pattern.test(image))) {
    return fallback;
  }

  if (image.startsWith("/")) {
    return image;
  }

  try {
    const url = new URL(image);
    return ["http:", "https:"].includes(url.protocol) ? image : fallback;
  } catch {
    return fallback;
  }
}

export function titleFromCourseSlug(slug) {
  return String(slug ?? "course")
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
