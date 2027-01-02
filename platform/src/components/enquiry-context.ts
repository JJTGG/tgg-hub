import type {EnquiryType} from "../server/modules/enquiries/domain/enquiry";
type Field={label:string;placeholder:string};
type Context={heading:string;messageLabel:string;placeholder:string;fields:readonly Field[]};
const contexts:Record<string,Context>={
 website:{heading:"Discuss your website project",messageLabel:"Website goals and requirements",placeholder:"What should the website do? Describe the intended audience and features.",fields:[{label:"Website type (optional)",placeholder:"Business, portfolio, content site or other"},{label:"Existing website (optional)",placeholder:"URL, if applicable"},{label:"Budget or timeframe (optional)",placeholder:"Your tentative range or deadline"}]},
 web_application:{heading:"Discuss your web application",messageLabel:"Application requirements",placeholder:"Describe the problem, core functionality and desired outcome.",fields:[{label:"Intended users (optional)",placeholder:"Who will use the application?"},{label:"Existing system (optional)",placeholder:"Current tools or application, if any"},{label:"Budget or timeframe (optional)",placeholder:"Your tentative range or deadline"}]},
 systems_integration:{heading:"Discuss your systems integration",messageLabel:"Workflow and integration requirements",placeholder:"Describe the workflow, pain points and desired result.",fields:[{label:"Systems involved (optional)",placeholder:"Tools, platforms or systems to connect"},{label:"Current process (optional)",placeholder:"How does the workflow operate today?"}]},
 consultation:{heading:"Request a technical consultation",messageLabel:"Technical question or decision",placeholder:"What do you need to evaluate or decide?",fields:[{label:"Project context (optional)",placeholder:"Project type and current stage"},{label:"Preferred timeframe (optional)",placeholder:"When do you need the consultation?"}]},
 product_technology:{heading:"Propose a product or technology collaboration",messageLabel:"Integration or collaboration objectives",placeholder:"Explain what you want to build or connect and why.",fields:[{label:"Products or technologies involved (optional)",placeholder:"Names or public URLs"},{label:"Proposed contribution (optional)",placeholder:"Capabilities or resources you can contribute"}]},
 research:{heading:"Propose a research collaboration",messageLabel:"Research objectives and approach",placeholder:"Describe the research question, scope and intended outcomes.",fields:[{label:"Research area (optional)",placeholder:"Topic or technical domain"},{label:"Proposed contribution (optional)",placeholder:"Your expertise, methods or resources"}]},
 commercial:{heading:"Propose a commercial collaboration",messageLabel:"Commercial proposal and objectives",placeholder:"Describe the proposed arrangement and why it could benefit both parties.",fields:[{label:"Business or project involved (optional)",placeholder:"Organisation or initiative"},{label:"Proposed contribution (optional)",placeholder:"Capabilities, responsibilities or resources"}]},
 community:{heading:"Propose a community initiative",messageLabel:"Proposed activity and intended impact",placeholder:"Describe the activity, audience and desired outcomes.",fields:[{label:"Community involved (optional)",placeholder:"Name or public URL"},{label:"Proposed contribution (optional)",placeholder:"Your role and resources"}]}
};
export function getEnquiryContext(type:EnquiryType,topic:string):Context|null{
 if(type==="general"||!Object.hasOwn(contexts,topic))return null;
 const allowed=type==="service"?["website","web_application","systems_integration","consultation"]:["product_technology","research","commercial","community"];
 return allowed.includes(topic)?contexts[topic]:null;
}
export function contextualMessage(prefix:string,message:string,fields:readonly Field[],values:readonly string[]):string{
 return prefix+message.trim()+fields.map((f,i)=>values[i]?.trim()?"\n\n"+f.label+": "+values[i].trim():"").join("");
}
