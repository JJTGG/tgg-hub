import {env} from "cloudflare:workers";
import {connectAppDatabase} from "../../../db/connection";
import {type Kind} from "../domain/content";
import {listContent} from "./content-persistence";
export async function publicContent(kind:Kind){
 let connection:Awaited<ReturnType<typeof connectAppDatabase>>|undefined;
 try{if(!env.HYPERDRIVE_APP)return [];connection=await connectAppDatabase(env.HYPERDRIVE_APP);const items=await listContent(connection.db,kind,true);return items.map(x=>({title:x.title,description:x.description,href:x.href??undefined}));}
 catch{return [];}finally{await connection?.close().catch(()=>{});}
}
