import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BusinessDetailExperience } from "@/components/platform/business-detail-experience";
import { getShopProfileBySlug } from "@/lib/platform-db";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const business = await getShopProfileBySlug(slug);
  return business ? { title: business.name, description: business.description || business.tagline } : { title: "Business" };
}

export default async function BusinessDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const business = await getShopProfileBySlug(slug);
  if (!business) notFound();
  return <BusinessDetailExperience business={business} />;
}
