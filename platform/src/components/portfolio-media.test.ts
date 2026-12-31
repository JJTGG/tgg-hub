import { describe, expect, it } from "vitest";
import { getPortfolioMedia, publicProductShowcase, listPortfolioMedia, buildMediaInventory } from "./portfolio-media";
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

describe("media inventory", () => {
  it("lists every reviewed asset once without the withdrawn personal project", () => {
    const assets = listPortfolioMedia();
    expect(assets).toHaveLength(9);
    expect(new Set(assets.map(a=>a.slug)).size).toBe(assets.length);
    expect(new Set(assets.map(a=>a.src)).size).toBe(assets.length);
    expect(assets.some(a=>a.slug==="beyond-the-page")).toBe(false);
    for (const asset of assets) {
      expect(asset.src).toMatch(/^\/portfolio-media\/[a-z0-9-]+\.(png|jpg)$/);
      expect(asset.width).toBeGreaterThan(0);
      expect(asset.height).toBeGreaterThan(0);
      expect(asset.alt).toBeTruthy();
    }
  });
  it("uses only matching current published catalogue names", () => {
    const assets=buildMediaInventory([{slug:"agore",name:"Agoré"},{slug:"beyond-the-page",name:"Withdrawn"}]);
    expect(assets.find(a=>a.slug==="agore")?.publishedName).toBe("Agoré");
    expect(assets.filter(a=>a.publishedName!==null)).toHaveLength(1);
    expect(buildMediaInventory([]).every(a=>a.publishedName===null)).toBe(true);
  });
});
