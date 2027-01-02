type Link={href:string;label:string};
type Group={title:string;links:Link[]};
export function buildFooterGroups(navigation:readonly Link[],configured:readonly (Link&{group:string})[],channels:readonly Link[]):Group[]{
 const groups:Group[]=[];const seen=new Set<string>(["/"]);
 function add(title:string,item:Link){
  const key=item.href.replace(/\/$/,"")||"/";
  if(seen.has(key))return;seen.add(key);
  let group=groups.find(x=>x.title===title);if(!group){group={title,links:[]};groups.push(group);}
  group.links.push({href:item.href,label:item.label});
 }
 for(const item of navigation)if(!["/about","/contact"].includes(item.href))add("Explore",item);
 add("Organisation",{href:"/about",label:"About us"});
 add("Organisation",{href:"/contact",label:"Contact"});
 for(const item of configured)add(item.group,item);
 for(const item of channels)add("Official channels",item);
 return groups;
}
