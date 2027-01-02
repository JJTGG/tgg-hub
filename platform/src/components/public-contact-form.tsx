"use client";
import {useRef,useState,type FormEvent} from "react";
import {labels,topics,types,isType,type EnquiryType} from "../server/modules/enquiries/domain/enquiry";
import {getEnquiryContext,contextualMessage} from "./enquiry-context";
import {publicContactEmail} from "./contact-email";

export function PublicContactForm({fixedType,contextLabel,initialTopic}:{fixedType?:EnquiryType;contextLabel?:string;initialTopic?:string}={}){
  const fixedTopic=fixedType&&initialTopic&&(topics[fixedType] as readonly string[]).includes(initialTopic)?initialTopic:null;
  const context=fixedTopic&&fixedType?getEnquiryContext(fixedType,fixedTopic):null;
  const contextPrefix=contextLabel?"Regarding: "+contextLabel+"\n\n":"";
  const [type,setType]=useState<EnquiryType>(fixedType??"general");
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[reference,setReference]=useState("");
  const requestKey=useRef<{id:string;payload:string}|null>(null);
  const inFlight=useRef(false);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(inFlight.current)return;
    const data=new FormData(event.currentTarget);
    if(String(data.get("message")??"").trim().length<10){setError("Please enter at least 10 characters in your message.");return;}
    const message=contextualMessage(contextPrefix,String(data.get("message")??""),context?.fields??[],context?.fields.map((_,i)=>String(data.get("context-"+i)??""))??[]);
    if(message.length>3000){setError("Please shorten your enquiry to 3000 characters in total.");return;}
    const payload={type,name:String(data.get("name")??""),email:String(data.get("email")??""),topic:fixedTopic??String(data.get("topic")??""),message,organisation:String(data.get("organisation")??""),privacy:data.get("privacy")==="on",website:String(data.get("website")??"")};
    const encoded=JSON.stringify(payload);
    if(!requestKey.current||requestKey.current.payload!==encoded)requestKey.current={id:crypto.randomUUID(),payload:encoded};
    setError("");setBusy(true);inFlight.current=true;
    try{
      const response=await fetch("/api/enquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,submissionId:requestKey.current.id})});
      const result=await response.json() as {reference?:string};
      if(response.ok&&typeof result.reference==="string"){setReference(result.reference);requestKey.current=null;return;}
      setError(response.status===429?"Too many recent enquiries. Please try again later or use the official email.":response.status===400?"Check your details and try again.":response.status===409?"This submission conflicts with an earlier request. Review the details and try again.":"We could not confirm receipt. Retry without changing the form, or use the official email.");
    }catch{setError("We could not confirm receipt. Retry without changing the form, or use the official email.");}
    finally{inFlight.current=false;setBusy(false);}
  }
  return <form className={"public-contact-form"+(fixedType?" max-w-3xl":"")} method="post" action="/api/enquiries" onSubmit={submit} aria-labelledby="contact-form-heading">
    <h2 id="contact-form-heading">{context?.heading??(fixedType==="service"?"Discuss your project":fixedType==="partnership"?"Propose a partnership":"Start a conversation")}</h2>
    {reference?<div role="status" className="mt-5 space-y-3"><p className="font-semibold">Your enquiry has been received.</p><p>Reference: <strong className="break-all">{reference}</strong></p><p className="public-muted">Keep this reference if you need to follow up. This confirms receipt, not an email delivery or commitment to a project.</p><button type="button" className="public-action public-action-primary" onClick={()=>{setReference("");setType(fixedType??"general");}}>Send another enquiry</button></div>:<>
      <p className="public-muted">Tell us what you need. Your details are stored privately so TGG HUB can review and respond to your enquiry.</p>
      {contextLabel&&<p className="mt-3 text-sm font-semibold">Regarding: {contextLabel}</p>}
      <fieldset disabled={busy} className="public-contact-fields min-w-0">
        {!fixedType&&<label>What is it about?<select name="type" value={type} onChange={e=>{if(isType(e.target.value))setType(e.target.value);}}>{types.map(t=><option key={t} value={t}>{labels[t]}</option>)}</select></label>}
        <label>Your name<input name="name" autoComplete="name" maxLength={100} required placeholder="Name"/></label>
        <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required placeholder="you@example.com"/></label>
        {!fixedTopic&&<label>{type==="service"?"Service interest":type==="partnership"?"Collaboration focus":"Topic"}<select name="topic" key={type} defaultValue={initialTopic&&fixedType===type&&(topics[type] as readonly string[]).includes(initialTopic)?initialTopic:undefined}>{topics[type].map(t=><option key={t} value={t}>{labels[t]}</option>)}</select></label>}
        {type==="partnership"&&<label>Organisation (optional)<input name="organisation" autoComplete="organization" maxLength={150}/></label>}
        {context?.fields.map((field,i)=><label key={field.label}>{field.label}<input name={"context-"+i} maxLength={240} placeholder={field.placeholder}/></label>)}
        <label>{context?.messageLabel??(type==="service"?"Project goals and requirements":type==="partnership"?"Proposal":"Message")}<textarea name="message" minLength={10} maxLength={3000-contextPrefix.length} required rows={5} placeholder={context?.placeholder??"Tell us about your enquiry."}/></label>
        <div className="hidden" aria-hidden="true"><label>Leave blank<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
        <label style={{display:"flex",alignItems:"flex-start"}}><input name="privacy" type="checkbox" required style={{width:"auto",marginTop:4,flexShrink:0}}/><span>I understand TGG HUB will use the details I provide to review and respond. Do not include passwords, payment details or sensitive information.</span></label>
      </fieldset>
      {error&&<p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="public-action public-action-primary">{busy?"Submitting…":context?(fixedType==="service"?"Submit service enquiry":"Submit collaboration proposal"):"Submit enquiry"} <span aria-hidden="true">→</span></button>
    </>}
    <p className="public-muted mt-3 text-sm">Alternatively, write to <a className="font-semibold text-blue-700 break-all" href={"mailto:"+publicContactEmail}>{publicContactEmail}</a>.</p>
  </form>;
}
