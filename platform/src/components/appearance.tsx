"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
export const appearances=["light","dark","system"] as const;
export type Appearance=typeof appearances[number];
export function parseAppearance(value:unknown):Appearance{
 return appearances.some(v=>v===value)?value as Appearance:"light";
}
const AppearanceContext=createContext<{preference:Appearance;setPreference:(value:Appearance)=>void}>({preference:"light",setPreference:()=>{}});
export function AppearanceProvider({children}:{children:ReactNode}){
 const [preference,setPreference]=useState<Appearance>("light");
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  try{setPreference(parseAppearance(localStorage.getItem("tgg-hub:appearance")));}catch{/* Storage can be disabled. */}
  setReady(true);
 },[]);
 useEffect(()=>{
  if(!ready)return;
  const media=window.matchMedia("(prefers-color-scheme: dark)");
  function resolve(){document.documentElement.dataset.appearance=preference==="system"?(media.matches?"dark":"light"):preference;}
  resolve();media.addEventListener("change",resolve);
  try{localStorage.setItem("tgg-hub:appearance",preference);}catch{/* Preference still works for this page. */}
  return()=>media.removeEventListener("change",resolve);
 },[preference,ready]);
 return <AppearanceContext.Provider value={{preference,setPreference}}>{children}</AppearanceContext.Provider>;
}
export function AppearanceControl(){
 const {preference,setPreference}=useContext(AppearanceContext);
 return <label className="appearance-control"><span>Appearance</span><select aria-label="Appearance" value={preference} onChange={e=>setPreference(parseAppearance(e.target.value))}>
  <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
 </select></label>;
}
