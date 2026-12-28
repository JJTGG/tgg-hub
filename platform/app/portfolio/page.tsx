import type { Metadata } from "next";
import { PublicSiteHeader,PublicSiteFooter,SkipToContent } from "@/src/components/public-site-chrome";
import { loadPublicOrganisationSite } from "@/src/server/modules/organisation/infrastructure/public-organisation-runtime";
import { loadPublicPortfolio } from "@/src/server/modules/portfolio/infrastructure/public-portfolio-runtime";
import { parsePortfolioQuery,portfolioSearchHref,PAGE_SIZE,type SearchParameters } from "@/src/server/modules/portfolio/application/portfolio-discovery";
import { attributionLabels,classificationGroups,lifecycleLabel } from "@/src/server/modules/portfolio/domain/portfolio-snapshot";
import { productLifecycles,projectLifecycles } from "@/src/server/modules/portfolio/domain/portfolio-item";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Portfolio"};
const groupLabels={categories:"Category",technologies:"Technology",industries:"Industry / domain",tags:"Tags"};
const inputClass="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700";
export default async function PortfolioPage({searchParams}:{searchParams:Promise<SearchParameters>}) {
  const query=parsePortfolioQuery((await searchParams) ?? {});
  const [{site},result]=await Promise.all([loadPublicOrganisationSite(),loadPublicPortfolio(query)]);
  const pages=Math.min(1000,Math.max(1,Math.ceil(result.total/PAGE_SIZE)));
  const visiblePages=[...new Set([1,...Array.from({length:5},(_,i)=>query.page+i-2).filter(p=>p>1&&p<pages),pages])].sort((a,b)=>a-b);
  return <><SkipToContent/><div className="mx-auto flex w-full max-w-7xl flex-col px-5 sm:px-8">
    <PublicSiteHeader activePath="/portfolio" site={site}/>
    <main id="main-content" className="min-h-screen">
      <header className="max-w-3xl py-14 sm:py-20"><h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-6xl">Portfolio</h1>
        <p className="mt-5 text-base leading-8 text-slate-600">Explore TGG HUB's independent products, projects and affiliated work. Each record identifies its lifecycle, attribution and approved destinations.</p>
      </header>
      <form action="/portfolio" method="get" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5" aria-label="Search portfolio">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-52 flex-1 flex-col gap-1 text-sm font-semibold">Search<input name="q" type="search" maxLength={120} defaultValue={query.q} placeholder="Search products and projects" className={inputClass}/></label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Sort<select name="sort" defaultValue={query.sort} className={inputClass}><option value="relevance">Relevance</option><option value="newest">Newest published</option><option value="alphabetical">Alphabetical</option></select></label>
          <button className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Search</button>
          <a className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700" href="/portfolio">Reset</a>
        </div>
        <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <fieldset><legend className="text-sm font-semibold">Type</legend><div className="mt-2 flex flex-wrap gap-4">{["product","project"].map(v=><label key={v} className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" name="type" value={v} defaultChecked={query.type.includes(v)}/>{lifecycleLabel(v)}</label>)}</div></fieldset>
          <fieldset><legend className="text-sm font-semibold">Lifecycle</legend><div className="mt-2 grid max-h-36 grid-cols-2 gap-2 overflow-auto">{[...new Set([...productLifecycles,...projectLifecycles])].map(v=><label key={v} className="flex items-start gap-2 text-sm text-slate-600"><input className="mt-1" type="checkbox" name="lifecycle" value={v} defaultChecked={query.lifecycle.includes(v)}/>{lifecycleLabel(v)}</label>)}</div></fieldset>
          {classificationGroups.map(group=>{const choices=[...new Set([...result.facets[group],...query[group]])];return choices.length?<fieldset key={group}><legend className="text-sm font-semibold">{groupLabels[group]}</legend><div className="mt-2 grid max-h-36 grid-cols-2 gap-2 overflow-auto">{choices.map(v=><label key={v} className="flex items-start gap-2 text-sm text-slate-600"><input className="mt-1" type="checkbox" name={group} value={v} defaultChecked={query[group].includes(v)}/>{v}</label>)}</div></fieldset>:null;})}
        </div>
        <p className="text-xs text-slate-500">Multiple choices in the same group match any selected option. Different filter groups are combined.</p>
      </form>
      <section aria-labelledby="portfolio-results" className="py-9 sm:py-12">
        <h2 id="portfolio-results" className="text-xl font-semibold text-slate-950">{result.available?result.total+" "+(result.total===1?"record":"records"):"Portfolio unavailable"}</h2>
        {!result.available?<p className="mt-4 rounded-xl border border-slate-200 p-5 text-sm text-slate-600">Published records could not be loaded. Please try again later.</p>:result.items.length===0?<div className="mt-5 rounded-xl border border-dashed border-slate-300 p-8 text-slate-600"><p>{query.page>pages?"This page is outside the available results.":query.q||Object.keys(groupLabels).some(k=>query[k as keyof typeof groupLabels].length)||query.type.length||query.lifecycle.length?"No published records match these filters.":"No portfolio records have been published yet."}</p><a href="/portfolio" className="mt-3 inline-block text-sm font-semibold text-blue-700">View all records</a></div>:<div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map(item=><article key={item.slug} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300">
            <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold uppercase tracking-wide text-blue-700">{lifecycleLabel(item.type)}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{lifecycleLabel(item.lifecycle)}</span></div>
            <h3 className="mt-5 text-xl font-semibold tracking-tight text-slate-950"><a href={"/portfolio/"+item.slug} className="hover:text-blue-700">{item.name}</a></h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.summary}</p>
            <p className="mt-3 text-xs font-medium text-slate-500">{attributionLabels[item.attribution]}</p>
            <div className="mt-4 flex flex-wrap gap-2">{item.categories.slice(0,4).map(cat=><span key={cat} className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600">{cat}</span>)}</div>
            <a href={"/portfolio/"+item.slug} className="mt-auto pt-5 text-sm font-semibold text-blue-700 hover:underline">View {item.type} <span aria-hidden="true">→</span></a>
          </article>)}
        </div>}
        {result.available&&pages>1?<nav aria-label="Portfolio result pages" className="mt-8 flex flex-wrap gap-2">
          {query.page>1?<a className={inputClass} href={portfolioSearchHref(query,Math.min(pages,query.page-1))}>Previous</a>:null}
          {visiblePages.map((p,i)=><span key={p} className="flex items-center gap-2">{i>0&&p-visiblePages[i-1]>1?<span className="text-slate-500">…</span>:null}<a href={portfolioSearchHref(query,p)} aria-current={query.page===p?"page":undefined} className={query.page===p?"rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white":inputClass}>{p}</a></span>)}
          {query.page<pages?<a className={inputClass} href={portfolioSearchHref(query,query.page+1)}>Next</a>:null}
        </nav>:null}
      </section>
    </main><PublicSiteFooter site={site}/></div></>;
}
