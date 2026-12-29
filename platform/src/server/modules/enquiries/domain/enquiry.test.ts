import {describe,it,expect} from "vitest";
import {parseEnquiry,parseAction,hasEnquiryPermission,nextStatuses} from "./enquiry";
const valid={submissionId:"d63cc62b-ec2c-4620-a2ae-660c39433219",type:"general",topic:"general",name:" Visitor ",email:"Visitor@example.test",message:"An enquiry about the organisation.",privacy:true,website:""};
describe("Enquiry boundaries",()=>{
  it("normalises valid submissions and refuses unsupported types, topics, spam and missing privacy disclosure",()=>{
    expect(parseEnquiry(valid)).toMatchObject({type:"general",name:"Visitor",email:"visitor@example.test"});
    for(const input of [{type:"invalid"},{type:"service"},{privacy:false},{website:"bot"},{email:"bad"},{message:"short"},{message:"x".repeat(3001)},{submissionId:"wrong"},{name:"\u0000bad"}])expect(parseEnquiry({...valid,...input})).toBeNull();
    expect(parseEnquiry({...valid,type:"service",topic:"website"})).toMatchObject({type:"service",topic:"website"});
    expect(parseEnquiry({...valid,type:"partnership",topic:"research",organisation:"Example organisation"})).toMatchObject({organisation:"Example organisation"});
  });
  it("limits access to the platform Owner and explicitly entitled enquiry admins",()=>{
    expect(hasEnquiryPermission([{moduleKey:"platform",role:"owner"}])).toBe(true);
    expect(hasEnquiryPermission([{moduleKey:"enquiries",role:"administrator"}])).toBe(true);
    for(const g of [{moduleKey:"platform",role:"administrator"},{moduleKey:"portfolio",role:"owner"},{moduleKey:"enquiries",role:"editor"}])expect(hasEnquiryPermission([g])).toBe(false);
  });
  it("allows only valid transitions for each enquiry type",()=>{
    expect(nextStatuses("general","new")).toEqual(["in_review","closed","spam"]);
    expect(nextStatuses("general","in_review")).not.toContain("qualified");
    expect(nextStatuses("service","in_review")).toContain("qualified");
    expect(nextStatuses("service","qualified")).toContain("proposal_requested");
    expect(nextStatuses("partnership","in_review")).toContain("discussion");
    expect(nextStatuses("partnership","in_review")).not.toContain("proposal_requested");
  });
  it("rejects malformed or fake administrative actions",()=>{
    const base={id:valid.submissionId,version:1};
    expect(parseAction({...base,action:"assign",adminId:null})).toEqual({...base,action:"assign",adminId:null});
    expect(parseAction({...base,action:"note",body:" Private note "})).toMatchObject({body:"Private note"});
    for(const a of [{action:"send_email",body:"hello"},{action:"note",body:""},{action:"status",status:"accepted"},{action:"communication",direction:"outbound",channel:"nope",body:"test"},{action:"assign",adminId:"bad"},{action:"status",status:"closed",version:0}])expect(parseAction({...base,...a})).toBeNull();
  });
});
