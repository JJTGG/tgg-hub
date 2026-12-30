import openapi from "../domain/openapi.json";
import {env} from "cloudflare:workers";
import {connectAppDatabase} from "../../../db/connection";
import {collections,parseQuery,type Collection} from "../domain/contract";
import {isSlug} from "../../portfolio/domain/portfolio-snapshot";
import {consumeApiQuota,readCollection,readOrganisation,readPortfolioDetail,readContentDetail} from "./public-api-persistence";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"If-None-Match","Access-Control-Expose-Headers":"ETag, Retry-After","X-Content-Type-Options":"nosniff"};
export const options=()=>new Response(null,{status:204,headers:{...cors,"Cache-Control":"no-store"}});
const problem=(status:number,title:string,additional:Record<string,string>={})=>Response.json({type:"about:blank",title,status},{status,headers:{...cors,"Content-Type":"application/problem+json","Cache-Control":"no-store",...additional}});
const notFound=()=>problem(404,"Resource not found");
const hex=(v:ArrayBuffer)=>Array.from(new Uint8Array(v),b=>b.toString(16).padStart(2,"0")).join("");
async function success(request:Request,result:unknown){
 const body=JSON.stringify(result);const etag='"'+hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(body)))+'"';
 const headers={...cors,"Content-Type":"application/json; charset=utf-8","Cache-Control":"public, max-age=0, must-revalidate",ETag:etag};
 const supplied=request.headers.get("If-None-Match");
 if(supplied?.split(",").some(x=>x.trim().replace(/^W\//,"")===etag||x.trim()==="*"))return new Response(null,{status:304,headers});
 return new Response(body,{status:200,headers});
}
async function quotaKey(secret:string,window:number,ip:string){
 const enc=new TextEncoder();const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return hex(await crypto.subtle.sign("HMAC",key,enc.encode("tgg-hub:public-api:v1:"+window+":"+ip)));
}
export async function publicGet(request:Request){
 const url=new URL(request.url);
 const path=url.pathname.replace(/\/$/,"").split("/").slice(3);
 const [resource,slug]=path;
 if(resource==="openapi.json"&&path.length===1&&!url.searchParams.size)return success(request,openapi);
 if(path.length>2||(!resource)||(!collections.includes(resource as Collection)&&resource!=="organisation"))return notFound();
 if(slug!==undefined&&(!isSlug(slug)||!["portfolio","services","partnerships","resources"].includes(resource)))return notFound();
 if((slug!==undefined||resource==="organisation")&&url.searchParams.size)return problem(400,"Unsupported query parameters");
 const parsed=resource==="organisation"||slug!==undefined?null:parseQuery(resource as Collection,url.searchParams);
 if(parsed&&!parsed.ok)return problem(400,"Invalid query parameters");
 const binding=env.HYPERDRIVE_APP,secret=env.BETTER_AUTH_SECRET;
 if(!binding?.connectionString||!secret)return problem(503,"Service unavailable");
 let connection:Awaited<ReturnType<typeof connectAppDatabase>>|undefined;
 try{
  const now=new Date(),window=Math.floor(now.getTime()/60000),end=new Date((window+1)*60000);
  const key=await quotaKey(secret,window,request.headers.get("CF-Connecting-IP")??"unknown");
  connection=await connectAppDatabase(binding);
  if(!await consumeApiQuota(connection.db,key,end,now))return problem(429,"Rate limit exceeded",{"Retry-After":String(Math.max(1,Math.ceil((end.getTime()-now.getTime())/1000)))});
  const db=connection.db;
  if(resource==="organisation"){const data=await readOrganisation(db);return data?success(request,{data}):notFound();}
  if(slug!==undefined){
   const data=resource==="portfolio"?await readPortfolioDetail(db,slug):await readContentDetail(db,resource as "services"|"partnerships"|"resources",slug);
   return data?success(request,{data}):notFound();
  }
  if(!parsed?.ok)return problem(400,"Invalid query parameters");
  return success(request,await readCollection(db,resource as Collection,parsed.query));
 }catch{return problem(503,"Service unavailable");}finally{await connection?.close().catch(()=>{});}
}
