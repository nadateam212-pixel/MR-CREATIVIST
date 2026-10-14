import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function LegacyCoursePlayerPage({
  params
}: {
  params: Promise<{ courseId: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { courseId } = await params;
  redirect(`/courses/${encodeURIComponent(courseId)}`);
}
