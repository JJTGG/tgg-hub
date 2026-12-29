"use client";
import {useEffect,useState,type FormEvent} from "react";
import {labels,types,statuses,nextStatuses,type EnquiryType,type EnquiryStatus} from "../server/modules/enquiries/domain/enquiry";
import type {EnquiryDetail,listEnquiries} from "../server/modules/enquiries/infrastructure/enquiry-persistence";
type Listing=Awaited<ReturnType<typeof listEnquiries>>;
type Action={action:"status";status:EnquiryStatus}|{action:"assign";adminId:string|null}|{action:"note";body:string}|{action:"communication";body:string;direction:"inbound"|"outbound";channel:"email"|"other"};
const field="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm";
const primary="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50";
const secondary="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium disabled:opacity-50";
const date=(v:string)=>new Date(v).toLocaleString();
const allStatuses=[...new Set(Object.values(statuses).flat())];
function describeActivity(a:EnquiryDetail["activity"][number]){
  if(a.kind==="submitted")return "Public enquiry submitted";
  if(a.kind==="status")return "Status: "+(labels[a.old_status??""]??"—")+" → "+(labels[a.new_status??""]??"—");
  if(a.kind==="assign")return "Assignment: "+(a.old_assignee??"Unassigned")+" → "+(a.new_assignee??"Unassigned");
  if(a.kind==="note")return "Internal note";
  return "Communication recorded · "+a.direction+" · "+a.channel;
}
export function EnquiryInbox(){
  const [type,setType]=useState<""|EnquiryType>(""),[status,setStatus]=useState(""),[page,setPage]=useState(1);
  const [list,setList]=useState<Listing|null>(null),[selected,setSelected]=useState<string|null>(null),[detail,setDetail]=useState<EnquiryDetail|null>(null);
  const [listError,setListError]=useState(""),[detailError,setDetailError]=useState(""),[notice,setNotice]=useState("");
  const [refresh,setRefresh]=useState(0),[busy,setBusy]=useState(false),[note,setNote]=useState(""),[communication,setCommunication]=useState("");
  const [direction,setDirection]=useState<"inbound"|"outbound">("outbound"),[channel,setChannel]=useState<"email"|"other">("email");
  useEffect(()=>{
    const controller=new AbortController();setListError("");setList(null);
    const query=new URLSearchParams({type,status,page:String(page)});
    fetch("/api/admin/enquiries?"+query,{cache:"no-store",signal:controller.signal}).then(async response=>{
      if(!response.ok)throw new Error(response.status===403?"You do not have permission to view enquiries.":response.status===401?"Sign in again to view enquiries.":"The enquiry registry could not be loaded.");
      const value=await response.json() as Listing;if(!controller.signal.aborted)setList(value);
    }).catch(e=>{if(!controller.signal.aborted)setListError(e instanceof Error?e.message:"Unable to load enquiries.");});
    return ()=>controller.abort();
  },[type,status,page,refresh]);
  useEffect(()=>{
    const controller=new AbortController();setDetail(null);setDetailError("");
    if(selected)fetch("/api/admin/enquiries?id="+encodeURIComponent(selected),{cache:"no-store",signal:controller.signal}).then(async response=>{
      if(!response.ok)throw new Error("This enquiry could not be opened.");
      const value=await response.json() as EnquiryDetail;if(!controller.signal.aborted)setDetail(value);
    }).catch(e=>{if(!controller.signal.aborted)setDetailError(e instanceof Error?e.message:"Unable to load this enquiry.");});
    return ()=>controller.abort();
  },[selected,refresh]);
  function open(id:string){setSelected(id);setNote("");setCommunication("");setNotice("");}
  async function act(action:Action){
    if(!detail||busy)return;
    setBusy(true);setNotice("");setDetailError("");
    try{
      const response=await fetch("/api/admin/enquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:detail.enquiry.id,version:detail.enquiry.version,...action})});
      if(!response.ok){setDetailError(response.status===409?"The record changed. It has been refreshed; review it before trying again.":response.status===403?"You are not authorised for this operation.":"The change could not be saved.");if(response.status===409)setRefresh(r=>r+1);return;}
      if(action.action==="note")setNote("");
      if(action.action==="communication")setCommunication("");
      setNotice("Change recorded.");setRefresh(r=>r+1);
    }catch{setDetailError("Receipt is uncertain. Refresh the record before trying again.");}
    finally{setBusy(false);}
  }
  const e=detail?.enquiry;
  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold text-slate-950">Enquiries</h1><p className="mt-1 text-sm text-slate-600">Private registry for general, commercial and partnership enquiries.</p></div><button className={secondary} disabled={busy} onClick={()=>setRefresh(r=>r+1)}>Refresh</button></header>
    <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
      <label className="text-sm font-medium">Type<select disabled={busy} className={field} value={type} onChange={ev=>{setType(ev.target.value as ""|EnquiryType);setStatus("");setPage(1);}}><option value="">All types</option>{types.map(t=><option key={t} value={t}>{labels[t]}</option>)}</select></label>
      <label className="text-sm font-medium">Status<select disabled={busy} className={field} value={status} onChange={ev=>{setStatus(ev.target.value);setPage(1);}}><option value="">All statuses</option>{(type?statuses[type]:allStatuses).map(s=><option key={s} value={s}>{labels[s]}</option>)}</select></label>
    </div>
    {listError&&<p className="text-sm text-red-700" role="alert">{listError}</p>}
    <div className="grid gap-5 xl:grid-cols-[minmax(220px,0.8fr)_minmax(0,1.5fr)]">
      <aside className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="font-semibold">Inbox {list?"("+list.total+")":""}</h2>
        {!list&&!listError&&<p role="status" className="mt-4 text-sm text-slate-600">Loading…</p>}
        {list&&list.items.length===0&&<p className="mt-4 text-sm text-slate-600">No matching enquiries.</p>}
        <div className="mt-3 divide-y divide-slate-200">{list?.items.map(item=><button disabled={busy} key={item.id} aria-pressed={selected===item.id} onClick={()=>open(item.id)} className={"block w-full break-words p-3 text-left text-sm "+(selected===item.id?"bg-blue-50":"hover:bg-slate-50")}><strong className="block">{item.name}</strong><span className="block text-slate-600">{labels[item.type]} · {labels[item.status]}</span><span className="block text-xs text-slate-500">{item.assignee??"Unassigned"} · {date(item.created_at)}</span><span className="block break-all text-xs text-slate-500">{item.reference}</span></button>)}</div>
        <div className="mt-4 flex items-center justify-between gap-2"><button className={secondary} disabled={busy||page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><span className="text-xs">Page {page}</span><button className={secondary} disabled={busy||!list||page*25>=list.total} onClick={()=>setPage(p=>p+1)}>Next</button></div>
      </aside>
      <section className="min-w-0 space-y-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-5" aria-label="Enquiry details">
        {notice&&<p role="status" className="text-sm text-green-800">{notice}</p>}
        {detailError&&<p role="alert" className="text-sm text-red-700">{detailError}</p>}
        {!selected&&<p className="text-sm text-slate-600">Select an enquiry to view its details and activity.</p>}
        {selected&&!e&&!detailError&&<p role="status" className="text-sm">Loading enquiry…</p>}
        {e&&detail&&<>
          <header className="space-y-1"><p className="text-xs text-slate-500 break-all">{e.reference}</p><h2 className="break-words text-xl font-semibold">{e.name}</h2><p className="break-all text-sm">{e.email}</p><p className="text-sm text-slate-600">{labels[e.type]}{e.topic!==e.type?" · "+labels[e.topic]:""} · {date(e.created_at)}</p>{e.organisation&&<p className="break-words text-sm">Organisation: {e.organisation}</p>}</header>
          <section className="rounded-lg bg-slate-50 p-4"><h3 className="text-sm font-semibold">Original message</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm">{e.message}</p></section>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">Status<select disabled={busy} value={e.status} className={field} onChange={ev=>void act({action:"status",status:ev.target.value as EnquiryStatus})}><option value={e.status}>{labels[e.status]}</option>{nextStatuses(e.type,e.status).map(s=><option key={s} value={s}>{labels[s]}</option>)}</select></label>
            <label className="text-sm font-medium">Assigned to<select disabled={busy} value={e.assigned_admin_id??""} className={field} onChange={ev=>void act({action:"assign",adminId:ev.target.value||null})}><option value="">Unassigned</option>{e.assigned_admin_id&&!detail.assignees.some(a=>a.id===e.assigned_admin_id)&&<option value={e.assigned_admin_id}>{e.assignee??"Inactive administrator"}</option>}{detail.assignees.map(a=><option key={a.id} value={a.id}>{a.display_name}</option>)}</select></label>
          </div>
          <form onSubmit={(ev:FormEvent)=>{ev.preventDefault();void act({action:"note",body:note});}} className="space-y-2 border-t border-slate-200 pt-4"><label className="block text-sm font-semibold">Internal note<textarea className={field} rows={3} required maxLength={3000} value={note} onChange={ev=>setNote(ev.target.value)}/></label><button className={primary} disabled={busy||!note.trim()}>Add note</button></form>
          <form onSubmit={(ev:FormEvent)=>{ev.preventDefault();void act({action:"communication",body:communication,direction,channel});}} className="space-y-2 border-t border-slate-200 pt-4">
            <h3 className="font-semibold text-sm">Communication history</h3><p className="text-xs text-slate-600">Record a real exchange that occurred outside the platform. This does not send a message.</p>
            <div className="grid gap-2 sm:grid-cols-2"><label className="text-sm">Direction<select className={field} value={direction} onChange={ev=>setDirection(ev.target.value as typeof direction)}><option value="outbound">Outbound</option><option value="inbound">Inbound</option></select></label><label className="text-sm">Channel<select className={field} value={channel} onChange={ev=>setChannel(ev.target.value as typeof channel)}><option value="email">Email</option><option value="other">Other</option></select></label></div>
            <label className="block text-sm">Exchange summary<textarea className={field} rows={3} required maxLength={3000} value={communication} onChange={ev=>setCommunication(ev.target.value)}/></label><button className={primary} disabled={busy||!communication.trim()}>Record communication</button>
          </form>
          <section className="space-y-2 border-t border-slate-200 pt-4"><h3 className="text-sm font-semibold">Notifications</h3><button className={secondary} disabled={busy} onClick={async()=>{setBusy(true);try{const r=await fetch("/api/admin/enquiries/notifications",{method:"POST"});if(!r.ok)throw Error();const result=await r.json() as {configured:boolean;processed:number};setNotice(result.configured?result.processed+" notification job(s) processed.":"Email sender not configured. No messages sent.");setRefresh(x=>x+1);}catch{setDetailError("Unable to process notifications.");}finally{setBusy(false);}}}>Process queue</button><p className="text-xs text-slate-600">Accepted means the email provider accepted a message; it does not prove recipient delivery. A configured preview sender is required.</p>{detail.notifications.map(n=><p key={n.event_key} className="text-sm">{n.event_key.includes("acknowledgement")?"Receipt acknowledgement":"Internal notification"} · {n.state==="accepted"?"Accepted by provider":n.state==="uncertain"?"Uncertain — review":n.state} · {n.attempts} attempt(s)</p>)}</section>
          <section className="space-y-2 border-t border-slate-200 pt-4"><h3 className="font-semibold text-sm">Activity history</h3><p className="text-xs text-slate-500">Most recent 200 events</p>{detail.activity.map(a=><article className="rounded-lg border border-slate-200 p-3" key={a.version}><p className="text-sm font-medium">{describeActivity(a)}</p><p className="text-xs text-slate-500">{a.actor??"Public submission"} · {date(a.created_at)} · v{a.version}</p>{a.body&&<p className="mt-2 text-sm whitespace-pre-wrap break-words">{a.body}</p>}</article>)}</section>
        </>}
      </section>
    </div>
  </div>;
}
