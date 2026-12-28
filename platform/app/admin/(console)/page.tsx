export default function AdminOverviewPage() {
  return (
    <section>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Workspace</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Administration overview</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
          Manage the Organisation, public presentation and Portfolio through draft-first publication workflows.
        </p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <a href="/admin/organisation" className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-blue-300 hover:shadow-lg hover:shadow-slate-200/60">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.15em] text-blue-700">Core domain</span>
            <span aria-hidden="true" className="text-slate-400 transition group-hover:text-blue-700">↗</span>
          </div>
          <h2 className="mt-5 text-xl font-semibold text-slate-950">Organisation profile</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Edit the organisation name, positioning, description and public profile. Review the published version and publish approved drafts.
          </p>
          <p className="mt-6 text-xs font-semibold text-blue-700">Open profile workspace</p>
        </a>

        <a href="/admin/organisation/site-configuration" className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-blue-300 hover:shadow-lg hover:shadow-slate-200/60">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.15em] text-blue-700">Separate aggregate</span>
            <span aria-hidden="true" className="text-slate-400 transition group-hover:text-blue-700">↗</span>
          </div>
          <h2 className="mt-5 text-xl font-semibold text-slate-950">Public-site configuration</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Manage navigation, homepage sections, footer links and official channels separately from the Organisation profile.
          </p>
          <p className="mt-6 text-xs font-semibold text-blue-700">Open configuration workspace</p>
        </a>
        <a href="/admin/portfolio" className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-blue-300 hover:shadow-lg hover:shadow-slate-200/60">
          <h2 className="text-xl font-semibold text-slate-950">Portfolio</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Manage Products and Projects, preview drafts and publish approved revisions.</p>
          <p className="mt-6 text-xs font-semibold text-blue-700">Open Portfolio workspace</p>
        </a>
      </div>
    </section>
  );
}
