type SectionLink = { href: string; label: string };

type PublicSectionPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  scope: string[];
  boundary: string;
};

const navigation: SectionLink[] = [
  { href: "/", label: "Overview" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/services", label: "Services" },
  { href: "/partnerships", label: "Partnerships" },
  { href: "/resources", label: "Resources" },
];

export function PublicSectionPage({
  eyebrow,
  title,
  description,
  scope,
  boundary,
}: PublicSectionPageProps) {
  const activeHref = "/" + eyebrow.toLowerCase();

  return (
    <>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-blue-700 px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to main content
      </a>
      <main id="main-content" className="min-h-screen">
      <div className="mx-auto flex w-full max-w-7xl flex-col px-5 sm:px-8">
        <header className="flex flex-col gap-5 border-b border-slate-200/80 py-6 sm:flex-row sm:items-center sm:justify-between">
          <a href="/" aria-label="TGG HUB home" className="block w-40 shrink-0 sm:w-48">
            <img
              src="/brand/tgg-hub-lockup-light.svg"
              alt="TGG HUB — Independent by design. Connected by purpose."
              className="h-auto w-full"
              width="1200"
              height="360"
            />
          </a>
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-medium text-slate-600">
            {navigation.map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={item.href === activeHref ? "page" : undefined}
                className={
                  item.href === activeHref
                    ? "font-semibold text-blue-700"
                    : "transition-colors hover:text-blue-700 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
                }
              >
                {item.label}
              </a>
            ))}
          </nav>
        </header>

        <section className="py-16 sm:py-24">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">{eyebrow}</p>
          <div className="mt-5 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="text-4xl font-semibold tracking-[-0.045em] text-slate-950 sm:text-6xl">{title}</h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">{description}</p>
            </div>
            <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">
              <span className="size-1.5 rounded-full bg-blue-600" />
              In development
            </span>
          </div>
        </section>

        <section className="grid gap-5 border-t border-slate-200 py-12 sm:grid-cols-[0.8fr_1.2fr] sm:py-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Included in this area</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">What belongs here</h2>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {scope.map((item) => (
              <li key={item} className="rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-medium text-slate-700">{item}</li>
            ))}
          </ul>
        </section>

        <section className="mb-16 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-6 sm:mb-24 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Current status</p>
          <h2 className="mt-3 text-xl font-semibold text-slate-950">This section is not populated yet.</h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">{boundary}</p>
        </section>

        <footer className="flex flex-col gap-5 border-t border-slate-200 py-8 sm:flex-row sm:items-center sm:justify-between">
          <img src="/brand/tgg-hub-lockup-light.svg" alt="TGG HUB" className="h-auto w-36" width="1200" height="360" />
          <p className="text-xs leading-6 text-slate-500 sm:text-right">
            Independent products. Shared purpose. No forced lock-in.
            <span className="block">Platform preview · Development environment</span>
          </p>
        </footer>
      </div>
      </main>
    </> 
  );
}
