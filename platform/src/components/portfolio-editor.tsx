"use client";
import { useEffect,useState,type FormEvent } from "react";
import { portfolioAttributions,productLifecycles,projectLifecycles,type PortfolioItemType } from "@/src/server/modules/portfolio/domain/portfolio-item";
import { attributionLabels,classificationGroups,emptyPortfolioSnapshot,isRecord,isUuid,lifecycleLabel,parsePortfolioSnapshot,type PortfolioSnapshot } from "@/src/server/modules/portfolio/domain/portfolio-snapshot";
import type { PortfolioWorkspace } from "@/src/server/modules/portfolio/infrastructure/portfolio-persistence";

type FormValues=Record<string,string>;
type Row=PortfolioWorkspace["aggregate"] & {name:string;slug:string};
const fieldClass="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600";
const buttonClass="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40";
const primary="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-40";
const commonFields=[["name","Name"],["slug","Public URL slug"],["summary","Summary"],["description","Description"],["attributionStatement","Public attribution statement"]] as const;
const productFields=[["problemAddressed","Problem addressed"],["capabilities","Capabilities (one per line)"],["availability","Availability"],["accessLinks","Access links (one HTTPS URL per line)"],["documentation","Documentation links (one per line)"],["support","Support links (one per line)"],["releaseInformation","Release information"]] as const;
const projectFields=[["background","Background"],["objectives","Objectives (one per line)"],["scope","Scope"],["tggHubRole","TGG HUB's role"],["technologies","Project technologies (one per line)"],["implementation","Implementation"],["demonstratedFunctionality","Demonstrated functionality"],["outcomes","Outcomes / state"],["evidence","Evidence links (one per line)"]] as const;
const arrays=new Set(["capabilities","accessLinks","documentation","support","objectives","technologies","evidence"]);
const lines=(s:string|undefined)=>(s??"").split("\n").map(x=>x.trim()).filter(Boolean);
function toForm(s:PortfolioSnapshot):FormValues{
  const f:FormValues={type:s.type,lifecycle:s.lifecycle,attribution:s.attribution,featured:String(s.featured),
    destinations:s.destinations.map(x=>x.label+" | "+x.href).join("\n")};
  for(const [key] of commonFields) f[key]=s[key];
  for(const key of classificationGroups) f[key]=s[key].join("\n");
  for(const [key,value] of Object.entries(s.details)) f["detail."+key]=Array.isArray(value)?value.join("\n"):String(value);
  return f;
}
function fromForm(f:FormValues){
  const type=f.type==="product"?"product":"project";
  const details:Record<string,unknown>={};
  for(const [key] of type==="product"?productFields:projectFields) details[key]=arrays.has(key)?lines(f["detail."+key]):f["detail."+key]??"";
  const destinations=lines(f.destinations).map(x=>{const i=x.indexOf("|");return {label:i<0?"":x.slice(0,i).trim(),href:i<0?x:x.slice(i+1).trim()};});
  return parsePortfolioSnapshot({...f,type,featured:f.featured==="true",details,destinations,
    categories:lines(f.categories),technologies:lines(f.technologies),industries:lines(f.industries),tags:lines(f.tags)});
}
export function PortfolioEditor(){
  const [items,setItems]=useState<Row[]>([]);
  const [page,setPage]=useState(1);
  const [workspace,setWorkspace]=useState<PortfolioWorkspace|null>(null);
  const [form,setForm]=useState<FormValues>(()=>toForm(emptyPortfolioSnapshot("product")));
  const [canPublish,setCanPublish]=useState(false);
  const [seedCount,setSeedCount]=useState(0);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const update=(key:string,value:string)=>setForm(f=>({...f,[key]:value}));
  async function request(url:string, body?:unknown){
    const response=await fetch(url,{credentials:"same-origin",cache:"no-store",...(body===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})});
    const value:unknown=await response.json();
    const reason=isRecord(value)?value.error:undefined;
    if(!response.ok) throw new Error(reason==="conflict"?"This record changed. Reload the workspace before editing.":reason==="slug_conflict"?"That URL belongs to another record. Choose a different slug.":reason==="not_authorized"?"You do not have permission for this action.":"The Portfolio request could not be completed.");
    if(!isRecord(value))throw new Error("Invalid Portfolio response.");
    return value;
  }
  async function refresh(p=page){
    const value=await request("/api/admin/portfolio?page="+p);
    if(!Array.isArray(value.items)||typeof value.canPublish!=="boolean"||typeof value.seedCount!=="number"||
       !value.items.every(item=>isRecord(item)&&isUuid(item.id)&&typeof item.name==="string"&&typeof item.slug==="string"&&typeof item.type==="string"&&typeof item.status==="string"))throw new Error("Invalid Portfolio list response.");
    setItems(value.items as Row[]);setPage(p);setCanPublish(value.canPublish);setSeedCount(value.seedCount);
  }
  async function open(id:string){
    const value=await request("/api/admin/portfolio?id="+encodeURIComponent(id));
    if(!isRecord(value.workspace)||!isRecord(value.workspace.aggregate)||!Array.isArray(value.workspace.history)||typeof value.canPublish!=="boolean")throw new Error("Invalid Portfolio workspace response.");
    const w=value.workspace as unknown as PortfolioWorkspace;
    const source=w.draft??w.published;
    const snapshot=parsePortfolioSnapshot(source?.snapshot);
    if(!snapshot) throw new Error("The record has no usable revision.");
    setWorkspace(w);setCanPublish(value.canPublish);setForm(toForm(snapshot));
  }
  async function perform(work:()=>Promise<void>){
    setBusy(true);setError("");setNotice("");
    try{await work();}catch(e){setError(e instanceof Error?e.message:"The Portfolio request failed.");}finally{setBusy(false);}
  }
  useEffect(()=>{void perform(()=>refresh(1));},[]);
  function start(type:PortfolioItemType="product"){setWorkspace(null);setForm(toForm(emptyPortfolioSnapshot(type)));setNotice("");setError("");}
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const snapshot=fromForm(form);
    if(!snapshot){setError("Complete the required fields, select a valid lifecycle and use safe HTTPS links. Check destination formatting (label | URL).");return;}
    await perform(async()=>{
      const result=await request("/api/admin/portfolio",workspace?{action:"save",id:workspace.aggregate.id,expectedVersion:workspace.aggregate.version,snapshot}:{action:"create",snapshot});
      if(!isUuid(result.id))throw new Error("Invalid saved Portfolio record.");
      await refresh();await open(result.id);setNotice("Draft saved. The public version has not changed.");
    });
  }
  async function action(name:string,revisionId?:string){
    if(!workspace) return;
    if(name==="publish"&&!window.confirm("Publish the saved draft revision? Unsaved form edits will not be published.")) return;
    if((name==="unpublish"||name==="archive")&&!window.confirm(name==="archive"?"Archive this record and remove it from public discovery?":"Withdraw this record from public discovery?"))return;
    if(name==="restore"&&!window.confirm("Create a new draft using this historical revision?"))return;
    await perform(async()=>{
      await request("/api/admin/portfolio",{action:name,id:workspace.aggregate.id,expectedVersion:workspace.aggregate.version,revisionId});
      await refresh();await open(workspace.aggregate.id);
      setNotice(name==="publish"?"Published revision is now public.":name==="restore"?"Historical revision restored as a private draft.":"Publication status updated.");
    });
  }
  const type=form.type==="project"?"project":"product";
  const options=type==="product"?productLifecycles:projectLifecycles;
  return <section>
    <div className="flex flex-wrap items-end justify-between gap-4"><div>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Portfolio</h1>
      <p className="mt-2 text-sm text-slate-600">Manage Products and Projects independently of their publication state.</p>
    </div><button disabled={busy} className={primary} onClick={()=>start()}>New record</button></div>
    {error?<p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>:null}
    {notice?<p role="status" className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>:null}
    {canPublish?<div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
      <div><p className="font-semibold text-slate-900">Initial catalogue</p><p className="text-sm text-slate-600">{seedCount} reviewed content candidates. Import creates private drafts; existing imports are not overwritten.</p></div>
      <button className={buttonClass} disabled={busy} onClick={()=>{if(window.confirm("Import the catalogue as private drafts?"))void perform(async()=>{const r=await request("/api/admin/portfolio",{action:"import"});await refresh(1);if(typeof r.imported!=="number"||typeof r.existing!=="number")throw new Error("Invalid import response.");setNotice(r.imported+" drafts imported; "+r.existing+" already imported.");});}}>Import catalogue drafts</button>
    </div>:null}
    <div className="mt-6 grid gap-6 xl:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
        <h2 className="px-2 py-2 text-sm font-semibold">Records</h2>
        {items.length===0?<p className="px-2 text-xs text-slate-500">{busy?"Loading…":"No records yet."}</p>:items.map(item=><button key={item.id} type="button" disabled={busy} onClick={()=>void perform(()=>open(item.id))}
          className={"w-full rounded-lg p-3 text-left hover:bg-slate-100 "+(workspace?.aggregate.id===item.id?"bg-blue-50":"")}>
          <span className="block text-sm font-semibold">{item.name}</span><span className="text-xs text-slate-500">{lifecycleLabel(item.type)} · {lifecycleLabel(item.status)}{item.draftRevisionId&&item.status==="published"?" · Draft":""}</span>
        </button>)}
        <div className="flex justify-between"><button className={buttonClass} disabled={busy||page<=1} onClick={()=>void perform(()=>refresh(page-1))}>Previous</button><button className={buttonClass} disabled={busy||items.length<50} onClick={()=>void perform(()=>refresh(page+1))}>Next</button></div>
      </aside>
      <div className="min-w-0 space-y-5">
        <form onSubmit={save} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div><h2 className="text-xl font-semibold">{workspace?"Edit saved record":"Create a draft"}</h2>
          <p className="mt-1 text-xs text-slate-600">{workspace?`Version ${workspace.aggregate.version} · ${lifecycleLabel(workspace.aggregate.status)}`:"Choose the item type before saving."}</p></div>
          <fieldset disabled={busy} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-sm font-medium">Type<select className={fieldClass} disabled={!!workspace} value={type} onChange={e=>start(e.target.value as PortfolioItemType)}><option value="product">Product</option><option value="project">Project</option></select></label>
              <label className="space-y-1 text-sm font-medium">Lifecycle<select className={fieldClass} value={form.lifecycle} onChange={e=>update("lifecycle",e.target.value)}>{options.map(v=><option key={v} value={v}>{lifecycleLabel(v)}</option>)}</select></label>
            </div>
            {commonFields.map(([key,label])=><label key={key} className="block space-y-1 text-sm font-medium">{label}{key==="name"||key==="slug"?<input required className={fieldClass} value={form[key]??""} onChange={e=>update(key,e.target.value)}/>:<textarea rows={key==="description"?5:3} required className={fieldClass} value={form[key]??""} onChange={e=>update(key,e.target.value)}/>}</label>)}
            <label className="block space-y-1 text-sm font-medium">Attribution<select className={fieldClass} value={form.attribution} onChange={e=>update("attribution",e.target.value)}>{portfolioAttributions.map(v=><option key={v} value={v}>{attributionLabels[v]}</option>)}</select></label>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.featured==="true"} onChange={e=>update("featured",String(e.target.checked))}/>Feature when published</label>
            <h3 className="border-t border-slate-200 pt-4 text-base font-semibold">Classifications</h3>
            <div className="grid gap-4 sm:grid-cols-2">{classificationGroups.map(key=><label key={key} className="space-y-1 text-sm font-medium">{lifecycleLabel(key)} (one per line)<textarea className={fieldClass} rows={3} value={form[key]??""} onChange={e=>update(key,e.target.value)}/></label>)}</div>
            <label className="block space-y-1 text-sm font-medium">Approved destinations (one label | HTTPS URL per line)<textarea className={fieldClass} rows={4} value={form.destinations??""} onChange={e=>update("destinations",e.target.value)}/></label>
            <h3 className="border-t border-slate-200 pt-4 text-base font-semibold">{lifecycleLabel(type)} details</h3>
            {(type==="product"?productFields:projectFields).map(([key,label])=><label key={key} className="block space-y-1 text-sm font-medium">{label}<textarea className={fieldClass} rows={3} value={form["detail."+key]??""} onChange={e=>update("detail."+key,e.target.value)}/></label>)}
          </fieldset>
          <button className={primary} type="submit" disabled={busy}>Save private draft</button>
        </form>
        {workspace?<section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold">Publication and history</h2>
          <p className="text-sm text-slate-600">Saved draft: {workspace.draft?.snapshot.name??"None"} · Published revision: {workspace.published?.snapshot.name??"None"}</p>
          {workspace.published?<p className="text-sm text-slate-600">Last published: {workspace.published.snapshot.summary}</p>:null}
          {canPublish?<div className="flex flex-wrap gap-2">
            <button className={primary} disabled={busy||!workspace.draft} onClick={()=>void action("publish",workspace.draft?.id)}>Publish saved draft</button>
            <button className={buttonClass} disabled={busy||workspace.aggregate.status!=="published"} onClick={()=>void action("unpublish")}>Unpublish</button>
            <button className={buttonClass} disabled={busy||workspace.aggregate.status==="archived"} onClick={()=>void action("archive")}>Archive</button>
          </div>:<p className="text-sm text-slate-600">Only Owners and Administrators can publish or withdraw records.</p>}
          <ul className="divide-y divide-slate-100">{workspace.history.map(r=><li key={r.id} className="flex items-center justify-between gap-3 py-3"><span className="text-sm">Revision {r.version} · {r.name}</span><button disabled={busy} className={buttonClass} onClick={()=>void action("restore",r.id)}>Restore as draft</button></li>)}</ul>
        </section>:null}
      </div>
    </div>
  </section>;
}
