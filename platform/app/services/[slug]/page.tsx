import type { Metadata } from "next";
import { PublicContentDetail } from "@/src/components/public-content-detail";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Service detail"};
export default async function Page({params}:{params:Promise<{slug:string}>}){
 return <PublicContentDetail kind="service" slug={(await params).slug}/>;
}
