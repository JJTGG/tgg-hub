import {describe,expect,it} from "vitest";
import {parsePortfolioSnapshot} from "./portfolio-snapshot";
import {getPortfolioSeed} from "../application/portfolio-seed";
import {parsePortfolioQuery,portfolioSearchHref} from "../application/portfolio-discovery";
import {hasPortfolioPermission} from "../../../auth/portfolio-authorization";

describe("Portfolio draft validation",()=>{
  const seed=getPortfolioSeed();
  it("validates the complete reviewed catalogue without duplicating slugs or seed keys",()=>{
    expect(seed).toHaveLength(18);
    expect(new Set(seed.map(s=>s.seedKey)).size).toBe(seed.length);
    expect(new Set(seed.map(s=>s.snapshot.slug)).size).toBe(seed.length);
    expect(seed.some(s=>s.snapshot.type==="product")).toBe(true);
    expect(seed.some(s=>s.snapshot.type==="project")).toBe(true);
    expect(seed.find(s=>s.snapshot.slug==="beyond-the-page")?.snapshot.attribution).toBe("developed_by_tgg_hub");
  });
  it("rejects unsafe URLs, invalid lifecycle and malformed typed details",()=>{
    const s=seed[0].snapshot;
    for(const href of ["javascript:alert(1)","//external.test","https://user:pass@example.test","https://example.test\\evil","http://example.test"])
      expect(parsePortfolioSnapshot({...s,destinations:[{label:"Link",href}]})).toBeNull();
    expect(parsePortfolioSnapshot({...s,lifecycle:"completed"})).toBeNull();
    expect(parsePortfolioSnapshot({...s,details:{}})).toBeNull();
    expect(parsePortfolioSnapshot({...s,attribution:"invalid"})).toBeNull();
  });
  it("projects an explicit allowlist and normalises classifications",()=>{
    const s=seed[0].snapshot;
    const result=parsePortfolioSnapshot({...s,secret:"private",categories:["AI"," ai ","Web"],details:{...s.details,privateNotes:"private"}});
    expect(result?.categories).toEqual(["AI","Web"]);
    expect(result).not.toHaveProperty("secret");
    expect(result?.details).not.toHaveProperty("privateNotes");
  });
});
describe("Portfolio discovery query",()=>{
  it("preserves multi-selection and URL state, caps malformed values",()=>{
    const q=parsePortfolioQuery({q:"AI",type:["product","project","bad"],categories:["AI","AI","Web"],sort:"alphabetical",page:"2"});
    expect(q).toMatchObject({q:"AI",type:["product","project"],categories:["AI","Web"],sort:"alphabetical",page:2});
    expect(portfolioSearchHref(q,3)).toBe("/portfolio?q=AI&sort=alphabetical&type=product&type=project&categories=AI&categories=Web&page=3");
    expect(parsePortfolioQuery({page:"-4",sort:"bad",q:"x".repeat(130)})).toMatchObject({page:1,sort:"relevance",q:"x".repeat(120)});
  });
});
describe("Portfolio role boundaries",()=>{
  it("allows editors to manage but not publish, and rejects unrelated roles",()=>{
    expect(hasPortfolioPermission([{moduleKey:"portfolio",role:"editor"}],"manage")).toBe(true);
    expect(hasPortfolioPermission([{moduleKey:"portfolio",role:"editor"}],"publish")).toBe(false);
    expect(hasPortfolioPermission([{moduleKey:"organisation",role:"owner"}],"manage")).toBe(false);
    expect(hasPortfolioPermission([{moduleKey:"platform",role:"owner"}],"publish")).toBe(true);
  });
});
