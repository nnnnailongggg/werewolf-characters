const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value = "") => String(value).replace(/[&<>"]/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
}[char]));
let data = null;
let sources = [];
let roles = [];

function sourceLinks(ids = []) {
  return ids.map((id) => sources.find((item) => item.id === id)).filter(Boolean).map((source) => {
    const rights = source.rightsStatus === "all-rights-reserved"
      ? "保留所有权利 · 仅来源链接"
      : "第三方来源 · 展示许可未核验";
    return '<span class="building-source-link"><small>' + escapeHTML(rights) + '</small><span>' +
      '<a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">来源页 ↗</a>' +
      (source.imageUrl ? ' <a href="' + escapeHTML(source.imageUrl) + '" target="_blank" rel="noopener noreferrer">直接打开原图 ↗</a>' : '') +
      '</span></span>';
  }).join("");
}

function renderCompatibilityMatrix(matrix) {
 const labels = {
  allowed:"允许叠加",incompatible:"不可同人兼任", "state-transition":"状态转换",
  "not-supported":"规则未提供",conditional:"条件限制",blocked:"不能作用",restores:"恢复能力",
  transfer:"转让/接管","special-resolution":"特殊结算"
 };
 const renderRows = (items) => (items || []).map((item) => {
  const links = (item.sourceIds || []).map(id => sources.find(s=>s.id===id)).filter(Boolean).map(s =>
   '<a href="' + escapeHTML(s.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(s.name) + ' ↗</a>'
  ).join("");
  return '<article class="compatibility-row"><div class="compatibility-row-top"><strong>' +
   escapeHTML(item.label) + '</strong><span class="compatibility-status status-' + escapeHTML(item.status) + '">' +
   escapeHTML(labels[item.status] || item.status) + '</span></div><p>' + escapeHTML(item.rule) + '</p>' +
   (item.example ? '<div class="compatibility-example"><b>示例</b> ' + escapeHTML(item.example) + '</div>' : '') +
   '<div class="compatibility-source"><small>' + escapeHTML(item.pages || "") + '</small>' + links + '</div></article>';
 }).join("");
 const transitions=(matrix.honorificTransitions||[]).map((item,index)=>
  '<article class="compatibility-transition"><span>POSITION / ' + String(index+1).padStart(2,"0") +
  '</span><p>' + escapeHTML(item.rule) + '</p>' +
  (item.sourceIds||[]).map(id=>sources.find(s=>s.id===id)).filter(Boolean).map(s=>
   '<a href="' + escapeHTML(s.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(s.name) + ' ↗</a>'
  ).join("") + '</article>'
 ).join("");
 const unresolved=(matrix.unresolved||[]).map(item=>
  '<article class="compatibility-unresolved"><strong>' + escapeHTML(item.label) + '</strong><p>' +
  escapeHTML(item.note) + '</p></article>'
 ).join("");
 $("#identity-compatibility-list").innerHTML =
  '<div class="compatibility-group"><header><h3>身份叠加规则</h3><span>STACKING RULES</span></header><div class="compatibility-grid">' +
  renderRows(matrix.stackingRules) + '</div></div>' +
  '<div class="compatibility-group"><header><h3>特殊能力互动</h3><span>ROLE INTERACTIONS</span></header><div class="compatibility-grid">' +
  renderRows(matrix.interactions) + '</div></div>' +
  '<div class="compatibility-group"><header><h3>警长与公告员职位变更</h3><span>HONORIFIC TRANSITIONS</span></header><div class="compatibility-transition-grid">' +
  transitions + '</div></div>' +
  '<div class="compatibility-group"><header><h3>规则书未明确的配对</h3><span>UNRESOLVED / NO GUESSING</span></header><div class="compatibility-unresolved-grid">' +
  unresolved + '</div></div>';
}
function renderIdentitySystem() {
 const model = data.identityModel || {};
 const layers = model.layers || [];
 $("#identity-layer-list").innerHTML = layers.map((layer) =>
  '<article class="identity-layer"><div class="identity-layer-number">' + escapeHTML(layer.number) +
  '</div><div class="identity-layer-copy"><div class="identity-layer-top"><strong>' + escapeHTML(layer.title) +
  '</strong><span>' + escapeHTML(layer.visibility) + '</span></div><p>' + escapeHTML(layer.function) +
  '</p><small>组件：' + escapeHTML(layer.component) + '</small><div class="identity-layer-examples">' +
  escapeHTML(layer.examples) + '</div></div></article>'
 ).join("");
 $("#identity-examples").innerHTML = (model.examples || []).map((example) =>
  '<article class="identity-example"><span>' + escapeHTML(example.player) + '</span><div class="identity-example-stack">' +
  '<b>' + escapeHTML(example.secret) + '</b><i>+</i><b>' + escapeHTML(example.building) + '</b><i>+</i><b>' +
  escapeHTML(example.honorific) + '</b></div><p>' + escapeHTML(example.result) + '</p></article>'
 ).join("");
 $("#honorific-grid").innerHTML = (data.honorificPositions || []).map((position) => {
  const role = roles.find((item) => item.id === position.roleId);
  return '<article class="honorific-card"><div class="honorific-card-top"><strong>' +
   escapeHTML(role?.name || position.name) + '</strong><span>' + escapeHTML(position.englishName) +
   '</span></div><small>' + escapeHTML(position.origin) + '</small><p>' + escapeHTML(position.mechanism) +
   '</p><div class="honorific-village-interaction"><b>与《村庄》的关系</b><p>' +
   escapeHTML(position.villageInteraction) + '</p></div><div class="honorific-component">' +
   escapeHTML(position.component) + '</div>' +
   (role ? '<a href="role.html?id=' + encodeURIComponent(role.id) + '">角色档案 ↗</a>' : '') +
   '<div class="honorific-sources">' + (position.sourceIds || []).map(id => sources.find(s=>s.id===id)).filter(Boolean).map(s =>
    '<a href="' + escapeHTML(s.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(s.name) + ' ↗</a>'
   ).join("") + '</div></article>';
 }).join("");
 const lifecycle = data.buildingLifecycle || {};
 $("#building-lifecycle").innerHTML =
  '<div class="lifecycle-power-grid">' + (lifecycle.powerTypes || []).map((item,index) =>
   '<article><span>POWER / ' + String(index+1).padStart(2,"0") + '</span><strong>' + escapeHTML(item.name) +
   '</strong><p>' + escapeHTML(item.description) + '</p></article>'
  ).join("") + '</div><div class="lifecycle-transition-grid">' + (lifecycle.transitions || []).map((item,index) =>
   '<article><span>STAGE / ' + String(index+1).padStart(2,"0") + '</span><strong>' + escapeHTML(item.name) +
   '</strong><p>' + escapeHTML(item.description) + '</p></article>'
  ).join("") + '</div>';
}
function renderBuildingCard(item) {
  const role = roles.find((entry) => entry.id === item.roleId);
  const tokenText = item.tokenCount + "枚 · " + item.tokenName;
  return '<article class="building-card">' +
    '<div class="building-card-top"><span class="building-index">BUILDING / ' + String(data.buildings.indexOf(item)+1).padStart(2,"0") + '</span><span class="building-power">' + escapeHTML(item.powerType) + '</span></div>' +
    '<div class="building-emblem">' + escapeHTML(item.tokenName) + '</div>' +
    '<div class="building-card-title"><h3>' + escapeHTML(item.name) + '</h3><span>' + escapeHTML(item.frenchName) + '</span></div>' +
    '<p class="building-name">建筑：' + escapeHTML(item.buildingName) + ' · ' + item.buildingCards + '张</p>' +
    '<p class="building-summary">' + escapeHTML(item.summary) + '</p>' +
    '<div class="building-mechanism"><strong>能力说明</strong><p>' + escapeHTML(item.mechanism) + '</p></div>' +
    '<div class="building-limits"><strong>限制</strong><p>' + escapeHTML(item.limits) + '</p></div>' +
    '<div class="building-card-footer"><span>' + escapeHTML(tokenText) + '</span>' +
      (role ? '<a href="role.html?id=' + encodeURIComponent(role.id) + '">完整职业档案 ↗</a>' : '') +
    '</div>' +
    (item.imageSourceIds?.length ? '<div class="building-image-links"><strong>非官方图片参考</strong>' + sourceLinks(item.imageSourceIds) + '</div>' : '') +
  '</article>';
}

function renderBuildings() {
  const query = $("#building-search").value.trim().toLowerCase();
  const power = $("#building-power").value;
  const filtered = data.buildings.filter((item) => {
    if (power !== "all" && item.powerType !== power) return false;
    const haystack = [item.name,item.frenchName,item.buildingName,item.tokenName,item.summary,item.mechanism,item.limits].join(" ").toLowerCase();
    return !query || haystack.includes(query);
  });
  $("#building-grid").innerHTML = filtered.length
    ? filtered.map(renderBuildingCard).join("")
    : '<div class="building-empty">没有找到对应建筑或职业，请更换关键词。</div>';
}

function renderVagabond() {
  const item = data.vagabond;
  const role = roles.find((entry) => entry.id === item.roleId);
  $("#vagabond-panel").innerHTML =
    '<div class="vagabond-icon">15</div><div class="vagabond-copy"><div class="eyebrow dark">NO HOUSE / VAGABOND</div>' +
    '<h3>' + escapeHTML(item.name) + ' <small>' + escapeHTML(item.frenchName) + '</small></h3>' +
    '<p>' + escapeHTML(item.summary) + '</p><p class="vagabond-limit">' + escapeHTML(item.limits) + '</p>' +
    (role ? '<a href="role.html?id=' + encodeURIComponent(role.id) + '">查看流浪汉档案 ↗</a>' : '') +
    '</div><div class="vagabond-token"><strong>' + item.tokenCount + '</strong><span>' + escapeHTML(item.tokenName) + '</span></div>';
}

function renderTokens() {
  $("#token-grid").innerHTML = data.visibleTokens.map((item) =>
    '<div class="token-item"><span class="token-quantity">' + item.quantity + '×</span><div><strong>' + escapeHTML(item.name) + '</strong><small>' + escapeHTML(item.token) + '</small></div></div>'
  ).join("");
  $("#marker-strip").innerHTML = '<div class="marker-title">额外能力标记 / POWER MARKERS</div>' +
    data.powerMarkers.map((item) => '<div class="marker-item"><strong>' + escapeHTML(item.name) + '</strong><span>' + item.quantity + '枚</span><small>' + escapeHTML(item.note) + '</small></div>').join("");
}

function renderSpecialRoles() {
  $("#special-role-grid").innerHTML = data.specialRoleIds.map((id) => {
    const role = roles.find((item) => item.id === id);
    if (!role) return "";
    return '<a class="special-role-card" href="role.html?id=' + encodeURIComponent(id) + '">' +
      '<span class="special-role-kicker">SPECIAL CHARACTER / ' + escapeHTML(id) + '</span>' +
      '<strong>' + escapeHTML(role.name) + '</strong><span>' + escapeHTML((role.aliases || []).slice(0,2).join(" / ")) + '</span>' +
      '<p>' + escapeHTML(role.summary) + '</p><small>查看完整档案 ↗</small></a>';
  }).join("");
}

function renderImageSources() {
  $("#village-image-sources").innerHTML = data.commonImageSourceIds.map((id) => sources.find((item) => item.id === id)).filter(Boolean).map((source) =>
    '<div class="village-image-source"><strong>' + escapeHTML(source.name) + '</strong><p>' + escapeHTML(source.note || "") + '</p><div>' +
    '<a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">来源页面 ↗</a>' +
    (source.imageUrl ? '<a href="' + escapeHTML(source.imageUrl) + '" target="_blank" rel="noopener noreferrer">直接打开原图 ↗</a>' : '') +
    '</div><small>未获展示许可 · 只提供外链</small></div>'
  ).join("");
}

function renderEditionNotes() {
  $("#edition-notes").innerHTML = data.editionNotes.map((note,index) =>
    '<div class="edition-note"><span>' + String(index+1).padStart(2,"0") + '</span><p>' + escapeHTML(note) + '</p></div>'
  ).join("");
}

async function init() {
  try {
    const [dataResponse,sourceResponse,roleResponse,compatibilityResponse] = await Promise.all([
      fetch("data/buildings.json"),fetch("data/sources.json"),fetch("data/roles.json"),fetch("data/identity-compatibility.json")
    ]);
    if (![dataResponse,sourceResponse,roleResponse,compatibilityResponse].every((response)=>response.ok)) throw new Error("村庄扩展资料加载失败");
    data=await dataResponse.json(); sources=await sourceResponse.json(); roles=await roleResponse.json(); const compatibility=await compatibilityResponse.json();
    $("#stat-building-cards").textContent=data.counts.buildingCards;
    $("#stat-building-types").textContent=data.counts.buildingTypes;
    $("#stat-visible-tokens").textContent=data.counts.visibleRoleTokens;
    $("#stat-special-roles").textContent=data.counts.specialCharactersIn2009Rulebook;
    renderIdentitySystem();renderCompatibilityMatrix(compatibility);renderBuildings();renderVagabond();renderTokens();renderSpecialRoles();renderImageSources();renderEditionNotes();
    $("#building-search").addEventListener("input",renderBuildings);
    $("#building-power").addEventListener("change",renderBuildings);
  } catch(error) {
    $("#building-grid").innerHTML='<div class="building-empty">建筑档案加载失败，请刷新页面重试。</div>';
    console.error(error);
  }
}
init();