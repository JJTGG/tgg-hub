const platformPrinciples = [
  {
    number: "01",
    title: "Independent by design",
    description:
      "Products retain control of their own repositories, deployments, data, and operational decisions.",
  },
  {
    number: "02",
    title: "Connected by purpose",
    description:
      "The platform provides shared discovery and organisation-level capabilities without forcing product lock-in.",
  },
  {
    number: "03",
    title: "Clear ownership",
    description:
      "Each domain has explicit ownership, access boundaries, and a defined lifecycle.",
  },
];

export default function PlatformHome() {
  return (
    <main className="min-h-screen px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-20">
        <header className="flex items-center justify-between border-b border-slate-200 pb-5">
          <a href="/" className="flex items-center gap-3" aria-label="TGG HUB Platform home">
            <span className="grid size-10 place-items-center rounded-xl bg-blue-700 text-sm font-bold tracking-tight text-white">
              TGG
            </span>
            <span>
              <span className="block text-sm font-semibold tracking-wide text-slate-950">TGG HUB</span>
              <span className="block text-xs text-slate-500">Platform foundation</span>
            </span>
          </a>
          <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-800">
            Development
          </span>
        </header>

        <section className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div className="flex flex-col items-start gap-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">
              The Good Guy · Platform
            </p>
            <h1 className="max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight text-slate-950 sm:text-6xl">
              Independent by design.
              <span className="block text-blue-700">Connected by purpose.</span>
            </h1>
            <p className="max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
              A shared organisational platform for discovering, understanding, and connecting
              with the products, services, resources, and partnerships across TGG HUB.
            </p>
          </div>

          <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
              Foundation status
            </p>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
              Application scaffold
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              The isolated platform runtime is in place. Domain implementation, authentication,
              data services, and deployment remain behind their respective readiness gates.
            </p>
            <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-1/4 rounded-full bg-blue-700" />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Foundation only — not a delivery progress metric.
            </p>
          </aside>
        </section>

        <section className="grid gap-4 border-t border-slate-200 pt-8 md:grid-cols-3">
          {platformPrinciples.map((principle) => (
            <article
              className="rounded-2xl border border-slate-200 bg-white p-6"
              key={principle.number}
            >
              <p className="text-xs font-semibold tracking-[0.16em] text-blue-700">
                {principle.number}
              </p>
              <h2 className="mt-5 text-lg font-semibold text-slate-950">{principle.title}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{principle.description}</p>
            </article>
          ))}
        </section>

        <footer className="flex flex-col gap-2 border-t border-slate-200 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>TGG HUB · The Good Guy</span>
          <span>Independent products. Shared purpose. No forced lock-in.</span>
        </footer>
      </div>
    </main>
  );
}
