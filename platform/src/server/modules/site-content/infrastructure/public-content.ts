import {publishedPartners} from "../../partners/infrastructure/partners";
import {env} from "cloudflare:workers";
import {connectAppDatabase} from "../../../db/connection";
import {type Kind} from "../domain/content";
import {getPublishedContent,listContent} from "./content-persistence";

async function read<T>(operation:(db:Awaited<ReturnType<typeof connectAppDatabase>>["db"])=>Promise<T>):Promise<{available:true;data:T}|{available:false;data:null}>{
 let connection:Awaited<ReturnType<typeof connectAppDatabase>>|undefined;
 try{
  if(!env.HYPERDRIVE_APP?.connectionString)return {available:false,data:null};
  connection=await connectAppDatabase(env.HYPERDRIVE_APP);
  return {available:true,data:await operation(connection.db)};
 }catch{return {available:false,data:null};}finally{await connection?.close().catch(()=>{});}
}
export async function publicContent(kind:Kind){
 const result=await read(db=>listContent(db,kind,true));
 return {available:result.available,entries:(result.data??[]).map(x=>({slug:x.slug,title:x.title,description:x.description,href:x.href??undefined}))};
}
export function publicContentDetail(kind:Kind,slug:string){return read(db=>getPublishedContent(db,kind,slug));}

export async function publicVerifiedPartners(){return read(db=>publishedPartners(db));}
