import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ration Desk",
  description: "Monthly ration distribution for a welfare desk",
};

const NAV_LINKS = [
  { href: "/families", label: "Families" },
  { href: "/areas", label: "Areas" },
  { href: "/stock", label: "Stock" },
  { href: "/distribution", label: "Distribution" },
  { href: "/monthly-report", label: "Monthly report" },
] as const;

export default function RootLayout({ children }: { children: React.ReactNode }) {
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
                {NAV_LINKS.map((link) => (
                  <Link key={link.href} className="nav-link" href={link.href}>
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>
          </header>
          <div className="page-container">{children}</div>
        </div>
      </body>
    </html>
  );
}
