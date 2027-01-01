"use client";
import {useEffect,useState} from "react";
import type {AuditEntry} from "../server/modules/audit/infrastructure/audit-persistence";
export function AuditViewer(){
 const [page,setPage]=useState(1),[data,setData]=useState<{items:AuditEntry[];hasNext:boolean}|null>(null),[error,setError]=useState(""),[reload,setReload]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();setData(null);setError("");
  fetch("/api/admin/audit?page="+page,{signal:controller.signal,cache:"no-store"}).then(async response=>{
   if(!response.ok)throw Error(response.status===403||response.status===401?"Owner access is required.":"Could not load audit records.");
   const result=await response.json() as {items:AuditEntry[];hasNext:boolean};
   if(!controller.signal.aborted)setData(result);
  }).catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Could not load audit records.");});
  return()=>controller.abort();
 },[page,reload]);
 const button="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium disabled:opacity-50";
 return <section className="space-y-5"><div><h1 className="text-3xl font-semibold tracking-tight">Audit history</h1><p className="mt-2 text-sm text-slate-600">Recorded administrative actions, newest first. All timestamps are UTC.</p></div>
 <button className={button} onClick={()=>setReload(x=>x+1)}>Refresh</button>
 {error?<p role="alert" className="text-sm text-red-700">{error}</p>:!data?<p role="status">Loading audit history…</p>:<>
  {data.items.length===0?<p>No events on this page.</p>:<ul className="divide-y overflow-hidden rounded-xl border bg-white">{data.items.map(item=><li className="grid gap-2 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" key={item.id}><div><p className="break-words font-semibold">{item.action}</p><p className="break-words text-sm text-slate-600">{item.actor}</p><time className="text-xs text-slate-500" dateTime={item.occurredAt}>{new Date(item.occurredAt).toISOString()}</time></div><div className="min-w-0"><p className="text-sm">{item.targetType}{item.version!==null?" · version "+item.version:""}</p><p className="break-all text-xs text-slate-600">{item.targetId}</p></div></li>)}</ul>}
  <nav aria-label="Audit pages" className="flex flex-wrap items-center gap-3"><button disabled={page===1} className={button} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page}</span><button disabled={!data.hasNext||page===1000} className={button} onClick={()=>setPage(p=>p+1)}>Next</button></nav>
 </>}
 </section>;
}
