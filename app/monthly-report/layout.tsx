import { requirePageAccess } from "@/app/auth-guard";

export default async function MonthlyReportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePageAccess(["supervisor", "admin"]);
  return <>{children}</>;
}
