import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { getCurrentUser, clearSession } from "@/lib/auth-server";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Ration Desk",
  description: "Monthly ration distribution for a welfare desk",
};

const NAV_LINKS = [
  { href: "/families", label: "Families" },
  { href: "/areas", label: "Areas" },
  { href: "/stock", label: "Stock" },
  { href: "/distribution", label: "Distribution" },
  { href: "/monthly-report", label: "Monthly report", roles: ["supervisor", "admin"] as const },
  { href: "/users", label: "Users", roles: ["admin"] as const },
] as const;

async function signOutAction() {
  "use server";
  await clearSession();
  redirect("/login");
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <header className="site-header">
            <div className="site-header-inner">
              <Link className="brand" href="/">
                Ration Desk
              </Link>
              <nav className="site-nav" aria-label="Main">
                {user?.status === "verified" ? NAV_LINKS.filter((link) => !("roles" in link) || (link.roles as readonly string[]).includes(user.role)).map((link) => (
                  <Link key={link.href} className="nav-link" href={link.href}>
                    {link.label}
                  </Link>
                )) : null}
                {!user ? <Link className="nav-link" href="/login">Sign in</Link> : null}
                {!user ? <Link className="nav-link" href="/register">Register</Link> : null}
                {user?.status === "unverified" ? <Link className="nav-link" href="/pending">Pending verification</Link> : null}
              </nav>
              <div className="user-bar">
                {user ? (
                  <>
                    <span className="user-meta">Signed in: {user.email} ({user.role}, {user.status})</span>
                    <form action={signOutAction}><button type="submit" className="secondary-button">Sign out</button></form>
                  </>
                ) : (
                  <span className="user-meta">Not signed in</span>
                )}
              </div>
            </div>
          </header>
          <div className="page-container">{children}</div>
        </div>
      </body>
    </html>
  );
}
