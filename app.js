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

function skillText(role,detail={},media={}){
 return media.skills?.[role.id]||role.summary||detail.mechanism||"技能待核验。";
}

function makeCatalog(roles,details,media={}){
 const valid=roles.filter(r=>!r.canonicalId);
 const groups=new Map();
 for(const r of valid){const key=roleGroup(r)+"|"+r.name;groups.set(key,(groups.get(key)||0)+1);}
 return valid.map(r=>{
   const group=roleGroup(r), detail=details[r.id]||{};
   let name=r.name;
   if(groups.get(group+"|"+r.name)>1){
     const variant=String(r.version||r.sourcePack||"").replace(/^京城大师赛[：:]/,"");
     if(variant&&!name.includes(variant))name+="（"+variant+"）";
   }
   const skill=skillText(r,detail,media);
   const aliases=Array.isArray(r.aliases)?r.aliases:[];
   return {id:r.id,name,group,skill,image:media.images?.[r.id],search:[r.name,name,...aliases,r.english,skill,detail.mechanism,detail.limits,r.sourcePack,r.version].filter(Boolean).join(" ").toLowerCase()};
 }).sort((a,b)=>GROUPS.indexOf(a.group)-GROUPS.indexOf(b.group));
}

function filterCatalog(catalog,group,query){
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return catalog.filter(r=>(group==="all"||r.group===group)&&terms.every(term=>r.search.includes(term)));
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
 for(const [value,label] of [["all","全部"],...GROUPS.filter(g=>state.catalog.some(r=>r.group===g)).map(g=>[g,g])]){
   const button=element("button","",label);button.type="button";
   button.setAttribute("aria-pressed",String(state.group===value));
   button.addEventListener("click",()=>{state.group=value;state.page=1;renderFilters();render();});
   nav.append(button);
 }
}
function card(role){
 const node=element("article","role-card");
 const art=element("div","art-slot");
 const missing=element("div","missing-art");
 missing.setAttribute("aria-hidden","true");
 const mark=element("span","moon-mark");
 missing.append(mark);
 art.append(missing);
 if(role.image){
   const frame=element("div","art-frame");
   frame.hidden=true;
   const img=element("img","role-image");
   img.alt=role.name+" · "+role.image.kind;
   img.loading="lazy";img.decoding="async";
   img.referrerPolicy="no-referrer";
   if(role.image.crop){
     const [w,h,x,y,cw,ch]=role.image.crop;
     frame.classList.add("cropped");
     img.style.width=w/cw*100+"%";img.style.height=h/ch*100+"%";
     img.style.left=-x/cw*100+"%";img.style.top=-y/ch*100+"%";
   }
   img.addEventListener("load",()=>{frame.hidden=false;missing.hidden=true;});
   img.addEventListener("error",()=>{frame.remove();missing.hidden=false;});
   frame.append(img);art.append(frame);img.src=role.image.url;
 }
 const heading=element("h3","role-name",role.name);
 const body=element("div","skill-body");
 body.append(element("p","",role.skill));
 body.tabIndex=0;body.setAttribute("role","region");body.setAttribute("aria-label",role.name+"的技能");
 node.append(art,heading,body);return node;
}
function renderCards(roles){
 const root=$("role-grid");root.replaceChildren();
 const grouped=new Map();
 for(const role of roles){if(!grouped.has(role.group))grouped.set(role.group,[]);grouped.get(role.group).push(role);}
 for(const [group,items] of grouped){
   const section=element("section","group");
   const heading=element("h2","",group), grid=element("div","cards");
   grid.append(...items.map(card));section.append(heading,grid);root.append(section);
 }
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
  const [r,d,m]=await Promise.all([fetch("data/roles.json"),fetch("data/role-details.json"),fetch("data/catalog-display.json?v=6").catch(()=>null)]);
  if(!r.ok||!d.ok)throw new Error("数据读取失败");
  const roles=await r.json(),details=await d.json();const media=m?.ok?await m.json():{};state.catalog=makeCatalog(roles,details,media);
  const id=new URLSearchParams(location.search).get("role");
  if(id){const original=roles.find(x=>x.id===id);const selected=state.catalog.find(x=>x.id===(original?.canonicalId||id));if(selected){state.group=selected.group;$("search").value=selected.name;}}
  state.loaded=true;renderFilters();render();
 }catch(error){
  $("result-count").textContent="角色资料加载失败，请刷新页面重试。";
  console.error(error);
 }
}
init();
