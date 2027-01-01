"use client";
import {useState,useRef,type FormEvent,useEffect} from "react";
import {isRecord} from "../server/modules/portfolio/domain/portfolio-snapshot";
const resources=["organisation","portfolio","services","partnerships","resources","classifications","relationships","openapi.json"] as const;
type Resource=typeof resources[number];
const singular=(r:Resource)=>r==="organisation"||r==="openapi.json";
export function PublicApiExplorer(){
 const [resource,setResource]=useState<Resource>("portfolio"),[query,setQuery]=useState(""),[limit,setLimit]=useState("5"),[cursor,setCursor]=useState(""),[busy,setBusy]=useState(false),[result,setResult]=useState<{path:string;status:number;body:string;cursor:string|null}|null>(null),[error,setError]=useState("");
 const active=useRef<AbortController|null>(null);
 useEffect(()=>()=>active.current?.abort(),[]);
 async function run(event:FormEvent){
  event.preventDefault();if(active.current)return;
  const params=new URLSearchParams();
  if(!singular(resource)){params.set("limit",limit);if(query.trim())params.set("q",query.trim());if(cursor.trim())params.set("cursor",cursor.trim());}
  const path="/api/v1/"+resource+(params.size?"?"+params:"");
  const controller=new AbortController();active.current=controller;setBusy(true);setError("");setResult(null);
  try{
   const response=await fetch(path,{signal:controller.signal,credentials:"omit",headers:{Accept:"application/json"},cache:"no-store"});
   const value:unknown=await response.json();
   const next=isRecord(value)&&isRecord(value.pagination)?value.pagination.nextCursor:null;
   if(!controller.signal.aborted)setResult({path,status:response.status,body:JSON.stringify(value,null,2)??"",cursor:typeof next==="string"?next:null});
  }catch{if(!controller.signal.aborted)setError("The request could not be completed.");}
  finally{if(active.current===controller){active.current=null;if(!controller.signal.aborted)setBusy(false);}}
 }
 const field="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
 return <section aria-labelledby="api-explorer-title" className="public-section space-y-4"><div><h2 id="api-explorer-title" className="text-2xl">Try the API</h2><p className="public-muted mt-2">Send a read-only request to the live public API. No credentials are sent.</p></div>
 <form onSubmit={run} className="space-y-3"><fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
  <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">Resource<select value={resource} onChange={e=>{setResource(e.target.value as Resource);setCursor("");setResult(null);}} className={field}>{resources.map(r=><option key={r}>{r}</option>)}</select></label>
  {!singular(resource)&&<><label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">Limit<input required type="number" min={1} max={50} value={limit} onChange={e=>{setLimit(e.target.value);setCursor("");setResult(null);}} className={field}/></label><label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">Search<input maxLength={120} value={query} onChange={e=>{setQuery(e.target.value);setCursor("");setResult(null);}} className={field}/></label><label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">Cursor (optional)<input maxLength={6000} value={cursor} onChange={e=>setCursor(e.target.value)} className={field}/></label></>}
 </fieldset><button type="submit" disabled={busy} className="public-action public-action-primary">{busy?"Requesting…":"Send GET request"}</button></form>
 {error&&<p role="alert">{error}</p>}
 {result&&<div className="min-w-0 space-y-2"><p role="status" className="break-all text-sm font-semibold">HTTP {result.status} · GET {result.path}</p><pre tabIndex={0} aria-label="API response" className="max-h-96 overflow-auto rounded-lg border border-slate-300 bg-slate-950 p-4 text-xs text-white">{result.body}</pre>{result.cursor&&<button type="button" className="public-action public-action-outline" onClick={()=>setCursor(result.cursor??"")}>Use returned cursor</button>}</div>}
 </section>;
}
