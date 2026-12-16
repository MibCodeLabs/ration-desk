import { requirePageAccess } from "@/app/auth-guard";

export default async function UsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePageAccess(["admin"]);
  return <>{children}</>;
}
