type JobOwnerRecord = {
  postedById?: unknown;
  postedByName?: unknown;
};

type JobActor = {
  id?: string | null;
  name?: string | null;
  email?: string | null;
  role?: string | null;
};

function normalized(value: unknown) {
  return String(value ?? "").trim().toLowerCase();
}

export function canManageJob(job: JobOwnerRecord, actor: JobActor) {
  if (normalized(actor.role) === "admin") return true;

  if (job.postedById && actor.id && String(job.postedById) === String(actor.id)) {
    return true;
  }

  const legacyOwner = normalized(job.postedByName);
  return Boolean(
    !job.postedById &&
      legacyOwner &&
      [normalized(actor.name), normalized(actor.email)].includes(legacyOwner)
  );
}
