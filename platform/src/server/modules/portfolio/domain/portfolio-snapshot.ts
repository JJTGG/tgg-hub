import {
  portfolioAttributions, productLifecycles, projectLifecycles,
  type PortfolioAttribution, type PortfolioItemType, type ProductLifecycle, type ProjectLifecycle,
} from "./portfolio-item";
import type { ProductDetails, ProjectDetails } from "./portfolio-record";

export const classificationGroups = ["categories", "technologies", "industries", "tags"] as const;
export type ClassificationGroup = (typeof classificationGroups)[number];
export interface PortfolioDestination { readonly label: string; readonly href: string; }
interface CommonSnapshot {
  readonly name: string;
  readonly slug: string;
  readonly summary: string;
  readonly description: string;
  readonly attribution: PortfolioAttribution;
  readonly attributionStatement: string;
  readonly featured: boolean;
  readonly categories: readonly string[];
  readonly technologies: readonly string[];
  readonly industries: readonly string[];
  readonly tags: readonly string[];
  readonly destinations: readonly PortfolioDestination[];
}
export type PortfolioSnapshot = CommonSnapshot & (
  { readonly type: "product"; readonly lifecycle: ProductLifecycle; readonly details: ProductDetails } |
  { readonly type: "project"; readonly lifecycle: ProjectLifecycle; readonly details: ProjectDetails }
);

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
export const isUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
export const isSlug = (v: unknown): v is string =>
  typeof v === "string" && v.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
const str = (v: unknown, max: number, required = false): v is string =>
  typeof v === "string" && v.length <= max && (!required || !!v.trim());
function https(v: unknown): v is string {
  if (!str(v, 2048, true) || !v.startsWith("https://") || /[\\\u0000-\u001f]/.test(v)) return false;
  try { const u = new URL(v); return u.protocol === "https:" && !u.username && !u.password; } catch { return false; }
}
const list = (v: unknown, max = 200): v is string[] =>
  Array.isArray(v) && v.length <= 30 && v.every(x => str(x, max, true));
const links = (v: unknown): v is string[] =>
  Array.isArray(v) && v.length <= 20 && v.every(https);
const uniqueTerms = (v: string[]) => v.map(x => x.trim()).filter((x,i,a) => a.findIndex(t => t.toLowerCase() === x.toLowerCase()) === i);

export function parsePortfolioSnapshot(v: unknown): PortfolioSnapshot | null {
  if (!isRecord(v) || !str(v.name,120,true) || !isSlug(v.slug) || !str(v.summary,400,true) ||
      !str(v.description,12000,true) || !str(v.attributionStatement,1000,true) ||
      !portfolioAttributions.some(x => x === v.attribution) || typeof v.featured !== "boolean" ||
      !list(v.categories,80) || !list(v.technologies,80) || !list(v.industries,80) || !list(v.tags,80) ||
      !Array.isArray(v.destinations) || v.destinations.length > 20 ||
      !v.destinations.every(x => isRecord(x) && str(x.label,120,true) && https(x.href)) || !isRecord(v.details)) return null;
  const common = {
    name: v.name.trim(), slug: v.slug, summary: v.summary.trim(), description: v.description.trim(),
    attribution: v.attribution as PortfolioAttribution, attributionStatement: v.attributionStatement.trim(),
    featured: v.featured, categories: uniqueTerms(v.categories), technologies: uniqueTerms(v.technologies),
    industries: uniqueTerms(v.industries), tags: uniqueTerms(v.tags),
    destinations: v.destinations.map(x => ({label: String(x.label).trim(), href: String(x.href)})),
  };
  const d = v.details;
  if (v.type === "product" && productLifecycles.some(x => x === v.lifecycle) &&
      str(d.problemAddressed,4000,true) && list(d.capabilities,500) && str(d.availability,1000,true) &&
      links(d.accessLinks) && links(d.documentation) && links(d.support) && str(d.releaseInformation,2000)) {
    return {...common,type:"product",lifecycle:v.lifecycle as ProductLifecycle,details:{
      problemAddressed:d.problemAddressed,capabilities:d.capabilities,availability:d.availability,
      accessLinks:d.accessLinks,documentation:d.documentation,support:d.support,releaseInformation:d.releaseInformation,
    }};
  }
  if (v.type === "project" && projectLifecycles.some(x => x === v.lifecycle) &&
      str(d.background,4000,true) && list(d.objectives,500) && str(d.scope,4000,true) &&
      str(d.tggHubRole,2000,true) && list(d.technologies,80) && str(d.implementation,4000) &&
      str(d.demonstratedFunctionality,4000) && str(d.outcomes,4000) && links(d.evidence)) {
    return {...common,type:"project",lifecycle:v.lifecycle as ProjectLifecycle,details:{
      background:d.background,objectives:d.objectives,scope:d.scope,tggHubRole:d.tggHubRole,
      technologies:d.technologies,implementation:d.implementation,demonstratedFunctionality:d.demonstratedFunctionality,
      outcomes:d.outcomes,evidence:d.evidence,
    }};
  }
  return null;
}

export function emptyPortfolioSnapshot(type: PortfolioItemType): PortfolioSnapshot {
  const common = {name:"",slug:"",summary:"",description:"",attribution:"developed_by_tgg_hub" as const,
    attributionStatement:"",featured:false,categories:[],technologies:[],industries:[],tags:[],destinations:[]};
  return type === "product" ? {...common,type,lifecycle:"in_development",details:{
    problemAddressed:"",capabilities:[],availability:"",accessLinks:[],documentation:[],support:[],releaseInformation:"",
  }} : {...common,type,lifecycle:"planned",details:{
    background:"",objectives:[],scope:"",tggHubRole:"",technologies:[],implementation:"",demonstratedFunctionality:"",outcomes:"",evidence:[],
  }};
}
export const attributionLabels: Record<PortfolioAttribution,string> = {
  owned_by_tgg_hub:"Owned by TGG HUB", developed_by_tgg_hub:"Developed by TGG HUB",
  collaborative_work:"Collaborative work", contribution:"Contribution", independent_initiative:"Independent initiative",
};
export function lifecycleLabel(value: string) {
  return value.replaceAll("_", " ").replace(/^./, c => c.toUpperCase());
}
