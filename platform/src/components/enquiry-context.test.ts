import {describe,it,expect} from "vitest";
import {getEnquiryContext,contextualMessage} from "./enquiry-context";
describe("contextual enquiries",()=>{
 it("gives each supported topic a distinct form and rejects cross-category contexts",()=>{
  const service=["website","web_application","systems_integration","consultation"].map(t=>getEnquiryContext("service",t));
  const partnership=["product_technology","research","commercial","community"].map(t=>getEnquiryContext("partnership",t));
  expect(new Set([...service,...partnership].map(x=>x?.messageLabel)).size).toBe(8);
  expect(getEnquiryContext("service","research")).toBeNull();
  expect(getEnquiryContext("general","website")).toBeNull();
 });
 it("serializes relevant details without changing the central enquiry contract",()=>{
  expect(contextualMessage("Regarding: Website\n\n","My website needs a redesign.",[{label:"Website type",placeholder:""},{label:"Budget",placeholder:""}],["Business",""])).toBe("Regarding: Website\n\nMy website needs a redesign.\n\nWebsite type: Business");
 });
});
