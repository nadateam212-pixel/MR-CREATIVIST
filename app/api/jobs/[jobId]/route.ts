import JobPost from "@/models/JobPost";
import { jobPostSchema } from "@/lib/mongo-validations";
import { jsonError, jsonOk, mongoIdOrSlug, readJson, requireAuthenticated, requireMongo, uniqueSlugFor } from "@/lib/mongo-api";
import { normalizeJobPost, slugify } from "@/lib/platform-db";
import { revalidatePublicContent } from "@/lib/public-revalidation";
import { canManageJob } from "@/lib/job-access";

const jobPatchSchema = jobPostSchema.partial();

export async function GET(_: Request, context: { params: Promise<{ jobId: string }> }) {
  try {
    await requireMongo();
    const { jobId } = await context.params;
    const job = await JobPost.findOne(mongoIdOrSlug(jobId)).lean();

    if (!job) return jsonOk({ error: "Job not found." }, 404);

    return jsonOk(normalizeJobPost(job));
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ jobId: string }> }) {
  try {
    await requireMongo();
    const session = await requireAuthenticated(request);
    const { jobId } = await context.params;
    const existing = await JobPost.findOne(mongoIdOrSlug(jobId));

    if (!existing) return jsonOk({ error: "Job not found." }, 404);
    if (!canManageJob(existing, session.user)) {
      return jsonOk({ error: "You can only manage jobs posted by your account." }, 403);
    }

    const body = jobPatchSchema.parse(await readJson(request));
    const patch: Record<string, unknown> = {
      ...body,
      ...(session.user.role === "admin" ? {} : { isFeatured: existing.isFeatured })
    };
    const nextStatus = body.status ?? existing.status;
    const nextDeadline = body.applicationDeadline ?? existing.applicationDeadline;
    const nextHowToApply = body.howToApply ?? existing.howToApply;
    const nextApplyUrl = body.applyUrl ?? existing.applyUrl;
    const nextContactEmail = body.contactEmail ?? existing.contactEmail;
    if (nextStatus === "published" && !nextDeadline) {
      return jsonOk({ error: "Final application date is required before publishing." }, 422);
    }
    if (nextStatus === "published" && !String(nextHowToApply ?? "").trim() && !nextApplyUrl && !nextContactEmail) {
      return jsonOk({ error: "Application instructions, an application URL, or a contact email are required before publishing." }, 422);
    }

    if (body.slug || body.title) {
      patch.slug = await uniqueSlugFor(JobPost, body.slug ?? slugify(body.title), existing._id);
    }

    const job = await JobPost.findByIdAndUpdate(existing._id, patch, {
      returnDocument: "after",
      runValidators: true
    });
    revalidatePublicContent("job", existing.slug);
    revalidatePublicContent("job", job?.slug);

    return jsonOk(normalizeJobPost(job));
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ jobId: string }> }) {
  try {
    await requireMongo();
    const session = await requireAuthenticated(request);
    const { jobId } = await context.params;
    const existing = await JobPost.findOne(mongoIdOrSlug(jobId));

    if (!existing) return jsonOk({ error: "Job not found." }, 404);
    if (!canManageJob(existing, session.user)) {
      return jsonOk({ error: "You can only manage jobs posted by your account." }, 403);
    }

    const job = await JobPost.findByIdAndUpdate(existing._id, { status: "archived" }, { returnDocument: "after" });

    revalidatePublicContent("job", job.slug);

    return jsonOk({ ok: true, item: normalizeJobPost(job) });
  } catch (error) {
    return jsonError(error);
  }
}
