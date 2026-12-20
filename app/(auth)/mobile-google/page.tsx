import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { MobileGoogleApprove } from "./approve";

export default async function MobileGooglePage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  if (!id || !/^[a-f0-9]{24}$/.test(id)) redirect("/");
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=" + encodeURIComponent("/mobile-google?id=" + id));
  return <MobileGoogleApprove id={id} name={session.user.name ?? "your account"}/>;
}
