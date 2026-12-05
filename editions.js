const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
 "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[char]));
let editions = [];
let roles = [];
let sources = [];

function roleLink(id, cardCount, originalName, rulebookPage) {
 const role = roles.find((item) => item.id === id);
 if (!role) return "";
 const sourceNote = originalName || role.kind || "角色";
 const pageNote = Number.isInteger(rulebookPage) ? ' · 规则书第' + rulebookPage + '页' : '';
 return '<a class="edition-role-link" href="role.html?id=' + encodeURIComponent(id) + '">' +
   '<span>' + escapeHTML(role.name) + '</span><small>' + escapeHTML(sourceNote + pageNote) + '</small>' +
   (Number.isInteger(cardCount) ? '<em>×' + cardCount + '</em>' : '') + '</a>';
}
function sourceLink(id) {
 const source = sources.find((item) => item.id === id);
 if (!source) return "";
 return '<a class="edition-source-link" href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">' +
   escapeHTML(source.name) + ' ↗</a>';
}
function renderRoleGroups(item) {
 if (!item.roleGroups?.length) return '<div class="edition-unmapped">角色清单尚未逐项映射，暂不展示猜测名单。</div>';
 return item.roleGroups.map((group) =>
  '<div class="edition-role-group"><strong>' + escapeHTML(group.label) +
  (Number.isInteger(group.cardCount) ? '<small>' + group.ids.length + '种角色 · ' + group.cardCount + '张</small>' : '') +
  '</strong><div class="edition-role-list">' +
  group.ids.map((id) => roleLink(id, item.cardCounts?.[id], item.cardBreakdown?.find((row) => row.roleId === id)?.originalName, item.cardBreakdown?.find((row) => row.roleId === id)?.rulebookPage)).join("") + '</div></div>'
 ).join("");
}
function renderCardComposition(item) {
 if (!Number.isInteger(item.distinctRoleCount) || !Number.isInteger(item.roleCardCount)) return "";
 return '<div class="edition-composition">' +
  '<div><span>不同角色</span><strong>' + item.distinctRoleCount + '<small>种</small></strong></div>' +
  '<div><span>角色牌数量</span><strong>' + item.roleCardCount + '<small>张</small></strong></div>' +
  (item.customBlankCardMentioned ? '<p>规则书另提到' + item.customBlankCardMentioned + '张自定义空白角色卡；是否计入盒装28张总数尚未明确。</p>' : '') +
 '</div>';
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
 return '<article class="edition-card">' +
  '<div class="edition-card-top"><span class="edition-number">EDITION / ' + String(editions.indexOf(item)+1).padStart(2,"0") + '</span><span class="edition-type">' + escapeHTML(category) + '</span></div>' +
  '<div class="edition-card-title"><h3>' + escapeHTML(item.name) + '</h3><span>' + escapeHTML(item.year || "精选") + '</span></div>' +
  '<p class="edition-original">' + escapeHTML(item.originalName || "") + '</p>' +
  '<p class="edition-summary">' + escapeHTML(item.summary) + '</p>' +
  '<div class="edition-claims">' + renderClaims(item) + '</div>' +
  renderCardComposition(item) +
  '<div class="edition-roles"><strong>角色收录关系</strong>' + renderRoleGroups(item) + '</div>' +
  (included.length ? '<div class="edition-includes"><strong>整合内容</strong><span>' + included.map((ed)=>escapeHTML(ed.name)).join(" + ") + '</span></div>' : '') +
  '<div class="edition-card-notes"><strong>版本说明</strong><p>' + escapeHTML(item.notes || "") + '</p></div>' +
  '<div class="edition-card-footer"><span>' + escapeHTML(item.type) + '</span><div>' + (item.sourceIds || []).map(sourceLink).join("") + '</div></div>' +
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
  const [editionResponse,roleResponse,sourceResponse] = await Promise.all([
   fetch("data/editions.json"),fetch("data/roles.json"),fetch("data/sources.json")
  ]);
  if (![editionResponse,roleResponse,sourceResponse].every((response)=>response.ok)) throw new Error("版本档案加载失败");
  const data = await editionResponse.json();
  editions = data.editions || [];
  roles = await roleResponse.json();
  sources = await sourceResponse.json();
  $("#stat-editions").textContent = editions.length;
  $("#stat-expansions").textContent = editions.filter(x=>x.category==="expansion").length;
  $("#stat-compilations").textContent = editions.filter(x=>x.category==="compilation").length;
  $("#stat-special").textContent = editions.filter(x=>x.category==="special").length;
  $("#edition-counting-policy").innerHTML = (data.countingPolicy || []).map((line,index) =>
   '<div class="edition-policy-row"><span>' + String(index+1).padStart(2,"0") + '</span><p>' + escapeHTML(line) + '</p></div>'
  ).join("");
  render();
  $("#edition-search").addEventListener("input",render);
  $("#edition-category").addEventListener("change",render);
 } catch(error) {
  $("#edition-grid").innerHTML = '<div class="edition-empty">版本档案加载失败，请刷新页面重试。</div>';
  console.error(error);
 }
}
init();