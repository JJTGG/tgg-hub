import { env } from "cloudflare:workers";
import { connectAppDatabase } from "@/src/server/db/connection";
import { parseEnquiry } from "@/src/server/modules/enquiries/domain/enquiry";
import { submitEnquiry } from "@/src/server/modules/enquiries/infrastructure/enquiry-persistence";
export const dynamic="force-dynamic";
const reply=(value:unknown,status:number)=>Response.json(value,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...(status===429?{"Retry-After":"3600"}:{})}});
async function body(request:Request):Promise<unknown>{
  if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return null;
  if(Number(request.headers.get("content-length")??0)>16_384)return null;
  const reader=request.body?.getReader();if(!reader)return null;
  const decoder=new TextDecoder("utf-8",{fatal:true});let value="",size=0;
  try{while(true){const {done,value:chunk}=await reader.read();if(done)break;size+=chunk.byteLength;if(size>16_384){await reader.cancel();return null;}value+=decoder.decode(chunk,{stream:true});}value+=decoder.decode();return JSON.parse(value) as unknown;}catch{return null;}
}
async function fingerprint(secret:string,value:string){
  const encoder=new TextEncoder();
  const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const output=await crypto.subtle.sign("HMAC",key,encoder.encode("tgg-hub:enquiry:v1:"+value));
  return Array.from(new Uint8Array(output),b=>b.toString(16).padStart(2,"0")).join("");
}
export async function POST(request:Request){
  const connectionString=env.HYPERDRIVE_APP?.connectionString, secret=env.BETTER_AUTH_SECRET, baseURL=env.BETTER_AUTH_URL;
  if(!connectionString||!secret||!baseURL)return reply({error:"service_unavailable"},503);
  let origin:string;try{origin=new URL(baseURL).origin;}catch{return reply({error:"service_unavailable"},503);}
  if(request.headers.get("origin")!==origin)return reply({error:"origin_not_allowed"},403);
  const input=parseEnquiry(await body(request));if(!input)return reply({error:"invalid_enquiry"},400);
  let connection:Awaited<ReturnType<typeof connectAppDatabase>>|undefined;
  try{
    const hour=Math.floor(Date.now()/3_600_000);
    const [digest,ipKey,emailKey]=await Promise.all([
      fingerprint(secret,"payload:"+JSON.stringify(input)),
      fingerprint(secret,"ip:"+hour+":"+(request.headers.get("CF-Connecting-IP")??"unknown")),
      fingerprint(secret,"email:"+hour+":"+input.email),
    ]);
    connection=await connectAppDatabase({connectionString});
    const result=await submitEnquiry(connection.db,input,digest,[{key:ipKey,limit:8},{key:emailKey,limit:4}],new Date((hour+1)*3_600_000));
    if(!result.ok)return reply({error:result.reason},result.reason==="conflict"?409:429);
    return reply({reference:result.reference},result.duplicate?200:201);
  }catch{return reply({error:"service_unavailable"},503);}
  finally{await connection?.close().catch(()=>{});}
}
