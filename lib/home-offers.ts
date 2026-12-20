export const offerDestinations = [
  { title: "Learn something new", action: "Explore courses", href: "/courses" },
  { title: "Your next creative find", action: "Shop marketplace", href: "/marketplace" },
  { title: "Turn talent into work", action: "Find freelancers", href: "/freelancers" },
  { title: "Create with AI", action: "Open AI Studio", href: "/ai-tools" },
  { title: "Find your next opportunity", action: "Browse jobs", href: "/jobs" },
  { title: "Discover local businesses", action: "Explore businesses", href: "/business-directory" },
  { title: "Connect with experts", action: "Book consulting", href: "/consulting" },
] as const;
export type HomeOffer = { id: string; title: string; action: string; href: string; image: string; published: boolean };
export const defaultHomeOffers: HomeOffer[] = offerDestinations.map((item, index) => ({ ...item, id: String(index + 1), image: "/images/offers/mrc-offer-" + String(index + 1).padStart(2, "0") + ".webp", published: true }));
