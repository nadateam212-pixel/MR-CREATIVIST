import type { Metadata } from "next";
import { ShopDirectory, type PublicShopProfile } from "@/components/platform/job-shop-workbenches";
import { getShopProfiles } from "@/lib/platform-db";

export const metadata: Metadata = {
  title: "Business Directory",
  description:
    "Discover MR Creativist businesses in Rwanda, Africa, Canada and globally for AI, multimedia, marketplace, digital products, consulting and creative services."
};

export default async function BusinessDirectoryPage() {
  const businesses = await getShopProfiles({ limit: 120 });
  const records = [...(businesses as PublicShopProfile[])].sort((left, right) => {
    const leftScore = (left.isFeatured ? 100 : 0) + Number(left.rating ?? 0);
    const rightScore = (right.isFeatured ? 100 : 0) + Number(right.rating ?? 0);
    return rightScore - leftScore;
  });

  return (
    <div className="border-y border-[hsl(var(--border))] bg-[hsl(var(--muted))]/35">
      <section className="app-frame py-6">
        <ShopDirectory shops={records} />
      </section>
    </div>
  );
}
