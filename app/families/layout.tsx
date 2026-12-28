import { requirePageAccess } from "@/app/auth-guard";

export default async function FamiliesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePageAccess(["volunteer", "supervisor", "admin"]);
  return <>{children}</>;
}
