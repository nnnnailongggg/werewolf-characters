const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const safeUrl = (value = "") => /^https?:\/\//i.test(String(value)) ? String(value) : "";
const mediaLabels = {
  "group-photo":"角色卡合照 / 拼图",
  "3x3-role-art-montage":"3×3角色插画拼图",
  "role-page-image":"社区角色页图片",
  "role-illustration-catalog":"社区缓存的角色展示图",
  "role-detail-image-and-text":"第三方角色详情页图片与文字",
  "community-wiki-index":"玩家维护百科索引",
  "tournament-video-index":"赛事视频索引",
  "jcms-role-card-gallery":"京城大师赛社区身份牌图像集",
  "unclassified-component-photo":"未分类实物组件照片",
  "ai-generated-role-illustration-gallery":"生成式身份插画图库（非实体卡面）",
  "academic-card-sheet":"学术论文中的卡图拼图",
  "player-photo-sticker-sheet":"玩家实拍角色贴纸",
  "role-icons-overview":"角色图标总览",
  "community-photo":"社区玩家实拍",
  "player-component-photo":"玩家实拍实体组件",
  "product-component-image":"商品组件图",
  "seller-component-photo":"卖家实拍整盒组件",
  "rulebook-illustration":"规则书插图",
  "rulebook-page-scan":"规则书页面扫描",
  "gameplay-photo-card-backs":"游戏实拍 / 卡牌背面",
  "gameplay-photo-card-faces-partial":"游戏实拍 / 卡牌正面局部",
  "player-photo-card-spread":"玩家实拍 / 卡牌桌面拼图"
};
const authorizedStatuses = new Set(["licensed","permission-granted","user-provided-authorized"]);
const isOfficial = (source) => String(source.rightsStatus || "").startsWith("official-") ||
  source.rightsStatus === "third-party-hosted-official-rulebook";
function rightsInfo(source) {
  const status = String(source.rightsStatus || "unknown");
  if (status === "bgg-no-rights-reserved-photo-underlying-art-unverified") return {key:"unverified",label:"照片标注 No Rights Reserved · 卡面待核验",detail:"BGG的No Rights Reserved是上传者对其上传内容的权利声明；但上传者是否拥有卡面插画权利仍需核实。本站暂只保留来源链接。"};
  if (source.id === "commons-game-cards-photo" && status === "cc-by-sa-4.0") return {key:"open-license",label:"CC BY-SA 4.0 · 照片许可可核验",detail:"摄影者Paterm将照片以CC BY-SA 4.0发布；复用照片须署名并遵守相同方式共享。照片中的卡面插画权利未单独核验，不得拆分为角色卡图。"};
  if (authorizedStatuses.has(status)) return {key:"approved",label:"已确认授权",detail:"已记录明确授权状态；展示前仍需核对授权范围与署名要求。"};
  if (status.startsWith("official-")) return {key:"official",label:"官方规则与产品资料",detail:"用于核对角色、版本或规则；官方来源不等于图片素材可自由转载。"};
  if (status === "third-party-hosted-official-rulebook") return {key:"official",label:"第三方托管官方规则书",detail:"内容仍属于官方规则书素材，不因第三方托管而变成开放素材。"};
  if (status.startsWith("cc-")) return {key:"open-license",label:"开放许可待逐项核验",detail:"需核对许可是否覆盖该图像、署名信息及相同方式共享等条件。"};
  if (status.startsWith("unverified") && status.includes("all-rights-reserved")) return {key:"unverified",label:"授权待核验 · 默认保留权利",detail:"页面标注保留所有权利；在取得明确许可前只提供来源链接。"};
  if (status.startsWith("unverified")) return {key:"unverified",label:"授权待核验",detail:"来源页面可访问，但图片的权利人或公开展示许可尚未确认。"};
  if (status === "unknown") return {key:"unverified",label:"使用许可未知",detail:"没有足够资料判断是否可以公开展示。"};
  if (status === "all-rights-reserved") return {key:"link-only",label:"保留所有权利 · 仅外链",detail:"来源明确保留权利，本站不复制或托管。"};
  if (status === "link-only") return {key:"link-only",label:"仅外链",detail:"只保留来源入口，不在本站直接展示图片。"};
  if (source.displayPolicy === "source-link-only") return {key:"link-only",label:"仅外链",detail:"当前展示策略为只链接原始来源。"};
  return {key:"unverified",label:"授权状态待核验",detail:"需进一步确认图片权利和使用范围。"};
}
function visualSource(source) {
  return Boolean(source.mediaType || source.imageUrl || source.displayPolicy);
}
function buildInventory(roles, details, sources) {
  const bySource = new Map(sources.filter(visualSource).map(source => [source.id, {...source, linkedRoles:[]}]));
  for (const role of roles) {
    const detail = details[role.id] || {};
    const ids = new Set([...(role.sourceIds || []), ...(detail.imageSourceIds || []), ...(detail.cardImage && detail.cardImage.sourceId ? [detail.cardImage.sourceId] : [])]);
    for (const id of ids) {
      const source = bySource.get(id);
      if (source && !source.linkedRoles.some(item => item.id === role.id)) {
        source.linkedRoles.push({id:role.id,name:role.name,pack:role.sourcePack || "版本待核验",group:role.sourceGroup || "来源待整理"});
      }
    }
  }
  return [...bySource.values()].sort((a,b) => b.linkedRoles.length-a.linkedRoles.length || a.name.localeCompare(b.name,"zh-CN"));
}
function canDisplayCardImage(role, art, source) {
  const localPath = String(art && art.localPath || "");
  return Boolean(role && art && source &&
    authorizedStatuses.has(art.rightsStatus) &&
    authorizedStatuses.has(source.rightsStatus) &&
    art.roleId === role.id &&
    art.imageType === "role-card-front" &&
    art.edition && art.language && art.credit &&
    art.verifiedAt && !Number.isNaN(Date.parse(art.verifiedAt)) &&
    localPath.startsWith("assets/cards/") &&
    !localPath.split("/").includes("..") &&
    !isOfficial(source));
}
function renderStats(inventory, roles, details) {
  const linkedRoleIds = new Set(inventory.flatMap(source => source.linkedRoles.map(role => role.id)));
  const candidates = Object.values(details).filter(detail => Boolean(detail.cardImage));
  const sourceById = new Map(inventory.map(source => [source.id, source]));
  const approved = roles.filter(role => {
    const art = (details[role.id] || {}).cardImage;
    const source = art && sourceById.get(art.sourceId);
    return canDisplayCardImage(role, art, source);
  });
  $("#stat-image-sources").textContent = inventory.length;
  $("#stat-image-roles").textContent = linkedRoleIds.size;
  $("#stat-card-candidates").textContent = candidates.length;
  $("#stat-approved-images").textContent = approved.length;
}
function renderIntake(items, sources) {
  const container = $("#image-intake-grid");
  if (!container) return;
  const sourceById = new Map(sources.map(source => [source.id, source]));
  const labels = {
    "physical-card-photo":"实体卡实拍候选",
    "academic-image-reference":"学术资料图像参考",
    "generated-art-excluded":"生成式插画 · 非实体卡图"
  };
  container.innerHTML = (items || []).map((item, index) => {
    const source = sourceById.get(item.sourceId);
    const url = safeUrl(source && source.url);
    return '<article class="image-intake-card">' +
      '<div class="image-card-top"><span class="image-ref-number">INTAKE / ' + String(index+1).padStart(2,"0") + '</span><span class="image-intake-status ' + escapeHTML(item.statusTone || "pending") + '">' + escapeHTML(item.statusLabel || item.status || "状态待核验") + '</span></div>' +
      '<h3>' + escapeHTML(item.title) + '</h3>' +
      '<p class="image-intake-category">' + escapeHTML(item.categoryLabel || labels[item.category] || item.category || "图片候选") + '</p>' +
      '<div class="image-intake-meta">' +
        '<div><span>UPLOADER</span><strong>' + escapeHTML(item.uploader || "未注明") + '</strong></div>' +
        '<div><span>UPLOADED</span><strong>' + escapeHTML(item.uploadedAt || "未注明") + '</strong></div>' +
        '<div><span>ORIGINAL SIZE</span><strong>' + escapeHTML(item.originalResolution || "未核验") + '</strong></div>' +
        '<div><span>ROLE MAPPING</span><strong>' + escapeHTML(item.mappingStatus || "待核验") + '</strong></div>' +
      '</div>' +
      '<p class="image-intake-next"><strong>下一步</strong>' + escapeHTML(item.nextAction || "待确认") + '</p>' +
      (item.imageReferenceNote ? '<p class="image-intake-next">' + escapeHTML(item.imageReferenceNote) + '</p>' : '') +
      '<div class="image-source-actions">' + (url ? '<a href="' + escapeHTML(url) + '" target="_blank" rel="noopener noreferrer">打开原始来源 ↗</a>' : '') + '</div>' +
      (Array.isArray(item.imageReferences) && item.imageReferences.length ? '<div class="image-source-actions image-intake-reference-actions">' + item.imageReferences.map((reference, referenceIndex) => {
        const referenceUrl = safeUrl(reference.url);
        if (!referenceUrl) return '';
        return '<a href="' + escapeHTML(referenceUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(reference.label || ('站外缩略预览 ' + (referenceIndex + 1))) + ' ↗</a>';
      }).join('') + '</div>' : '') +
    '</article>';
  }).join("");
}
function roleLinksMarkup(source) {
  const roles = [...source.linkedRoles].sort((a,b) => a.name.localeCompare(b.name,"zh-CN") || a.pack.localeCompare(b.pack,"zh-CN"));
  if (!roles.length) return '<p class="image-no-roles">尚未关联具体角色档案</p>';
  return '<details class="image-role-list"><summary>查看关联角色 · ' + roles.length + ' 条</summary><ul>' +
    roles.map(role => '<li><a href="role.html?id=' + encodeURIComponent(role.id) + '">' + escapeHTML(role.name) + ' · ' + escapeHTML(role.pack) + '</a></li>').join("") +
    '</ul></details>';
}
function sourceCardMarkup(source, index) {
  const rights = rightsInfo(source);
  const pageUrl = safeUrl(source.url);
  const imageUrl = safeUrl(source.imageUrl);
  const media = mediaLabels[source.mediaType] || source.mediaType || source.type || "视觉资料";
  const roleGroups = new Set(source.linkedRoles.map(role => role.group));
  const author = source.author || source.uploader || "未注明";
  const license = source.license || source.rightsStatus || "未提供";
  const description = source.note || "暂无补充说明。";
  return '<article class="image-source-card" data-rights="' + rights.key + '">' +
    '<div class="image-card-top"><span class="image-ref-number">REFERENCE / ' + String(index+1).padStart(2,"0") + '</span><span class="image-rights-pill ' + rights.key + '">' + escapeHTML(rights.label) + '</span></div>' +
    '<h3>' + escapeHTML(source.name) + '</h3>' +
    '<p>' + escapeHTML(description) + '</p>' +
    '<div class="image-source-meta">' +
      '<div><span>MEDIA TYPE</span><strong>' + escapeHTML(media) + '</strong></div>' +
      '<div><span>LINKED ROLES</span><strong>' + source.linkedRoles.length + ' 条 · ' + roleGroups.size + ' 个体系</strong></div>' +
      '<div><span>AUTHOR / UPLOADER</span><strong>' + escapeHTML(author) + '</strong></div>' +
      '<div><span>RIGHTS / LICENSE</span><strong>' + escapeHTML(license) + '</strong></div>' +
    '</div>' +
    '<p class="image-rights-explain">' + escapeHTML(rights.detail) + '</p>' +
    '<div class="image-source-actions">' +
      (pageUrl ? '<a href="' + escapeHTML(pageUrl) + '" target="_blank" rel="noopener noreferrer">打开来源页面 ↗</a>' : '') +
      (imageUrl ? '<a href="' + escapeHTML(imageUrl) + '" target="_blank" rel="noopener noreferrer">站外查看图片 ↗</a>' : '') +
      (safeUrl(source.licenseUrl) ? '<a href="' + escapeHTML(source.licenseUrl) + '" target="_blank" rel="noopener noreferrer">查看平台许可说明 ↗</a>' : '') +
    '</div>' +
    roleLinksMarkup(source) +
    '</article>';
}
let inventory = [];
let activeFilter = "all";
function render() {
  const query = $("#image-search").value.trim().toLowerCase();
  const filtered = inventory.filter(source => {
    const rights = rightsInfo(source);
    if (activeFilter !== "all" && rights.key !== activeFilter) return false;
    if (!query) return true;
    const linked = source.linkedRoles.map(role => [role.name,role.pack,role.group].join(" ")).join(" ");
    return [source.name,source.type,source.mediaType,source.note,source.author,source.uploader,source.license,source.rightsStatus,linked].filter(Boolean).join(" ").toLowerCase().includes(query);
  });
  $("#image-source-grid").innerHTML = filtered.map(source => sourceCardMarkup(source, inventory.indexOf(source))).join("");
  $("#image-empty").hidden = filtered.length !== 0;
  $("#image-result-count").textContent = "显示 " + filtered.length + " / " + inventory.length + " 组来源";
}

function renderBaseCardReference(reference, roles, sources) {
  const container = $("#base-card-reference-content");
  if (!container) return;
  const source = sources.find(item => item.id === reference.referenceSourceId);
  const sourceUrl = safeUrl(source && source.url);
  const roleById = new Map(roles.map(role => [role.id, role]));
  const cards = (reference.cards || []).map((card) => {
    const role = roleById.get(card.roleId);
    const link = role
      ? '<a href="role.html?id=' + encodeURIComponent(role.id) + '">打开角色档案 ↗</a>'
      : '<span>角色档案待关联</span>';
    return '<article class="base-card-map-item">' +
      '<span class="base-card-map-index">' + String(card.sequence).padStart(2,"0") + '</span>' +
      '<div class="base-card-map-copy">' +
        '<h3>' + escapeHTML(card.name) + '<small>' + escapeHTML(card.englishName || "") + '</small></h3>' +
        '<p>' + escapeHTML(card.kind) + ' · ' + escapeHTML(card.note || "") + '</p>' +
        link +
      '</div></article>';
  }).join("");
  container.innerHTML =
    '<div class="base-card-reference-note"><p><strong>来源照片：</strong>' +
      escapeHTML(reference.uploader || "未注明") + ' · ' +
      escapeHTML(reference.uploadedAt || "日期未注明") + ' · ' +
      escapeHTML(reference.originalResolution || "尺寸未核验") + '。' +
      escapeHTML(reference.languageEditionStatus || "") + '<br>' +
      escapeHTML(reference.note || "") + '</p>' +
      (sourceUrl ? '<a href="' + escapeHTML(sourceUrl) + '" target="_blank" rel="noopener noreferrer">查看原始九卡照片 ↗</a>' : '') +
    '</div>' +
    '<div class="base-card-map-grid">' + cards + '</div>' +
    '<p class="base-card-reference-foot">映射依据：上传者图注“' + escapeHTML(reference.caption || "") +
      '”。此处是文字识别索引，不是卡图展示；来源许可未确认前不嵌入、下载或托管原图。</p>';
}


function renderNewMoonCardReference(reference, roles, sources) {
  const container = $("#new-moon-card-reference-content");
  if (!container) return;
  const sourceById = new Map(sources.map(source => [source.id,source]));
  const roleById = new Map(roles.map(role => [role.id,role]));
  const cards = (reference.cards || []).map(card => {
    const role = roleById.get(card.roleId);
    const link = role
      ? '<a href="role.html?id=' + encodeURIComponent(role.id) + '">打开角色档案 ↗</a>'
      : '<span>角色档案待关联</span>';
    return '<article class="base-card-map-item">' +
      '<span class="base-card-map-index">' + String(card.sequence).padStart(2,"0") + '</span>' +
      '<div class="base-card-map-copy">' +
        '<h3>' + escapeHTML(card.name) + '<small>' + escapeHTML(card.englishName || "") + '</small></h3>' +
        '<p>' + escapeHTML(card.kind) + ' · ' + escapeHTML(card.note || "") + '</p>' +
        link +
      '</div></article>';
  }).join("");
  const photoLinks = (reference.photos || []).map(photo => {
    const source = sourceById.get(photo.sourceId);
    if (!source) return "";
    const page = safeUrl(source.url);
    const image = safeUrl(source.imageUrl);
    return '<div class="base-card-map-copy"><h3>' + escapeHTML(photo.label) + '</h3>' +
      '<p>' + escapeHTML(photo.role) + ' · ' + escapeHTML(photo.rights) + '</p>' +
      (page ? '<a href="' + escapeHTML(page) + '" target="_blank" rel="noopener noreferrer">打开来源页面 ↗</a>' : '') +
      (image ? ' <a href="' + escapeHTML(image) + '" target="_blank" rel="noopener noreferrer">站外查看实拍图 ↗</a>' : '') +
      '</div>';
  }).join("");
  container.innerHTML =
    '<div class="base-card-reference-note"><p><strong>组件形态：</strong>' +
      escapeHTML(reference.cardForm || "") + '<br>' +
      escapeHTML(reference.note || "") + '<br>' +
      '<strong>图注：</strong>' + escapeHTML(reference.caption || "") + '</p></div>' +
    '<div class="base-card-map-grid">' + cards + '</div>' +
    '<div class="base-card-reference-note">' + photoLinks + '</div>' +
    '<p class="base-card-reference-foot">顺序依据：BGG上传者图注“' + escapeHTML(reference.caption || "") +
      '”。此处只提供文字映射和站外来源，不嵌入、下载或托管未获许可的照片。</p>';
}


function renderPersonnagesCardReference(reference, roles, sources) {
  const container = $("#personnages-card-reference-content");
  if (!container) return;
  const sourceById = new Map(sources.map(source => [source.id,source]));
  const roleById = new Map(roles.map(role => [role.id,role]));
  const linkFor = (sourceId,label) => {
    const source = sourceById.get(sourceId);
    if (!source) return "";
    const page = safeUrl(source.url);
    const image = safeUrl(source.imageUrl);
    return '<span class="personnages-map-links">' +
      (page ? '<a href="' + escapeHTML(page) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(label || "来源页面") + ' ↗</a>' : '') +
      (image ? '<a href="' + escapeHTML(image) + '" target="_blank" rel="noopener noreferrer">站外查看原图 ↗</a>' : '') +
      '</span>';
  };
  const gridPosition = ref => Number.isInteger(ref.row) && Number.isInteger(ref.column)
    ? '拼图第' + (ref.row+1) + '行 · 第' + (ref.column+1) + '列'
    : (ref.positionStatus === "not-isolated" || ref.positionStatus === "not-verified" ? "多卡合照 · 未独立定位" : "规则书插图/来源线索");
  const renderCard = (card,index,bonus=false) => {
    const role = roleById.get(card.roleId);
    const refs = (card.imageRefs || []).map(ref => {
      const source = sourceById.get(ref.sourceId);
      if (!source) return "";
      const position = gridPosition(ref);
      const page = safeUrl(source.url);
      const image = safeUrl(source.imageUrl);
      return '<div class="personnages-map-links">' +
        '<span class="personnages-map-status">' + escapeHTML(position) + '</span>' +
        (page ? '<a href="' + escapeHTML(page) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(source.name) + ' ↗</a>' : '') +
        (image ? '<a href="' + escapeHTML(image) + '" target="_blank" rel="noopener noreferrer">站外查看图片 ↗</a>' : '') +
        '</div>';
    }).join("");
    const officialRefs = (card.secondaryImageRefs || []).map(ref => {
      const source = sourceById.get(ref.sourceId);
      if (!source) return "";
      return '<div class="personnages-map-links"><span class="personnages-map-status">官方样卡图 · ' + escapeHTML(gridPosition(ref)) + '</span>' +
        linkFor(ref.sourceId,source.name) + '</div>';
    }).join("");
    return '<article class="base-card-map-item">' +
      '<span class="base-card-map-index">' + String(card.sequence || index+1).padStart(2,"0") + '</span>' +
      '<div class="base-card-map-copy">' +
        '<h3>' + escapeHTML(role ? role.name : card.roleId) + '<small>' + escapeHTML(card.englishName || "") + '</small></h3>' +
        '<p>' + escapeHTML(card.frenchName || "") + ' · ' + escapeHTML(bonus ? "《新月》奖励卡/职位" : (card.relation === "cross-edition-reprint" ? "跨盒装再收录" : "主角色")) + '</p>' +
        '<p>' + escapeHTML(card.note || "") + '</p>' +
        '<span class="personnages-map-status">' + escapeHTML(card.imageStatus || "来源待核验") + (Number.isInteger(card.rulebookPage) ? ' · 官方规则书第' + card.rulebookPage + '页' : '') + '</span>' +
        refs + officialRefs +
        (role ? '<a href="role.html?id=' + encodeURIComponent(role.id) + '">打开角色档案 ↗</a>' : '') +
      '</div></article>';
  };
  const main = (reference.mainRoleCards || []).map((card,index)=>renderCard(card,index,false)).join("");
  const bonus = (reference.bonusCards || []).map((card,index)=>renderCard(card,index,true)).join("");
  const grids = (reference.sourceGrids || []).map(grid => {
    const source = sourceById.get(grid.sourceId);
    if (!source) return "";
    return '<div class="base-card-map-copy"><h3>' + escapeHTML(grid.label) + '</h3>' +
      '<p>' + escapeHTML(grid.role) + (grid.tileCount ? ' · ' + grid.tileCount + '格' : '') + '</p>' +
      linkFor(grid.sourceId,"打开来源页面") + '</div>';
  }).join("");
  const claims = (reference.officialClaims || []).map(item => {
    const source = sourceById.get(item.sourceId);
    return '<p><strong>' + escapeHTML(source ? source.name : item.sourceId) + '：</strong>' + escapeHTML(item.claim) + '</p>';
  }).join("");
  const unresolved = (reference.unresolved || []).map(item => '<li>' + escapeHTML(item) + '</li>').join("");
  container.innerHTML =
    '<div class="personnages-count-note">' + escapeHTML(reference.countingPolicy || "") +
      (reference.componentNotes || []).map(item=>'<p>' + escapeHTML(item) + '</p>').join("") + '</div>' +
    '<div class="base-card-reference-note"><p><strong>原版拼图与实拍来源</strong></p>' + grids + '</div>' +
    '<h3 class="personnages-bonus-heading">16条主角色档案 / MAIN ROLES</h3>' +
    '<div class="base-card-map-grid">' + main + '</div>' +
    '<h3 class="personnages-bonus-heading">《新月》奖励卡 / BONUS CARDS</h3>' +
    '<div class="base-card-map-grid">' + bonus + '</div>' +
    '<div class="base-card-reference-note"><p><strong>出版方组件与数量口径</strong></p>' + claims + '</div>' +
    '<div class="base-card-reference-note"><p><strong>仍待核验</strong></p><ul>' + unresolved + '</ul></div>' +
    '<p class="base-card-reference-foot">映射原则：Playin两张拼图只用于定位插画格，不代表完整卡牌扫描；白狼按《村庄》首次归属保留；吉普赛人与公告员作为《新月》奖励卡/职位分列。所有未获明确许可的图片只提供站外链接。</p>';
}


function renderSpecialRoleImageReference(reference, roles, sources) {
  const container = $("#special-role-image-reference-content");
  if (!container) return;
  const roleById = new Map(roles.map(role => [role.id,role]));
  const sourceById = new Map(sources.map(source => [source.id,source]));
  const renderReference = item => {
    const source = sourceById.get(item.sourceId);
    if (!source) return "";
    const rawUrl = safeUrl(source.url);
    const pageUrl = rawUrl && Number.isInteger(Number(item.page))
      ? rawUrl.split("#")[0] + "#page=" + Number(item.page)
      : rawUrl;
    const meta = [
      item.referenceType || "资料线索",
      Number.isInteger(Number(item.page)) ? "PDF第" + Number(item.page) + "页" : "",
      rightsInfo(source).label
    ].filter(Boolean).join(" · ");
    return '<article class="special-role-reference-item">' +
      '<div class="special-role-reference-top"><strong>' + escapeHTML(item.label || source.name) + '</strong><small>' + escapeHTML(meta) + '</small></div>' +
      '<p>' + escapeHTML(item.note || source.note || "") + '</p>' +
      '<div class="special-role-reference-links">' +
        (pageUrl ? '<a href="' + escapeHTML(pageUrl) + '" target="_blank" rel="noopener noreferrer">打开来源页 ↗</a>' : '') +
        (source.imageUrl && safeUrl(source.imageUrl) ? '<a href="' + escapeHTML(safeUrl(source.imageUrl)) + '" target="_blank" rel="noopener noreferrer">站外查看原图 ↗</a>' : '') +
      '</div></article>';
  };
  const cards = (reference.roles || []).map(item => {
    const role = roleById.get(item.roleId);
    const refs = (item.references || []).map(renderReference).join("");
    return '<article class="special-role-reference-card">' +
      '<div class="special-role-reference-heading"><div><span>' + escapeHTML(item.componentType || "角色") + '</span><h3>' + escapeHTML(role ? role.name : item.name || item.roleId) + '<small>' + escapeHTML(role ? (role.english || "") : "") + '</small></h3></div>' +
      '<span class="special-role-reference-status">' + escapeHTML(item.statusLabel || item.imageStatus || "") + '</span></div>' +
      '<p class="special-role-reference-history">' + escapeHTML(item.historyNote || "") + '</p>' +
      '<p class="special-role-reference-photo-note">' + escapeHTML(item.physicalPhotoNote || "") + '</p>' +
      '<div class="special-role-reference-list">' + refs + '</div>' +
      (role ? '<a class="special-role-open" href="role.html?id=' + encodeURIComponent(role.id) + '">打开角色档案 ↗</a>' : '') +
    '</article>';
  }).join("");
  container.innerHTML =
    '<div class="special-role-reference-policy">' + escapeHTML(reference.summary || "") + '</div>' +
    '<div class="special-role-reference-grid">' + cards + '</div>' +
    '<p class="special-role-reference-foot">' + escapeHTML(reference.policy || "") + '</p>';
}

async function init() {
  try {
    const responses = await Promise.all([
      fetch("data/roles.json"),
      fetch("data/sources.json"),
      fetch("data/role-details.json"),
      fetch("data/image-intake.json"),
      fetch("data/base-card-reference.json"),
      fetch("data/new-moon-card-reference.json"),
      fetch("data/personnages-card-reference.json"),
      fetch("data/special-role-image-reference.json")
    ]);
    if (responses.some(response => !response.ok)) throw new Error("图片资源数据读取失败");
    const [roles,sources,details,intake,baseCardReference,newMoonCardReference,personnagesCardReference,specialRoleImageReference] = await Promise.all(responses.map(response => response.json()));
    inventory = buildInventory(roles,details,sources);
    renderStats(inventory,roles,details);
    render();
    renderIntake(intake.items || [],sources);
    renderBaseCardReference(baseCardReference,roles,sources);
    renderNewMoonCardReference(newMoonCardReference,roles,sources);
    renderPersonnagesCardReference(personnagesCardReference,roles,sources);
    renderSpecialRoleImageReference(specialRoleImageReference,roles,sources);
  } catch (error) {
    $("#image-result-count").textContent = "图片来源数据加载失败，请刷新页面重试。";
    $("#image-source-grid").innerHTML = "";
    console.error(error);
  }
}
$("#image-search").addEventListener("input",render);
document.querySelectorAll("[data-image-filter]").forEach(button => {
  button.addEventListener("click",() => {
    activeFilter = button.dataset.imageFilter;
    document.querySelectorAll("[data-image-filter]").forEach(item => item.classList.toggle("active",item===button));
    render();
  });
});
init();
