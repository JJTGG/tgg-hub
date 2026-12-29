import {describe,expect,it} from "vitest";
import {contactEmailDraft,publicContactEmail} from "./contact-email";

const base={name:"Example Person",email:"person@example.com",topic:"Partnership enquiry",message:"Hello & welcome!"};
describe("contact email draft",()=>{
  it("encodes content and always uses the official mailbox",()=>{
    const draft=contactEmailDraft(base)!;
    expect(draft.startsWith("mailto:"+publicContactEmail+"?")).toBe(true);
    const params=new URLSearchParams(draft.split("?")[1]);
    expect(params.get("subject")).toBe("TGG HUB — Partnership enquiry");
    expect(params.get("body")).toContain(base.message);
  });
  it("rejects empty or arbitrary enquiry topics, header breaks, and invalid email",()=>{
    for(const change of [{message:" "},{topic:"Bad\r\nBcc:evil@example.com"},{email:"broken"},{name:"A\nB"}]){
      expect(contactEmailDraft({...base,...change})).toBeNull();
    }
  });
});
