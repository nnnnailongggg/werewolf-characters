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

function imageReferencePanel(detail, sources) {
  const refs = (detail.imageSourceIds || [])
    .map((id) => sources.find((item) => item.id === id))
    .filter(Boolean);
  const links = refs.map((source) => {
    const rights = source.rightsStatus === "cc-by-sa-4.0" ? "CC BY-SA 4.0" : "展示许可未确认 · 来源外链";
    return '<a class="image-source-item" href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">' +
      '<span>' + escapeHTML(source.name) + '</span><small>' + escapeHTML(rights) + ' ↗</small></a>';
  }).join("");
  const rolePage = detail.communityImagePage
    ? '<a class="image-source-item" href="' + escapeHTML(detail.communityImagePage) + '" target="_blank" rel="noopener noreferrer"><span>查看该角色的非官方社区参考页</span><small>页面内媒体许可需单独核对 ↗</small></a>'
    : "";
  if (!links && !rolePage) return "";
  return '<section class="image-reference-panel"><h3>非官方图片来源线索 <small>IMAGE REFERENCES</small></h3>' +
    '<p>以下页面可用于核对原版卡面外观。当前仅提供来源链接；未确认图片许可的素材不会被本站复制、托管或直接展示。</p>' +
    '<div class="image-source-list">' + links + rolePage + '</div></section>';
}

function imageView(role, detail, sources) {
  const art = detail.cardImage;
  const referencePanel = imageReferencePanel(detail, sources);
  if (!art || !art.src) {
    const hasRefs = Boolean(referencePanel);
    return '<div class="detail-art missing"><strong>原版卡图待实装</strong><small>' +
      (hasRefs ? '已找到非官方图片来源线索' : 'ORIGINAL CARD IMAGE PENDING') + '</small></div>' +
      '<p class="detail-image-note">' +
      (hasRefs
        ? '已找到玩家社区、桌游媒体和零售商提供的原版卡图线索，但这些页面没有明确授予本站公开展示权，因此目前以外链方式供核对。'
        : '尚未找到可核验的原版卡图。本站不会用 AI 绘图或自制卡面冒充原版。') +
      '</p>' + referencePanel;
  }
  if (!["licensed", "permission-granted", "user-provided-authorized"].includes(art.rightsStatus)) {
    const source = sources.find((item) => item.id === art.sourceId);
    return '<div class="detail-art missing"><strong>原版卡图来源已找到</strong><small>公开展示授权待确认</small></div>' +
      '<p class="detail-image-note">已登记原版卡图出处；因公开展示授权尚未确认，本站暂不直接嵌入图片。' +
      (source ? ' <a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">前往来源页面查看原图 ↗</a>' : '') +
      '</p>' + referencePanel;
  }
  const left = -(Number(art.cropX) || 0) * 100;
  const top = -(Number(art.cropY) || 0) * 100;
  const source = sources.find((item) => item.id === art.sourceId);
  return '<a class="detail-art" href="' + escapeHTML(art.src) + '" target="_blank" rel="noopener noreferrer" aria-label="打开原图">' +
    '<img src="' + escapeHTML(art.src) + '" alt="' + escapeHTML(role.name) + '原版卡面" referrerpolicy="no-referrer" style="left:' + left + '%;top:' + top + '%"></a>' +
    '<p class="detail-image-note">' + escapeHTML(art.credit || '原版卡面图，版权归原权利人。') +
    (source ? ' <a href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">查看图片来源 ↗</a>' : '') + '</p>' +
    referencePanel;
}

function render(role, detail, allRoles, sources) {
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
      fetch("data/role-details.json")
    ]);
    if (responses.some((response) => !response.ok)) throw new Error("角色档案读取失败");
    const roles = await responses[0].json();
    const sources = await responses[1].json();
    const details = await responses[2].json();
    const role = roles.find((item) => item.id === id);
    if (!role) {
      root.innerHTML = '<div class="detail-empty"><h2>没有找到这张角色档案</h2><p>可能是角色编号已更新。</p><a class="detail-back" href="./#catalog">返回角色图鉴 ↗</a></div>';
      return;
    }
    render(role, details[id] || {}, roles, sources);
  } catch (error) {
    root.innerHTML = '<div class="detail-empty"><h2>角色档案暂时无法加载</h2><p>请刷新页面，或返回角色图鉴重试。</p><a class="detail-back" href="./#catalog">返回角色图鉴 ↗</a></div>';
    console.error(error);
  }
}
init();