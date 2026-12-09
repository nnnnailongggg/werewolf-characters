"use strict";
const GROUPS=["米勒山谷狼人","国内扩展","网易狼人杀手游","京城大师赛","其他"];
const PAGE_SIZE=24;
function roleGroup(role){
 if(role.sourceGroup==="米勒山谷狼人")return "米勒山谷狼人";
 if(role.sourceGroup==="赛事与平台")return "京城大师赛";
 if(role.sourcePack==="网易狼人杀手游")return "网易狼人杀手游";
 if(role.sourceGroup==="国内狼人杀")return "国内扩展";
 return "其他";
}

const reviewedSkills=new Set([8,10,12,13,14,38,43,64,65,66,68,69,70,71,72,73,75,76,79,80,81,82,83,98,104,128,156,129,149,157,164,165,169,176,26,27,29,39,40,56,84,85,90,92,102,112,113,150,151,155,161,168,179,185,186,187,188,191,199,200,201,202,204,205,206,210,217,223,263]);
function skillText(role,detail={},media={}){
 const n=Number(role.id.match(/\d+/)?.[0]);
 const curated=media.skills?.[role.id]||role.summary||"技能待核验。";
 if(reviewedSkills.has(n)||role.sourceGroup==="米勒山谷狼人")return curated;
 const mechanism=String(detail.mechanism||"").trim();
 if(!mechanism)return curated;
 // Preserve substantive mechanics rather than forcing a one-sentence description.
 // Keep the explicit summary when it contains additional version qualifiers.
 const norm=s=>s.replace(/[，。；：、！？\s]/g,"");
 if(norm(curated).includes(norm(mechanism)))return curated;
 if(norm(mechanism).includes(norm(curated))||curated==="技能待核验。")return mechanism;
 const limits=String(detail.limits||"").split(/(?<=[。！？])/).map(s=>s.trim()).filter(s=>s&&!/来源没有|来源未|尚未|未明确|未说明|不能据此|待核验|另行|不同来源|不同资料/.test(s)&&!norm(mechanism).includes(norm(s)));
 // Avoid duplicating commentary; include only substantive restrictions supplied by the record.
 const extra=limits.filter(s=>/不能|不可|只能|仅限|每局|每晚|一次|必须|不与|免疫|失去|不参与/.test(s)).slice(0,2);
 return [mechanism,...extra].join("\n");
}
function chooseImage(images){
 const accepted=images.filter(x=>x&&typeof x.url==="string"&&((x.storage==="local"&&x.url.startsWith("assets/cards/"))||(x.storage==="external"&&/^(https:\/\/zf-you\.github\.io\/werewolf-guide\/images\/identities\/[a-z0-9-]+\.png|https:\/\/5b0988e595225\.cdn\.sohucs\.com\/q_70%2Cc_zoom%2Cw_640\/images\/20190517\/[a-f0-9]{32}\.jpeg|https:\/\/bibliojeu\.net\/images\/les-loups-garous-de-thiercelieux\/les-loups-garous-de-thiercelieux3\.jpg|https:\/\/www\.jeuxdenim\.be\/images\/jeux\/LoupsGarousVillage_large02\.jpg|https:\/\/image\.9game\.cn\/2017\/2\/22\/16048769\.jpg|https:\/\/p7\.itc\.cn\/images01\/20211227\/1a29b5bbe6db4032a770f07dec803bb2\.jpeg|https:\/\/img2-tc\.tapimg\.com\/bbcode\/images\/983101588b717a31eaaaa11ca760547f\.png\/_tap_ugc\.jpg|https:\/\/pimg\.1px\.tw\/punchboardgame\/(?:1740634871-2176995368|1740634872-3149703490|1740634875-138815951|1740634878-1300303643)-g\.jpg|https:\/\/img03\.wlgou\.com\/202004\/14\/store_5290\/(?:goods_106\/202004141738276402|goods_107\/202004141738273152|goods_108\/202004141738298370|goods_109\/202004141738294753)\.jpg|https:\/\/megapx-assets\.dcard\.tw\/images\/(?:7d2c897a-3c8d-4aeb-9444-66442aee6166|1e755411-bedf-4673-9c92-1e53a6c48186|abddd9a1-1e6b-450d-9e90-746f87002eb4|d0dfbd59-3023-4e7a-af42-1bff2326932c|f786ec78-e0bd-4db8-b0dc-53e2bc54b8c8)\/(?:640|1280)\.jpeg)$/.test(x.url))));
 const priority=x=>x.deck==="miller"||x.kind?.startsWith("米勒")?0:x.deck==="esports-werewolf"?1:2;
 return accepted.sort((a,b)=>priority(a)-priority(b)||Number(a.storage!=="local")-Number(b.storage!=="local"))[0];
}

function makeCatalog(roles,details,media={}){
 const merge=media.merge||{};
 const canonical=r=>merge[r.id]||r.canonicalId||r.id;
 const families=new Map();
 for(const r of roles){const key=canonical(r);if(!families.has(key))families.set(key,[]);families.get(key).push(r);}
 const valid=roles.filter(r=>canonical(r)===r.id&&!r.catalogHidden);
 const same=new Map();
 const simpleName=r=>r.name.replace(/（京城大师赛）$/,"");
 for(const r of valid){const key=simpleName(r);same.set(key,(same.get(key)||0)+1);}
 return valid.map(r=>{
   const group=roleGroup(r), detail=details[r.id]||{}, family=families.get(r.id)||[r];
   const groups=[...new Set(family.map(roleGroup))];
   let name=simpleName(r);
   if(same.get(name)>1){
     const variant=String(r.version||r.sourcePack||group).replace(/^京城大师赛[：:]/,"");
     if(variant&&!name.includes(variant))name+="（"+variant+"）";
   }
   const skill=skillText(r,detail,media);
   const imgs=family.flatMap(x=>[media.images?.[x.id],...(media.imageCandidates?.[x.id]||[])]).filter(Boolean);
   const art=chooseImage(imgs);
   const sourceLinks=[...new Map(family.flatMap(x=>media.cardSourceLinks?.[x.id]||[]).filter(x=>x.rightsStatus==="link-only"&&/^https:\/\/img(?:0[1-4])?\.wlgou\.com\//.test(x.url)).map(x=>[x.url,x])).values()];
   return {id:r.id,name,group,groups,skill,image:art,sourceLinks,search:[name,skill,...family.flatMap(x=>[x.name,...(Array.isArray(x.aliases)?x.aliases:[]),x.sourcePack,x.version,details[x.id]?.mechanism,details[x.id]?.limits])].filter(Boolean).join(" ").toLowerCase()};
 }).sort((a,b)=>GROUPS.indexOf(a.group)-GROUPS.indexOf(b.group));
}

function filterCatalog(catalog,group,query){
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return catalog.filter(r=>(group==="all"||r.groups.includes(group))&&terms.every(term=>r.search.includes(term)));
}

function pageSlice(items,page,size=24){
 const totalPages=Math.max(1,Math.ceil(items.length/size));
 const current=Math.max(1,Math.min(page,totalPages));
 return {current,totalPages,items:items.slice((current-1)*size,current*size)};
}

const $=id=>document.getElementById(id);
const state={catalog:[],group:"all",page:1,loaded:false};
function element(tag,cls,content){
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(content!==undefined)node.textContent=content;
 return node;
}
function renderFilters(){
 const nav=$("filters");
 nav.replaceChildren();
 for(const [value,label] of [["all","全部"],...GROUPS.filter(g=>state.catalog.some(r=>r.groups.includes(g))).map(g=>[g,g])]){
   const button=element("button","",label);button.type="button";
   button.setAttribute("aria-pressed",String(state.group===value));
   button.addEventListener("click",()=>{state.group=value;state.page=1;renderFilters();render();});
   nav.append(button);
 }
}
function renderRoleArt(role,cls,onLoad=()=>{},onError=()=>{}){
 const art=role.image;
 const img=element("img",cls);
 img.alt=role.name+" · "+art.kind;
 img.loading=cls==="role-image"?"lazy":"eager";img.decoding="async";
 if(!art.crop){
   img.addEventListener("load",()=>onLoad(img),{once:true});
   img.addEventListener("error",()=>{img.remove();onError();},{once:true});
   img.src=art.url;
   return img;
 }
 const canvas=element("canvas",cls);
 canvas.setAttribute("role","img");canvas.setAttribute("aria-label",img.alt);
 const [baseW,baseH,x,y,w,h]=art.crop;
 canvas.width=w;canvas.height=h;canvas.hidden=true;
 img.addEventListener("load",()=>{
   try{
     const context=canvas.getContext("2d");if(!context)throw Error("Canvas unavailable");
     const sx=img.naturalWidth/baseW,sy=img.naturalHeight/baseH;
     if(art.rotate===180){context.translate(w,h);context.rotate(Math.PI);}
     context.drawImage(img,x*sx,y*sy,w*sx,h*sy,0,0,w,h);
     canvas.hidden=false;onLoad(canvas);
   }catch(e){canvas.remove();onError();}
 },{once:true});
 img.addEventListener("error",()=>{canvas.remove();onError();},{once:true});
 img.loading="eager";img.src=art.url;
 return canvas;
}
function card(role){
 const node=element("article","role-card");
 const art=element("div","art-slot");
 const placeholder=element("div","card-placeholder");
 placeholder.setAttribute("aria-hidden","true");
 const emblem=element("span","placeholder-emblem");
 placeholder.append(emblem,element("span","placeholder-label","暂无卡面"));
 art.append(placeholder);
 if(!role.image&&role.sourceLinks?.length){
   placeholder.querySelector(".placeholder-label").textContent="已找到卡面";
   const link=element("a","card-source-link","查看原图");
   link.href=role.sourceLinks[0].url;link.target="_blank";link.rel="noopener noreferrer";
   link.style.cssText="font-size:12px;color:inherit;text-decoration:underline;";
   placeholder.append(link);placeholder.removeAttribute("aria-hidden");
 }
 if(role.image){
   art.append(renderRoleArt(role,"role-image",img=>{placeholder.hidden=true;img.classList.add("loaded");}));
 }
 const heading=element("h3","role-name",role.name);
 const body=element("div","skill-body");
 body.append(element("p","",role.skill));
 body.setAttribute("role","region");
 body.setAttribute("aria-label",role.name+"的技能");
 body.tabIndex=matchMedia("(max-width: 780px)").matches?-1:0;
 const more=element("button","role-detail-trigger","查看技能");
 more.type="button";
 more.setAttribute("aria-label","查看"+role.name+"的完整技能");
 more.addEventListener("click",()=>showRoleDetails(role));
 node.append(art,heading,body,more);
 return node;
}
function showRoleDetails(role){
 let dialog=document.querySelector(".role-dialog");
 if(!dialog){
   dialog=element("dialog","role-dialog");
   dialog.setAttribute("aria-labelledby","role-dialog-title");
   document.body.append(dialog);
 }
 const header=element("div","role-dialog-header");
 const title=element("h2","role-dialog-title",role.name);
 title.id="role-dialog-title";
 const close=element("button","role-dialog-close","关闭");
 close.type="button";
 close.addEventListener("click",()=>dialog.close());
 header.append(title,close);
 dialog.replaceChildren(header);
 if(role.image){
   dialog.append(renderRoleArt(role,"role-dialog-art"));
 }
 if(role.image?.source&&role.image.storage==="external"){
   const source=element("a","role-image-source",role.image.kind+" · 查看来源");
   source.href=role.image.source;source.target="_blank";source.rel="noopener noreferrer";
   source.style.cssText="display:block;margin:0 0 10px;font-size:12px;color:#757288;";
   dialog.append(source);
 }
 if(role.sourceLinks?.length){
   const sources=element("div","role-card-source-links");
   sources.style.cssText="display:grid;gap:6px;margin:0 0 10px;font-size:12px;";
   for(const ref of role.sourceLinks){const link=element("a","role-image-source",ref.kind+" · 查看图册");link.href=ref.url;link.target="_blank";link.rel="noopener noreferrer";sources.append(link);}
   dialog.append(sources);
 }
 dialog.append(element("p","role-dialog-skill",role.skill));
 dialog.showModal();
 dialog.scrollTop=0;
 close.focus();
}
function renderCards(roles){
 const root=$("role-grid");root.replaceChildren();
 if(!roles.length)return;
 const grid=element("div","cards");
 grid.append(...roles.map(card));
 root.append(grid);
}
function pageNumbers(total,current){
 const start=Math.max(1,Math.min(current-3,total-6));
 const end=Math.min(total,start+6);
 const nums=[];
 if(start>1)nums.push(1,"…");
 for(let n=start;n<=end;n++)nums.push(n);
 if(end<total)nums.push("…",total);
 return nums;
}

function renderPagination(total,current){
 const nav=$("pagination");nav.replaceChildren();nav.hidden=total<=1;
 if(total<=1)return;
 function go(page){
   if(page<1||page>total||page===state.page)return;
   state.page=page;render();
   $("catalog").scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
 }
 function button(label,page,cls="",disabled=false){
   const b=element("button",cls,label);b.type="button";b.disabled=disabled;
   if(cls==="page-number"){
     b.setAttribute("aria-label","第 "+page+" 页");
     if(page===current)b.setAttribute("aria-current","page");
   }
   b.addEventListener("click",()=>go(page));return b;
 }
 nav.append(button("← 上一页",current-1,"page-arrow",current===1));
 const numbers=element("div","page-numbers");
 for(const n of pageNumbers(total,current)){
   if(n==="…")numbers.append(element("span","page-ellipsis","…"));
   else numbers.append(button(String(n),n,"page-number"));
 }
 nav.append(numbers,button("下一页 →",current+1,"page-arrow",current===total),element("span","page-meta","第 "+current+" / "+total+" 页"));
}
function render(){
 if(!state.loaded)return;
 const query=$("search").value;
 $("clear-search").hidden=!query;
 const found=filterCatalog(state.catalog,state.group,query);
 const result=pageSlice(found,state.page,PAGE_SIZE);state.page=result.current;
 $("result-count").textContent="共 "+found.length+" 个角色 · 第 "+result.current+" / "+result.totalPages+" 页";
 $("empty").hidden=found.length!==0;
 renderCards(result.items);renderPagination(result.totalPages,result.current);
}
function reset(){
 state.group="all";state.page=1;$("search").value="";renderFilters();render();
}
$("search").addEventListener("input",()=>{state.page=1;render();});
$("clear-search").addEventListener("click",()=>{$("search").value="";state.page=1;render();$("search").focus();});
$("reset").addEventListener("click",reset);
async function init(){
 try{
  const [r,d,m]=await Promise.all([fetch("data/roles.json?v=23"),fetch("data/role-details.json?v=23"),fetch("data/catalog-display.json?v=23").catch(()=>null)]);
  if(!r.ok||!d.ok)throw new Error("数据读取失败");
  const roles=await r.json(),details=await d.json();const media=m?.ok?await m.json():{};state.catalog=makeCatalog(roles,details,media);
  const id=new URLSearchParams(location.search).get("role");
  if(id){const original=roles.find(x=>x.id===id);const selected=state.catalog.find(x=>x.id===(media.merge?.[id]||original?.canonicalId||id));if(selected){state.group=selected.group;$("search").value=selected.name;}}
  state.loaded=true;renderFilters();render();
 }catch(error){
  $("result-count").textContent="角色资料加载失败，请刷新页面重试。";
  console.error(error);
 }
}
init();
