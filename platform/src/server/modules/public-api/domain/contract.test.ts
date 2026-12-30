import {describe,it,expect} from "vitest";
import {parseQuery,page,parseRelation} from "./contract";
describe("API contract",()=>{
 it("rejects unknown, repeated single-value, out-of-range and malformed filters",()=>{
  for(const q of ["limit=0","limit=51","limit=1&limit=2","type=unknown","q=a&q=b","revisionId=secret","categories=","cursor=garbage"])expect(parseQuery("portfolio",new URLSearchParams(q))).toEqual({ok:false});
  expect(parseQuery("resources",new URLSearchParams("type=product"))).toEqual({ok:false});
 });
 it("uses deterministic filter-bound cursors, including unicode taxonomy",()=>{
  const parsed=parseQuery("classifications",new URLSearchParams("limit=1&group=technologies"));
  if(!parsed.ok)throw Error("invalid test query");
  const result=page("classifications",parsed.query,[{key:"technologies:café"},{key:"technologies:next"}],x=>x.key);
  expect(result.data).toHaveLength(1);
  const p=new URLSearchParams({limit:"2",group:"technologies",cursor:result.pagination.nextCursor!});
  expect(parseQuery("classifications",p)).toMatchObject({ok:true,query:{after:"technologies:café",limit:2}});
  p.set("group","categories");expect(parseQuery("classifications",p)).toEqual({ok:false});
  expect(parseQuery("portfolio",p)).toEqual({ok:false});
 });
 it("requires explicit compatible typed, non-self relationships",()=>{
  const valid={sourceId:"00000000-0000-0000-0000-000000000001",targetId:"00000000-0000-0000-0000-000000000002",sourceType:"project",targetType:"product",relationshipType:"produced"};
  expect(parseRelation(valid)).toEqual(valid);
  expect(parseRelation({...valid,sourceType:"product"})).toBeNull();
  expect(parseRelation({...valid,targetId:valid.sourceId})).toBeNull();
  expect(parseRelation({...valid,targetType:"service",relationshipType:"relates_to"})).not.toBeNull();
  expect(parseRelation({...valid,relationshipType:"invented"})).toBeNull();
 });
});
