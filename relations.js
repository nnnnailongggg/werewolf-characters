const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
 "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[char]));
const nodeTypeLabels = {
 "secret-role":"秘密身份","public-profession":"公开建筑职业","honorific-position":"荣誉职位",
 "player-state":"公开状态","building":"建筑组件","game-mechanic":"游戏机制","expansion-module":"扩展模块","edition":"版本 / 盒装","role-record":"角色档案","role-collection":"资料子集","role-source-group":"资料体系"
};
const groupLabels = {
 identity:"身份叠加",building:"职业与建筑",office:"公共职位",state:"流浪汉与建筑流转",
 ability:"特殊能力互动",protection:"保护与免疫",module:"扩展依赖",edition:"版本收录",provenance:"角色资料归档","provenance-hierarchy":"资料体系分类","role-origin":"角色来源与对应线索"
};
const statusLabels = {
 verified:"规则已核验",example:"官方组合示例",conditional:"条件限制",blocked:"明确禁止/不能作用",
 transition:"状态转换",special:"特殊结算",catalogued:"版本收录已核验",candidate:"疑似对应，待核验","different-mechanism":"同名但机制不同","community-record":"社区资料记载"
};
const typeColors = {
 "secret-role":"#b58b63","public-profession":"#71856d","honorific-position":"#9b8358",
 "player-state":"#7f8d9a","building":"#b19c76","game-mechanic":"#8b8376","expansion-module":"#9b7c8d","edition":"#667f88","role-record":"#a08b73","role-collection":"#7b8790","role-source-group":"#586e75"
};
function isVisualReferenceSource(source = {}) {
  const mediaType = String(source.mediaType || "");
  const textualMediaTypes = new Set(["tournament-video-index","community-wiki-index"]);
  if (mediaType) return !textualMediaTypes.has(mediaType);
  const sourceType = String(source.type || "");
  const sourceUrl = String(source.url || "");
  return /(图片|卡图|照片|插画|图像|组件图|卡面|立绘)/.test(sourceType)
    || /\.(?:png|jpe?g|webp|gif|svg)(?:[?#]|$)/i.test(sourceUrl);
}

let graphData, roles=[], details={}, sources=[], buildings=[];
let selectedNodeId="role24-24";
let searchText="", activeGroup="all", activeStatus="all";
let nodeMap=new Map(), roleMap=new Map(), sourceMap=new Map(), buildingMap=new Map();

function nodeHref(node){
 if(node.type==="building") return "buildings.html#buildings";
 if(node.type==="edition") return "editions.html#edition-"+encodeURIComponent(node.editionId);
 if(node.roleId) return "role.html?id="+encodeURIComponent(node.roleId);
 if(node.type==="expansion-module") return "editions.html#edition-comparisons";
 return "relations.html?node="+encodeURIComponent(node.id);
}
function nodeDescription(node){
 if(node.type==="role-source-group"){
  return node.roleCount+"条角色档案、"+node.collectionCount+"个资料子集。该节点只表示本站当前数据库的资料分组，不代表统一规则体系或官方发行系列。";
 }
 if(node.type==="role-collection"){
  return node.roleCount+"条角色档案归入“"+node.sourcePack+"”，上级资料体系为“"+node.sourceGroup+"”。这是数据库归档分类，不代表官方版本或技能兼容。";
 }
 if(node.type==="edition"){
  const count=graphData.edges.filter(edge=>edge.target===node.id).length;
  const year=node.year?node.year+"年":"年份未单列";
  const category=({base:"基础版",expansion:"扩展",compilation:"合集/精选",special:"纪念特别版"})[node.category]||"版本";
  return year+"的"+category+"节点；当前图谱关联"+count+"条角色收录记录。合集、再版、奖励卡与新增角色分别保留原始收录类型。";
 }
 if(node.type==="building"&&node.buildingId){
  const building=buildingMap.get(node.buildingId);
  return building ? building.summary+" "+building.mechanism : node.subtitle||"";
 }
 if(node.roleId){
  const role=roleMap.get(node.roleId), detail=details[node.roleId]||{};
  return detail.overview||role?.summary||node.subtitle||"";
 }
 if(node.id==="module-new-moon-events") return "《新月》扩展中的事件卡模块。公告员职位依赖该模块，不能把公告员计入《村庄》的建筑职业。";
 const descriptions={
  "mechanic-wolf-attack":"夜间狼人共同袭击目标的规则结算机制。",
  "mechanic-village-vote":"白天玩家投票并按规则结算淘汰的机制。",
  "mechanic-special-powers":"角色或公开职业的其他特殊能力；不能与狼袭或投票免疫混为一谈。"
 };
 return descriptions[node.id]||node.subtitle||"";
}
function filteredEdges(){
 return graphData.edges.filter(edge=>{
  if(activeGroup!=="all"&&edge.group!==activeGroup)return false;
  if(activeStatus!=="all"&&edge.status!==activeStatus)return false;
  if(!searchText)return true;
  const a=nodeMap.get(edge.source),b=nodeMap.get(edge.target);
  return [edge.label,edge.description,a?.label,b?.label,groupLabels[edge.group],statusLabels[edge.status]]
   .filter(Boolean).join(" ").toLowerCase().includes(searchText);
 });
}
function setStats(){
 $("#relation-stats").innerHTML=[
  [graphData.nodes.length,"节点"],[graphData.edges.length,"关系"],[graphData.sourceIds.length,"官方来源"]
 ].map(([value,label])=>'<div><strong>'+value+'</strong><span>'+label+'</span></div>').join("");
}
function setControls(){
 $("#relation-group").innerHTML='<option value="all">全部关系</option>'+graphData.groups.map(g=>
  '<option value="'+escapeHTML(g.id)+'">'+escapeHTML(g.label)+'</option>').join("");
 const statuses=[...new Set(graphData.edges.map(e=>e.status))];
 $("#relation-status").innerHTML='<option value="all">全部状态</option>'+statuses.map(s=>
  '<option value="'+escapeHTML(s)+'">'+escapeHTML(statusLabels[s]||s)+'</option>').join("");
 $("#relation-focus").innerHTML=graphData.nodes.slice().sort((a,b)=>{
  const ta=nodeTypeLabels[a.type]||"",tb=nodeTypeLabels[b.type]||"";
  return ta.localeCompare(tb,"zh-CN")||a.label.localeCompare(b.label,"zh-CN");
 }).map(n=>'<option value="'+escapeHTML(n.id)+'">'+escapeHTML(n.label)+' · '+escapeHTML(nodeTypeLabels[n.type]||n.type)+'</option>').join("");
 $("#relation-focus").value=selectedNodeId;
 $("#relation-legend").innerHTML=graphData.nodeTypes.map(t=>
  '<span class="relation-legend-item"><i class="relation-legend-dot" style="background:'+typeColors[t.id]+'"></i>'+escapeHTML(t.label)+'</span>'
 ).join("");
}
function edgeNodeLabel(node){return node?.label||"未知节点";}
function renderGraph(){
 const focus=nodeMap.get(selectedNodeId);
 const edges=filteredEdges().filter(e=>e.source===selectedNodeId||e.target===selectedNodeId);
 if(!focus||!edges.length){
  $("#relationship-graph").outerHTML='<div class="relation-graph-empty" id="relationship-graph">当前筛选条件下没有该节点的直接关系。请调整筛选或选择其他节点。</div>';
  return;
 }
 if(!$("#relationship-graph")){
  $("#relation-graph-scroll").innerHTML='<svg id="relationship-graph" role="img" aria-label="当前节点的角色关系网络"></svg>';
 }
 const left=[],right=[];
 const remember=(list,node)=>{if(node&&!list.some(x=>x.id===node.id))list.push(node);};
 edges.forEach(edge=>{
  const isSource=edge.source===selectedNodeId;
  const neighbor=nodeMap.get(isSource?edge.target:edge.source);
  if(edge.direction==="both"||isSource)remember(right,neighbor);
  else remember(left,neighbor);
 });
 const rowGap=88, height=Math.max(410,Math.max(left.length,right.length)*rowGap+95);
 const centerY=height/2, center={x:390,y:centerY-31,w:220,h:62};
 const positions=new Map([[selectedNodeId,{...center}]]);
 const place=(list,x,w)=>{
  if(!list.length)return;
  const top=45,bottom=height-45;
  list.forEach((node,i)=>{
   const y=list.length===1?centerY:top+i*(bottom-top)/(list.length-1);
   positions.set(node.id,{x,y:y-28,w,h:56});
  });
 };
 place(left,25,230);place(right,745,230);
 const lines=edges.map(edge=>{
  const source=positions.get(edge.source),target=positions.get(edge.target);
  if(!source||!target)return "";
  const sx=source.x+(edge.source===selectedNodeId?source.w:source.w);
  const tx=target.x;
  const sy=source.y+source.h/2,ty=target.y+target.h/2;
  const blocked=edge.status==="blocked",example=edge.status==="example",transition=edge.status==="transition"||edge.status==="special";
  const candidate=edge.status==="candidate",different=edge.status==="different-mechanism",community=edge.status==="community-record";
  const klass=blocked?"edge-blocked":example?"edge-example":transition?"edge-transition":candidate?"edge-candidate":different?"edge-different":community?"edge-community":"";
  const marker=edge.direction==="both"?"":" marker-end=\"url(#relation-arrow)\"";
  const midX=(sx+tx)/2,midY=(sy+ty)/2;
  return '<g><path class="graph-edge '+klass+'" d="M '+sx+' '+sy+' L '+tx+' '+ty+'"'+marker+'/>' +
   '<text class="graph-edge-label" x="'+midX+'" y="'+(midY-5)+'">'+escapeHTML(edge.label)+'</text></g>';
 }).join("");
 const renderNode=(node)=>{
  const p=positions.get(node.id);if(!p)return "";
  const selected=node.id===selectedNodeId;
  const fill=selected?"#34483c":typeColors[node.type]||"#8b8376";
  const bg=selected?"#34483c":"#faf9f4";
  const stroke=selected?"#34483c":fill;
  return '<g class="graph-node '+(selected?"selected":"")+'" data-node-id="'+escapeHTML(node.id)+'" role="button" tabindex="0" aria-label="聚焦'+escapeHTML(node.label)+'">' +
   '<rect x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+p.h+'" rx="2" fill="'+bg+'" stroke="'+stroke+'"/>' +
   '<rect x="'+p.x+'" y="'+p.y+'" width="4" height="'+p.h+'" fill="'+fill+'" stroke="none"/>' +
   '<text class="graph-node-type" x="'+(p.x+14)+'" y="'+(p.y+15)+'">'+escapeHTML(nodeTypeLabels[node.type]||node.type)+'</text>' +
   '<text class="graph-node-title" x="'+(p.x+14)+'" y="'+(p.y+34)+'">'+escapeHTML(Array.from(node.label).length>14?Array.from(node.label).slice(0,13).join("")+"…":node.label)+'</text>' +
   '<text class="graph-node-subtitle" x="'+(p.x+14)+'" y="'+(p.y+48)+'">'+escapeHTML((node.subtitle||"").slice(0,30))+'</text>' +
   '</g>';
 };
 const svg='<svg id="relationship-graph" viewBox="0 0 1000 '+height+'" role="img" aria-label="'+escapeHTML(focus.label)+'的直接关系网络">' +
  '<defs><marker id="relation-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6" fill="none" stroke="#a69b84" stroke-width="1"/></marker></defs>' +
  '<text x="25" y="22" fill="#a09786" font-size="9" font-family="DM Mono">INCOMING / 作用于当前节点</text>' +
  '<text x="745" y="22" fill="#a09786" font-size="9" font-family="DM Mono">OUTGOING / 当前节点作用于</text>' +
  lines+left.map(renderNode).join("")+right.map(renderNode).join("")+renderNode(focus)+'</svg>';
 $("#relation-graph-scroll").innerHTML=svg;
 const svgRoot=$("#relationship-graph");
 svgRoot.querySelectorAll("[data-node-id]").forEach(el=>{
  const choose=()=>setFocus(el.getAttribute("data-node-id"));
  el.addEventListener("click",choose);
  el.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();choose();}});
 });
}
function renderFocusPanel(){
 const node=nodeMap.get(selectedNodeId);
 if(!node){$("#relation-focus-panel").innerHTML='<div class="relation-empty">未找到该节点。</div>';return;}
 const role=node.type==="building"?null:(node.roleId?roleMap.get(node.roleId):null);
 const edges=filteredEdges().filter(e=>e.source===node.id||e.target===node.id);
 const meta=[nodeTypeLabels[node.type],node.subtitle].filter(Boolean).join(" · ");
 $("#relation-focus-panel").innerHTML=
  '<span class="focus-kicker">FOCUS NODE / '+escapeHTML(node.id)+'</span>'+
  '<h2 class="focus-title">'+escapeHTML(node.label)+'</h2>'+
  '<span class="focus-type">'+escapeHTML(meta)+'</span>'+
  '<p class="focus-description">'+escapeHTML(nodeDescription(node))+'</p>'+
  '<div class="focus-meta">直接关联：'+edges.length+' 条<br>角色编号：'+escapeHTML(node.roleId||"非角色节点")+'</div>'+
  (role?'<a class="focus-link" href="role.html?id='+encodeURIComponent(role.id)+'">打开角色档案 ↗</a>':
   '<a class="focus-link" href="'+escapeHTML(nodeHref(node))+'">打开相关页面 ↗</a>');
}
function renderEdgeList(){
 const edges=filteredEdges();
 $("#relation-result-count").textContent=edges.length+" / "+graphData.edges.length+" 条关系";
 if(!edges.length){$("#relation-list").innerHTML='<div class="relation-empty">没有符合筛选条件的关系。</div>';return;}
 $("#relation-list").innerHTML=edges.map(edge=>{
  const a=nodeMap.get(edge.source),b=nodeMap.get(edge.target);
  const sourcesForEdge=(edge.sourceIds||[]).map(id=>sourceMap.get(id)).filter(Boolean).filter(source=>!isVisualReferenceSource(source));
  return '<article class="relation-card"><div class="relation-card-top"><strong>'+escapeHTML(edge.label)+'</strong>' +
   '<span class="relation-status status-'+escapeHTML(edge.status)+'">'+escapeHTML(statusLabels[edge.status]||edge.status)+'</span></div>' +
   '<div class="relation-card-route"><button type="button" data-focus-node="'+escapeHTML(edge.source)+'">'+escapeHTML(edgeNodeLabel(a))+'</button>' +
   '<span>'+(edge.direction==="both"?"↔":"→")+'</span><button type="button" data-focus-node="'+escapeHTML(edge.target)+'">'+escapeHTML(edgeNodeLabel(b))+'</button></div>' +
   '<p>'+escapeHTML(edge.description)+'</p><div class="relation-card-foot"><small>'+escapeHTML(groupLabels[edge.group]||edge.group)+' · '+escapeHTML(edge.pages||"")+'</small>' +
   '<span>'+sourcesForEdge.map(s=>'<a href="'+escapeHTML(s.url)+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(s.name)+' ↗</a>').join(" · ")+'</span></div></article>';
 }).join("");
 $("#relation-list").querySelectorAll("[data-focus-node]").forEach(button=>button.addEventListener("click",()=>setFocus(button.dataset.focusNode)));
}
function setFocus(id){
 if(!nodeMap.has(id))return;
 selectedNodeId=id;
 $("#relation-focus").value=id;
 const url=new URL(location.href);url.searchParams.set("node",id);history.replaceState(null,"",url);
 renderGraph();renderFocusPanel();renderEdgeList();
}
function refresh(){
 renderGraph();renderFocusPanel();renderEdgeList();
}
async function init(){
 try{
  const [graphResponse,rolesResponse,detailsResponse,sourcesResponse,buildingsResponse]=await Promise.all([
   fetch("data/role-relationships.json"),fetch("data/roles.json"),fetch("data/role-details.json"),
   fetch("data/sources.json"),fetch("data/buildings.json")
  ]);
  if([graphResponse,rolesResponse,detailsResponse,sourcesResponse,buildingsResponse].some(r=>!r.ok))throw new Error("关系图谱数据加载失败");
  graphData=await graphResponse.json();roles=await rolesResponse.json();details=await detailsResponse.json();
  sources=await sourcesResponse.json();const buildingData=await buildingsResponse.json();buildings=buildingData.buildings||[];
  nodeMap=new Map(graphData.nodes.map(n=>[n.id,n]));roleMap=new Map(roles.map(r=>[r.id,r]));
  sourceMap=new Map(sources.map(s=>[s.id,s]));buildingMap=new Map(buildings.map(b=>[b.id,b]));
  const params=new URLSearchParams(location.search);
  const requested=params.get("node")||params.get("roleId");
  if(requested&&nodeMap.has(requested))selectedNodeId=requested;
  else if(requested&&roles.some(r=>r.id===requested)&&nodeMap.has(requested))selectedNodeId=requested;
  else if(!nodeMap.has(selectedNodeId))selectedNodeId=graphData.nodes[0]?.id;
  setStats();setControls();
  $("#relation-search").addEventListener("input",event=>{searchText=event.target.value.trim().toLowerCase();refresh();});
  $("#relation-group").addEventListener("change",event=>{activeGroup=event.target.value;refresh();});
  $("#relation-status").addEventListener("change",event=>{activeStatus=event.target.value;refresh();});
  $("#relation-focus").addEventListener("change",event=>setFocus(event.target.value));
  refresh();
 }catch(error){
  document.querySelector(".relations-workspace").innerHTML='<div class="relation-empty">关系图谱暂时无法加载，请刷新页面后重试。</div>';
  console.error(error);
 }
}
init();
