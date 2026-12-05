const root = document.getElementById("role-detail-root");
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const factionLabel = (value = "") => value.replace("阵营", "").replace("特殊/", "");
const getSaved = () => new Set(JSON.parse(localStorage.getItem("werewolf-saved") || "[]"));

function section(title, content, wide = false) {
  const hasContent = Boolean(content);
  return '<section class="detail-section' + (wide ? ' wide' : '') + (!hasContent ? ' pending' : '') + '">' +
    '<h2>' + escapeHTML(title) + '</h2>' +
    '<p>' + escapeHTML(hasContent ? content : '待补充：目前没有足够可靠的原始规则资料，暂不推测。') + '</p></section>';
}

function imageCropStyle(art) {
  const rect = art.cropRect;
  if (rect && Number(rect.w) > 0 && Number(rect.h) > 0) {
    return 'left:' + (-Number(rect.x || 0) / Number(rect.w) * 100) + '%;top:' +
      (-Number(rect.y || 0) / Number(rect.h) * 100) + '%;width:' + (100 / Number(rect.w)) +
      '%;height:' + (100 / Number(rect.h)) + '%';
  }
  return 'left:' + (-(Number(art.cropX) || 0) * 100) + '%;top:' +
    (-(Number(art.cropY) || 0) * 100) + '%';
}

function isOfficialImageSource(source = {}) {
  const combined = [source.id, source.name, source.type, source.mediaType].filter(Boolean).join(" ").replace(/非官方/g, "");
  return String(source.rightsStatus || "").startsWith("official-") ||
    /官方|出版方|规则书|rulebook/i.test(combined);
}

function canDisplayCardImage(role, art, source) {
  const permitted = ["licensed", "permission-granted", "user-provided-authorized"];
  const localPath = String(art && art.localPath || "");
  return Boolean(role && art && source &&
    permitted.includes(art.rightsStatus) &&
    permitted.includes(source.rightsStatus) &&
    art.roleId === role.id &&
    art.imageType === "role-card-front" &&
    art.edition && art.language && art.credit &&
    art.verifiedAt && !Number.isNaN(Date.parse(art.verifiedAt)) &&
    localPath.startsWith("assets/cards/") &&
    !localPath.split("/").includes("..") &&
    !isOfficialImageSource(source));
}

function imageMediaTypeLabel(source) {
  const labels = {
    "group-photo": "多张角色卡合照",
    "3x3-role-art-montage": "3×3角色插画拼图",
    "role-page-image": "社区角色页图片",
    "role-illustration-catalog": "社区缓存的角色展示图索引（非完整卡面）",
    "role-detail-image-and-text": "第三方角色详情页图片与文字索引",
    "community-wiki-index": "玩家维护百科索引",
    "tournament-video-index": "赛事视频索引",
    "jcms-role-card-gallery": "京城大师赛社区身份牌图像库（42张）",
    "academic-card-sheet": "学术论文中的原版卡图拼图",
    "player-photo-sticker-sheet": "玩家实拍·圆形贴纸",
    "role-icons-overview": "角色图标总览",
    "community-photo": "社区玩家实拍",
    "player-component-photo": "玩家实拍·实体组件",
    "product-component-image": "商品组件图",
    "seller-component-photo": "卖家实拍·整盒组件"
  };
  return labels[source.mediaType] || source.type || "非官方图片线索";
}

function imageRightsLabel(source) {
  if (source.license) return source.license + " · 按许可要求署名";
  if (source.rightsStatus === "all-rights-reserved") return "保留所有权利 · 仅来源外链";
  if (source.rightsStatus === "cc-by-sa-4.0") return "CC BY-SA 4.0 · 需署名并遵守相同方式共享";
  return "展示许可未核验 · 仅来源外链";
}

function imageReferencePanel(detail, sources) {
  const refs = (detail.imageSourceIds || [])
    .map((id) => sources.find((item) => item.id === id))
    .filter((source) => source && !isOfficialImageSource(source));
  const links = refs.map((source) => {
    const meta = [
      imageMediaTypeLabel(source),
      source.uploader ? "上传者：" + source.uploader : "",
      source.author ? "作者：" + source.author : "",
      source.uploadedAt ? "上传日期：" + source.uploadedAt : ""
    ].filter(Boolean).join(" · ");
    return '<div class="image-source-item">' +
      '<span>' + escapeHTML(source.name) + '</span>' +
      '<small>' + escapeHTML(meta) + '</small>' +
      '<small>' + escapeHTML(imageRightsLabel(source)) + '</small>' +
      '<div class="image-source-actions">' +
        '<a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">来源页面 ↗</a>' +
        (source.imageUrl ? '<a href="' + escapeHTML(source.imageUrl) + '" target="_blank" rel="noopener noreferrer">站外查看原图 ↗</a>' : '') +
      '</div></div>';
  }).join("");
  const rolePage = detail.communityImagePage
    ? '<a class="image-source-item" href="' + escapeHTML(detail.communityImagePage) + '" target="_blank" rel="noopener noreferrer"><span>查看该角色的非官方社区页面</span><small>社区页面中的图片许可需逐张核对 ↗</small></a>'
    : "";
  const empty = !refs.length && !rolePage
    ? '<div class="image-source-item"><span>暂未找到符合条件的非官方图片线索</span><small>原版卡图待补；不会用 AI 图或自制卡面替代</small></div>'
    : "";
  return '<section class="image-reference-panel"><h3>非官方图片来源线索 <small>COMMUNITY IMAGE REFERENCES</small></h3>' +
    '<p>按项目要求，本栏只登记玩家实拍、桌游社区、非官方媒体和零售商等来源。非官方上传不等于开放授权；使用权未核验的图片只提供站外链接，不在本站直接嵌入或托管。</p>' +
    '<div class="image-source-list">' + links + rolePage + empty + '</div></section>';
}


function imagePreviewPanel(detail, sources) {
  const previews = [detail.imagePreview,detail.imagePreviewOverview,detail.imagePreviewPact,detail.imagePreviewNewMoon]
    .filter((item,index,array) => item && item.sourceId && array.findIndex(other => other && other.sourceId===item.sourceId && other.page===item.page)===index);
  if (!previews.length) return "";
  const items = previews.map(preview => {
    const source = sources.find(item => item.id === preview.sourceId);
    if (!source || !source.url) return "";
    const target = String(source.url).split("#")[0] + (Number.isInteger(Number(preview.page)) ? "#page=" + Number(preview.page) : "");
    return '<a class="detail-image-preview-link" href="' + escapeHTML(target) + '" target="_blank" rel="noopener noreferrer">' +
      '<strong>' + escapeHTML(preview.label || source.name) + '</strong>' +
      '<small>' + escapeHTML(source.name) + (Number.isInteger(Number(preview.page)) ? ' · PDF第' + Number(preview.page) + '页' : '') + '</small>' +
      '<p>' + escapeHTML(preview.note || source.note || "") + '</p>' +
    '</a>';
  }).join("");
  return '<section class="detail-image-preview-panel"><h3>原版插图参考 <small>RULEBOOK IMAGE REFERENCES</small></h3>' +
    '<p>以下为第三方托管规则书中的原版插图或徽章线索，不是独立实体卡正面扫描。本站只链接来源页，不复制、热链或托管图片。</p>' +
    '<div class="detail-image-preview-list">' + items + '</div></section>';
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
    .filter(Boolean);
  return '<section class="community-verification-panel">' +
    '<div class="community-verification-top"><strong>社区资料记载</strong><span>COMMUNITY REPORTED · NOT OFFICIAL</span></div>' +
    '<p>' + escapeHTML(audit.note || "本条依据社区整理资料记录，不等同于出版方官方规则书核验。") + '</p>' +
    (refs.length ? '<div class="community-verification-sources">' + refs.map((source) =>
      '<a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">' +
      escapeHTML(source.name) + ' ↗</a>'
    ).join("") + '</div>' : '') +
    '</section>';
}
function imageView(role, detail, sources) {
  const art = detail.cardImage || null;
  const source = art && art.sourceId ? sources.find((item) => item.id === art.sourceId) : null;
  const canDisplay = canDisplayCardImage(role, art, source);
  const referencePanel = imageReferencePanel(detail, sources) + imagePreviewPanel(detail, sources);
  if (!canDisplay) {
    const hasCommunityLead = (detail.imageSourceIds || []).some((id) => {
      const item = sources.find((entry) => entry.id === id);
      return item && !isOfficialImageSource(item);
    }) || Boolean(detail.communityImagePage);
    const title = hasCommunityLead ? "已找到非官方图片线索" : "原版卡图待补";
    return '<div class="detail-art missing"><strong>' + escapeHTML(title) + '</strong><small>ORIGINAL CARD IMAGE</small></div>' +
      '<p class="detail-image-note">当前线索可能是角色立绘、图标或展示图，并非完整实体卡面。未取得明确公开展示许可的图片只提供来源页或原图外链，不直接嵌入、下载或托管；本站不重绘、不 AI 重制，也不改变原卡面。</p>' +
      referencePanel;
  }
  return '<a class="detail-art" href="' + escapeHTML(art.localPath) + '" target="_blank" rel="noopener noreferrer" aria-label="打开原图">' +
    '<img src="' + escapeHTML(art.localPath) + '" alt="' + escapeHTML(role.name) + '原版卡面"></a>' +
    '<p class="detail-image-note">' + escapeHTML(art.credit || "原版卡面图，版权与署名信息见来源记录。") +
    (source ? ' <a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">查看图片来源 ↗</a>' : "") + '</p>' +
    referencePanel;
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
   const sourceNames = (appearance.sourceIds || []).slice(0,2).map((id) => sources.find((item) => item.id === id)).filter(Boolean);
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
  const refs = (edge.sourceIds || []).map((id) => sources.find((source) => source.id === id)).filter(Boolean);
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
 const refs = (item.sourceIds || []).map((id) => sources.find((source) => source.id === id)).filter(Boolean);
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
  const art = detail.cardImage || null;
  const sourceIds = [...new Set([...(role.sourceIds || []), ...(detail.sourceIds || []), ...(art ? [art.sourceId] : [])])];
  const sourceItems = sourceIds.map((id) => sources.find((source) => source.id === id)).filter(Boolean);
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
      '<aside class="detail-art-column">' + imageView(role, detail, sources) + '</aside>' +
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
    '<section class="detail-sources"><h2>规则与图片来源 / REFERENCES</h2>' +
      (sourceItems.length ? '<div class="detail-source-list">' + sourceItems.map((source) =>
        '<a class="detail-source-link" href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer"><span>' + escapeHTML(source.name) + '</span><small>' + escapeHTML(source.type || "资料") + ' ↗</small></a>'
      ).join("") + '</div>' : '<p class="detail-image-note">来源仍待补充。</p>') +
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