import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JobsDirectory } from "@/components/platform/job-shop-workbenches";
import { getJobPostBySlug } from "@/lib/platform-db";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const job = await getJobPostBySlug(slug);
  if (!job) return { title: "Job not found" };

  const title = `${job.title} at ${job.companyName}`;
  const description = String(job.description ?? "").slice(0, 180);
  const url = absoluteUrl(`/jobs/${job.slug}`);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: job.companyLogo ? [{ url: job.companyLogo, alt: title }] : undefined
    }
  };
}

export default async function JobDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const job = await getJobPostBySlug(slug);
  if (!job) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    datePosted: job.createdAt,
    validThrough: job.applicationDeadline,
    employmentType: String(job.employmentType ?? "").toUpperCase().replace(/[^A-Z]+/g, "_"),
    hiringOrganization: {
      "@type": "Organization",
      name: job.companyName,
      logo: job.companyLogo || undefined
    },
    jobLocationType: job.workplaceType === "Remote" ? "TELECOMMUTE" : undefined,
    jobLocation: job.workplaceType === "Remote" ? undefined : {
      "@type": "Place",
      address: { "@type": "PostalAddress", addressLocality: job.location }
    },
    url: absoluteUrl(`/jobs/${job.slug}`)
  };

  return (
    <div className="app-frame py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c") }} />
      <JobsDirectory jobs={[job]} initialSelectedSlug={job.slug} />
    </div>
  );
}
