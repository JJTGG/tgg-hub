import {env} from "cloudflare:workers";
import {connectAppDatabase} from "../../../db/connection";
import {sql} from "drizzle-orm";
import {type Kind,seedContent} from "../domain/content";
import {listContent} from "./content-persistence";
export async function publicContent(kind:Kind){
 let connection:Awaited<ReturnType<typeof connectAppDatabase>>|undefined;
 try{if(!env.HYPERDRIVE_APP)return [];connection=await connectAppDatabase(env.HYPERDRIVE_APP);const available=await connection.db.execute(sql`SELECT to_regclass('app.site_content_items') IS NOT NULL AS ready`);const items=available.rows[0]?.ready===true?await listContent(connection.db,kind,true):seedContent.filter(x=>x.kind===kind);return items.map(x=>({title:x.title,description:x.description,href:x.href??undefined}));}
 catch{return [];}finally{await connection?.close().catch(()=>{});}
}
