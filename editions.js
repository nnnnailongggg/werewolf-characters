const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
 "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[char]));
let editions = [];
let roles = [];
let sources = [];
let comparisons = [];
let originAudit = null;

const appearanceLabels = {
 "first-introduction":"首次引入","historical-rulebook-entry":"历史规则书收录",
 "cross-edition-reprint":"跨盒装再收录","new-moon-bonus-card":"《新月》奖励卡",
 "new-moon-bonus-public-position":"奖励公开职位","public-profession-or-marker":"公开职业/标记",
 "compilation-included":"合集收录","public-profession-marker-included":"公开职业标记并入合集",
 "selected-reprint":"精选再收录","new-role":"周年版新增","returning-role":"既有角色再收录"
};
const componentLabels = {
 "secret-role-card":"秘密身份卡","character-component":"角色组件",
 "character-sticker":"角色贴纸","historical-role-card":"历史规则书角色",
 "visible-role-marker":"公开标记","role-card":"角色卡",
 "bonus-role-card":"奖励角色卡","bonus-public-position-card":"公开职位卡",
 "public-position-card":"公开职位","role-tile":"角色牌块","role-blazon":"角色徽章"
};
function roleLink(id, item) {
 const role = roles.find((entry) => entry.id === id);
 if (!role) return "";
 const appearance = item.roleAppearances?.find((entry) => entry.roleId === id);
 const breakdown = item.cardBreakdown?.find((entry) => entry.roleId === id);
 const originalName = appearance?.originalName || breakdown?.originalName || role.kind || "角色";
 const relation = appearanceLabels[appearance?.relation] || "";
 const component = componentLabels[appearance?.componentType] || "";
 const origin = appearance?.originEditionId ? editions.find((entry) => entry.id === appearance.originEditionId) : null;
 const dependency = appearance?.mechanicOriginEditionId ? editions.find((entry) => entry.id === appearance.mechanicOriginEditionId) : null;
 const page = appearance?.rulebookPage || breakdown?.rulebookPage;
 const notes = [originalName,relation,component,origin && origin.id !== item.id ? "原始归属："+origin.name : "",dependency ? "依赖："+dependency.name : "",Number.isInteger(page) ? "规则书第"+page+"页" : ""].filter(Boolean).join(" · ");
 const count = appearance?.cardCount ?? breakdown?.cardCount ?? item.cardCounts?.[id];
 return '<a class="edition-role-link" href="role.html?id=' + encodeURIComponent(id) + '">' +
   '<span>' + escapeHTML(role.name) + '</span><small>' + escapeHTML(notes) + '</small>' +
   (Number.isInteger(count) ? '<em>×' + count + '</em>' : '') + '</a>';
}
function isVisualReferenceSource(source = {}) {
  const mediaType = String(source.mediaType || "");
  const textualMediaTypes = new Set(["tournament-video-index","community-wiki-index"]);
  if (mediaType) return !textualMediaTypes.has(mediaType);
  const sourceType = String(source.type || "");
  const sourceUrl = String(source.url || "");
  return /(图片|卡图|照片|插画|图像|组件图|卡面|立绘)/.test(sourceType)
    || /\.(?:png|jpe?g|webp|gif|svg)(?:[?#]|$)/i.test(sourceUrl);
}

function sourceLink(id) {
 const source = sources.find((item) => item.id === id);
 if (!source || isVisualReferenceSource(source)) return "";
 return '<a class="edition-source-link" href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">' +
   escapeHTML(source.name) + ' ↗</a>';
}
function renderRoleGroups(item) {
 if (!item.roleGroups?.length) return '<div class="edition-unmapped">角色清单尚未逐项映射，暂不展示猜测名单。</div>';
 return item.roleGroups.map((group) =>
  '<div class="edition-role-group"><strong>' + escapeHTML(group.label) +
  (Number.isInteger(group.cardCount) ? '<small>' + group.ids.length + '种角色 · ' + group.cardCount + '张</small>' : '') +
  '</strong><div class="edition-role-list">' +
  group.ids.map((id) => roleLink(id, item)).join("") + '</div></div>'
 ).join("");
}
function renderCardComposition(item) {
 const count = Number.isInteger(item.componentCount) ? item.componentCount : item.roleCardCount;
 if (!Number.isInteger(item.distinctRoleCount) || !Number.isInteger(count)) return "";
 return '<div class="edition-composition">' +
  '<div><span>不同角色</span><strong>' + item.distinctRoleCount + '<small>种</small></strong></div>' +
  '<div><span>' + escapeHTML(item.componentCountLabel || "角色组件") + '</span><strong>' + count + '<small>' + escapeHTML(item.componentCountUnit || "件") + '</small></strong></div>' +
  (item.customBlankCardMentioned ? '<p>规则书另提到' + item.customBlankCardMentioned + '张自定义空白角色卡；是否计入盒装总数尚未明确。</p>' : '') +
 '</div>';
}
function renderComponentInventory(item) {
 if (!item.componentInventory?.length) return "";
 return '<div class="edition-inventory"><strong>组件清单 <small>COMPONENT INVENTORY</small></strong><div class="edition-inventory-list">' +
  item.componentInventory.map((component) => {
   const amount = Number.isInteger(component.count) ? '<b>' + component.count + ' ' + escapeHTML(component.unit || "") + '</b>' : '<b>数量未单列</b>';
   const sourceNames = (component.sourceIds || []).map((id) => sources.find((source) => source.id === id)).filter(Boolean).filter((source) => !isVisualReferenceSource(source));
   return '<div class="edition-inventory-row"><span>' + escapeHTML(component.label) + '</span>' + amount +
    (component.note ? '<small>' + escapeHTML(component.note) + '</small>' : '') +
    (sourceNames.length ? '<div>' + sourceNames.map((source) => '<a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(source.name) + ' ↗</a>').join("") + '</div>' : '') +
   '</div>';
  }).join("") + '</div></div>';
}
function renderCardInventoryGroups(item) {
 if (!item.cardInventoryGroups?.length) return "";
 const groups = item.cardInventoryGroups.map((group) => {
  const cards = (group.cards || []).map((card) => {
   const role = roles.find((entry) => entry.id === card.roleId);
   if (!role) return "";
   return '<a class="edition-card-manifest-item" href="role.html?id=' + encodeURIComponent(card.roleId) + '">' +
    '<span><b>' + escapeHTML(role.name) + '</b><small>' + escapeHTML(card.originalName || "") +
    ' · 规则书第' + escapeHTML(card.page) + '页' +
    (card.note ? ' · ' + escapeHTML(card.note) : '') + '</small></span>' +
    '<em>×' + escapeHTML(card.count) + '</em></a>';
  }).join("");
  return '<section class="edition-card-manifest-group"><header><strong>' + escapeHTML(group.label) +
   '<small>' + escapeHTML(group.originalLabel || "") + '</small></strong><em>' +
   escapeHTML(group.roleCount) + '种 · ' + escapeHTML(group.cardCount) + '张</em></header>' +
   '<div class="edition-card-manifest-list">' + cards + '</div></section>';
 }).join("");
 const excluded = (item.excludedComponents || []).map((component) =>
  '<div class="edition-card-manifest-excluded"><strong>不计入47张角色卡：' + escapeHTML(component.name) +
  '（' + escapeHTML(component.originalName || "") + '）</strong><span>' + escapeHTML(component.count) +
  ' ' + escapeHTML(component.unit || "件") + ' · 规则书第' + escapeHTML(component.rulebookPage) +
  '页。' + escapeHTML(component.note || "") + '</span></div>'
 ).join("");
 return '<div class="edition-card-manifest"><div class="edition-card-manifest-heading"><strong>47张角色卡逐项清单</strong>' +
  '<span>' + escapeHTML(item.cardInventorySummary?.uniqueRoleCount || 33) + '种角色 / ' +
  escapeHTML(item.cardInventorySummary?.totalCards || 47) + '张卡 / ' +
  escapeHTML(item.cardInventorySummary?.groupCount || item.cardInventoryGroups.length) + '组</span></div>' +
  '<div class="edition-card-manifest-grid">' + groups + '</div>' + excluded +
  '<div class="edition-card-manifest-sources">' +
  (item.cardInventorySummary?.sourceIds || []).map(sourceLink).join("") + '</div></div>';
}
function renderComparisonRole(roleItem) {
 const role = roles.find((entry) => entry.id === roleItem.roleId);
 if (!role) return "";
 const page = roleItem.page ? " · 规则书第" + roleItem.page + "页" : "";
 return '<a class="edition-comparison-role" href="role.html?id=' + encodeURIComponent(roleItem.roleId) + '">' +
  '<span><b>' + escapeHTML(role.name) + '</b><small>' + escapeHTML(roleItem.originalName || "") +
  ' · ' + escapeHTML(roleItem.roleType || "角色") + page + '</small></span>' +
  '<span class="edition-comparison-role-arrow">↗</span></a>';
}
function renderComparison(item) {
 const base = editions.find((entry) => entry.id === item.baseEditionId);
 const expansion = editions.find((entry) => entry.id === item.expansionEditionId);
 const stats = item.stats || [
  {label:"基础版角色牌",value:"24",unit:"张"},
  {label:"新月事件卡",value:String(item.eventCardSystem?.totalCards || 36),unit:"张"},
  {label:"新增角色",value:String(item.newRoles?.length || 5),unit:"种"},
  {label:"玩法变体",value:"9 / 8",unit:"种口径"}
 ];
 const statHtml = stats.map((stat) => '<div class="edition-comparison-stat"><span>' + escapeHTML(stat.label) +
  '</span><strong>' + escapeHTML(stat.value) + '<small>' + escapeHTML(stat.unit || "") + '</small></strong></div>').join("");
 const differences = (item.differences || []).map((entry) =>
  '<article class="edition-comparison-difference"><header><strong>' + escapeHTML(entry.topic) +
  '</strong><span>' + escapeHTML(entry.classification || "") + '</span></header>' +
  '<div class="edition-comparison-columns"><div><small>' + escapeHTML(base?.name || "基础版") +
  '</small><p>' + escapeHTML(entry.base) + '</p></div><div><small>' + escapeHTML(expansion?.name || "扩展") +
  '</small><p>' + escapeHTML(entry.newMoon || entry.expansion || "") + '</p></div></div>' +
  '<footer>' + (entry.printedPages ? '<span>' + escapeHTML(entry.printedPages) + '</span>' : '') +
  '<div>' + (entry.sourceIds || []).map(sourceLink).join("") + '</div></footer></article>'
 ).join("");
 const newRoles = (item.newRoles || []).map(renderComparisonRole).join("");
 const variants = (item.variants || []).map((entry) =>
  '<article class="edition-variant"><div class="edition-variant-number">' + String(entry.number).padStart(2,"0") +
  '</div><div><header><strong>' + escapeHTML(entry.title) + '</strong><span>' + escapeHTML(entry.category) +
  '</span></header><p>' + escapeHTML(entry.description) + '</p><small>规则书第' + escapeHTML(entry.page) + '页</small></div></article>'
 ).join("");
 const event = item.eventCardSystem || {};
 const eventTypes = (event.effectTypes || []).map(type => '<span>' + escapeHTML(type) + '</span>').join("");
 const order = (item.newMoonCallOrder || []).map((step,index) =>
  '<li><em>' + String(index+1).padStart(2,"0") + '</em><span>' + escapeHTML(step) + '</span></li>'
 ).join("");
 const bonus = (item.bonusCharacters || []).map((entry) => {
  const role = roles.find(r=>r.id===entry.roleId);
  return '<div class="edition-bonus-role"><strong>' + escapeHTML(role?.name || entry.name) +
   '<small>' + escapeHTML(entry.kind) + '</small></strong><p>' + escapeHTML(entry.dependency) +
   '</p><div>' + (entry.sourceIds || []).map(sourceLink).join("") + '</div></div>';
 }).join("");
 const countClaims = (item.sourceClaims || item.variantCountClaims || []).map((claim) =>
  '<div class="edition-count-claim"><strong>' + escapeHTML(claim.value) + '</strong><p>' +
  escapeHTML(claim.note) + '</p><div>' + (claim.sourceIds || []).map(sourceLink).join("") + '</div></div>'
 ).join("");
 const cautions = (item.cautions || []).map(note => '<li>' + escapeHTML(note) + '</li>').join("");
 const section = (title,eyebrow,body) => body ? '<section class="edition-comparison-block"><header><h4>' +
  escapeHTML(title) + '</h4><span>' + escapeHTML(eyebrow || "") + '</span></header>' + body + '</section>' : "";
 const rolesSection = section(item.newRolesTitle || "新月新增的五种角色",item.newRolesEyebrow || "NEW CHARACTERS",
  '<div class="edition-comparison-role-grid">' + newRoles + '</div>');
 const variantsSection = variants ? section(item.variantsTitle || "九种玩法变体","OPTIONAL VARIANTS",
  '<div class="edition-variant-grid">' + variants + '</div>') : "";
 const eventSection = event.totalCards ? section(item.eventSystemTitle || "36张事件卡如何运行","EVENT CARD SYSTEM",
  '<div class="edition-event-system"><div><strong>触发时机</strong><p>' + escapeHTML(event.startTiming) +
  '</p></div><div><strong>宣读者</strong><p>' + escapeHTML(event.reader) + '</p></div>' +
  '<div><strong>效果类别</strong><div class="edition-event-types">' + eventTypes + '</div></div>' +
  '<div><strong>新手节奏建议</strong><p>' + escapeHTML(event.beginnerPacing) + '</p></div>' +
  '<div><strong>主持人控制</strong><p>' + escapeHTML(event.moderatorControl) + '</p></div>' +
  '<div><strong>灵媒事件卡</strong><p>' + escapeHTML(event.spiritualism) + '</p></div>' +
  '<div class="edition-event-sources">' + (event.sourceIds || []).map(sourceLink).join("") + '</div></div>') : "";
 const orderSection = order ? section(item.callOrderTitle || "新月规则书的夜间唤醒顺序","NIGHT CALL ORDER",
  '<ol class="edition-call-order">' + order + '</ol>') : "";
 const bonusSection = bonus ? section(item.bonusTitle || "依赖新月事件卡的后续奖励角色","BONUS CHARACTERS",
  '<div class="edition-bonus-grid">' + bonus + '</div>') : "";
 const claimsSection = section(item.claimsTitle || "来源口径与待核验事项","SOURCE DIFFERENCES",
  '<div class="edition-count-claims">' + countClaims + '</div><ul class="edition-comparison-cautions">' + cautions + '</ul>');
 const versionLabel = item.expansionLabel || ("EXPANSION / " + (expansion?.year || ""));
 return '<article class="edition-comparison-card">' +
  '<div class="edition-comparison-intro"><div><span>COMPARISON / ' + escapeHTML(item.id) +
  '</span><h3>' + escapeHTML(item.title) + '</h3><p>' + escapeHTML(item.summary) + '</p></div>' +
  '<div class="edition-comparison-versions"><div><small>' + escapeHTML(item.baseLabel || ("BASE / " + (base?.year || ""))) + '</small><strong>' +
  escapeHTML(base?.name || "基础版") + '</strong></div><b>VS</b><div><small>' + escapeHTML(versionLabel) + '</small><strong>' +
  escapeHTML(expansion?.name || "扩展") + '</strong></div></div></div>' +
  '<div class="edition-comparison-stats">' + statHtml + '</div>' +
  '<section class="edition-comparison-block"><header><h4>核心差异</h4><span>WHAT CHANGED</span></header>' +
  '<div class="edition-comparison-difference-list">' + differences + '</div></section>' +
  rolesSection + variantsSection + eventSection + orderSection + bonusSection + claimsSection +
  '<div class="edition-comparison-footer">' + (item.sourceIds || []).map(sourceLink).join("") + '</div>' +
 '</article>';
}
function originRoleLink(id) {
 const role = roles.find((item) => item.id === id);
 if (!role) return "";
 const label = role.originLabel || role.sourcePack || role.sourceGroup || "角色档案";
 return '<a class="origin-role-link" href="role.html?id=' + encodeURIComponent(id) + '">' +
  '<span>' + escapeHTML(role.name) + '</span><small>' + escapeHTML(label) + '</small></a>';
}
function renderOriginAudit(data) {
 const root = $("#edition-origin-audit-content");
 if (!root || !data) return;
 const official = data.officialLine || {};
 const expansionCards = (official.expansionEditionIds || []).map((id,index) => {
  const edition = editions.find((item) => item.id === id);
  if (!edition) return "";
  return '<a class="origin-official-item" href="#edition-' + encodeURIComponent(id) + '">' +
   '<span>0' + (index+1) + ' / OFFICIAL EXPANSION</span><strong>' + escapeHTML(edition.name) +
   '</strong><small>' + escapeHTML(edition.originalName || "") + ' · ' + escapeHTML(edition.year || "") +
   '</small></a>';
 }).join("");
 const p = official.personnages || {};
 const groupCards = (data.communityClaims || []).map((group) => {
  const links = (group.roleIds || []).map(originRoleLink).join("");
  const refs = (group.sourceIds || []).map(sourceLink).join("");
  return '<article class="origin-community-card"><div class="origin-community-top"><span>COMMUNITY LABEL / ' +
   escapeHTML(group.claimedLabel || "") + '</span><em>' + (group.roleIds || []).length + '条档案</em></div>' +
   '<h3>' + escapeHTML(group.label) + '</h3><p class="origin-community-status">' + escapeHTML(group.status || "") +
   '</p><p>' + escapeHTML(group.note || "") + '</p><div class="origin-role-list">' + links +
   '</div><div class="origin-source-links">' + refs + '</div></article>';
 }).join("");
 const mappings = (data.identityMappings || []).map((mapping) => {
  const from = roles.find((item) => item.id === mapping.fromRoleId);
  const to = roles.find((item) => item.id === mapping.toRoleId);
  const status = mapping.status === "different-mechanism" ? "同名但机制不同" : "疑似对应，暂不合并";
  return '<article class="origin-mapping-row"><div class="origin-mapping-roles">' +
   (from ? originRoleLink(from.id) : "") + '<span>' + (mapping.status === "different-mechanism" ? "≠" : "≈") +
   '</span>' + (to ? originRoleLink(to.id) : "") + '</div><div class="origin-mapping-copy"><strong>' +
   escapeHTML(mapping.label) + '<small>' + status + '</small></strong><p>' + escapeHTML(mapping.note) +
   '</p><div class="origin-source-links">' + (mapping.sourceIds || []).map(sourceLink).join("") +
   '</div></div></article>';
 }).join("");
 const wolf = data.wolfBrothers || {};
 const components = (wolf.componentRoleIds || []).map(originRoleLink).join("");
 const composite = originRoleLink(wolf.compositeRoleId);
 const products = (official.productTypes || []).map((item) => {
  const edition = editions.find((entry) => entry.id === item.editionId);
  return '<div class="origin-product-type"><strong>' + escapeHTML(item.label) + '</strong><span>' +
   escapeHTML(edition?.name || item.editionId) + '</span><p>' + escapeHTML(item.note) + '</p></div>';
 }).join("");
 root.innerHTML =
  '<div class="origin-official-panel"><div class="origin-official-copy"><span class="origin-kicker">PUBLISHER CATALOG / OFFICIAL</span>' +
  '<h3>' + escapeHTML(official.title || "官方扩展目录") + '</h3><p>' + escapeHTML(official.note || "") +
  '</p><div class="origin-source-links">' + (official.sourceIds || []).map(sourceLink).join("") + '</div></div>' +
  '<div class="origin-official-stat"><strong>' + escapeHTML(official.officialExpansionCount || 0) +
  '</strong><span>当前官方目录列出的独立扩展</span></div><div class="origin-official-list">' + expansionCards +
  '</div><div class="origin-personnages-note"><strong>《特殊身份》产品页口径</strong><span>' +
  escapeHTML(p.newHiddenRoleCount || "—") + ' 个新增秘密身份 · ' + escapeHTML(p.characterCardCount || "—") +
  ' 张角色卡 · ' + escapeHTML(p.bonusCharacterCardCount || "—") + ' 张《新月》奖励卡</span><p>' +
  escapeHTML(p.note || "") + '</p><div class="origin-source-links">' + (p.sourceIds || []).map(sourceLink).join("") +
  '</div></div></div>' +
  '<div class="origin-product-types">' + products + '</div>' +
  '<div class="origin-section-heading"><div><span>01 / COMMUNITY ARCHIVE</span><h3>国内社区所称的三扩至六扩</h3></div>' +
  '<p>以下保留社区资料原有称谓，但不把它们当成官方盒装编号。</p></div>' +
  '<div class="origin-community-grid">' + groupCards + '</div>' +
  '<div class="origin-section-heading"><div><span>02 / IDENTITY MATCH AUDIT</span><h3>同名与疑似对应角色</h3></div>' +
  '<p>疑似对应不等于合并；同名但技能不同的记录明确保持分开。</p></div>' +
  '<div class="origin-mapping-list">' + mappings + '</div>' +
  '<div class="origin-wolf-panel"><div><span class="origin-kicker">SPECIAL CASE / WOLF BROTHERS</span>' +
  '<h3>狼兄、狼弟与狼兄弟</h3><p>' + escapeHTML(wolf.summary || "") + '</p><p>' +
  escapeHTML(wolf.distinction || "") + '</p><div class="origin-appearance-tags">' +
  (wolf.appearanceLabels || []).map(label => '<span>' + escapeHTML(label) + '</span>').join("") +
  '</div><div class="origin-source-links">' + (wolf.sourceIds || []).map(sourceLink).join("") +
  '</div></div><div class="origin-wolf-roles"><strong>两个独立角色</strong>' + components +
  '<strong>一个组合关系记录</strong>' + composite + '</div></div>';
}

function renderComparisons() {
 const root = $("#edition-comparison-list");
 if (!root) return;
 root.innerHTML = comparisons.length ? comparisons.map(renderComparison).join("") :
  '<div class="edition-empty">规则差异档案尚未建立。</div>';
}
function renderClaims(item) {
 return (item.claims || []).map((claim) =>
  '<div class="edition-claim"><div><small>' + escapeHTML(claim.label) + '</small><strong>' + escapeHTML(claim.value) + '</strong></div>' +
  '<div class="edition-claim-sources">' + (claim.sourceIds || []).map(sourceLink).join("") + '</div></div>'
 ).join("");
}
function renderCard(item) {
 const category = ({base:"基础版",expansion:"扩展",compilation:"合集 / 精选",special:"纪念特别版"})[item.category] || item.type;
 const included = (item.includedEditionIds || []).map((id) => editions.find((ed) => ed.id === id)).filter(Boolean);
 return '<article class="edition-card" id="edition-' + escapeHTML(item.id) + '">' +
  '<div class="edition-card-top"><span class="edition-number">EDITION / ' + String(editions.indexOf(item)+1).padStart(2,"0") + '</span><span class="edition-type">' + escapeHTML(category) + '</span></div>' +
  '<div class="edition-card-title"><h3>' + escapeHTML(item.name) + '</h3><span>' + escapeHTML(item.year || "精选") + '</span></div>' +
  '<p class="edition-original">' + escapeHTML(item.originalName || "") + '</p>' +
  '<p class="edition-summary">' + escapeHTML(item.summary) + '</p>' +
  '<div class="edition-claims">' + renderClaims(item) + '</div>' +
  renderCardComposition(item) +
  renderComponentInventory(item) +
  renderCardInventoryGroups(item) +
  '<div class="edition-roles"><strong>角色收录关系</strong>' + renderRoleGroups(item) + '</div>' +
  (included.length ? '<div class="edition-includes"><strong>整合内容</strong><span>' + included.map((ed)=>escapeHTML(ed.name)).join(" + ") + '</span></div>' : '') +
  '<div class="edition-card-notes"><strong>版本说明</strong><p>' + escapeHTML(item.notes || "") + '</p></div>' +
  '<div class="edition-card-footer"><span>' + escapeHTML(item.type) + '</span><div>' + (item.sourceIds || []).map(sourceLink).join("") + '</div>' +
  '<a class="edition-graph-link" href="relations.html?node=edition-' + encodeURIComponent(item.id) + '">在关系图谱中查看 ↗</a></div>' +
 '</article>';
}
function render() {
 const q = $("#edition-search").value.trim().toLowerCase();
 const category = $("#edition-category").value;
 const filtered = editions.filter((item) => {
  if (category !== "all" && item.category !== category) return false;
  const text = [item.name,item.originalName,item.type,item.summary,item.notes,...(item.claims||[]).map(x=>x.value)].join(" ").toLowerCase();
  return !q || text.includes(q);
 });
 $("#edition-grid").innerHTML = filtered.length ? filtered.map(renderCard).join("") :
  '<div class="edition-empty">没有找到对应版本，请更换关键词。</div>';
}
async function init() {
 try {
  const [editionResponse,roleResponse,sourceResponse,comparisonResponse,originAuditResponse] = await Promise.all([
   fetch("data/editions.json"),fetch("data/roles.json"),fetch("data/sources.json"),fetch("data/edition-comparisons.json"),fetch("data/role-origin-audit.json")
  ]);
  if (![editionResponse,roleResponse,sourceResponse,comparisonResponse,originAuditResponse].every((response)=>response.ok)) throw new Error("版本档案加载失败");
  const data = await editionResponse.json();
  editions = data.editions || [];
  roles = await roleResponse.json();
  sources = await sourceResponse.json();
  const comparisonData = await comparisonResponse.json();
  comparisons = comparisonData.comparisons || [];
  originAudit = await originAuditResponse.json();
  renderComparisons();
  renderOriginAudit(originAudit);
  $("#stat-editions").textContent = editions.length;
  $("#stat-expansions").textContent = editions.filter(x=>x.category==="expansion").length;
  $("#stat-compilations").textContent = editions.filter(x=>x.category==="compilation").length;
  $("#stat-special").textContent = editions.filter(x=>x.category==="special").length;
  $("#edition-counting-policy").innerHTML = (data.countingPolicy || []).map((line,index) =>
   '<div class="edition-policy-row"><span>' + String(index+1).padStart(2,"0") + '</span><p>' + escapeHTML(line) + '</p></div>'
  ).join("");
  render();
  if (location.hash) {
   const targetId = decodeURIComponent(location.hash.slice(1));
   requestAnimationFrame(() => document.getElementById(targetId)?.scrollIntoView({behavior:"smooth",block:"start"}));
  }
  $("#edition-search").addEventListener("input",render);
  $("#edition-category").addEventListener("change",render);
 } catch(error) {
  $("#edition-grid").innerHTML = '<div class="edition-empty">版本档案加载失败，请刷新页面重试。</div>';
  console.error(error);
 }
}
init();