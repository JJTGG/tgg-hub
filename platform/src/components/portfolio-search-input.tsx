"use client";
import {useEffect,useId,useState} from "react";
import {isSlug,isRecord} from "../server/modules/portfolio/domain/portfolio-snapshot";
type Suggestion={slug:string;name:string;type:string};
export function PortfolioSearchInput({initialQuery,inputClass}:{initialQuery:string;inputClass:string}){
 const [value,setValue]=useState(initialQuery),[edited,setEdited]=useState(false),[suggestions,setSuggestions]=useState<Suggestion[]>([]),[active,setActive]=useState(false);
 const listId=useId();
 useEffect(()=>{
  const q=value.trim();
  setSuggestions([]);
  if(!edited||!active||q.length<2)return;
  const controller=new AbortController();
  const timeout=setTimeout(async()=>{
   try{
    const params=new URLSearchParams({q,limit:"8"});
    const response=await fetch("/api/v1/portfolio?"+params,{signal:controller.signal,cache:"no-store",credentials:"omit"});
    if(!response.ok)return;
    const result:unknown=await response.json();
    const data=isRecord(result)?result.data:null;
    if(!Array.isArray(data))return;
    const items=data.filter((v):v is Suggestion=>isRecord(v)&&isSlug(v.slug)&&typeof v.name==="string"&&(v.type==="product"||v.type==="project")).slice(0,8);
    if(!controller.signal.aborted)setSuggestions(items);
   }catch{/* Conventional form submission remains available. */}
  },300);
  return()=>{clearTimeout(timeout);controller.abort();};
 },[value,edited,active]);
 return <div className="relative min-w-0" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setActive(false);}} onFocus={()=>setActive(true)} onKeyDown={event=>{if(event.key==="Escape"){setActive(false);setSuggestions([]);}}}>
  <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold">Search<input name="q" type="search" maxLength={120} value={value} onChange={event=>{setValue(event.target.value);setEdited(true);setActive(true);}} placeholder="Search products and projects" className={inputClass} autoComplete="off" aria-controls={active&&suggestions.length?listId:undefined}/></label>
  {active&&suggestions.length>0&&<ul id={listId} aria-label="Portfolio suggestions" className="absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-auto rounded-lg border border-slate-300 bg-white shadow-lg">
   {suggestions.map(s=><li key={s.slug}><a className="block break-words border-b border-slate-100 px-3 py-2 text-sm hover:bg-blue-50 focus-visible:bg-blue-50" href={"/portfolio/"+s.slug}><strong>{s.name}</strong><span className="ml-2 text-xs text-slate-600">{s.type}</span></a></li>)}
  </ul>}
 </div>;
}
