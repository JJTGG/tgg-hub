import {env} from "cloudflare:workers";
import {connectAppDatabase} from "@/src/server/db/connection";
import {settings,cloudflareTransport,processNotifications} from "@/src/server/modules/enquiries/infrastructure/notification-delivery";
export const dynamic="force-dynamic";
export async function POST(request:Request){
 const token=env.NOTIFICATION_SCHEDULER_TOKEN;
 if(!token||token.length<32||request.headers.get("Authorization")!=="Bearer "+token)return new Response(null,{status:404});
 const config=settings(env);if(!config||!env.HYPERDRIVE_APP)return Response.json({configured:false,processed:0},{headers:{"Cache-Control":"no-store"}});
 let connection:Awaited<ReturnType<typeof connectAppDatabase>>|undefined;
 try{connection=await connectAppDatabase(env.HYPERDRIVE_APP);return Response.json(await processNotifications(connection.db,config,cloudflareTransport(config)),{headers:{"Cache-Control":"no-store"}});}
 catch{return Response.json({error:"notification_processing_failed"},{status:503,headers:{"Cache-Control":"no-store"}});}
 finally{await connection?.close().catch(()=>{});}
}
