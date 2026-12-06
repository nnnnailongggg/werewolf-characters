const root = document.getElementById("role-detail-root");
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const factionLabel = (value = "") => value.replace("阵营", "").replace("特殊/", "");
const getSaved = () => new Set(JSON.parse(localStorage.getItem("werewolf-saved") || "[]"));

function isVisualReferenceSource(source = {}) {
  const mediaType = String(source.mediaType || "");
  const textualMediaTypes = new Set(["tournament-video-index","community-wiki-index"]);
  if (mediaType) return !textualMediaTypes.has(mediaType);
  const sourceType = String(source.type || "");
  const sourceUrl = String(source.url || "");
  return /(图片|卡图|照片|插画|图像|组件图|卡面|立绘)/.test(sourceType)
    || /\.(?:png|jpe?g|webp|gif|svg)(?:[?#]|$)/i.test(sourceUrl);
}


function section(title, content, wide = false) {
  const hasContent = Boolean(content);
  return '<section class="detail-section' + (wide ? ' wide' : '') + (!hasContent ? ' pending' : '') + '">' +
    '<h2>' + escapeHTML(title) + '</h2>' +
    '<p>' + escapeHTML(hasContent ? content : '待补充：目前没有足够可靠的原始规则资料，暂不推测。') + '</p></section>';
}

function rulebookVerificationPanel(detail, sources) {
  const audit = detail.rulebookVerification;
  if (!audit || audit.status !== "official-verified") return "";
  const source = sources.find((item) => item.id === audit.sourceId);
  const pages = (audit.printedPages || []).map((page) => "p." + page).join(", ");
  return '<section class="rulebook-verification-panel">' +
    '<div class="rulebook-verification-top"><strong>官方规则书已核验</strong><span>OFFICIAL RULE VERIFIED</span></div>' +
    '<p>' + escapeHTML(audit.note || "已对照对应版本的官方规则书核验。") + '</p>' +
    '<div class="rulebook-verification-meta"><span>' + escapeHTML(audit.editionLabel || audit.editionId || "") +
    (pages ? ' · 印刷页码 ' + escapeHTML(pages) : '') + '</span>' +
    (source ? '<a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">打开官方规则书 ↗</a>' : '') +
    '</div></section>';
}

function communityVerificationPanel(detail, sources) {
  const audit = detail.communityVerification;
  if (!audit || audit.status !== "community-reported") return "";
  const refs = (audit.sourceIds || [])
    .map((id) => sources.find((item) => item.id === id))
    .filter(Boolean).filter((source) => !isVisualReferenceSource(source));
  return '<section class="community-verification-panel">' +
    '<div class="community-verification-top"><strong>社区资料记载</strong><span>COMMUNITY REPORTED · NOT OFFICIAL</span></div>' +
    '<p>' + escapeHTML(audit.note || "本条依据社区整理资料记录，不等同于出版方官方规则书核验。") + '</p>' +
    (refs.length ? '<div class="community-verification-sources">' + refs.map((source) =>
      '<a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">' +
      escapeHTML(source.name) + ' ↗</a>'
    ).join("") + '</div>' : '') +
    '</section>';
}
const appearanceLabels = {
 "first-introduction":"首次引入",
 "historical-rulebook-entry":"历史规则书收录",
 "cross-edition-reprint":"跨盒装再收录",
 "new-moon-bonus-card":"《新月》奖励卡",
 "new-moon-bonus-public-position":"《新月》奖励公开职位",
 "public-profession-or-marker":"公开职业/标记",
 "compilation-included":"合集收录",
 "public-profession-marker-included":"公开职业标记并入合集",
 "selected-reprint":"精选再收录",
 "new-role":"周年版新增",
 "returning-role":"既有角色再收录"
};
const componentLabels = {
 "secret-role-card":"秘密身份卡",
 "character-component":"角色组件（卡/贴纸）",
 "character-sticker":"角色贴纸",
 "historical-role-card":"历史规则书角色",
 "visible-role-marker":"公开职业标记",
 "role-card":"角色卡",
 "bonus-role-card":"奖励角色卡",
 "bonus-public-position-card":"奖励公开职位卡",
 "public-position-card":"公开职位",
 "role-tile":"角色牌块",
 "role-blazon":"角色徽章"
};
function renderRoleTimeline(role, editions, sources) {
 const entries = (editions || []).flatMap((edition) =>
  (edition.roleAppearances || []).filter((item) => item.roleId === role.id)
   .map((appearance) => ({ edition, appearance }))
 ).sort((a,b) => (a.edition.displayOrder || 999) - (b.edition.displayOrder || 999));
 if (!entries.length) return "";
 const firstId = role.millerLineage?.firstAppearanceEditionId;
 const firstEdition = editions.find((item) => item.id === firstId);
 const mechanicOrigin = role.millerLineage?.mechanicOriginEditionId
  ? editions.find((item) => item.id === role.millerLineage.mechanicOriginEditionId)
  : null;
 return '<section class="role-timeline"><div class="role-timeline-heading"><h2>版本收录轨迹 <small>EDITION HISTORY</small></h2>' +
  (firstEdition ? '<p>档案记录的首次归属：<strong>' + escapeHTML(firstEdition.name) + '</strong></p>' : '') +
  (mechanicOrigin ? '<p>机制/事件体系来源：<strong>' + escapeHTML(mechanicOrigin.name) + '</strong></p>' : '') +
  '</div><ol class="role-timeline-list">' +
  entries.map(({edition,appearance}) => {
   const origin = appearance.originEditionId ? editions.find((item) => item.id === appearance.originEditionId) : null;
   const dependency = appearance.mechanicOriginEditionId ? editions.find((item) => item.id === appearance.mechanicOriginEditionId) : null;
   const sourceNames = (appearance.sourceIds || []).slice(0,2).map((id) => sources.find((item) => item.id === id)).filter(Boolean).filter((source) => !isVisualReferenceSource(source));
   const meta = [
    appearanceLabels[appearance.relation] || "版本收录",
    componentLabels[appearance.componentType] || "组件类型待核验",
    Number.isInteger(appearance.rulebookPage) ? "规则书第" + appearance.rulebookPage + "页" : ""
   ].filter(Boolean).join(" · ");
   const count = Number.isInteger(appearance.cardCount) ? '<b class="timeline-count">×' + appearance.cardCount + '</b>' : "";
   const originText = origin && origin.id !== edition.id ? '<small>首次归属：' + escapeHTML(origin.name) + '</small>' : "";
   const dependencyText = dependency ? '<small>依赖体系：' + escapeHTML(dependency.name) + '</small>' : "";
   const note = appearance.componentNote || "";
   return '<li><div class="timeline-marker"></div><div class="timeline-entry"><div class="timeline-entry-top"><strong>' +
    escapeHTML(edition.name) + '</strong><span>' + escapeHTML(edition.year || "年份未核实") + '</span>' + count +
    '</div><p>' + escapeHTML(meta) + '</p>' + originText + dependencyText +
    (note ? '<small>' + escapeHTML(note) + '</small>' : '') +
    (sourceNames.length ? '<div class="timeline-sources">' + sourceNames.map((source) =>
     '<a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(source.name) + ' ↗</a>'
    ).join("") + '</div>' : '') + '</div></li>';
  }).join("") + '</ol></section>';
}

function renderRoleRelationships(role, relationData, allRoles, sources) {
 const nodes = new Map((relationData?.nodes || []).map((item) => [item.id, item]));
 const roleNode = nodes.get(role.id);
 const edges = (relationData?.edges || []).filter((edge) => edge.source === role.id || edge.target === role.id);
 const nodeLink = (node) => {
  if (!node) return "";
  const href = node.type === "building" ? "buildings.html#buildings"
   : node.type === "edition" ? "editions.html#edition-" + encodeURIComponent(node.editionId)
   : node.roleId ? "role.html?id=" + encodeURIComponent(node.roleId)
   : node.type === "expansion-module" ? "editions.html#edition-comparisons"
   : "relations.html?node=" + encodeURIComponent(node.id);
  return '<a href="' + escapeHTML(href) + '">' + escapeHTML(node.label) + ' ↗</a>';
 };
 const statusLabels = {verified:"规则已核验",example:"官方组合示例",conditional:"条件限制",blocked:"明确禁止/不能作用",transition:"状态转换",special:"特殊结算",catalogued:"版本收录已核验",candidate:"疑似对应，待核验","different-mechanism":"同名但机制不同","community-record":"社区资料记载"};
 const cards = edges.map((edge) => {
  const from = nodes.get(edge.source), to = nodes.get(edge.target);
  const isSource = edge.source === role.id;
  const other = isSource ? to : from;
  const relation = edge.direction === "both" ? "与本角色的关系" : isSource ? "本角色作用于" : "作用于本角色";
  const refs = (edge.sourceIds || []).map((id) => sources.find((source) => source.id === id)).filter(Boolean).filter((source) => !isVisualReferenceSource(source));
  return '<article class="role-relation-card"><div class="role-relation-card-top"><strong>' +
   escapeHTML(edge.label) + '</strong><span class="role-relation-status status-' + escapeHTML(edge.status) + '">' +
   escapeHTML(statusLabels[edge.status] || edge.status) + '</span></div><div class="role-relation-target">' +
   '<small>' + escapeHTML(relation) + '</small>' + nodeLink(other) + '</div><p>' +
   escapeHTML(edge.description) + '</p><div class="role-relation-foot"><small>' +
   escapeHTML(edge.pages || "") + '</small>' + refs.map((source) =>
    '<a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">' +
    escapeHTML(source.name) + ' ↗</a>'
   ).join("") + '</div></article>';
 }).join("");
 const graphTarget = roleNode ? "relations.html?node=" + encodeURIComponent(role.id) : "relations.html";
 return '<section class="role-relations-section"><div class="role-relations-heading"><div><h2>关联规则与角色 <small>RULE RELATIONSHIPS</small></h2>' +
  '<p>' + (roleNode ? '本角色在已核验规则中的直接关联。' : '本角色目前尚无已收录的直接关系。') +
  ' 未列出的组合不代表不兼容。</p></div><a href="' + escapeHTML(graphTarget) +
  '">在关系图谱中查看 ↗</a></div>' +
  (cards ? '<div class="role-relations-grid">' + cards + '</div>' :
   '<div class="role-relations-empty">暂未找到有足够来源支持的直接关系。可以在关系图谱中查看其他已核验关系。</div>') +
  '</section>';
}

function renderRoleOriginAudit(role, originAudit, sources) {
 const item = originAudit?.roleAudits?.find((entry) => entry.roleId === role.id);
 if (!item) return "";
 const refs = (item.sourceIds || []).map((id) => sources.find((source) => source.id === id)).filter(Boolean).filter((source) => !isVisualReferenceSource(source));
 const wolf = originAudit.wolfBrothers || {};
 const isWolfComponent = (wolf.componentRoleIds || []).includes(role.id);
 const isWolfComposite = wolf.compositeRoleId === role.id;
 const wolfNote = isWolfComponent || isWolfComposite
  ? '<div class="role-origin-wolf-note"><strong>狼兄弟关系说明</strong><p>' + escapeHTML(wolf.distinction || "") +
    '</p><a href="relations.html?node=' + encodeURIComponent(role.id) + '">在关系图谱中查看组合关系 ↗</a></div>'
  : "";
 return '<section class="role-origin-audit-panel"><div class="role-origin-audit-top"><div><span>ORIGIN AUDIT / 来源归属核验</span>' +
  '<strong>' + escapeHTML(item.label || role.originLabel || "来源归属待核验") + '</strong></div>' +
  '<em>' + escapeHTML(item.status || "待核验") + '</em></div>' +
  '<p>' + escapeHTML(item.note || role.originNote || "") + '</p>' +
  (item.claimedLabel ? '<small class="role-origin-claimed">原资料称谓：' + escapeHTML(item.claimedLabel) + '</small>' : "") +
  '<div class="role-origin-audit-sources">' + refs.map((source) =>
   '<a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">' +
   escapeHTML(source.name) + ' ↗</a>'
  ).join("") + '</div>' + wolfNote +
  '<a class="role-origin-graph-link" href="relations.html?node=' + encodeURIComponent(role.id) +
  '">查看本角色的来源与对应关系 ↗</a></section>';
}

function render(role, detail, allRoles, sources, editions, relationData, originAudit) {
  const aliases = (role.aliases || []).join("、");
  const sourceIds = [...new Set([...(role.sourceIds || []), ...(detail.sourceIds || [])])];
  const sourceItems = sourceIds.map((id) => sources.find((source) => source.id === id)).filter(Boolean).filter((source) => !isVisualReferenceSource(source));
  const related = (detail.relatedRoleIds || []).map((id) => allRoles.find((item) => item.id === id)).filter(Boolean);
  const overview = detail.overview || role.summary || "角色概述待补充。";
  const favorite = getSaved().has(role.id);
  const fields = [
    section("技能机制 / ABILITY", detail.mechanism),
    section("发动时机 / TIMING", detail.timing),
    section("使用限制与特殊结算 / LIMITS", detail.limits),
    section("胜利条件 / WIN CONDITION", detail.winCondition),
    section("版本差异与核验说明 / VERSION NOTES", detail.versionNotes || role.notes, true)
  ];
  root.innerHTML =
    '<div class="role-detail-shell">' +
      '<div class="detail-content">' +
        '<div class="detail-kicker">ROLE FILE / ' + escapeHTML(role.id) + '</div>' +
        '<h1 class="detail-title">' + escapeHTML(role.name) + '</h1>' +
        (role.english ? '<p class="detail-english">' + escapeHTML(role.english) + '</p>' : '') +
        (aliases ? '<p class="detail-alias">别名：' + escapeHTML(aliases) + '</p>' : '') +
        '<div class="detail-tags">' +
          '<span class="detail-tag faction">' + escapeHTML(factionLabel(role.faction || "阵营待核验")) + '</span>' +
          '<span class="detail-tag">' + escapeHTML(role.sourceGroup || "来源待整理") + '</span>' +
          '<span class="detail-tag">' + escapeHTML(role.originLabel || role.sourcePack || "版本待核验") + '</span>' +
          '<span class="detail-tag status">' + escapeHTML(role.status || "待核验") + '</span>' +
        '</div>' +
        '<p class="detail-intro">' + escapeHTML(overview) + '</p>' +
        rulebookVerificationPanel(detail, sources) +
        communityVerificationPanel(detail, sources) +
        '<div class="detail-sections">' + fields.join("") + '</div>' +
        '<div class="detail-rule-note"><strong>阅读提示：</strong>角色技能可能因发行版本、赛事板型、平台规则或房规而变化。本档案将来源和版本分开记录；“待核验”表示尚未找到足够可靠的规则依据，不代表角色没有技能。</div>' +
        '<div class="detail-actions"><button class="detail-favorite ' + (favorite ? "saved" : "") + '" id="detail-favorite">' + (favorite ? "★ 已收藏" : "☆ 加入收藏") + '</button><a class="detail-back" href="./#catalog">返回角色列表 ↗</a></div>' +
      '</div>' +
    '</div>' +
    '<section class="detail-sources"><h2>资料来源 / REFERENCES</h2>' +
      (sourceItems.length ? '<div class="detail-source-list">' + sourceItems.map((source) =>
        '<a class="detail-source-link" href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer"><span>' + escapeHTML(source.name) + '</span><small>' + escapeHTML(source.type || "资料") + ' ↗</small></a>'
      ).join("") + '</div>' : '<p class="detail-empty-note">来源仍待补充。</p>') +
    '</section>' +
    renderRoleTimeline(role, editions, sources) +
    renderRoleOriginAudit(role, originAudit, sources) +
    renderRoleRelationships(role, relationData, allRoles, sources) +
    (related.length ? '<section class="related-section"><h2 class="related-heading">关联角色 / RELATED ROLES</h2><div class="related-list">' +
      related.map((item) => '<a class="related-link" href="role.html?id=' + encodeURIComponent(item.id) + '">' + escapeHTML(item.name) + ' ↗</a>').join("") +
    '</div></section>' : '');
  document.title = role.name + " · 狼人杀角色集";
  document.getElementById("detail-favorite").addEventListener("click", () => {
    const set = getSaved();
    if (set.has(role.id)) set.delete(role.id);
    else set.add(role.id);
    localStorage.setItem("werewolf-saved", JSON.stringify([...set]));
    const button = document.getElementById("detail-favorite");
    const nowSaved = set.has(role.id);
    button.textContent = nowSaved ? "★ 已收藏" : "☆ 加入收藏";
    button.classList.toggle("saved", nowSaved);
  });
}

async function init() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) {
    root.innerHTML = '<div class="detail-empty"><h2>没有指定角色</h2><p>请从角色图鉴中选择一张角色卡。</p><a class="detail-back" href="./#catalog">返回角色图鉴 ↗</a></div>';
    return;
  }
  try {
    const responses = await Promise.all([
      fetch("data/roles.json"),
      fetch("data/sources.json"),
      fetch("data/role-details.json"),
      fetch("data/editions.json"),
      fetch("data/role-relationships.json"),
      fetch("data/role-origin-audit.json")
    ]);
    if (responses.some((response) => !response.ok)) throw new Error("角色档案读取失败");
    const roles = await responses[0].json();
    const sources = await responses[1].json();
    const details = await responses[2].json();
    const editionData = await responses[3].json();
    const editions = editionData.editions || [];
    const relationData = await responses[4].json();
    const originAudit = await responses[5].json();
    const role = roles.find((item) => item.id === id);
    if (role && role.canonicalId) {
      location.replace("role.html?id=" + encodeURIComponent(role.canonicalId));
      return;
    }
    if (!role) {
      root.innerHTML = '<div class="detail-empty"><h2>没有找到这张角色档案</h2><p>可能是角色编号已更新。</p><a class="detail-back" href="./#catalog">返回角色图鉴 ↗</a></div>';
      return;
    }
    render(role, details[id] || {}, roles, sources, editions, relationData, originAudit);
  } catch (error) {
    root.innerHTML = '<div class="detail-empty"><h2>角色档案暂时无法加载</h2><p>请刷新页面，或返回角色图鉴重试。</p><a class="detail-back" href="./#catalog">返回角色图鉴 ↗</a></div>';
    console.error(error);
  }
}
init();