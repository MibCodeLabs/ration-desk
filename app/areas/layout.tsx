import { requirePageAccess } from "@/app/auth-guard";

export default async function AreasLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePageAccess(["volunteer", "supervisor", "admin"]);
  return <>{children}</>;
}
