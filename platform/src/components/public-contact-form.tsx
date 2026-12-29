"use client";

import { useState, type FormEvent } from "react";
import { contactEmailDraft,contactTopics,publicContactEmail } from "./contact-email";

export function PublicContactForm(){
  const [error,setError]=useState("");
  function compose(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const draft=contactEmailDraft({
      name:String(data.get("name")??""),email:String(data.get("email")??""),
      topic:String(data.get("topic")??""),message:String(data.get("message")??""),
    });
    if(!draft){setError("Check your name, email, topic and message, then try again.");return;}
    setError("");
    window.location.href=draft;
  }
  return <form className="public-contact-form" method="post" action={"mailto:"+publicContactEmail} encType="text/plain" onSubmit={compose} aria-labelledby="contact-form-heading">
    <h2 id="contact-form-heading">Start a conversation</h2>
    <p className="public-muted">Prepare an email to TGG HUB. Your message is not submitted here; review and send it from your email app.</p>
    <div className="public-contact-fields">
      <label>Your name<input name="name" autoComplete="name" maxLength={100} required placeholder="Name"/></label>
      <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required placeholder="you@example.com"/></label>
      <label>What is it about?<select name="topic">{contactTopics.map(topic=><option key={topic.value} value={topic.value}>{topic.label}</option>)}</select></label>
      <label>Message<textarea name="message" maxLength={1500} required rows={5} placeholder="Tell us about your enquiry."/></label>
    </div>
    {error&&<p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    <button type="submit" className="public-action public-action-primary">Open email draft <span aria-hidden="true">↗</span></button>
    <p className="public-muted mt-3 text-sm">No email app? Write directly to <a className="font-semibold text-blue-700 break-all" href={"mailto:"+publicContactEmail}>{publicContactEmail}</a>.</p>
  </form>;
}
