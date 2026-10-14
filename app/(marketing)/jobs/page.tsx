import type { Metadata } from "next";
import { JobsDirectory } from "@/components/platform/job-shop-workbenches";
import { getJobPosts } from "@/lib/platform-db";

export const metadata: Metadata = {
  title: "Jobs"
};

export default async function JobsPage() {
  const jobs = await getJobPosts({ limit: 120 });

  return (
    <div className="app-frame py-4 lg:py-6">
      <JobsDirectory jobs={jobs} />
    </div>
  );
}
