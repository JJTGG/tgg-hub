"use client";
import {useEffect,useState} from "react";
import {parseRelation,type Endpoint,type RelationKind} from "../server/modules/public-api/domain/contract";
type Entry={id:string;sourceId:string;targetId:string;relationshipType:RelationKind;status:string;version:number};
type Workspace={endpoints:Endpoint[];relationships:Entry[]};
const control="w-full rounded-lg border border-slate-300 p-2.5 text-sm";
const labels:Record<RelationKind,string>={produced:"Produced",builds_on:"Builds upon",integrates_with:"Integrates with",relates_to:"Relates to"};
export function RelationshipEditor(){
 const [data,setData]=useState<Workspace|null>(null),[source,setSource]=useState(""),[target,setTarget]=useState(""),[kind,setKind]=useState<RelationKind>("relates_to"),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
 const load=async()=>{const response=await fetch("/api/admin/relationships",{cache:"no-store",credentials:"same-origin"});if(!response.ok)throw Error("Registry unavailable. Migration and Owner access are required.");setData(await response.json() as Workspace);};
 useEffect(()=>{void load().catch(e=>setError(String(e.message)));},[]);
 const from=data?.endpoints.find(x=>x.id===source),to=data?.endpoints.find(x=>x.id===target);
 const input=parseRelation({sourceId:source,targetId:target,sourceType:from?.type,targetType:to?.type,relationshipType:kind});
 async function mutate(body:unknown){setBusy(true);setError("");setNotice("");try{const r=await fetch("/api/admin/relationships",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});if(!r.ok)throw Error(r.status===409?"Relationship already exists or changed. Refresh and review.":"Unable to save relationship.");await load();setNotice("Relationship saved.");setSource("");setTarget("");}catch(e){setError(e instanceof Error?e.message:"Request failed.");}finally{setBusy(false);}}
 const title=(id:string)=>data?.endpoints.find(x=>x.id===id)?.title??"Withdrawn content";
 return <section className="space-y-6"><header><h1 className="text-2xl font-semibold">Content relationships</h1><p className="mt-2 text-sm text-slate-600">Publish verified relationships between ecosystem records. A relationship is visible only while both endpoints remain published.</p></header>
 {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}{notice&&<p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{notice}</p>}
 {!data&&!error&&<p role="status">Loading registry…</p>}
 {data&&<><form className="rounded-xl border bg-white p-5 space-y-4" onSubmit={e=>{e.preventDefault();if(input&&!busy)void mutate({action:"create",...input});}}><h2 className="font-semibold">Publish a relationship</h2>
 <label className="block text-sm">Source<select className={control} value={source} onChange={e=>setSource(e.target.value)}><option value="">Choose portfolio record</option>{data.endpoints.filter(x=>x.type==="product"||x.type==="project").map(x=><option key={x.id} value={x.id}>{x.title} ({x.type})</option>)}</select></label>
 <label className="block text-sm">Relationship<select className={control} value={kind} onChange={e=>setKind(e.target.value as RelationKind)}>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
 <label className="block text-sm">Target<select className={control} value={target} onChange={e=>setTarget(e.target.value)}><option value="">Choose published record</option>{data.endpoints.filter(x=>x.id!==source).map(x=><option key={x.id} value={x.id}>{x.title} ({x.type})</option>)}</select></label>
 {source&&target&&!input&&<p className="text-sm text-red-700">The selected relationship is not valid for these record types.</p>}
 <p className="text-sm text-slate-600">Only publish relationships you can substantiate. An opportunity is not a verified partnership.</p><button disabled={!input||busy} type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-white disabled:opacity-50">Publish relationship</button></form>
 <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Relationship records ({data.relationships.length})</h2>{!data.relationships.length&&<p className="mt-3 text-sm text-slate-600">No relationships have been recorded.</p>}
 <ul className="divide-y">{data.relationships.map(x=><li className="py-4 flex flex-wrap gap-3 items-center justify-between" key={x.id}><div><p className="font-medium">{title(x.sourceId)} — {labels[x.relationshipType]} — {title(x.targetId)}</p><p className="text-sm text-slate-600">{x.status}{!data.endpoints.some(e=>e.id===x.sourceId)||!data.endpoints.some(e=>e.id===x.targetId)?" · hidden endpoint":""}</p></div>{x.status==="published"&&<button disabled={busy} className="rounded-lg border px-3 py-2 text-sm" onClick={()=>void mutate({action:"archive",id:x.id,version:x.version})}>Archive relationship</button>}</li>)}</ul></section></>}
 </section>;
}
