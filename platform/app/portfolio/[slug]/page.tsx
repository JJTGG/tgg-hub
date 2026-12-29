import type { Metadata } from "next";
import { notFound,permanentRedirect } from "next/navigation";
import { PublicSiteHeader,PublicSiteFooter,SkipToContent } from "@/src/components/public-site-chrome";
import { loadPublicOrganisationSite } from "@/src/server/modules/organisation/infrastructure/public-organisation-runtime";
import { loadPublicPortfolioDetail } from "@/src/server/modules/portfolio/infrastructure/public-portfolio-runtime";
import { getPortfolioMedia } from "@/src/components/portfolio-media";
import { PublicProductVisual } from "@/src/components/public-product-visual";
import { attributionLabels,classificationGroups,isSlug,lifecycleLabel } from "@/src/server/modules/portfolio/domain/portfolio-snapshot";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Portfolio record"};
function TextSection({title,content}:{title:string;content:string}){
  return content.trim()?<section><h2 className="text-lg font-semibold text-slate-950">{title}</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">{content}</p></section>:null;
}
function TextList({title,values}:{title:string;values:readonly string[]}){
  return values.length?<section><h2 className="text-lg font-semibold text-slate-950">{title}</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600">{values.map((v,i)=><li key={i}>{v}</li>)}</ul></section>:null;
}
function Links({title,values}:{title:string;values:readonly string[]}){
  return values.length?<section><h2 className="text-lg font-semibold text-slate-950">{title}</h2><ul className="mt-3 space-y-2">{values.map((url,i)=><li key={i}><a href={url} className="break-all text-sm text-blue-700 hover:underline">{url}</a></li>)}</ul></section>:null;
}
export default async function PortfolioDetailPage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  if(!isSlug(slug))notFound();
  const [{site},result]=await Promise.all([loadPublicOrganisationSite(),loadPublicPortfolioDetail(slug)]);
  if(result.available&&!result.data)notFound();
  if(result.data&&result.data.canonicalSlug!==slug)permanentRedirect("/portfolio/"+result.data.canonicalSlug);
  const item=result.data?.snapshot;
  return <><SkipToContent/><div className="public-shell">
    <PublicSiteHeader activePath="/portfolio" site={site}/>
    <main id="main-content" className="py-8 sm:py-14">
      <a href="/portfolio" className="public-text-link">← Portfolio</a>
      {!item?<div className="mt-6 rounded-xl border border-slate-200 p-6"><h1 className="text-2xl font-semibold">Portfolio temporarily unavailable</h1><p className="mt-2 text-slate-600">Published content could not be loaded. Please try again later.</p></div>:<>
        <header className="public-page-intro !pt-7"><div className="flex flex-wrap items-center gap-3 text-sm"><span className="font-semibold text-blue-700">{lifecycleLabel(item.type)}</span><span className="border border-slate-300 px-3 py-1 text-slate-700">{lifecycleLabel(item.lifecycle)}</span></div><h1 className="mt-4">{item.name}</h1><p className="mt-5 text-lg leading-8 text-slate-600">{item.summary}</p></header>
        {getPortfolioMedia(result.data!.canonicalSlug)&&<figure className="public-detail-visual"><PublicProductVisual slug={result.data!.canonicalSlug} priority/><figcaption className="mt-3 text-sm text-slate-500">{result.data!.canonicalSlug==="agore"?"Official brand artwork":"Public website capture · 29 December 2026"}</figcaption></figure>}
        <div className="public-detail-grid mt-9 grid gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-8"><TextSection title="Overview" content={item.description}/>
          {item.type==="product"?<>
            <TextSection title="Problem addressed" content={item.details.problemAddressed}/><TextList title="Capabilities" values={item.details.capabilities}/><TextSection title="Availability" content={item.details.availability}/><TextSection title="Release information" content={item.details.releaseInformation}/><Links title="Access" values={item.details.accessLinks}/><Links title="Documentation" values={item.details.documentation}/><Links title="Support" values={item.details.support}/>
          </>:<>
            <TextSection title="Background" content={item.details.background}/><TextList title="Objectives" values={item.details.objectives}/><TextSection title="Scope" content={item.details.scope}/><TextSection title="TGG HUB's role" content={item.details.tggHubRole}/><TextList title="Technologies" values={item.details.technologies}/><TextSection title="Implementation" content={item.details.implementation}/><TextSection title="Demonstrated functionality" content={item.details.demonstratedFunctionality}/><TextSection title="Outcomes" content={item.details.outcomes}/><Links title="Evidence" values={item.details.evidence}/>
          </>}</div>
          <aside className="space-y-6"><div className="border border-slate-300 bg-white p-5"><h2 className="font-semibold">Attribution</h2><p className="mt-2 text-sm font-medium text-blue-700">{attributionLabels[item.attribution]}</p><p className="mt-3 text-sm leading-6 text-slate-600">{item.attributionStatement}</p></div>
          {item.destinations.length?<div className="border border-slate-300 p-5"><h2 className="font-semibold">Destinations</h2><ul className="mt-3 space-y-3">{item.destinations.map((d,i)=><li key={i}><a href={d.href} className="break-words text-sm font-semibold text-blue-700 hover:underline">{d.label} ↗</a></li>)}</ul></div>:null}
          {classificationGroups.map(group=>item[group].length?<div key={group}><h2 className="text-sm font-semibold">{lifecycleLabel(group)}</h2><div className="mt-2 flex flex-wrap gap-2">{item[group].map(term=><a key={term} href={"/portfolio?"+new URLSearchParams({[group]:term}).toString()} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:border-blue-400">{term}</a>)}</div></div>:null)}</aside>
        </div>
      </>}
    </main><PublicSiteFooter site={site}/></div></>;
}
