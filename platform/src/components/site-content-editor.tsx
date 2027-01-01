"use client";
import {useEffect,useState,type FormEvent} from "react";
import {kinds,detailFields,type Kind,type ContentDraft} from "../server/modules/site-content/domain/content";
import type {ContentItem,ContentRevision,ContentWorkspace} from "../server/modules/site-content/infrastructure/content-persistence";
const labels={service:"Services",partnership:"Partnerships",resource:"Resources"};
const field="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm",button="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium disabled:opacity-50";
const blank=(kind:Kind):ContentDraft=>({kind,slug:"",title:"",description:"",href:null});
function Preview({title,revision,kind}:{title:string;revision:ContentRevision|null;kind:Kind}){
 return <div className="min-w-0 space-y-2 rounded-lg border border-slate-200 p-3"><h3 className="font-semibold">{title}</h3>{revision?<><p className="text-xs text-slate-500">Revision {revision.version}</p><p className="break-words font-semibold">{revision.title}</p><p className="whitespace-pre-wrap break-words text-sm">{revision.description}</p>{detailFields[kind].map(([key,label])=>revision.details?.[key]?<div key={key}><p className="text-xs font-semibold">{label}</p><p className="whitespace-pre-wrap break-words text-sm">{revision.details[key]}</p></div>:null)}{revision.href&&<p className="break-all text-xs">{revision.href}</p>}</>:<p className="text-sm text-slate-500">No revision.</p>}</div>;
}
export function SiteContentEditor(){
 const [kind,setKind]=useState<Kind>("service"),[items,setItems]=useState<ContentItem[]>([]),[selected,setSelected]=useState<ContentItem|null>(null),[draft,setDraft]=useState<ContentDraft>(blank("service")),[allowed,setAllowed]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState(""),[refresh,setRefresh]=useState(0);
 const [workspace,setWorkspace]=useState<ContentWorkspace|null>(null),[historySelection,setHistorySelection]=useState("");
 const selectionId=selected?.id??null;
 useEffect(()=>{const c=new AbortController();setItems([]);setAllowed(false);setError("");fetch("/api/admin/site-content?kind="+kind,{signal:c.signal,cache:"no-store"}).then(async r=>{if(!r.ok)throw Error("Unable to load this registry.");const data=await r.json() as {items:ContentItem[];canPublish:boolean};if(!c.signal.aborted){setItems(data.items);setAllowed(data.canPublish);}}).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[kind,refresh]);
 useEffect(()=>{
  setWorkspace(null);setHistorySelection("");
  if(!selectionId)return;
  const c=new AbortController();
  fetch("/api/admin/site-content?kind="+kind+"&id="+encodeURIComponent(selectionId),{signal:c.signal,cache:"no-store"}).then(async r=>{
   if(!r.ok)throw Error("Unable to load saved revisions.");
   const data=await r.json() as {workspace:ContentWorkspace};
   if(!c.signal.aborted)setWorkspace(data.workspace);
  }).catch(e=>{if(!c.signal.aborted)setError(e.message);});
  return()=>c.abort();
 },[kind,selectionId,refresh]);
 function choose(item:ContentItem|null){setSelected(item);setWorkspace(null);setHistorySelection("");setDraft(item?{kind:item.kind,slug:item.slug,title:item.title,description:item.description,href:item.href,details:item.details??{}}:blank(kind));}
 async function perform(body:Record<string,unknown>){setBusy(true);setError("");setNotice("");try{const r=await fetch("/api/admin/site-content",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...body,kind})});if(!r.ok)throw Error(r.status===409?"Record changed or slug already exists. Refresh before retrying.":"Operation failed.");const v=await r.json() as {imported?:number;existing?:number};setNotice(v.imported!==undefined?v.imported+" drafts imported; "+v.existing+" already exist.":body.action==="restore"?"Revision restored as a new draft. Public content has not changed.":"Change saved.");setRefresh(x=>x+1);choose(null);}catch(e){setError(e instanceof Error?e.message:"Operation failed.");}finally{setBusy(false);}}
 function save(e:FormEvent){e.preventDefault();void perform({...draft,action:"save",id:selected?.id??null,version:selected?.version??0});}
 const history=workspace?.history.find(r=>r.id===historySelection)??null;
 const synchronized=workspace?.item.version===selected?.version;
 return <div className="space-y-4"><h1 className="text-2xl font-semibold">Content registries</h1><p className="text-sm text-slate-600">Maintain service offerings, collaboration opportunities and resource links. Only published revisions appear publicly.</p>
 <div className="flex flex-wrap gap-2">{kinds.map(k=><button key={k} disabled={busy} className={button+(kind===k?" bg-blue-50":"")} aria-pressed={kind===k} onClick={()=>{setKind(k);choose(null);setDraft(blank(k));setNotice("");}}>{labels[k]}</button>)}</div>
 {notice&&<p role="status" className="text-sm text-green-800">{notice}</p>}{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
 <div className="flex flex-wrap gap-2"><button disabled={busy} className={button} onClick={()=>choose(null)}>New record</button><button disabled={busy} className={button} onClick={()=>void perform({action:"import"})}>Import reviewed drafts</button></div>
 <div className="grid gap-4 lg:grid-cols-[minmax(180px,1fr)_minmax(0,2fr)]"><aside className="rounded-xl border bg-white p-4"><h2 className="font-semibold">{labels[kind]} ({items.length})</h2>{items.map(i=><button key={i.id} disabled={busy} onClick={()=>{if(selected?.id!==i.id)choose(i);}} className={"block w-full text-left border-b p-3 text-sm "+(selected?.id===i.id?"bg-blue-50":"")}><strong className="block break-words">{i.title}</strong><span>{i.status}{i.draft_revision_id&&i.status==="published"?" · pending draft":""}</span></button>)}</aside>
 <div className="min-w-0 space-y-4">
 <form className="space-y-3 rounded-xl border bg-white p-4" onSubmit={save}><h2 className="font-semibold">{selected?"Edit saved record":"Create draft"}</h2><label className="block text-sm">Title<input className={field} required maxLength={120} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><label className="block text-sm">Stable slug<input className={field} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} disabled={!!selected} value={draft.slug} onChange={e=>setDraft({...draft,slug:e.target.value})}/></label><label className="block text-sm">Description<textarea className={field} required maxLength={2000} rows={5} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><label className="block text-sm">Optional approved link<input className={field} maxLength={500} value={draft.href??""} onChange={e=>setDraft({...draft,href:e.target.value})}/></label><fieldset className="space-y-3"><legend className="font-semibold text-sm">Structured details (optional)</legend>{detailFields[kind].map(([key,label])=><label className="block text-sm" key={key}>{label}<textarea className={field} rows={3} maxLength={2000} value={draft.details?.[key]??""} onChange={e=>setDraft({...draft,details:{...draft.details,[key]:e.target.value}})}/></label>)}</fieldset><div className="flex flex-wrap gap-2"><button disabled={busy} className={button}>Save draft</button>{selected&&allowed&&<><button type="button" disabled={busy||!selected.draft_revision_id||!synchronized} className={button} onClick={()=>void perform({id:selected.id,version:selected.version,action:"publish"})}>Publish saved draft</button><button type="button" disabled={busy||selected.status==="archived"||!synchronized} className={button} onClick={()=>void perform({id:selected.id,version:selected.version,action:"archive"})}>Archive</button></>}</div></form>
 {selected&&<section className="space-y-3 rounded-xl border bg-white p-4"><h2 className="font-semibold">Saved revisions</h2>{workspace?<>
 {!synchronized&&<p role="alert" className="text-sm text-red-700">This record changed. Reload before editing.</p>}
 <div className="grid gap-3 sm:grid-cols-2"><Preview kind={kind} title="Draft preview" revision={workspace.draft}/><Preview kind={kind} title={workspace.item.status==="published"?"Live revision":"Last published revision (not live)"} revision={workspace.published}/></div>
 <label className="block text-sm">Revision history<select className={field} value={historySelection} onChange={e=>setHistorySelection(e.target.value)}><option value="">Select a saved revision</option>{workspace.history.map(r=><option key={r.id} value={r.id}>Revision {r.version} — {r.title}</option>)}</select></label>
 {history&&<><Preview kind={kind} title="Historical preview" revision={history}/><button type="button" className={button} disabled={busy||!synchronized} onClick={()=>void perform({action:"restore",id:selected.id,version:selected.version,revisionId:history.id})}>Restore as new draft</button></>}
 <p className="text-xs text-slate-500">Restoring never publishes automatically or alters revision history.</p>
 </>:<p role="status" className="text-sm text-slate-500">Loading saved revisions…</p>}</section>}
 </div></div></div>;
}
