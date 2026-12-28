import { classificationGroups, type ClassificationGroup } from "../domain/portfolio-snapshot";
import { portfolioItemTypes, productLifecycles, projectLifecycles } from "../domain/portfolio-item";

export const PAGE_SIZE = 12;
export type SearchParameters = Record<string,string|string[]|undefined>;
export type PortfolioQuery = {
  readonly q: string; readonly type: readonly string[]; readonly lifecycle: readonly string[];
  readonly categories: readonly string[]; readonly technologies: readonly string[];
  readonly industries: readonly string[]; readonly tags: readonly string[];
  readonly sort: "relevance" | "newest" | "alphabetical";
  readonly page: number;
};
const values = (value: string|string[]|undefined) =>
  [...new Set((Array.isArray(value) ? value : value ? [value] : [])
    .filter(x => typeof x === "string" && x.length <= 80).map(x => x.trim()).filter(Boolean))].slice(0,20);
const first = (v: string|string[]|undefined) => Array.isArray(v) ? v[0] : v;
export function parsePortfolioQuery(input: SearchParameters): PortfolioQuery {
  const sort = first(input.sort);
  const p = first(input.page);
  const page = p && /^\d{1,4}$/.test(p) ? Math.max(1, Math.min(1000, Number(p))) : 1;
  return {
    q: (first(input.q) ?? "").trim().slice(0,120),
    type: values(input.type).filter(x => portfolioItemTypes.some(t => t === x)),
    lifecycle: values(input.lifecycle).filter(x => [...productLifecycles,...projectLifecycles].some(t => t === x)),
    categories: values(input.categories), technologies: values(input.technologies),
    industries: values(input.industries), tags: values(input.tags),
    sort: sort === "newest" || sort === "alphabetical" ? sort : "relevance", page,
  };
}
export function portfolioSearchHref(query: PortfolioQuery, page: number): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q",query.q);
  if (query.sort !== "relevance") params.set("sort",query.sort);
  for (const key of ["type","lifecycle",...classificationGroups] as const)
    for (const value of query[key]) params.append(key,value);
  if (page > 1) params.set("page",String(page));
  return "/portfolio" + (params.size ? "?" + params.toString() : "");
}
export type PortfolioFacets = Record<ClassificationGroup, readonly string[]>;
export const emptyFacets: PortfolioFacets = {categories:[],technologies:[],industries:[],tags:[]};
