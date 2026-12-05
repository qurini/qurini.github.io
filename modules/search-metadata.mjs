import {projectHref} from './project-destinations.mjs';

const context='https://schema.org';
const aliases=['Sisong Bei','Bennett Bei'];
const jsonLD=items=>items.map(item=>`<script type="application/ld+json">${JSON.stringify({'@context':context,...item}).replaceAll('<','\\u003c')}</script>`).join('');
const personID=origin=>origin+'/#person';
const siteID=origin=>origin+'/#website';

export function homepageMetadata(profile,papers,origin){
  return jsonLD([
    {'@type':'Person','@id':personID(origin),name:profile.name,alternateName:aliases,email:profile.email,url:origin,sameAs:[profile.github,profile.linkedin,profile.scholar],mainEntityOfPage:{'@id':origin+'/#profile'}},
    {'@type':'WebSite','@id':siteID(origin),url:origin+'/',name:profile.name,alternateName:aliases,description:profile.description,publisher:{'@id':personID(origin)},inLanguage:'en'},
    {'@type':'ProfilePage','@id':origin+'/#profile',url:origin+'/',name:profile.name+' — Publications, Projects & Patents',description:profile.description,mainEntity:{'@id':personID(origin)},isPartOf:{'@id':siteID(origin)},mentions:{'@id':origin+'/#preprints'},inLanguage:'en'},
    {'@type':'ItemList','@id':origin+'/#preprints',name:profile.name+' — Public research library',numberOfItems:papers.length,itemListElement:[...papers.filter(p=>['Published','Accepted'].includes(p.status)),...papers.filter(p=>!['Published','Accepted'].includes(p.status))].map((p,index)=>({'@type':'ListItem',position:index+1,name:p.title,url:new URL(projectHref(p),origin).href}))}
  ]);
}

function pageEntities(profile,origin,relative,title,description,mainEntity){
  const url=origin+relative;
  return [
    {'@type':'WebPage','@id':url+'#webpage',url,name:title,description,isPartOf:{'@id':siteID(origin)},author:{'@type':'Person','@id':personID(origin),name:profile.name,url:origin+'/',alternateName:aliases},inLanguage:'en',breadcrumb:{'@id':url+'#breadcrumb'},...(mainEntity?{mainEntity}:{} )},
    {'@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:[{'@type':'ListItem',position:1,name:profile.name,item:origin+'/'},{'@type':'ListItem',position:2,name:title,item:url}]}
  ];
}

export function paperDescription(profile,paper){
  return `${profile.name} and coauthors: ${paper.summary}`;
}

export function paperMetadata(profile,paper,origin,relative){
  const articleID=origin+relative+'#paper';
  const article={'@type':'ScholarlyArticle','@id':articleID,headline:paper.title,name:paper.title,description:paper.summary,author:paper.authors.map(name=>({'@type':'Person',name,...(name==='Sisong Bei'?{'@id':personID(origin),url:origin+'/',alternateName:[profile.name,'Bennett Bei']}:{} )})),url:origin+relative,sameAs:paper.paper||paper.project,isAccessibleForFree:true,inLanguage:'en',...(paper.pdf?{encoding:{'@type':'MediaObject',contentUrl:paper.pdf,encodingFormat:'application/pdf'}}:{})};
  return jsonLD([article,...pageEntities(profile,origin,relative,paper.title,paperDescription(profile,paper),{'@id':articleID})]);
}

export function initiativeDescription(profile,item){
  return `${profile.name}’s work with ${item.name}. ${item.summary}`;
}

export function initiativeMetadata(profile,item,origin,relative){
  return jsonLD(pageEntities(profile,origin,relative,item.name,initiativeDescription(profile,item)));
}
