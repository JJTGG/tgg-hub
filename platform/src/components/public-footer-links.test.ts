import {describe,it,expect} from "vitest";
import {buildFooterGroups} from "./public-footer-links";
describe("footer groups",()=>{it("deduplicates configured links and navigation without losing official channels",()=>{
 const groups=buildFooterGroups([{href:"/",label:"Home"},{href:"/portfolio",label:"Work"},{href:"/about",label:"About"},{href:"/contact",label:"Contact"}],[{href:"/contact",label:"Contact again",group:"Get in touch"},{href:"/developers",label:"API",group:"Developers"}],[{href:"mailto:hello@example.org",label:"Email"},{href:"/about",label:"About again"}]);
 expect(groups.flatMap(x=>x.links.map(y=>y.href))).toEqual(["/portfolio","/about","/contact","/developers","mailto:hello@example.org"]);
});});
