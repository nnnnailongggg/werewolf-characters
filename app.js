const PAGE_SIZE = 24;
let roles = [];
let sources = [];
let roleDetails = {};
let activeSource = "all";
let activeFaction = "all";
let activeVersion = "all";
let savedOnly = false;
let page = 1;
let saved = new Set(JSON.parse(localStorage.getItem("werewolf-saved") || "[]"));

const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const roleDetailText = (role) => {
  const detail = roleDetails[role.id] || {};
  return [role.name, (role.aliases || []).join(" "), role.english, role.summary, role.notes,
    detail.overview, detail.mechanism, detail.timing, detail.limits,
    detail.winCondition, detail.versionNotes].filter(Boolean).join(" ").toLowerCase();
};
const roleSourceText = (role) => (role.sourceGroup || "") + " " + (role.sourcePack || "");
const catalogRoles = () => roles.filter((role) => !role.canonicalId);
const factionLabel = (value = "") => value.replace("阵营", "").replace("特殊/", "");
const statusLabel = (value = "") => {
  if (/待.*(核验|补充)|待原始/.test(value)) return "待核验";
  if (value.includes("已核验")) return "规则核验";
  if (value.includes("目录已收录")) return "目录收录";
  if (value.includes("官方确认")) return "官方来源";
  if (value.includes("已区分")) return "已区分";
  if (value.includes("已收录")) return "已收录";
  return "待核验";
};

function persistSaved() {
  localStorage.setItem("werewolf-saved", JSON.stringify([...saved]));
  $("#saved-count").textContent = saved.size;
  $("#saved-toggle").setAttribute("aria-pressed", String(savedOnly));
}

function imageMarkup(role) {
  const detail = roleDetails[role.id] || {};
  const art = detail.cardImage;
  const hasReferences = (detail.imageSourceIds || []).length > 0 || Boolean(detail.communityImagePage);
  if (detail.imagePreview) {
    return '<div class="card-art reference-ready" aria-label="官方原版插图已接入详情页">' +
      '<span>原版插图</span><small>官方规则书 · 第' + Number(detail.imagePreview.page) + '页<br>点击查看在线预览</small><b>OFFICIAL PDF ↗</b></div>';
  }
  if (!art || !art.src) {
    const label = detail.imageLabel || (hasReferences ? "已找到非官方图源<br>点击详情查看" : "尚未收录");
    return '<div class="card-art missing" aria-label="' + escapeHTML(label.replace(/<br>/g, " ")) + '">' +
      '<span>原版卡图</span><small>' + label + '</small></div>';
  }
  if (![ "licensed", "permission-granted", "user-provided-authorized" ].includes(art.rightsStatus)) {
    return '<div class="card-art missing" aria-label="原版卡图来源已找到，站外查看">' +
      '<span>原版卡图</span><small>原图来源已找到<br>点击详情查看</small></div>';
  }
  const rect = art.cropRect;
  let cropStyle;
  if (rect && Number(rect.w) > 0 && Number(rect.h) > 0) {
    cropStyle = 'left:' + (-Number(rect.x || 0) / Number(rect.w) * 100) + '%;top:' +
      (-Number(rect.y || 0) / Number(rect.h) * 100) + '%;width:' + (100 / Number(rect.w)) +
      '%;height:' + (100 / Number(rect.h)) + '%';
  } else {
    cropStyle = 'left:' + (-(Number(art.cropX) || 0) * 100) + '%;top:' +
      (-(Number(art.cropY) || 0) * 100) + '%';
  }
  return '<div class="card-art" aria-label="' + escapeHTML(role.name) + '原版卡面来源参考">' +
    '<img src="' + escapeHTML(art.src) + '" alt="' + escapeHTML(role.name) + '原版卡面来源参考" loading="lazy" referrerpolicy="no-referrer" style="' + cropStyle + '"></div>';
}

function createCard(role, index) {
  const article = document.createElement("article");
  article.className = "role-card";
  const sourceName = role.sourceGroup || "来源待整理";
  const packName = role.sourcePack || "版本待核验";
  const status = role.status || "待核验";
  const isSaved = saved.has(role.id);
  article.innerHTML =
    '<a class="role-card-main" href="role.html?id=' + encodeURIComponent(role.id) + '">' +
      imageMarkup(role) +
      '<div class="role-card-content">' +
        '<div class="card-head"><span class="card-index">FILE / ' + String(index + 1).padStart(3, "0") + '</span>' +
        '<span class="faction-chip ' + ((role.faction || "").includes("狼人") ? "wolf" : ((role.faction || "").includes("第三方") || (role.faction || "").includes("独立") ? "third" : "")) + '">' + escapeHTML(factionLabel(role.faction || "阵营待核验")) + '</span></div>' +
        '<h3>' + escapeHTML(role.name) + '</h3>' +
        (role.english ? '<p class="role-english">' + escapeHTML(role.english) + '</p>' : '') +
        '<p class="role-summary">' + escapeHTML(role.summary || "角色说明待补充。") + '</p>' +
        '<div class="card-foot"><span>' + escapeHTML(sourceName) + ' · ' + escapeHTML(packName) + '</span><span class="status-text" title="' + escapeHTML(status) + '">' + escapeHTML(statusLabel(status)) + '</span></div>' +
      '</div></a>' +
      '<button class="card-star ' + (isSaved ? "is-saved" : "") + '" data-save="' + escapeHTML(role.id) + '" aria-label="' + (isSaved ? "取消收藏" : "加入收藏") + '">' + (isSaved ? "★" : "☆") + '</button>';
  article.querySelector("[data-save]").addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleSaved(role.id);
  });
  if ((roleDetails[role.id] || {}).cardImage) article.classList.add("has-art");
  return article;
}

function toggleSaved(id) {
  if (saved.has(id)) saved.delete(id);
  else saved.add(id);
  persistSaved();
  render();
}

function matches(role) {
  if (activeSource !== "all" && role.sourceGroup !== activeSource) return false;
  if (activeFaction !== "all" && !(role.faction || "").includes(activeFaction)) return false;
  if (activeVersion !== "all" && role.sourcePack !== activeVersion) return false;
  if (savedOnly && !saved.has(role.id)) return false;
  const query = $("#search").value.trim().toLowerCase();
  if (query && !roleDetailText(role).includes(query)) return false;
  return true;
}

function getFilteredRoles() {
  const filtered = catalogRoles().filter(matches);
  const sort = $("#sort").value;
  if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  if (sort === "source") filtered.sort((a, b) => roleSourceText(a).localeCompare(roleSourceText(b), "zh-CN"));
  if (sort === "confidence") filtered.sort((a, b) => (a.status || "").localeCompare(b.status || ""));
  return filtered;
}

function renderPagination(total) {
  const nav = $("#pagination");
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  page = Math.min(Math.max(page, 1), pageCount);
  nav.hidden = pageCount <= 1;
  if (pageCount <= 1) {
    nav.innerHTML = "";
    return;
  }
  const start = Math.max(1, Math.min(page - 3, pageCount - 6));
  const end = Math.min(pageCount, start + 6);
  const numbers = [];
  if (start > 1) numbers.push('<button data-page="1">1</button><span class="page-ellipsis">…</span>');
  for (let n = start; n <= end; n++) {
    numbers.push('<button data-page="' + n + '" class="' + (n === page ? "active" : "") + '"' + (n === page ? ' aria-current="page"' : "") + '>' + n + '</button>');
  }
  if (end < pageCount) numbers.push('<span class="page-ellipsis">…</span><button data-page="' + pageCount + '">' + pageCount + '</button>');
  nav.innerHTML =
    '<button class="page-arrow" data-page="' + (page - 1) + '"' + (page === 1 ? " disabled" : "") + '>← 上一页</button>' +
    '<div class="page-numbers">' + numbers.join("") + '</div>' +
    '<button class="page-arrow" data-page="' + (page + 1) + '"' + (page === pageCount ? " disabled" : "") + '>下一页 →</button>' +
    '<span class="page-meta">第 ' + page + ' / ' + pageCount + ' 页</span>';
  nav.querySelectorAll("[data-page]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = Number(button.dataset.page);
      if (!Number.isFinite(next) || next < 1 || next > pageCount || next === page) return;
      page = next;
      render();
      $("#catalog").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function render() {
  const filtered = getFilteredRoles();
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (page > pageCount) page = pageCount;
  const startIndex = (page - 1) * PAGE_SIZE;
  const visible = filtered.slice(startIndex, startIndex + PAGE_SIZE);
  $("#role-grid").replaceChildren(...visible.map((role, index) => createCard(role, startIndex + index)));
  $("#empty-state").hidden = filtered.length !== 0;
  const rangeStart = filtered.length ? startIndex + 1 : 0;
  const rangeEnd = Math.min(startIndex + PAGE_SIZE, filtered.length);
  $("#result-count").textContent = filtered.length
    ? "筛选到 " + filtered.length + " 条档案 · 当前显示 " + rangeStart + "–" + rangeEnd
    : "没有符合条件的角色档案";
  $("#result-note").textContent = "每页 " + PAGE_SIZE + " 条 · 点击卡片查看完整角色档案 ↗";
  $("#all-count").textContent = catalogRoles().length;
  renderPagination(filtered.length);
  persistSaved();
}

function renderStats() {
  $("#stat-roles").textContent = catalogRoles().length;
  $("#stat-sources").textContent = sources.length;
  $("#stat-groups").textContent = new Set(catalogRoles().map((role) => role.sourceGroup)).size;
  $("#stat-pending").textContent = catalogRoles().filter((role) => (role.status || "").includes("待")).length;
}

function renderVersions() {
  const select = $("#version");
  const versions = [...new Set(catalogRoles().map((role) => role.sourcePack).filter(Boolean))].sort((a, b) => a.localeCompare(b, "zh-CN"));
  select.innerHTML = '<option value="all">全部版本</option>' + versions.map((version) =>
    '<option value="' + escapeHTML(version) + '">' + escapeHTML(version) + '</option>').join("");
}

function renderSources() {
  $("#source-list").innerHTML = sources.map((source, index) =>
    '<a class="source-item" href="' + escapeHTML(source.url) + '" target="_blank" rel="noopener noreferrer">' +
      '<span class="source-number">' + String(index + 1).padStart(2, "0") + '</span>' +
      '<span class="source-main"><strong>' + escapeHTML(source.name) + '</strong><small>' + escapeHTML(source.note || "") + '</small></span>' +
      '<span class="source-type">' + escapeHTML(source.type || "资料") + '</span><span class="source-arrow">↗</span></a>'
  ).join("");
}

function resetFilters() {
  activeSource = "all";
  activeFaction = "all";
  activeVersion = "all";
  savedOnly = false;
  page = 1;
  $("#search").value = "";
  $("#version").value = "all";
  $("#sort").value = "default";
  document.querySelectorAll("[data-source]").forEach((button) => button.classList.toggle("active", button.dataset.source === "all"));
  document.querySelectorAll("[data-faction]").forEach((button) => button.classList.toggle("active", button.dataset.faction === "all"));
  $("#saved-toggle").classList.remove("active");
  render();
}

async function init() {
  try {
    const [roleResponse, sourceResponse, detailResponse] = await Promise.all([
      fetch("data/roles.json"),
      fetch("data/sources.json"),
      fetch("data/role-details.json").catch(() => null)
    ]);
    if (!roleResponse.ok || !sourceResponse.ok) throw new Error("角色数据或来源数据加载失败");
    roles = await roleResponse.json();
    sources = await sourceResponse.json();
    if (detailResponse && detailResponse.ok) roleDetails = await detailResponse.json();
    renderStats();
    renderVersions();
    renderSources();
    render();
  } catch (error) {
    $("#result-count").textContent = "资料加载失败，请刷新页面重试。";
    console.error(error);
  }
}

document.querySelectorAll("[data-source]").forEach((button) => {
  button.addEventListener("click", () => {
    activeSource = button.dataset.source;
    page = 1;
    document.querySelectorAll("[data-source]").forEach((item) => item.classList.toggle("active", item === button));
    render();
  });
});
document.querySelectorAll("[data-faction]").forEach((button) => {
  button.addEventListener("click", () => {
    activeFaction = button.dataset.faction;
    page = 1;
    document.querySelectorAll("[data-faction]").forEach((item) => item.classList.toggle("active", item === button));
    render();
  });
});
$("#search").addEventListener("input", () => { page = 1; render(); });
$("#sort").addEventListener("change", () => { page = 1; render(); });
$("#version").addEventListener("change", () => { activeVersion = $("#version").value; page = 1; render(); });
$("#saved-toggle").addEventListener("click", () => {
  savedOnly = !savedOnly;
  page = 1;
  $("#saved-toggle").classList.toggle("active", savedOnly);
  render();
});
$("#reset-filters").addEventListener("click", resetFilters);
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    $("#search").focus();
  }
});
init();