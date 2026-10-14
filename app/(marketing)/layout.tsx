import { MarketingShell } from "@/components/layout/marketing-shell";

// Public catalog pages read from MariaDB. Rendering this route group at request
// time prevents a build performed away from the DirectAdmin database from freezing
// an empty catalog into the production output.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function MarketingLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return <MarketingShell>{children}</MarketingShell>;
}
