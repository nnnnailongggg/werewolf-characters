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

function renderOfficialPdfPreview(detail, sources) {
  const preview = detail.imagePreview;
  if (!preview || !Number.isInteger(preview.page)) return "";
  const source = sources.find((item) => item.id === preview.sourceId);
  if (!source || !source.url) return "";
  const pageUrl = source.url + "#page=" + preview.page + "&zoom=page-width&toolbar=0&navpanes=0";
  return '<div class="detail-pdf-preview">' +
    '<div class="detail-pdf-preview-heading"><span>ORIGINAL ARTWORK / OFFICIAL PDF</span><strong>' + escapeHTML(preview.label || "官方规则书插图") + '</strong></div>' +
    '<iframe src="' + escapeHTML(pageUrl) + '" title="' + escapeHTML(preview.label || "官方规则书插图") + '" loading="lazy" referrerpolicy="no-referrer"></iframe>' +
    '<div class="detail-pdf-preview-footer"><span>官方规则书第' + preview.page + '页 · 外部在线预览</span><a href="' + escapeHTML(pageUrl) + '" target="_blank" rel="noopener noreferrer">新窗口打开原版页面 ↗</a></div>' +
    (preview.note ? '<p>' + escapeHTML(preview.note) + '</p>' : '') +
    '</div>';
}

function imageReferencePanel(detail, sources) {
  const refs = (detail.imageSourceIds || [])
    .map((id) => sources.find((item) => item.id === id))
    .filter(Boolean);
  const links = refs.map((source) => {
    const rights = source.rightsStatus === "official-publisher-pdf-embed"
      ? "出版方官方规则书 · 外部 PDF 在线预览，不复制/托管"
      : source.rightsStatus === "official-source-link-only"
        ? "官方出版方素材 · 仅来源链接，不托管"
        : source.rightsStatus === "third-party-hosted-official-rulebook"
          ? "官方规则书的第三方托管镜像"
          : source.rightsStatus === "cc-by-sa-4.0"
            ? "CC BY-SA 4.0 · 按署名与相同方式共享"
            : (source.rightsStatus === "all-rights-reserved" || source.rightsStatus === "unverified-default-all-rights-reserved")
              ? "保留所有权利 · 仅来源链接"
              : "第三方来源 · 展示许可未核验";
    return '<div class="image-source-item">' +
      '<span>' + escapeHTML(source.name) + '</span>' +
      '<small>' + escapeHTML(rights) + '</small>' +
      '<div class="image-source-actions">' +
        '<a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">来源页面 ↗</a>' +
        (source.imageUrl ? '<a href="' + escapeHTML(source.imageUrl) + '" target="_blank" rel="noopener noreferrer">直接打开原图 ↗</a>' : '') +
      '</div></div>';
  }).join("");
  const rolePage = detail.communityImagePage
    ? '<a class="image-source-item" href="' + escapeHTML(detail.communityImagePage) + '" target="_blank" rel="noopener noreferrer"><span>查看该角色的非官方社区参考页</span><small>页面内图片许可需单独核对 ↗</small></a>'
    : "";
  const overview = detail.imagePreviewOverview;
  const overviewSource = overview ? sources.find((item) => item.id === overview.sourceId) : null;
  const overviewLink = overviewSource
    ? '<div class="image-source-item"><span>' + escapeHTML(overview.label || "角色图标总览") + '</span><small>官方规则书第' + overview.page + '页 · 在线原文</small><div class="image-source-actions"><a href="' + escapeHTML(overviewSource.url + "#page=" + overview.page) + '" target="_blank" rel="noopener noreferrer">打开五角色总览页 ↗</a></div></div>'
    : "";
  const bestOfRulebook = Number.isInteger(detail.bestOfRulebookPage)
    ? sources.find((item) => item.id === "playin-bestof-rulebook-mirror")
    : null;
  const bestOfPdfPage = bestOfRulebook ? 3 + Math.floor((detail.bestOfRulebookPage - 6) / 2) : null;
  const bestOfRulebookLink = bestOfRulebook
    ? '<div class="image-source-item"><span>Best Of规则书原版角色插图</span><small>印刷页码：第' + detail.bestOfRulebookPage + '页；不是独立角色卡正面</small><div class="image-source-actions"><a href="' + escapeHTML(bestOfRulebook.url + "#page=" + bestOfPdfPage) + '" target="_blank" rel="noopener noreferrer">直接打开对应页插图 ↗</a></div></div>'
    : "";
  if (!links && !rolePage && !bestOfRulebookLink && !overviewLink) return "";
  return '<section class="image-reference-panel"><h3>原版图片来源 <small>IMAGE REFERENCES</small></h3>' +
    '<p>优先展示出版方官方规则书中的原版插图。官方 PDF 在浏览器中在线打开，本站不下载、不托管；未确认许可的第三方图片仍只提供来源链接。</p>' +
    (overviewLink ? '<div class="image-source-list image-source-overview">' + overviewLink + '</div>' : '') +
    '<div class="image-source-list">' + links + bestOfRulebookLink + rolePage + '</div></section>';
}

function imageView(role, detail, sources) {
  const art = detail.cardImage;
  const officialPreview = renderOfficialPdfPreview(detail, sources);
  const referencePanel = imageReferencePanel(detail, sources);
  if (!art || !art.src) {
    const title = detail.imageLabel || (officialPreview || referencePanel ? "原版图像来源已找到" : "原版卡图待补");
    return (officialPreview || '<div class="detail-art missing"><strong>' + escapeHTML(title) + '</strong><small>ORIGINAL IMAGE REFERENCE</small></div>') +
      '<p class="detail-image-note">' + escapeHTML(detail.imageNote || '尚未找到可核验的原版卡图。本站不会用 AI 绘图或自制卡面冒充原版。') + '</p>' +
      referencePanel;
  }
  if (!["licensed", "permission-granted", "user-provided-authorized"].includes(art.rightsStatus)) {
    return (officialPreview || '<div class="detail-art missing"><strong>原版卡面来源已找到</strong><small>站外查看原图</small></div>') +
      '<p class="detail-image-note">' + escapeHTML(detail.imageNote || art.credit || '图片保留在第三方来源网站，本站不复制或托管。') +
      '</p>' + referencePanel;
  }
  const source = sources.find((item) => item.id === art.sourceId);
  return '<a class="detail-art" href="' + escapeHTML(art.src) + '" target="_blank" rel="noopener noreferrer" aria-label="打开原图">' +
    '<img src="' + escapeHTML(art.src) + '" alt="' + escapeHTML(role.name) + '原版卡面" referrerpolicy="no-referrer" style="' + imageCropStyle(art) + '"></a>' +
    '<p class="detail-image-note">' + escapeHTML(art.credit || '原版卡面图，版权归原权利人。') +
    (source ? ' <a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">查看图片来源 ↗</a>' : '') + '</p>' +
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

function render(role, detail, allRoles, sources, editions) {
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
          '<span class="detail-tag">' + escapeHTML(role.sourcePack || "版本待核验") + '</span>' +
          '<span class="detail-tag status">' + escapeHTML(role.status || "待核验") + '</span>' +
        '</div>' +
        '<p class="detail-intro">' + escapeHTML(overview) + '</p>' +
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
      fetch("data/editions.json")
    ]);
    if (responses.some((response) => !response.ok)) throw new Error("角色档案读取失败");
    const roles = await responses[0].json();
    const sources = await responses[1].json();
    const details = await responses[2].json();
    const editionData = await responses[3].json();
    const editions = editionData.editions || [];
    const role = roles.find((item) => item.id === id);
    if (role && role.canonicalId) {
      location.replace("role.html?id=" + encodeURIComponent(role.canonicalId));
      return;
    }
    if (!role) {
      root.innerHTML = '<div class="detail-empty"><h2>没有找到这张角色档案</h2><p>可能是角色编号已更新。</p><a class="detail-back" href="./#catalog">返回角色图鉴 ↗</a></div>';
      return;
    }
    render(role, details[id] || {}, roles, sources, editions);
  } catch (error) {
    root.innerHTML = '<div class="detail-empty"><h2>角色档案暂时无法加载</h2><p>请刷新页面，或返回角色图鉴重试。</p><a class="detail-back" href="./#catalog">返回角色图鉴 ↗</a></div>';
    console.error(error);
  }
}
init();