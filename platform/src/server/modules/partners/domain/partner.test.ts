import {describe,it,expect} from "vitest";
import {parsePartnerAction,isOwner} from "./partner";
const id="12345678-1234-4234-8234-123456789abc";
describe("verified partner policy",()=>{
 it("requires explicit publication consent, valid UUID and version",()=>{
  expect(parsePartnerAction({action:"publish",id,version:1,consent:true})).not.toBeNull();
  for(const v of [{id,version:1},{id,version:1,consent:false},{id,version:0,consent:true},{id:"invalid",version:1,consent:true}])expect(parsePartnerAction({action:"publish",...v})).toBeNull();
 });
 it("rejects unsafe websites and missing verification",()=>{
  for(const website of ["javascript:alert(1)","http://example.com","https://user:pass@example.com"])expect(parsePartnerAction({action:"create_identity",name:"Example",identityType:"organisation",website})).toBeNull();
  expect(parsePartnerAction({action:"record_verification",partnerId:id,title:"Example",scope:"Example",verificationReference:" "})).toBeNull();
 });
 it("limits the registry to platform Owners",()=>{
  expect(isOwner([{moduleKey:"partnerships",role:"owner"}])).toBe(false);
  expect(isOwner([{moduleKey:"platform",role:"owner"}])).toBe(true);
 });
});
