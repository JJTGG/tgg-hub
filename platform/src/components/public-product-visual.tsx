import {getPortfolioMedia} from "./portfolio-media";

export function PublicProductVisual({slug,priority=false}:{slug:string;priority?:boolean}){
  const media=getPortfolioMedia(slug);
  if(!media) return null;
  return <div className="public-product-visual"><img src={media.src} alt={media.alt} width={media.width} height={media.height} loading={priority?"eager":"lazy"} decoding="async"/></div>;
}
