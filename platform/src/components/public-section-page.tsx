import { PublicSiteFooter, PublicSiteHeader, SkipToContent } from "./public-site-chrome";

import { loadPublicOrganisationSite } from "../server/modules/organisation/infrastructure/public-organisation-runtime";

type PublicSectionPageProps = {
  eyebrow: string;
  activePath: string;
  title: string;
  description: string;
  scope: string[];
  boundary: string;
};

export async function PublicSectionPage({
  eyebrow,
  activePath,
  title,
  description,
  scope,
  boundary,
}: PublicSectionPageProps) {
  const { site } = await loadPublicOrganisationSite();
  return (
    <>
      <SkipToContent />
      <div className="mx-auto flex w-full max-w-7xl flex-col px-5 sm:px-8">
        <PublicSiteHeader activePath={activePath} site={site} />
        <main id="main-content" className="min-h-screen">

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

        </main>
        <PublicSiteFooter site={site} />
      </div>
    </> 
  );
}
