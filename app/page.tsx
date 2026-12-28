import Link from "next/link";
import { requirePageAccess } from "@/app/auth-guard";

const SECTIONS = [
  {
    href: "/families",
    title: "Families",
    description: "Register families, correct details, and see eligibility status.",
  },
  {
    href: "/areas",
    title: "Areas",
    description: "Manage the desk's service areas.",
  },
  {
    href: "/stock",
    title: "Stock",
    description: "Track food quantities and see low-stock warnings.",
  },
  {
    href: "/distribution",
    title: "Distribution",
    description: "Give ration to eligible families and record a slip.",
  },
  {
    href: "/monthly-report",
    title: "Monthly report",
    description: "Review monthly distributions and download the CSV report.",
    roles: ["supervisor", "admin"] as const,
  },
] as const;

export default async function Home() {
  const user = await requirePageAccess(["volunteer", "supervisor", "admin"]);
  const sections = SECTIONS.filter(
    (section) =>
      !("roles" in section) ||
      (section.roles as readonly string[]).includes(user.role),
  );

  return (
    <main>
      <section className="page-intro">
        <p className="eyebrow">Welfare desk</p>
        <h1>Ration Desk</h1>
        <p className="lead">
          Register families, keep their details correct, manage areas, track food stock, and record
          monthly ration distribution.
        </p>
      </section>

      <section className="card-grid" aria-label="Desk sections">
        {sections.map((section) => (
          <Link key={section.href} className="card card-link" href={section.href}>
            <h2>{section.title}</h2>
            <p>{section.description}</p>
            <span className="card-cta">Open {section.title}</span>
          </Link>
        ))}
      </section>
    </main>
  );
}
