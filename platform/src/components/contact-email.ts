export const publicContactEmail = "tgghub.official@gmail.com";

export const contactTopics = [
  { value:"General enquiry", label:"General enquiry" },
  { value:"Commercial enquiry", label:"Commercial / project enquiry" },
  { value:"Partnership enquiry", label:"Partnership" },
  { value:"Technical enquiry", label:"Technical enquiry" },
  { value:"Privacy enquiry", label:"Privacy & data" },
] as const;

export function contactEmailDraft(input: {name:string;email:string;topic:string;message:string}):string|null {
  const name=input.name.trim(), email=input.email.trim(), message=input.message.trim();
  if(!name || !email || !message || name.length>100 || email.length>254 || message.length>1500 ||
      /[\r\n]/.test(name+email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !contactTopics.some(t=>t.value===input.topic)) return null;
  const subject="TGG HUB — "+input.topic;
  const body="Name: "+name+"\nReply email: "+email+"\n\n"+message;
  return "mailto:"+publicContactEmail+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
}
