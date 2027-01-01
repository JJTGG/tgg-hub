import { env } from "cloudflare:workers";
import { connectAppDatabase } from "../../../db/connection";
import { createPortfolioPersistence } from "./portfolio-persistence";
import { emptyFacets,type PortfolioQuery } from "../application/portfolio-discovery";
async function read<T>(operation:(repository:ReturnType<typeof createPortfolioPersistence>)=>Promise<T>):Promise<{available:true;data:T}|{available:false;data:null}> {
  let connection:Awaited<ReturnType<typeof connectAppDatabase>>|undefined;
  try {
    const connectionString=env.HYPERDRIVE_APP?.connectionString;
    if(!connectionString)return {available:false,data:null};
    connection=await connectAppDatabase({connectionString});
    return {available:true,data:await operation(createPortfolioPersistence(connection.db))};
  }catch{
    console.warn("Published Portfolio data could not be loaded.");
    return {available:false,data:null};
  }finally{await connection?.close().catch(()=>undefined);}
}
export async function loadPublicPortfolio(query:PortfolioQuery) {
  const result=await read(r=>r.listPublic(query));
  return {available:result.available,...(result.data??{items:[],total:0,facets:emptyFacets})};
}
export function loadPublicPortfolioDetail(slug:string) {return read(r=>r.publicDetail(slug));}

/** Resolve curated visuals through current public publication pointers. */
export async function loadPublicShowcase(slugs:readonly string[]){
 const result=await read(async repository=>Promise.all(slugs.map(async slug=>({slug,detail:await repository.publicDetail(slug)}))));
 return result.data?.flatMap(({slug,detail})=>detail?.canonicalSlug===slug?[{slug,name:detail.snapshot.name}]:[])??[];
}
