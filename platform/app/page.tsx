import { PublicSiteFooter, PublicSiteHeader, SkipToContent } from "../src/components/public-site-chrome";
import { loadPublicOrganisationSite } from "../src/server/modules/organisation/infrastructure/public-organisation-runtime";
import { getPublicHomepageSections } from "../src/components/public-homepage-sections";

export const dynamic = "force-dynamic";

const platformAreas = [
  {
    number: "01",
    href: "/portfolio",
    title: "Portfolio",
    description:
      "A clear view of TGG HUB products and projects, with their own identity, lifecycle, attribution, and destinations.",
    detail: "Products · Projects · Repositories",
  },
  {
    number: "02",
    href: "/services",
    title: "Services",
    description:
      "A dedicated place to understand the services offered by TGG HUB, independently of the product portfolio.",
    detail: "Capabilities · Scope · Enquiries",
  },
  {
    number: "03",
    href: "/partnerships",
    title: "Partnerships",
    description:
      "A structured way to discover collaboration opportunities and understand verified partnerships.",
    detail: "Opportunities · Partners · Relationships",
  },
  {
    number: "04",
    href: "/resources",
    title: "Resources",
    description:
      "Documentation, publications, and useful material with clear authorship and publication history.",
    detail: "Publications · Documentation · Guides",
  },
];

const principles = [
  {
    number: "01",
    title: "Independent by design",
    description:
      "Products retain their own repositories, deployments, databases, identities, and release lifecycles.",
  },
  {
    number: "02",
    title: "Connected by purpose",
    description:
      "A shared organisational layer makes discovery and collaboration easier without forcing products into one system.",
  },
  {
    number: "03",
    title: "Clear ownership",
    description:
      "Content, relationships, permissions, and publication states have explicit boundaries and accountable owners.",
  },
];

export default async function PlatformHome() {
  const { site, available } = await loadPublicOrganisationSite();
  const profile = site.organisation;
  const sections = getPublicHomepageSections(site);
  return (
    <>
      <SkipToContent />
      <div className="mx-auto flex w-full max-w-7xl flex-col px-5 sm:px-8">
        <PublicSiteHeader activePath="/" site={site} includePrinciples={!site.configuration && sections.some((section) => section.key === "principles")} />
        <main id="main-content" className="min-h-screen overflow-hidden">

        <section id="top" className="relative grid gap-12 py-20 sm:py-28 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="pointer-events-none absolute -right-40 -top-20 -z-10 size-[34rem] rounded-full bg-blue-100/60 blur-3xl" />
          <div className="flex flex-col items-start">
            <p className="mb-6 text-xs font-bold uppercase tracking-[0.22em] text-blue-700">
              {profile?.name ?? "The TGG HUB platform"}
            </p>
            <h1 className="max-w-4xl text-5xl font-semibold leading-[1.04] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-7xl">
              {profile ? profile.tagline : (
                <>A connected ecosystem.<span className="mt-2 block text-blue-700">Independent at its core.</span></>
              )}
            </h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
              {profile?.summary ?? "Discover the products, projects, services, resources, and collaborations across TGG HUB — through one organisational platform that respects the independence of every product."}
            </p>
            {sections.some((section) => section.key === "platform-areas") ? (
            <a
              href="#platform-areas"
              className="mt-9 inline-flex items-center gap-3 rounded-lg bg-blue-700 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
            >
              Explore the platform
              <span aria-hidden="true">↗</span>
            </a>
            ) : null}
            <p className="mt-5 text-xs text-slate-500">
              {available ? "This preview shows the developing platform experience, not a completed public service." : "Published content is temporarily unavailable. This is the development scaffold."}
            </p>
          </div>

          <aside className="relative rounded-3xl border border-slate-200 bg-white p-7 shadow-[0_24px_80px_-48px_rgba(15,23,42,0.35)] sm:p-9">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Platform model
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                Preview
              </span>
            </div>
            <div className="py-8">
              <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-blue-700">
                  TGG HUB
                </p>
                <p className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
                  Organisation layer
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Shared discovery, content, and coordination.
                </p>
              </div>
              <div className="mx-auto h-8 w-px bg-slate-300" />
              <div className="grid grid-cols-2 gap-3">
                {["Products", "Projects", "Services", "Resources"].map((item) => (
                  <div key={item} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center">
                    <span className="text-sm font-medium text-slate-700">{item}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-center">
                <span className="text-xs font-medium text-slate-500">
                  Independent systems remain independent
                </span>
              </div>
            </div>
            <p className="border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
              Conceptual architecture. Product systems are not being consolidated into this application.
            </p>
          </aside>
        </section>

        {sections.map((section) => {
          if (section.key === "platform-areas") return (
        <section key={section.key} id="platform-areas" className="scroll-mt-10 border-t border-slate-200 py-16 sm:py-20">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">What the platform brings together</p>
              <h2 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
                {section.title}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-slate-600">
              These are approved platform areas. Their public experiences are being implemented in stages.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {platformAreas.map((area) => (
              <a key={area.number} href={area.href} className="group block rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-200/50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-[0.16em] text-blue-700">{area.number}</span>
                  <span className="text-slate-300 transition group-hover:text-blue-700" aria-hidden="true">↗</span>
                </div>
                <h3 className="mt-7 text-xl font-semibold tracking-tight text-slate-950">{area.title}</h3>
                <p className="mt-3 max-w-lg text-sm leading-7 text-slate-600">{area.description}</p>
                <p className="mt-6 border-t border-slate-100 pt-4 text-xs font-medium text-slate-500">{area.detail}</p>
              </a>
            ))}
          </div>
        </section>
          );
          if (section.key === "principles") return (
        <section key={section.key} id="principles" className="scroll-mt-10 border-t border-slate-200 py-16 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">The foundation</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              {section.title}
            </h2>
            <p className="mt-5 text-base leading-8 text-slate-600">
              TGG HUB provides a shared point of discovery and organisation. It does not
              take ownership of independent products’ internal customers, transactions,
              credentials, data, or business logic.
            </p>
          </div>
          <div className="mt-10 grid gap-8 border-t border-slate-200 pt-8 md:grid-cols-3">
            {principles.map((principle) => (
              <article key={principle.number}>
                <p className="text-xs font-bold tracking-[0.16em] text-blue-700">{principle.number}</p>
                <h3 className="mt-4 text-lg font-semibold text-slate-950">{principle.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{principle.description}</p>
              </article>
            ))}
          </div>
        </section>
          );
          if (section.key === "about" && profile) return (
            <section key={section.key} id="about" className="scroll-mt-10 border-t border-slate-200 py-16 sm:py-20">
              <h2 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{section.title}</h2>
              <p className="mt-5 max-w-3xl whitespace-pre-wrap break-words text-base leading-8 text-slate-600">{profile.description}</p>
              <p className="mt-5 max-w-3xl whitespace-pre-wrap break-words text-base leading-8 text-slate-600">{profile.aboutContent}</p>
            </section>
          );
          return null;
        })}
        </main>
        <PublicSiteFooter site={site} />
      </div>
    </>
  );
}
