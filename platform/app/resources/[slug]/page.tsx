import type { Metadata } from "next";
import { PublicContentDetail } from "@/src/components/public-content-detail";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Resource detail"};
export default async function Page({params}:{params:Promise<{slug:string}>}){
 return <PublicContentDetail kind="resource" slug={(await params).slug}/>;
}
