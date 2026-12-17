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

export default function PlatformHome() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-blue-700 px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to main content
      </a>
      <main id="main-content" className="min-h-screen overflow-hidden">
      <div className="mx-auto flex w-full max-w-7xl flex-col px-5 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 py-6 md:min-h-24">
          <a href="#top" aria-label="TGG HUB home" className="block w-40 shrink-0 sm:w-52">
            <img
              src="/brand/tgg-hub-lockup-light.svg"
              alt="TGG HUB — Independent by design. Connected by purpose."
              className="h-auto w-full"
              width="1200"
              height="360"
            />
          </a>
          <nav aria-label="Main navigation" className="order-3 flex w-full flex-wrap items-center gap-x-5 gap-y-3 text-sm font-medium text-slate-600 md:order-none md:w-auto md:gap-8">
            <a className="transition-colors hover:text-blue-700 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700" href="/portfolio">Portfolio</a>
            <a className="transition-colors hover:text-blue-700 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700" href="/services">Services</a>
            <a className="transition-colors hover:text-blue-700 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700" href="/partnerships">Partnerships</a>
            <a className="transition-colors hover:text-blue-700 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700" href="/resources">Resources</a>
            <a className="transition-colors hover:text-blue-700 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700" href="#principles">Principles</a>
          </nav>
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">
            <span className="size-1.5 rounded-full bg-blue-600" />
            In development
          </span>
        </header>

        <section id="top" className="relative grid gap-12 py-20 sm:py-28 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="pointer-events-none absolute -right-40 -top-20 -z-10 size-[34rem] rounded-full bg-blue-100/60 blur-3xl" />
          <div className="flex flex-col items-start">
            <p className="mb-6 text-xs font-bold uppercase tracking-[0.22em] text-blue-700">
              The TGG HUB platform
            </p>
            <h1 className="max-w-4xl text-5xl font-semibold leading-[1.04] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-7xl">
              A connected ecosystem.
              <span className="mt-2 block text-blue-700">Independent at its core.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
              Discover the products, projects, services, resources, and collaborations
              across TGG HUB — through one organisational platform that respects the
              independence of every product.
            </p>
            <a
              href="#platform-areas"
              className="mt-9 inline-flex items-center gap-3 rounded-lg bg-blue-700 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
            >
              Explore the platform
              <span aria-hidden="true">↗</span>
            </a>
            <p className="mt-5 text-xs text-slate-500">
              This preview shows the developing platform experience, not a completed public service.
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

        <section id="platform-areas" className="scroll-mt-10 border-t border-slate-200 py-16 sm:py-20">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">What the platform brings together</p>
              <h2 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
                One place to discover what connects.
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

        <section id="principles" className="scroll-mt-10 border-t border-slate-200 py-16 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">The foundation</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Connection without centralisation.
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

        <footer className="flex flex-col gap-6 border-t border-slate-200 py-8 sm:flex-row sm:items-center sm:justify-between">
          <img
            src="/brand/tgg-hub-lockup-light.svg"
            alt="TGG HUB"
            className="h-auto w-36"
            width="1200"
            height="360"
          />
          <p className="max-w-md text-xs leading-6 text-slate-500 sm:text-right">
            Independent products. Shared purpose. No forced lock-in.
            <span className="block">Platform preview · Development environment</span>
          </p>
        </footer>
      </div>
      </main>
    </>
  );
}
