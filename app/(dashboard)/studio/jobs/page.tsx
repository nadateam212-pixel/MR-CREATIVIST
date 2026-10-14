import type { Metadata } from "next";
import { auth } from "@/auth";
import { JobAdminConsole } from "@/components/platform/job-shop-workbenches";
import { connectMongoDB } from "@/lib/mongodb";
import { normalizeJobPost } from "@/lib/platform-db";
import JobPost from "@/models/JobPost";

export const metadata: Metadata = {
  title: "Post a Job"
};

export default async function StudioJobsPage() {
  const session = await auth();
  await connectMongoDB();

  const jobs = session?.user?.id
    ? await JobPost.find({
        postedById: session.user.id,
        status: { $ne: "archived" }
      })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean()
    : [];

  return (
    <div className="content-frame space-y-8">
      <div>
        <p className="text-sm font-black uppercase tracking-[0.18em] text-[hsl(var(--primary))]">
          Jobs studio
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">
          Publish a job in minutes
        </h1>
        <p className="mt-4 max-w-3xl text-[hsl(var(--muted-foreground))]">
          Every signed-in member can publish, update, share, close, and archive
          their own opportunities. Your live posts appear on the public Jobs page.
        </p>
      </div>
      <JobAdminConsole
        initialJobs={jobs.map(normalizeJobPost)}
        creatorMode
      />
    </div>
  );
}
