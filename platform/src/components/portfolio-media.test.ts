import { describe, expect, it } from "vitest";
import { getPortfolioMedia, publicProductShowcase } from "./portfolio-media";
describe("public portfolio media",()=>{
  it("does not fabricate visuals for unknown records",()=>{
    expect(getPortfolioMedia("unpublished-example")).toBeUndefined();
    expect(getPortfolioMedia("beyond-the-page")).toBeUndefined();
    expect(getPortfolioMedia("constructor")).toBeUndefined();
    expect(getPortfolioMedia("__proto__")).toBeUndefined();
  });
  it("uses local assets and valid external public destinations for the curated showcase",()=>{
    for(const item of publicProductShowcase){
      expect(getPortfolioMedia(item.slug)?.src).toMatch(/^\/portfolio-media\//);
      expect(new URL(item.href).protocol).toBe("https:");
      expect(getPortfolioMedia(item.slug)?.alt).toBeTruthy();
    }
  });
});
