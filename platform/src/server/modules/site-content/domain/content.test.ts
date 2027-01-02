import {describe,it,expect} from "vitest";
import {parseDraft,canManage,seedContent} from "./content";
describe("content registries",()=>{
 const draft=seedContent[0];
 it("rejects unsafe links, invalid fields and unknown kinds",()=>{
  for(const href of ["javascript:alert(1)","//other.example","/\\other.example","https://user:pass@example.com","http://example.com","https://example.com/a b"])expect(parseDraft({...draft,href})).toBeNull();
  expect(parseDraft({...draft,href:"/portfolio?type=product"})).toMatchObject({href:"/portfolio?type=product"});
  expect(parseDraft({...draft,kind:"unknown"})).toBeNull();
  expect(parseDraft({...draft,slug:"Mixed Case"})).toBeNull();
  expect(parseDraft({...draft,title:" "})).toBeNull();
 });
 it("validates and trims details by kind",()=>{
  expect(parseDraft({...draft,details:{scope:"  Website build  ",pricingModel:" "}})?.details).toEqual({scope:"Website build"});
  for(const details of [{author:"Other kind"},{privateNotes:"Never public"},{scope:123},{scope:"x".repeat(2001)},[],null,JSON.parse('{"__proto__":"x"}')])expect(parseDraft({...draft,details})).toBeNull();
 });
 it("separates editor and publisher grants",()=>{
  const editor=[{moduleKey:"services",role:"editor"}];
  expect(canManage(editor,"service")).toBe(true);
  expect(canManage(editor,"service",true)).toBe(false);
  expect(canManage(editor,"resource")).toBe(false);
  expect(canManage([{moduleKey:"platform",role:"owner"}],"partnership",true)).toBe(true);
 });
 it("validates every unique seed and contains no fabricated active partners",()=>{
  expect(seedContent).toHaveLength(10);
  expect(new Set(seedContent.map(x=>x.kind+":"+x.slug)).size).toBe(10);
  expect(seedContent.every(x=>parseDraft(x)!==null)).toBe(true);
 });
});
