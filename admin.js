// ============================================================
// ORIGINAL — ADMIN.JS (v6.2 — Full Fixed Version)
// ============================================================

const EMAILJS_PUBLIC_KEY = "-u23EBBOrhdGM3uwm";
const EMAILJS_SERVICE_ID = "service_jzvkogk";
const EMAILJS_TEMPLATE_ID = "template_0yy00zs";

const $ = id => document.getElementById(id);
window.tr = window.tr || function (s) { return s; };

let lastCodes = [];
let lastLogo = "";
let loadedLot = null;
let loadedLotCodes = [];
let loadedLotBrand = "";
let loadedLotLot = "";
let loadedLotLogo = "";
let currentFeedbackFilter = "all";
let currentMessagesFilter = "all";
let currentVisitorFilter = "all";
let currentFakesFilter = "all";
let unreadMessagesCount = 0;
let unreadFakesCount = 0;
let chartDaily = null;
let chartResults = null;
let chartTopLots = null;
let pendingDeleteLot = null;
let pendingDeleteCount = 0;
let editingFaqId = null;
let currentOrderItems = [];
let currentOrderId = null;
let allBrandsCache = [];
let debtsData = [];
let inventoryData = null;
let advSearchData = [];

async function checkAdminServer(token) {
  try {
    const res = await fetch("/api/check-admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: token })
    });
    const data = await res.json();
    return data.isAdmin === true;
  } catch (e) {
    console.warn("check-admin error:", e);
    return false;
  }
}

async function getAdminToken() {
  const { data: { session } } = await sb.auth.getSession();
  return session ? session.access_token : null;
}

window.toast = function(message, type = "info") {
  const container = $("toastContainer");
  if (!container) { console.log(`[${type}] ${message}`); return; }
  const icons = { success: "✅", error: "❌", info: "ℹ️", warning: "⚠️" };
  const t = document.createElement("div");
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${icons[type] || "ℹ️"}</span><span>${escapeHtml(message)}</span>`;
  container.appendChild(t);
  setTimeout(() => {
    t.style.transition = "all 300ms ease";
    t.style.opacity = "0";
    t.style.transform = "translateY(-20px)";
    setTimeout(() => t.remove(), 300);
  }, 3500);
};

function toastType(msg) {
  if (!msg || typeof msg !== "string") return "info";
  const m = msg.toLowerCase();
  if (m.startsWith("✅") || m.startsWith("✓") || m.includes("succès") || m.includes("réussi") || m.includes("activé") || m.includes("mis à jour") || m.includes("enregistr")) return "success";
  if (m.startsWith("❌") || m.startsWith("⛔") || m.includes("erreur") || m.includes("invalide") || m.includes("échoué")) return "error";
  return "info";
}

window.alert = function(msg) {
  window.toast(msg, toastType(msg));
};

const PANEL_TITLES = {
  dashboard: "نظرة عامة",
  create: "إنشاء دفعة",
  search: "البحث عن كود",
  "adv-search": "بحث متقدم",
  manage: "إدارة دفعة",
  addcodes: "إضافة أكواد",
  orders: "الطلبات",
  debts: "الديون",
  inventory: "المخزون",
log: "السجل",
  risk: "Risk Dashboard",
  riskalerts: "Risk Alerts",
  audit: "Audit Log",
  mfa: "MFA / الأمان",
  feedback: "آراء الزبائن",
  messages: "الرسائل",
  brands: "العلامات",
  visitors: "الزوار",
  fakes: "التقليد",
  faq: "الأسئلة",
  delete: "حذف",
  settings: "الطباعة",
  map: "خريطة الجزائر",
  link: "ربط لوت بشركة"
};

function showPanel(name) {
  document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".sidebar-nav button").forEach(b => b.classList.remove("active"));
  
  const p = $("panel-" + name);
  const b = document.querySelector('.sidebar-nav button[data-panel="' + name + '"]');
  
  if (p) p.classList.add("active");
  if (b) b.classList.add("active");
  
  const mt = $("mobileTitle");
  if (mt) mt.textContent = PANEL_TITLES[name] || "Admin";
  
  const sb1 = $("sidebar"); if (sb1) sb1.classList.remove("open");
  const ov = $("overlay"); if (ov) ov.classList.remove("show");
  window.scrollTo({ top: 0, behavior: "smooth" });

  if (name === "delete") loadDeleteLog();
  if (name === "messages") loadMessages();
  if (name === "brands") loadBrands();
  if (name === "visitors") loadVisitors();
  if (name === "adv-search") loadAdvancedSearch();
  if (name === "faq") loadFAQ();
if (name === "fakes") loadFakes();
  if (name === "risk") loadRiskDashboard();
  if (name === "riskalerts") loadRiskAlerts();
  if (name === "audit") loadAuditLog();
  if (name === "mfa") loadMfaPanel();
  if (name === "orders") loadOrders();
  if (name === "debts") loadDebts();
  if (name === "inventory") loadInventory();
  if (name === "unassigned") loadUnassignedReports();
  if (name === "map") { const _mf = $("brandMapFrame"); if (_mf && _mf.getAttribute("data-src") && !_mf.getAttribute("src")) _mf.setAttribute("src", _mf.getAttribute("data-src")); }
  if (name === "link") loadLinkPanel();
}

// S5-02: قسم "بلاغات غير موجهة" — بلاغات تقليد لا تطابق علامة مسجّلة (قراءة فقط)
async function loadUnassignedReports() {
  const container = $("unassignedList");
  const badge = $("unassignedBadge");
  if (!container) return;
  container.innerHTML = `<p class="muted">${tr("Chargement...")}</p>`;
  try {
    const { data: reports, error } = await sb.from("fake_reports_safe").select("*").order("created_at", { ascending: false }).limit(300);
    if (error) throw error;
    const { data: brandRows } = await sb.from("brands").select("brand_name");
    const known = new Set((brandRows || []).map(b => String(b.brand_name || "").trim().toLowerCase()));
    const unassigned = (reports || []).filter(r => {
      const b = String(r.product_brand || "").trim().toLowerCase();
      return !b || !known.has(b);
    });
    if (badge) { badge.textContent = String(unassigned.length); badge.style.display = unassigned.length > 0 ? "inline-block" : "none"; }
    if (!unassigned.length) { container.innerHTML = `<p class="muted">${tr("Aucun signalement.")}</p>`; return; }
    container.innerHTML = unassigned.map(r => {
      const st = r.status === "NEW" ? '<span class="pill" style="background:var(--danger-soft);color:var(--danger)">NEW</span>' : '<span class="pill">' + escapeHtml(r.status || "") + '</span>';
      return `<div class="card" style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div>
            <div style="font-weight:800;color:var(--text);">${escapeHtml(r.product_brand || "—")}</div>
            <div style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(r.product_name || "")}</div>
            <div style="font-size:12px;color:var(--text-tertiary);margin-top:4px;">${escapeHtml(r.wilaya || "—")} · ${escapeHtml(r.created_at || "")}</div>
          </div>
          <div>${st}</div>
        </div>
        ${r.comment ? `<p class="muted" style="margin:8px 0 0;font-size:12.5px;">${escapeHtml(r.comment)}</p>` : ""}
        ${r.product_image ? `<img src="${escapeHtml(r.product_image)}" alt="" style="margin-top:8px;max-width:120px;border-radius:8px;display:block;" onerror="this.style.display='none'">` : ""}
      </div>`;
    }).join("");
  } catch (e) {
    container.innerHTML = `<p class="muted">${tr("Erreur :")} ${escapeHtml(e.message)}</p>`;
  }
}

// S5-02.x: قسم "ربط لوت بشركة" — عرض الحالة + ربط + تغيير الشركة (تحديث user_id فقط)
let allBrandsList = [];
let allLotsData = [];

async function loadLinkPanel() {
  const token = await getAdminToken();
  if (!token) return;
  try {
    const r1 = await fetch("/api/orders?action=list-brands", {
      method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({ access_token: token })
    });
    const d1 = await r1.json();
    allBrandsList = (d1.brands || []).filter(b => b.is_registered && b.user_id);
  } catch (e) { allBrandsList = []; }
  try {
    const r2 = await fetch("/api/batch-manager?action=lots-status", {
      method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({ access_token: token })
    });
    const d2 = await r2.json();
    allLotsData = d2.lots || [];
  } catch (e) { allLotsData = []; }
  renderLinkPanel();
}

function renderLinkPanel() {
  const sel = $("linkBrand");
  if (sel) {
    sel.innerHTML = `<option value="">— اختر العلامة المسجّلة —</option>` +
      allBrandsList.map(b => `<option value="${escapeHtml(b.user_id)}">${escapeHtml(b.brand_name)}</option>`).join("");
  }
  const unlinked = allLotsData.filter(l => !l.brand_user_id);
  const linked = allLotsData.filter(l => l.brand_user_id);

  const uc = $("unlinkedLots");
  if (uc) {
    if (!unlinked.length) uc.innerHTML = `<p class="muted">لا توجد لوتات غير مرتبطة.</p>`;
    else uc.innerHTML = unlinked.map(l => `
      <label style="display:flex;align-items:center;gap:8px;padding:6px 4px;cursor:pointer;">
        <input type="checkbox" class="link-lot-check" value="${escapeHtml(l.lot)}">
        <span style="font-weight:700;">${escapeHtml(l.lot)}</span>
      </label>`).join("");
  }

  const lc = $("linkedLots");
  if (lc) {
    if (!linked.length) lc.innerHTML = `<p class="muted">لا توجد لوتات مرتبطة.</p>`;
    else lc.innerHTML = linked.map(l => `
      <div style="display:flex;align-items:center;gap:10px;padding:6px 4px;flex-wrap:wrap;">
        <span style="font-weight:700;">${escapeHtml(l.lot)}</span>
        <span class="muted" style="font-size:11px;">— ${escapeHtml(l.brand_name || '؟')}</span>
        <button class="btn btn-ghost change-lot-btn" data-lot="${escapeHtml(l.lot)}" style="padding:4px 10px;font-size:11px;">تغيير</button>
        <span class="change-box" style="display:none;gap:6px;align-items:center;">
          <select class="select change-brand-select" style="padding:4px 8px;font-size:11px;"></select>
          <button class="btn confirm-change-btn" data-lot="${escapeHtml(l.lot)}" style="padding:4px 10px;font-size:11px;">تأكيد</button>
        </span>
      </div>`).join("");
    lc.querySelectorAll(".change-lot-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const box = btn.parentElement.querySelector(".change-box");
        if (box) {
          const show = box.style.display === "none";
          box.style.display = show ? "inline-flex" : "none";
          const selc = box.querySelector(".change-brand-select");
          if (show && selc && !selc.options.length) {
            selc.innerHTML = `<option value="">— اختر الشركة الجديدة —</option>` + allBrandsList.map(b => `<option value="${escapeHtml(b.user_id)}">${escapeHtml(b.brand_name)}</option>`).join("");
          }
        }
      });
    });
    lc.querySelectorAll(".confirm-change-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const box = btn.parentElement.querySelector(".change-box");
        const selc = box ? box.querySelector(".change-brand-select") : null;
        const lot = btn.getAttribute("data-lot");
        const newUserId = selc ? selc.value : "";
        if (!newUserId) { showLinkResult("اختر الشركة الجديدة.", true); return; }
        const old = allLotsData.find(x => x.lot === lot);
        if (old && old.brand_user_id === newUserId) { showLinkResult("اللوت مرتبط بهذه الشركة أصلاً.", true); return; }
        doLinkLots([lot], newUserId);
      });
    });
  }

  const pv = $("linkBrandLotsPreview");
  if (pv) pv.textContent = "";
}

function onBrandChange() {
  const userId = $("linkBrand") ? $("linkBrand").value : "";
  const pv = $("linkBrandLotsPreview");
  if (!pv) return;
  if (!userId) { pv.textContent = ""; return; }
  const lots = allLotsData.filter(l => l.brand_user_id === userId).map(l => l.lot);
  pv.textContent = lots.length ? ("لوتاتها المرتبطة: " + lots.join(" · ")) : "لا توجد لوتات مرتبطة بهذه الشركة.";
}

function showLinkResult(msg, isErr) {
  const resBox = $("linkLotsResult");
  if (!resBox) return;
  resBox.className = "result " + (isErr ? "danger" : "success");
  resBox.innerHTML = `<p>${escapeHtml(msg)}</p>`;
  resBox.classList.remove("hidden");
}

async function submitLinkLots() {
  const sel = $("linkBrand");
  const userId = sel ? sel.value : "";
  const checks = document.querySelectorAll(".link-lot-check:checked");
  const lots = Array.from(checks).map(c => c.value);
  if (!userId) { showLinkResult("اختر شركة.", true); return; }
  if (!lots.length) { showLinkResult("حدّد لوتاً واحداً على الأقل من غير المرتبطة.", true); return; }
  await doLinkLots(lots, userId);
}

async function doLinkLots(lots, userId) {
  const token = await getAdminToken();
  if (!token) return;
  if (!confirm("ربط " + lots.length + " لوت(ات) بهذه الشركة؟")) return;
  try {
    const res = await fetch("/api/batch-manager?action=link-lots", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({ user_id: userId, lots })
    });
    const data = await res.json();
    if (!res.ok || data.status !== "OK") { showLinkResult(data.message || "خطأ", true); return; }
    showLinkResult("✓ تم الربط: " + lots.join(" · "), false);
    await loadLinkPanel();
  } catch (e) { showLinkResult("تعذّر الاتصال بالخادم.", true); }
}

document.querySelectorAll('.sidebar-nav button[data-panel]').forEach(btn => {
  btn.addEventListener('click', () => {
    const panelName = btn.dataset.panel;
    showPanel(panelName);
  });
});

const _ruab = $("refreshUnassignedBtn");
if (_ruab) _ruab.onclick = () => loadUnassignedReports();

const _linkLotsBtn = $("linkLotsBtn");
if (_linkLotsBtn) _linkLotsBtn.addEventListener("click", submitLinkLots);

const _linkBrandSel = $("linkBrand");
if (_linkBrandSel) _linkBrandSel.addEventListener("change", onBrandChange);

const _mt = $("menuToggle");
if (_mt) _mt.addEventListener("click", () => {
  const s = $("sidebar"); const o = $("overlay");
  if (s) s.classList.toggle("open");
  if (o) o.classList.toggle("show");
});

const _ov = $("overlay");
if (_ov) _ov.addEventListener("click", () => {
  const s = $("sidebar"); const o = $("overlay");
  if (s) s.classList.remove("open");
  if (o) o.classList.remove("show");
});

// ============================================================
// LOADERS
// ============================================================
async function loadStats() {
  const statuses = ["UNUSED", "USED", "DISABLED", "EXPIRED"];
  for (const st of statuses) {
    const { count, error } = await sb.from("qr_codes").select("id", { count: "exact", head: true }).eq("secret_status", st);
    const el = $("stat" + st.charAt(0) + st.slice(1).toLowerCase());
    if (el) el.textContent = error ? "—" : (count ?? 0);
  }
}

// S4-12 / F-02/F-03/F-10: mask any raw-looking historical code before display/export.
function maskHistoricalAttempt(v = "") {
  const s = String(v == null ? "" : v).trim();
  if (!s) return "";
  if (s.includes("•")) return s;
  if (/^[A-Za-z0-9]{4,20}$/.test(s)) return s.slice(0, 2) + "•••" + s.slice(-2);
  return "•••••••";
}

async function loadLog() {
  const container = $("logList");
  if (!container) return;
  container.innerHTML = `<p class="muted">${tr("Chargement...")}</p>`;
  // S4-12 / F-02: never download the raw historical secret_code column to the browser.
  const { data, error } = await sb.from("qr_verifications").select("id,result,brand,lot,ip,city,created_at").order("created_at", { ascending: false }).limit(100);
  if (error || !data || data.length === 0) { container.innerHTML = `<p class="muted">${tr("Aucune vérification.")}</p>`; return; }
  let html = "";
  data.forEach(r => {
    const statusClass = r.result === "ORIGINAL" ? "success" : r.result === "USED" ? "warning" : "danger";
    const date = r.created_at ? new Date(r.created_at).toLocaleString() : "—";
    html += `<div class="log-row log-${statusClass}"><div class="log-top"><span class="log-result log-result-${statusClass}">${escapeHtml(r.result || "—")}</span><span class="log-date">${escapeHtml(date)}</span></div><div class="log-code">${escapeHtml(r.secret_code || "")}</div><div class="log-meta">
          ${r.brand ? `<span>🏷 ${escapeHtml(r.brand)}</span>` : ""}
          ${r.lot ? `<span>📦 ${escapeHtml(r.lot)}</span>` : ""}
          ${r.ip ? `<span>🌐 ${escapeHtml(r.ip)}</span>` : ""}
          ${r.city ? `<span>📍 ${escapeHtml(r.city)}</span>` : ""} 
        </div></div>`;
  });
  container.innerHTML = html;
}

async function loadFeedback() {
  const container = $("feedbackList");
  if (!container) return;
  container.innerHTML = `<p class="muted">${tr("Chargement...")}</p>`;
  // S4-12 / F-02: safe view masks legacy feedback code and never exposes hash/raw columns.
  let query = sb.from("qr_feedback_safe").select("id,type,rating,comment,ip,created_at").order("created_at", { ascending: false }).limit(200);
  if (currentFeedbackFilter !== "all") query = query.eq("type", currentFeedbackFilter);
  const { data, error } = await query;
  if (error || !data || data.length === 0) { container.innerHTML = `<p class="muted">${tr("Aucun avis.")}</p>`; return; }
  let html = "";
  data.forEach(r => {
    const isRating = r.type === "rating";
    const typeClass = isRating ? "success" : "danger";
    const date = r.created_at ? new Date(r.created_at).toLocaleString() : "—";
    let stars = "";
    if (isRating && r.rating) { for (let i = 1; i <= 5; i++) stars += `<span style="color:${i <= r.rating ? "#fbbf24" : "#cbd5e1"};font-size:18px">★</span>`; }
    html += `<div class="log-row log-${typeClass}"><div class="log-top"><span class="log-result log-result-${typeClass}">${isRating ? "⭐ AVIS" : "🚨 SIGNALEMENT"}</span><span class="log-date">${escapeHtml(date)}</span></div>${stars ? `<div style="margin:6px 0">${stars} <span style="font-weight:700;margin-left:6px">${r.rating}/5</span></div>` : ""}${r.comment ? `<div style="font-size:13px;line-height:1.6;margin:8px 0;padding:10px 12px;background:var(--bg-secondary);border-radius:10px">${escapeHtml(r.comment)}</div>` : ""}<div class="log-meta">${r.secret_code ? `<span style="font-family:monospace;font-weight:700">🔑 ${escapeHtml(r.secret_code)}</span>` : ""}${r.ip ? `<span>🌐 ${escapeHtml(r.ip)}</span>` : ""}</div></div>`;
  });
  container.innerHTML = html;
}

async function loadMessagesBadge() {
  try {
    const { count } = await sb.from("brand_messages").select("*", { count: "exact", head: true }).eq("status", "NEW");
    unreadMessagesCount = count || 0;
    const badge = $("messagesBadge");
    if (badge) { if (unreadMessagesCount > 0) { badge.textContent = unreadMessagesCount; badge.style.display = "inline-block"; } else { badge.style.display = "none"; } }
  } catch (e) { console.warn(e); }
}

async function loadMessages() {
  const container = $("messagesList");
  if (!container) return;
  container.innerHTML = `<p class="muted">${tr("Chargement...")}</p>`;
  let query = sb.from("brand_messages").select("*").order("created_at", { ascending: false }).limit(100);
  if (currentMessagesFilter !== "all") query = query.eq("status", currentMessagesFilter);
  const { data, error } = await query;
  if (error || !data || data.length === 0) { container.innerHTML = `<p class="muted">${tr("Aucun message.")}</p>`; return; }
  let html = "";
  data.forEach(m => {
    const isNew = m.status === "NEW";
    const statusClass = isNew ? "danger" : "success";
    const date = m.created_at ? new Date(m.created_at).toLocaleString() : "—";
    html += `<div class="log-row log-${statusClass}" style="padding:18px"><div class="log-top"><span class="log-result log-result-${statusClass}">${isNew ? "🔴 NOUVEAU" : "✓ LU"}</span><span class="log-date">${escapeHtml(date)}</span></div><div style="font-weight:800;font-size:14px;margin:8px 0 4px">${escapeHtml(m.brand_name || "—")}</div><div style="font-size:11px;color:var(--text-secondary);margin-bottom:10px">📧 ${escapeHtml(m.email || "—")}${m.phone ? ` &nbsp;|&nbsp; 📱 ${escapeHtml(m.phone)}` : ""}</div><div style="font-size:13px;font-weight:700;margin-bottom:6px">📌 ${escapeHtml(m.subject || "(sans sujet)")}</div><div style="font-size:13px;line-height:1.6;padding:10px 12px;background:var(--bg-secondary);border-radius:10px;margin-bottom:12px">${escapeHtml(m.message || "")}</div><div style="display:flex;gap:8px;flex-wrap:wrap">${isNew ? `<button onclick="markMessageRead(${m.id})" class="btn btn-success" style="flex:1;min-width:120px;padding:8px 12px;font-size:12px">✓ Marquer lu</button>` : ""}${m.phone ? `<a href="https://wa.me/${encodeURIComponent(m.phone.replace(/[^0-9]/g,''))}" target="_blank" rel="noopener" class="btn btn-ghost" style="flex:1;min-width:120px;padding:8px 12px;font-size:12px;background:#25D366;color:#fff;border:0">💬 WhatsApp</a>` : ""}<a href="mailto:${escapeHtml(m.email)}?subject=${encodeURIComponent('Re: ' + (m.subject || ''))}" class="btn btn-ghost" style="flex:1;min-width:120px;padding:8px 12px;font-size:12px">📧 Email</a></div></div>`;
  });
  container.innerHTML = html;
}

window.markMessageRead = async function(id) {
  const { error } = await sb.from("brand_messages").update({ status: "READ" }).eq("id", id);
  if (error) { window.toast("Erreur : " + error.message, "error"); return; }
  loadMessages();
  loadMessagesBadge();
};

// ============================================================
// BRANDS
// ============================================================
async function loadBrands() {
  const container = $("brandsList");
  const statsBox = $("brandsStats");
  if (!container) return;
  container.innerHTML = `<p class="muted">${tr("Chargement...")}</p>`;
  if (statsBox) statsBox.innerHTML = "";

  const token = await getAdminToken();
  if (!token) { container.innerHTML = `<p class="muted">${tr("Non connecté.")}</p>`; return; }

  try {
    const res = await fetch("/api/orders?action=list-brands", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({ access_token: token })
    });
    const data = await res.json();

    if (data.status !== "OK") {
      container.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(data.message || "")}</p>`;
      return;
    }

    const brands = data.brands || [];
    const registered = brands.filter(b => b.is_registered).length;
    const unregistered = brands.filter(b => !b.is_registered).length;
    const withCodes = brands.filter(b => (b.codes_count || 0) > 0).length;

    if (statsBox) {
      statsBox.innerHTML = `
        <div class="stat-card"><div class="stat-value">${brands.length}</div><div class="stat-label">TOTAL</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--success)">${registered}</div><div class="stat-label">✅ INSCRITES</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--warning)">${unregistered}</div><div class="stat-label">⚠️ NON INSCRITES</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--primary)">${withCodes}</div><div class="stat-label">📦 AVEC CODES</div></div>`;
    }

    if (brands.length === 0) {
      container.innerHTML = `<p class="muted">${tr("Aucune marque.")}</p>`;
      return;
    }

    allBrandsCache = brands;
    window.__allBrands = brands;

    const dl = $("brandsList");
    if (dl) dl.innerHTML = brands.map(b => `<option value="${escapeHtml(b.brand_name)}">`).join("");

    let html = "";
    brands.forEach(b => {
      const tierColors = { VIP: "#7c3aed", GOLD: "#eab308", SILVER: "#94a3b8", REGULAR: "#64748b" };
      const tierIcons = { VIP: "💎", GOLD: "🥇", SILVER: "🥈", REGULAR: "👤" };
      const tier = b.tier || "REGULAR";

      html += `
        <div class="log-row log-${b.is_registered ? "success" : "warning"}" style="padding:16px">
          <div class="log-top">
            <span class="log-result log-result-${b.is_registered ? "success" : "warning"}">
              ${b.is_registered ? "✅ INSCRITE" : "⚠️ NON INSCRITE"}
            </span>
            <span style="font-size:10px;font-weight:800;padding:4px 10px;border-radius:6px;background:${tierColors[tier]}20;color:${tierColors[tier]}">${tierIcons[tier]} ${tier}</span>
          </div>
          <div style="font-weight:800;font-size:16px;margin:10px 0 6px">🏢 ${escapeHtml(b.brand_name)}</div>
          <div class="log-meta" style="margin-bottom:10px">
            ${b.email ? `<span>📧 ${escapeHtml(b.email)}</span>` : ""}
            ${b.phone ? `<span>📱 ${escapeHtml(b.phone)}</span>` : ""}
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:10px">
            <div style="text-align:center;padding:8px;background:var(--bg-secondary);border-radius:8px">
              <div style="font-size:18px;font-weight:900">${b.codes_count || 0}</div>
              <div style="font-size:9px;color:var(--text-secondary);font-weight:800">CODES</div>
            </div>
            <div style="text-align:center;padding:8px;background:var(--bg-secondary);border-radius:8px">
              <div style="font-size:18px;font-weight:900">${b.total_orders || 0}</div>
              <div style="font-size:9px;color:var(--text-secondary);font-weight:800">COMMANDES</div>
            </div>
            <div style="text-align:center;padding:8px;background:var(--bg-secondary);border-radius:8px">
              <div style="font-size:14px;font-weight:900;color:var(--success)">${formatMoney(b.total_spent || 0)}</div>
              <div style="font-size:9px;color:var(--text-secondary);font-weight:800">DÉPENSÉ</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
            <button class="view-brand-details btn btn-primary" data-brand-name="${escapeHtml(b.brand_name)}" style="flex:1;min-width:110px;font-size:12px;padding:8px 12px">👁 Voir détails</button>
          </div>
        </div>`;
    });
    container.innerHTML = html;

    container.querySelectorAll(".view-brand-details").forEach(btn => {
      btn.onclick = () => {
        if (typeof window.openBrandDetails === "function") {
          window.openBrandDetails(btn.dataset.brandName);
        }
      };
    });
  } catch (err) {
    container.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(err.message)}</p>`;
  }
}

// ============================================================
// VISITORS
// ============================================================
async function loadVisitors() {
  const container = $("visitorsList");
  const statsBox = $("visitorStats");
  if (!container) return;

  container.innerHTML = `<p class="muted">${tr("Chargement...")}</p>`;
  if (statsBox) statsBox.innerHTML = "";

  try {
    const counts = {};
    for (const st of ["real", "suspicious", "bot", "good-bot"]) {
      const { count } = await sb.from("visitor_logs").select("*", { count: "exact", head: true }).eq("status", st);
      counts[st] = count || 0;
    }
    const total = counts.real + counts.suspicious + counts.bot + counts["good-bot"];

    if (statsBox) {
      statsBox.innerHTML = `
        <div class="stat-card"><div class="stat-value">${total}</div><div class="stat-label">TOTAL</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--success)">${counts.real}</div><div class="stat-label">🟢 RÉELS</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--warning)">${counts.suspicious}</div><div class="stat-label">🟡 SUSPECTS</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--danger)">${counts.bot}</div><div class="stat-label">🔴 BOTS</div></div>`;
    }

    let query = sb.from("visitor_logs").select("*").order("created_at", { ascending: false }).limit(200);
    if (currentVisitorFilter !== "all") query = query.eq("status", currentVisitorFilter);

    const { data, error } = await query;
    if (error || !data || data.length === 0) {
      container.innerHTML = `<p class="muted">${tr("Aucune visite.")}</p>`;
      return;
    }

    let html = "";
    data.forEach(v => {
      const colors = { real: "success", "good-bot": "success", suspicious: "warning", bot: "danger" };
      const labels = { real: "🟢 RÉEL", "good-bot": "🤖 GOOGLE/BING", suspicious: "🟡 SUSPECT", bot: "🔴 BOT" };
      const cls = colors[v.status] || "warning";
      const label = labels[v.status] || v.status;
      const date = v.created_at ? new Date(v.created_at).toLocaleString() : "—";
      const ua = (v.user_agent || "").slice(0, 80);
      html += `
        <div class="log-row log-${cls}" style="padding:16px">
          <div class="log-top"><span class="log-result log-result-${cls}">${label}</span><span class="log-date">${escapeHtml(date)}</span></div>
          <div style="font-family:monospace;font-size:12px;margin:8px 0"><b>IP:</b> ${escapeHtml(v.ip || "—")}${v.country ? ` | <b>Pays:</b> ${escapeHtml(v.country)}` : ""}</div>
          <div style="font-size:11px;color:var(--text-secondary);margin-bottom:8px;word-break:break-all">${escapeHtml(v.path || "/")}</div>
          <div style="font-size:10px;color:var(--text-tertiary);font-family:monospace;margin-bottom:8px;word-break:break-all">${escapeHtml(ua)}</div>
          ${v.reason ? `<div style="font-size:10px;color:var(--danger);margin-bottom:6px">Raison: ${escapeHtml(v.reason)}</div>` : ""}
          <div style="font-size:11px"><b>Bot Score:</b> ${v.bot_score || 0}/100</div>
        </div>`;
    });
    container.innerHTML = html;
  } catch (err) { container.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(err.message)}</p>`; }
}

const WILAYA_NAMES = ["01 - أدرار","02 - الشلف","03 - الأغواط","04 - أم البواقي","05 - باتنة","06 - بجاية","07 - بسكرة","08 - بشار","09 - البليدة","10 - البويرة","11 - تمنراست","12 - تبسة","13 - تلمسان","14 - تيارت","15 - تيزي وزو","16 - الجزائر","17 - الجلفة","18 - جيجل","19 - سطيف","20 - سعيدة","21 - سكيكدة","22 - سيدي بلعباس","23 - عنابة","24 - قالمة","25 - قسنطينة","26 - المدية","27 - مستغانم","28 - المسيلة","29 - معسكر","30 - ورقلة","31 - وهران","32 - البيض","33 - إليزي","34 - برج بوعريريج","35 - بومرداس","36 - الطارف","37 - تندوف","38 - تيسمسيلت","39 - الوادي","40 - خنشلة","41 - سوق أهراس","42 - تيبازة","43 - ميلة","44 - عين الدفلى","45 - النعامة","46 - عين تموشنت","47 - غرداية","48 - غليزان","49 - تيميمون","50 - برج باجي مختار","51 - أولاد جلال","52 - بني عباس","53 - عين صالح","54 - عين قزام","55 - تقرت","56 - جانت","57 - المغير","58 - المنيعة","59 - أفلو","60 - بريكة","61 - القنطرة","62 - بئر العاتر","63 - العريشة","64 - قصر الشلالة","65 - عين وسارة","66 - مسعد","67 - قصر البخاري","68 - بوسعادة","69 - الأبيض سيدي الشيخ"];

// ============================================================
// FAKES
// ============================================================
async function loadFakesBadge() {
  try {
  const { count } = await sb.from("fake_reports_safe").select("id", { count: "exact", head: true }).eq("status", "NEW");
    unreadFakesCount = count || 0;
    const badge = $("fakesBadge");
    if (badge) {
      if (unreadFakesCount > 0) { badge.textContent = unreadFakesCount; badge.style.display = "inline-block"; }
      else { badge.style.display = "none"; }
    }
  } catch (e) { console.warn(e); }
}

async function loadFakes() {
  const container = $("fakesList");
  const statsBox = $("fakesStats");
  const heatmapBox = $("wilayaHeatmap");
  if (!container) return;

  container.innerHTML = `<p class="muted">${tr("Chargement...")}</p>`;
  if (statsBox) statsBox.innerHTML = "";
  if (heatmapBox) heatmapBox.innerHTML = "";

  try {
  let query = sb.from("fake_reports_safe").select("id,attempted_code,wilaya,status,product_image,product_name,product_brand,ip,comment,created_at,ai_analyzed").order("created_at", { ascending: false }).limit(500);
    if (currentFakesFilter !== "all") query = query.eq("status", currentFakesFilter);

    const { data, error } = await query;
    if (error) { container.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(error.message)}</p>`; return; }

  const { data: allData } = await sb.from("fake_reports_safe").select("wilaya, status, ai_analyzed").limit(5000);

    const total = (allData || []).length;
    const newCount = (allData || []).filter(r => r.status === "NEW").length;
    const reviewedCount = (allData || []).filter(r => r.status === "REVIEWED").length;
    const aiCount = (allData || []).filter(r => r.ai_analyzed).length;

    if (statsBox) {
      statsBox.innerHTML = `
        <div class="stat-card"><div class="stat-value">${total}</div><div class="stat-label">TOTAL</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--danger)">${newCount}</div><div class="stat-label">🔴 NOUVEAUX</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--success)">${reviewedCount}</div><div class="stat-label">✓ TRAITÉS</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--primary)">${aiCount}</div><div class="stat-label">🤖 IA</div></div>`;
    }

    const wilayaCounts = {};
    (allData || []).forEach(r => { if (r.wilaya) wilayaCounts[r.wilaya] = (wilayaCounts[r.wilaya] || 0) + 1; });
    const maxCount = Math.max(1, ...Object.values(wilayaCounts));

    if (heatmapBox) {
      let heatHtml = "";
      WILAYA_NAMES.forEach(w => {
        const c = wilayaCounts[w] || 0;
        let bg, color;
        if (c === 0) { bg = "rgba(148,163,184,0.08)"; color = "#94a3b8"; }
        else {
          const intensity = c / maxCount;
          if (intensity > 0.7) { bg = "linear-gradient(135deg,#dc2626,#ef4444)"; color = "#fff"; }
          else if (intensity > 0.4) { bg = "linear-gradient(135deg,#f59e0b,#fbbf24)"; color = "#fff"; }
          else if (intensity > 0.15) { bg = "linear-gradient(135deg,#fbbf24,#fde047)"; color = "#78350f"; }
          else { bg = "linear-gradient(135deg,#fef3c7,#fef9c3)"; color = "#a16207"; }
        }
        heatHtml += `<div style="padding:10px 12px;border-radius:10px;background:${bg};color:${color};text-align:center;font-weight:700;font-size:12px;border:1px solid rgba(0,0,0,0.06)">
          <div>${escapeHtml(w)}</div>
          <div style="font-size:18px;font-weight:900;margin-top:4px">${c}</div>
        </div>`;
      });
      heatmapBox.innerHTML = heatHtml;
    }

    if (!data || data.length === 0) { container.innerHTML = `<p class="muted">${tr("Aucun signalement.")}</p>`; return; }

    let html = "";
    data.forEach(r => {
      const isNew = r.status === "NEW";
      const cls = isNew ? "danger" : "success";
      const date = r.created_at ? new Date(r.created_at).toLocaleString() : "—";
      html += `
        <div class="log-row log-${cls}" style="padding:18px">
          <div class="log-top"><span class="log-result log-result-${cls}">${isNew ? "🔴 NOUVEAU" : "✓ TRAITÉ"}</span><span class="log-date">${escapeHtml(date)}</span></div>
          ${r.product_image ? `<img src="${escapeHtml(r.product_image)}" alt="" style="max-width:200px;max-height:200px;display:block;margin:10px auto;border-radius:12px;border:1px solid var(--border)">` : ""}
          ${r.product_brand ? `<div style="font-size:14px;font-weight:800;margin:8px 0 4px">🏷️ ${escapeHtml(r.product_brand)}</div>` : ""}
          ${r.product_name ? `<div style="font-size:13px;font-weight:700;margin-bottom:6px">📦 ${escapeHtml(r.product_name)}</div>` : ""}
          <div class="details">
            ${r.wilaya ? `<div><b>📍 Wilaya</b><span>${escapeHtml(r.wilaya)}</span></div>` : ""}
${r.attempted_code ? `<div><b>Code essayé</b><span style="font-family:monospace">${escapeHtml(maskHistoricalAttempt(r.attempted_code))}</span></div>` : ""}
            ${r.ip ? `<div><b>IP</b><span style="font-family:monospace;font-size:11px">${escapeHtml(r.ip)}</span></div>` : ""}
          </div>
          ${r.comment ? `<div style="font-size:12px;line-height:1.6;padding:10px 12px;background:var(--bg-secondary);border-radius:10px;margin-top:10px">💬 ${escapeHtml(r.comment)}</div>` : ""}
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
            ${isNew ? `<button onclick="markFakeReviewed(${r.id})" class="btn btn-success" style="flex:1;min-width:110px;font-size:12px;padding:8px 12px">✓ Marquer traité</button>` : ""}
<button onclick="archiveFake(${r.id})" class="btn btn-danger" style="flex:1;min-width:110px;font-size:12px;padding:8px 12px">📦 Archiver</button>
          </div>
        </div>`;
    });
    container.innerHTML = html;
  } catch (err) { container.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(err.message)}</p>`; }
}

window.markFakeReviewed = async function(id) {
  const { error } = await sb.from("fake_reports").update({ status: "REVIEWED" }).eq("id", id);
  if (error) { window.toast("Erreur : " + error.message, "error"); return; }
  loadFakes();
  loadFakesBadge();
};

// S4-13: reports are never deleted. Archive keeps the historical row intact (only status changes).
window.archiveFake = async function(id) {
if (!confirm("Archiver ce signalement ? La donnée historique sera conservée.")) return;
const { data: { session } } = await sb.auth.getSession(); if (!session) { window.toast("Session requise", "error"); return; }
const res = await fetch("/api/batch-manager?action=archive-report", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: JSON.stringify({ id }) });
const d = await res.json().catch(() => ({}));
if (!res.ok || d.status !== "OK") { window.toast("Erreur : " + (d.message || "archivage impossible"), "error"); return; }
loadFakes();
loadFakesBadge();
};

// ============================================================
// S4-16 — RISK DASHBOARD (read-only heuristics; human review)
// ============================================================
function riskBadge(level) {
  const cls = level === "HIGH" ? "btn-danger" : (level === "MEDIUM" ? "btn-ghost" : "btn-primary");
  return `<span class="btn ${cls}" style="pointer-events:none;padding:4px 10px;font-size:12px;">${escapeHtml(level || "LOW")}</span>`;
}
async function loadRiskDashboard() {
  const c = $("riskContent"); if (!c) return;
  c.innerHTML = `<p class="muted">${tr("Chargement des indicateurs...")}</p>`;
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { c.innerHTML = `<p class="muted">${tr("Session requise.")}</p>`; return; }
    const res = await fetch("/api/batch-manager?action=risk-overview", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: "{}" });
    const d = await res.json();
    if (!res.ok || d.status !== "OK") throw new Error((d && d.message) || "Analyse indisponible");
    const rc = d.risk_counts || {};
    const cards = ["HIGH", "MEDIUM", "LOW"].map(k => `<div class="stat-card" style="padding:16px;border-radius:14px;background:var(--bg-secondary);"><div style="font-size:26px;font-weight:900;">${escapeHtml(String(rc[k] || 0))}</div><div class="muted">${escapeHtml(k)}</div></div>`).join("");
    const rows = (d.top_risky || []).map(r => `<div style="padding:12px;border:1px solid var(--border);border-radius:12px;margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;"><strong>${escapeHtml(r.brand || "—")} · ${escapeHtml(r.lot || "—")}</strong>${riskBadge(r.risk_level)}</div>
      <div class="muted" style="font-size:12px;margin:6px 0;">Réf. ${escapeHtml(r.risk_ref || "—")} · ${escapeHtml((r.risk_reasons || []).join(", ") || "—")}</div>
      <div style="font-size:13px;">Vérifications: <b>${escapeHtml(String(r.verification_count ?? 0))}</b> · NOT_FOUND: <b>${escapeHtml(String(r.not_found_count ?? 0))}</b> · Rapports liés: <b>${escapeHtml(String(r.linked_report_count ?? 0))}</b></div>
      <div class="muted" style="font-size:11px;margin-top:4px;">${escapeHtml(r.last_verification_at || "")}</div>
</div>`).join("");
const reviewForms = (d.top_risky || []).map(r => {
  const ref = String(r.risk_ref || ""); const cur = r.review || {};
  const opts = ["PENDING_REVIEW","UNDER_REVIEW","CONFIRMED_SUSPICIOUS","FALSE_POSITIVE","RESOLVED"].map(v => `<option value="${v}"${cur.decision === v ? " selected" : ""}>${v}</option>`).join("");
  return `<div style="padding:12px;border:1px solid var(--border);border-radius:12px;margin-bottom:10px;">
    <div style="font-size:12px;margin-bottom:6px;"><strong>Réf. ${escapeHtml(ref)}</strong> · ${escapeHtml(r.brand || "—")} · ${escapeHtml(r.lot || "—")}</div>
    <div class="muted" style="font-size:11px;margin-bottom:6px;">${cur.decision ? `Dernière revue: ${escapeHtml(cur.decision)} (${escapeHtml(cur.created_at || "")})` : "Aucune revue enregistrée"}</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:6px;">
      <select id="rvDecision_${ref}" style="padding:8px;border-radius:8px;border:1px solid var(--border);">${opts}</select>
      <input id="rvReason_${ref}" placeholder="Raison" value="${escapeHtml(cur.reason || "")}" style="padding:8px;border-radius:8px;border:1px solid var(--border);">
      <input id="rvNotes_${ref}" placeholder="Notes" value="${escapeHtml(cur.notes || "")}" style="padding:8px;border-radius:8px;border:1px solid var(--border);">
    </div>
    <button onclick="saveRiskReview('${ref}')" class="btn btn-primary" style="margin-top:6px;font-size:12px;padding:6px 12px;">Enregistrer la revue</button>
  </div>`;
}).join("");
c.innerHTML = `<div class="stats-grid" style="margin-bottom:14px;">${cards}</div>
      <p class="muted" style="font-size:12px;">${escapeHtml(d.disclaimer || "")}</p>
      <p style="font-size:13px;">Vérifications liées: <b>${escapeHtml(String(d.hashed_verification_logs ?? 0))}</b> · Codes répétés: <b>${escapeHtml(String(d.repeat_verification_codes ?? 0))}</b> · Codes avec rapport lié: <b>${escapeHtml(String(d.linked_report_codes ?? 0))}</b></p>
      <p class="muted" style="font-size:12px;">${escapeHtml(d.historical_note || "")} (${escapeHtml(String(d.historical_unlinked_logs ?? 0))} journaux historiques non liés)</p>
      <h3 style="font-size:15px;margin:18px 0 10px;">Cas à revoir (${escapeHtml(String((d.top_risky || []).length))})</h3>
${rows || `<p class="muted">${tr("Aucun indicateur.")}</p>`}
<h3 style="font-size:15px;margin:18px 0 10px;">Revue humaine (décision tracée)</h3>
${reviewForms || `<p class="muted">${tr("Aucun cas à revoir.")}</p>`}`;
  } catch (e) { c.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(e.message || "Analyse indisponible")}</p>`; }
}

window.saveRiskReview = async function(ref) {
  try {
    const { data: { session } } = await sb.auth.getSession(); if (!session) { window.toast("Session requise", "error"); return; }
    const decision = $("rvDecision_" + ref)?.value; const reason = $("rvReason_" + ref)?.value || ""; const notes = $("rvNotes_" + ref)?.value || "";
    const res = await fetch("/api/batch-manager?action=risk-review", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: JSON.stringify({ risk_ref: ref, decision, reason, notes }) });
    const d = await res.json().catch(() => ({})); if (!res.ok || d.status !== "OK") { window.toast("Erreur : " + (d.message || "enregistrement impossible"), "error"); return; }
    window.toast("Revue enregistrée", "success"); loadRiskDashboard();
  } catch (e) { window.toast("Erreur : " + (e.message || "inattendue"), "error"); }
};

// ============================================================
// S4-19 — RISK ALERTS (read + mark read; no auto-disable)
// ============================================================
async function loadRiskAlerts() {
  const c = $("riskAlertContent"); if (!c) return;
  c.innerHTML = `<p class="muted">${tr("Chargement des alertes...")}</p>`;
  try {
    const { data: { session } } = await sb.auth.getSession(); if (!session) { c.innerHTML = `<p class="muted">${tr("Session requise.")}</p>`; return; }
    const body = { limit: 200, offset: 0, status: $("riskAlertStatus")?.value || "", level: $("riskAlertLevel")?.value || "", search: ($("riskAlertSearch")?.value || "").trim() };
    const res = await fetch("/api/batch-manager?action=risk-alerts", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: JSON.stringify(body) });
    const d = await res.json().catch(() => ({})); if (!res.ok || d.status !== "OK") throw new Error((d && d.message) || "Alertes indisponibles");
    const rows = d.rows || [];
    const badge = (lvl) => lvl === "HIGH" ? "btn-danger" : (lvl === "MEDIUM" ? "btn-ghost" : "btn-primary");
    const html = rows.map(r => `<div style="padding:12px;border:1px solid var(--border);border-radius:12px;margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;"><strong>${escapeHtml(r.title || "Alerte")}</strong><span style="display:flex;gap:6px;align-items:center;"><span class="btn ${badge(r.risk_level)}" style="pointer-events:none;padding:4px 10px;font-size:12px;">${escapeHtml(r.risk_level || "LOW")}</span><span class="muted" style="font-size:11px;">${escapeHtml(r.status || "UNREAD")}</span></span></div>
      <div class="muted" style="font-size:12px;margin:6px 0;">Réf. ${escapeHtml(r.risk_ref || "")} · ${escapeHtml(r.brand || "—")} · ${escapeHtml(r.lot || "—")} · ${escapeHtml((r.reason_codes || []).join(", ") || "—")}</div>
      <div style="font-size:13px;">Vérifs: <b>${escapeHtml(String(r.verification_count ?? 0))}</b> · NOT_FOUND: <b>${escapeHtml(String(r.not_found_count ?? 0))}</b> · Villes: <b>${escapeHtml(String(r.distinct_cities ?? 0))}</b> · Rapports liés: <b>${escapeHtml(String(r.linked_report_count ?? 0))}</b></div>
      ${r.review ? `<div class="muted" style="font-size:12px;margin-top:4px;">Revue: ${escapeHtml(r.review.decision || "")} (${escapeHtml(r.review.created_at || "")})</div>` : ""}
      ${r.status === "UNREAD" ? `<button onclick="markRiskAlertRead(${r.id})" class="btn btn-ghost" style="margin-top:6px;font-size:12px;padding:5px 10px;">Marquer lue</button>` : ""}
    </div>`).join("");
    c.innerHTML = `<p class="muted" style="font-size:12px;">${escapeHtml(String(d.total ?? 0))} alerte(s)</p>${html || `<p class="muted">${tr("Aucune alerte.")}</p>`}`;
  } catch (e) { c.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(e.message || "Alertes indisponibles")}</p>`; }
}

window.markRiskAlertRead = async function(id) {
  try {
    const { data: { session } } = await sb.auth.getSession(); if (!session) { window.toast("Session requise", "error"); return; }
    const res = await fetch("/api/batch-manager?action=risk-alert-read", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: JSON.stringify({ id }) });
    const d = await res.json().catch(() => ({})); if (!res.ok || d.status !== "OK") { window.toast("Erreur : " + (d.message || "mise à jour impossible"), "error"); return; }
    loadRiskAlerts();
  } catch (e) { window.toast("Erreur : " + (e.message || "inattendue"), "error"); }
};

// ============================================================
// S4-18.2 — ADMIN AUDIT LOG (read-only, filters, pagination)
// ============================================================
let auditOffset = 0; const AUDIT_LIMIT = 50;
async function loadAuditLog() {
  const c = $("auditContent"); if (!c) return;
  c.innerHTML = `<p class="muted">${tr("Chargement du journal...")}</p>`;
  try {
    const { data: { session } } = await sb.auth.getSession(); if (!session) { c.innerHTML = `<p class="muted">${tr("Session requise.")}</p>`; return; }
    const fromV = $("auditFrom")?.value || ""; const toV = $("auditTo")?.value || "";
    const body = { limit: AUDIT_LIMIT, offset: auditOffset, action_filter: $("auditAction")?.value || "", admin: ($("auditAdmin")?.value || "").trim(), search: ($("auditSearch")?.value || "").trim(), from: fromV ? fromV + "T00:00:00" : "", to: toV ? toV + "T23:59:59.999" : "" };
    const res = await fetch("/api/batch-manager?action=audit-log", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: JSON.stringify(body) });
    const d = await res.json().catch(() => ({})); if (!res.ok || d.status !== "OK") throw new Error((d && d.message) || "Journal indisponible");
    const rows = d.rows || [];
    const html = rows.map(r => `<div style="padding:11px;border:1px solid var(--border);border-radius:12px;margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;"><strong>${escapeHtml(r.action || "")}</strong><span class="muted" style="font-size:11px;">${escapeHtml(r.created_at || "")}</span></div>
      <div class="muted" style="font-size:12px;margin:4px 0;">Admin: ${escapeHtml(r.admin_user_id || "")} · API: ${escapeHtml(r.api_action || "")} · Cible: ${escapeHtml(r.target_type || "")} ${escapeHtml(r.target_id || "")} · Résultat: ${escapeHtml(r.result || "")}</div>
      <div class="muted" style="font-size:11px;">Source: ${escapeHtml(r.source || "")} · IP: ${escapeHtml(r.ip || "—")}</div>
      <details style="margin-top:6px;"><summary style="cursor:pointer;font-size:12px;">Détails</summary><pre style="white-space:pre-wrap;font-size:11px;margin:6px 0 0;">${escapeHtml(JSON.stringify(r.detail || {}, null, 1))}</pre></details>
    </div>`).join("");
    c.innerHTML = `<p class="muted" style="font-size:12px;">${escapeHtml(String(d.total ?? 0))} événement(s)</p>${html || `<p class="muted">${tr("Aucun événement.")}</p>`}`;
    const page = Math.floor(auditOffset / AUDIT_LIMIT) + 1; const pages = Math.max(1, Math.ceil((d.total || 0) / AUDIT_LIMIT)); if ($("auditPageInfo")) $("auditPageInfo").textContent = `Page ${page} / ${pages}`;
    if ($("auditPrevBtn")) $("auditPrevBtn").disabled = auditOffset <= 0; if ($("auditNextBtn")) $("auditNextBtn").disabled = auditOffset + AUDIT_LIMIT >= (d.total || 0);
  } catch (e) { c.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(e.message || "Journal indisponible")}</p>`; }
}

// ============================================================
// S4-22 — MFA (TOTP) enrollment for admins (no enforcement; owner enrolls & saves recovery themselves)
// ============================================================
let mfaEnrollment = null; // { factorId }
async function auditMfa(event) {
  try { const { data: { session } } = await sb.auth.getSession(); if (!session) return; await fetch("/api/batch-manager?action=audit-event", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: JSON.stringify({ event }) }); } catch (e) {}
}
async function loadMfaPanel() {
  const c = $("mfaContent"); if (!c) return;
  c.innerHTML = `<p class="muted">${tr("Chargement de la sécurité du compte...")}</p>`;
  try {
    const { data: { session } } = await sb.auth.getSession(); if (!session) { c.innerHTML = `<p class="muted">${tr("Session requise.")}</p>`; return; }
    const { data, error } = await sb.auth.mfa.listFactors();
    if (error) throw error;
    const factors = (data && (data.totp || data.all || [])) || [];
    const active = factors.filter(f => f.status === 'verified' && (f.factor_type === 'totp' || f.type === 'totp'));
    const rows = active.map(f => `<div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border:1px solid var(--border);border-radius:12px;margin-bottom:8px;">
      <div><strong>TOTP</strong> <span class="muted">${escapeHtml(f.friendly_name || '')}</span><div class="muted" style="font-size:11px;">Status: ${escapeHtml(f.status || '')}</div></div>
      <button onclick="mfaUnenroll('${escapeHtml(f.id)}')" class="btn btn-ghost" style="font-size:12px;padding:6px 10px;">Désactiver</button>
    </div>`).join("");
    c.innerHTML = `<h3 style="font-size:16px;margin-bottom:10px;">Authentification à deux facteurs (TOTP)</h3>
      ${active.length ? rows : `<p class="muted">${tr("Aucun facteur TOTP actif.")}</p>`}
      <div id="mfaEnrollArea" style="margin-top:14px;"></div>
      ${active.length ? '' : `<button onclick="mfaStartEnroll()" class="btn btn-primary" style="margin-top:10px;">Activer MFA</button>`}
      ${active.length ? `<div style="margin-top:16px;padding-top:14px;border-top:1px dashed var(--border);">
        <h4 style="font-size:14px;margin:0 0 8px;">Codes de récupération</h4>
        <p class="muted" style="font-size:12px;margin:0 0 10px;">Si vous perdez votre application d'authentification, un code de récupération vous permet de désactiver MFA. Affichez-les une seule fois et conservez-les en lieu sûr.</p>
        <button onclick="mfaGenerateRecovery()" class="btn btn-ghost" style="font-size:13px;">Générer des codes de récupération</button>
        <div id="mfaRecoveryArea" style="margin-top:12px;"></div>
      </div>` : ''}
      <p class="muted" style="font-size:12px;margin-top:12px;">Après activation, conservez une sauvegarde de votre application d'authentification et de vos codes de récupération.</p>`;
  } catch (e) { c.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(e.message || "MFA indisponible")}</p>`; }
}
window.mfaStartEnroll = async function() {
  const area = $("mfaEnrollArea"); if (!area) return;
  area.innerHTML = `<p class="muted">Génération du QR code...</p>`;
  try {
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'ORDIZ Admin' });
    if (error) throw error;
    const totp = data && data.totp; const factorId = data && data.id;
    if (!totp || !factorId) throw new Error('Réponse MFA invalide');
    mfaEnrollment = { factorId };
    area.innerHTML = `<div style="padding:12px;border:1px solid var(--border);border-radius:12px;">
      <p class="muted" style="font-size:12px;">Scannez ce QR avec votre application d'authentification, ou saisissez la clé manuellement.</p>
      ${totp.qr_code ? `<img src="${totp.qr_code}" alt="QR code TOTP" style="max-width:200px;height:auto;background:#fff;padding:8px;border-radius:8px;">` : ''}
      <div style="margin:10px 0;"><span class="muted" style="font-size:12px;">Clé (ne la partagez pas) :</span> <code style="word-break:break-all;">${escapeHtml(totp.secret || '')}</code></div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
        <input id="mfaCode" placeholder="Code à 6 chiffres" maxlength="6" style="padding:9px;border-radius:8px;border:1px solid var(--border);">
        <button onclick="mfaVerify()" class="btn btn-primary" style="font-size:13px;padding:9px 14px;">Vérifier et activer</button>
        <button onclick="loadMfaPanel()" class="btn btn-ghost" style="font-size:13px;">Annuler</button>
      </div>
    </div>`;
  } catch (e) { area.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(e.message || "Impossible de générer le QR")}</p>`; }
};
window.mfaVerify = async function() {
  const code = ($("mfaCode")?.value || '').trim();
  if (!/^\d{6}$/.test(code)) { window.toast("Entrez un code à 6 chiffres", "error"); return; }
  if (!mfaEnrollment || !mfaEnrollment.factorId) { window.toast("Session d'activation expirée", "error"); return; }
  try {
    const ch = await sb.auth.mfa.challenge({ factorId: mfaEnrollment.factorId });
    if (ch.error) throw ch.error;
    const vr = await sb.auth.mfa.verify({ factorId: mfaEnrollment.factorId, challengeId: ch.data.id, code });
    if (vr.error) throw vr.error;
    await sb.auth.refreshSession();
    await auditMfa('mfa.enabled');
    mfaEnrollment = null;
    window.toast("MFA activé", "success");
    loadMfaPanel();
  } catch (e) { window.toast("Échec : " + (e.message || "code invalide"), "error"); }
};
window.mfaUnenroll = async function(factorId) {
  if (!confirm("Désactiver ce facteur TOTP ?")) return;
  try {
    const { error } = await sb.auth.mfa.unenroll({ factorId });
    if (error) throw error;
    await auditMfa('mfa.disabled');
    window.toast("MFA désactivé", "success");
    loadMfaPanel();
  } catch (e) { window.toast("Erreur : " + (e.message || "impossible de désactiver"), "error"); }
};

// S4-23 — Recovery codes: generate once, show once, store only hashes server-side.
window.mfaGenerateRecovery = async function() {
  const area = $("mfaRecoveryArea"); if (!area) return;
  if (!confirm("Générer de nouveaux codes de récupération ? Les anciens codes seront invalidés.")) return;
  area.innerHTML = `<p class="muted">Génération...</p>`;
  try {
    const { data: { session } } = await sb.auth.getSession(); if (!session) throw new Error("Session requise");
    const r = await fetch("/api/batch-manager?action=recovery-generate", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: JSON.stringify({}) });
    const d = await r.json();
    if (!r.ok || !d.codes) throw new Error(d.message || "Erreur");
    const codes = d.codes;
    area.innerHTML = `<div style="padding:14px;border:1px solid var(--border);border-radius:12px;background:var(--bg-secondary);">
      <p style="margin:0 0 8px;font-weight:600;color:#e5484d;">⚠️ Conservez ces codes maintenant — ils ne seront plus jamais affichés.</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-family:monospace;font-size:13px;">${codes.map(c => `<code style="background:#fff;padding:6px 8px;border-radius:6px;border:1px solid var(--border);">${escapeHtml(c)}</code>`).join("")}</div>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
        <button onclick="mfaCopyRecovery()" class="btn btn-primary" style="font-size:12px;padding:7px 12px;">Copier</button>
        <button onclick="loadMfaPanel()" class="btn btn-ghost" style="font-size:12px;padding:7px 12px;">J'ai sauvegardé les codes</button>
      </div>
    </div>`;
    window.__recoveryCodes = codes;
  } catch (e) { area.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(e.message || "impossible de générer")}</p>`; }
};
window.mfaCopyRecovery = function() {
  if (window.__recoveryCodes && window.__recoveryCodes.length) {
    navigator.clipboard && navigator.clipboard.writeText(window.__recoveryCodes.join("\n"));
    window.toast("Codes copiés", "success");
  }
};

// S4-22 — MFA challenge (AAL2) overlay shown when an admin has a verified factor but the session is AAL1.
function showMfaChallenge(session) {
  const lp = $("loginPage"); if (lp) lp.classList.add("hidden");
  const aa = $("adminApp"); if (aa) aa.classList.add("hidden");
  const loader = $("adminLoadingScreen"); if (loader) loader.style.display = "none";
  let box = $("mfaChallengeOverlay");
  if (!box) { box = document.createElement("div"); box.id = "mfaChallengeOverlay"; box.style = "position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);z-index:9999;padding:16px;"; document.body.appendChild(box); }
  box.innerHTML = `<div style="background:var(--bg,#fff);padding:24px;border-radius:16px;max-width:360px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.3);">
    <h2 style="margin:0 0 8px;">Vérification en deux étapes</h2>
    <p class="muted" style="font-size:13px;margin:0 0 14px;">${tr("Entrez le code à 6 chiffres de votre application d'authentification.")}</p>
    <input id="mfaChallengeCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" style="width:100%;padding:12px;font-size:20px;text-align:center;letter-spacing:5px;border-radius:10px;border:1px solid var(--border,#ccc);">
    <div id="mfaChallengeError" style="font-size:12px;color:#e5484d;min-height:18px;margin:8px 0 0;"></div>
    <div style="display:flex;gap:8px;margin-top:12px;">
      <button id="mfaChallengeCancel" class="btn btn-ghost" style="flex:1;">Déconnexion</button>
      <button id="mfaChallengeVerify" class="btn btn-primary" style="flex:1;">Vérifier</button>
    </div>
    <div style="margin-top:14px;text-align:center;">
      <button id="mfaChallengeRecoveryLink" class="btn btn-ghost" style="font-size:12px;border:0;padding:0;text-decoration:underline;">Utiliser un code de récupération</button>
    </div>
    <div id="mfaChallengeRecovery" style="display:none;margin-top:10px;">
      <input id="mfaChallengeRecoveryCode" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" style="width:100%;padding:11px;font-size:14px;text-align:center;letter-spacing:1px;border-radius:10px;border:1px solid var(--border,#ccc);">
      <button id="mfaChallengeRecoveryUse" class="btn btn-primary" style="width:100%;margin-top:8px;">Désactiver MFA avec ce code</button>
    </div>
  </div>`;
  const errEl = $("mfaChallengeError");
  const doVerify = async () => {
    const code = ($("mfaChallengeCode")?.value || "").trim();
    if (!/^\d{6}$/.test(code)) { if (errEl) errEl.textContent = "Code invalide (6 chiffres)"; return; }
    if (errEl) errEl.textContent = "";
    try {
      const fl = await sb.auth.mfa.listFactors();
      const factor = ((fl.data && (fl.data.totp || fl.data.all)) || []).find(f => f.status === 'verified');
      if (!factor) throw new Error("Facteur introuvable");
      const ch = await sb.auth.mfa.challenge({ factorId: factor.id });
      if (ch.error) throw ch.error;
      const vr = await sb.auth.mfa.verify({ factorId: factor.id, challengeId: ch.data.id, code });
      if (vr.error) throw vr.error;
      // verify() returns the upgraded AAL2 session in `data`; persist it (or refresh if absent).
      if (vr.data && vr.data.access_token && vr.data.refresh_token) {
        await sb.auth.setSession({ access_token: vr.data.access_token, refresh_token: vr.data.refresh_token });
      } else {
        await sb.auth.refreshSession();
      }
      // Confirm AAL2 before closing the overlay (prevents an endless loop).
      const aalAfter = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      const lvlAfter = (aalAfter && aalAfter.data) ? aalAfter.data : aalAfter;
      if (!lvlAfter || lvlAfter.currentLevel !== 'aal2') { throw new Error("Session AAL2 non confirmée — réessayez"); }
      await auditMfa('mfa.challenge');
      box.remove();
      refresh();
    } catch (err) { if (errEl) errEl.textContent = "Échec : " + (err.message || "code invalide"); }
  };
  $("mfaChallengeVerify").onclick = doVerify;
  $("mfaChallengeCode").onkeydown = (ev) => { if (ev.key === "Enter") doVerify(); };
  $("mfaChallengeCancel").onclick = async () => { await sb.auth.signOut(); location.reload(); };
  const recoveryLink = $("mfaChallengeRecoveryLink"); const recoveryBox = $("mfaChallengeRecovery");
  if (recoveryLink && recoveryBox) recoveryLink.onclick = () => { recoveryBox.style.display = "block"; recoveryLink.style.display = "none"; };
  const doRecovery = async () => {
    const code = ($("mfaChallengeRecoveryCode")?.value || "").trim();
    if (!code) { if (errEl) errEl.textContent = "Entrez un code de récupération"; return; }
    try {
      const { data: { session } } = await sb.auth.getSession(); if (!session) throw new Error("Session requise");
      const r = await fetch("/api/batch-manager?action=recovery-use", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: JSON.stringify({ code }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || "Code invalide");
      await sb.auth.signOut();
      window.toast("MFA désactivé — reconnectez-vous", "success");
      location.reload();
    } catch (err) { if (errEl) errEl.textContent = "Échec : " + (err.message || "code invalide"); }
  };
  $("mfaChallengeRecoveryUse").onclick = doRecovery;
  $("mfaChallengeRecoveryCode").onkeydown = (ev) => { if (ev.key === "Enter") doRecovery(); };
}

// ============================================================
// FAQ
// ============================================================
function resetFaqForm() {
  editingFaqId = null;
  ["faqQuestionAr","faqAnswerAr","faqQuestionFr","faqAnswerFr","faqQuestionEn","faqAnswerEn"].forEach(id => {
    const el = $(id); if (el) el.value = "";
  });
  if ($("faqSortOrder")) $("faqSortOrder").value = "0";
  if ($("faqIsActive")) $("faqIsActive").checked = true;
  if ($("faqEditTitle")) $("faqEditTitle").textContent = "Ajouter une question";
}

function openFaqForm(item) {
  if (item) {
    editingFaqId = item.id;
    if ($("faqQuestionAr")) $("faqQuestionAr").value = item.question || "";
    if ($("faqAnswerAr")) $("faqAnswerAr").value = item.answer || "";
    if ($("faqQuestionFr")) $("faqQuestionFr").value = item.question_fr || "";
    if ($("faqAnswerFr")) $("faqAnswerFr").value = item.answer_fr || "";
    if ($("faqQuestionEn")) $("faqQuestionEn").value = item.question_en || "";
    if ($("faqAnswerEn")) $("faqAnswerEn").value = item.answer_en || "";
    if ($("faqSortOrder")) $("faqSortOrder").value = item.sort_order || 0;
    if ($("faqIsActive")) $("faqIsActive").checked = item.is_active !== false;
    if ($("faqEditTitle")) $("faqEditTitle").textContent = "Modifier la question";
  } else { resetFaqForm(); }
  const box = $("faqEditBox");
  if (box) { box.classList.remove("hidden"); box.scrollIntoView({ behavior: "smooth", block: "start" }); }
}

async function loadFAQ() {
  const container = $("faqList");
  if (!container) return;
  container.innerHTML = `<p class="muted">${tr("Chargement...")}</p>`;

  const { data, error } = await sb.from("faq_items").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: true });
  if (error || !data || data.length === 0) { container.innerHTML = `<p class="muted">${tr("Aucune question.")}</p>`; return; }

  let html = "";
  data.forEach(item => {
    const isActive = item.is_active !== false;
    const cls = isActive ? "success" : "warning";
    const label = isActive ? "✓ ACTIF" : "⏸️ DÉSACTIVÉ";
    html += `
      <div class="log-row log-${cls}" style="padding:16px">
        <div class="log-top">
          <span class="log-result log-result-${cls}">${label}</span>
          <span class="log-date">#${item.sort_order || 0}</span>
        </div>
        <div style="font-weight:800;font-size:14px;margin:8px 0 6px">${escapeHtml(item.question || "")}</div>
        <div style="font-size:12px;color:var(--text-secondary);line-height:1.6;margin-bottom:12px;padding:10px 12px;background:var(--bg-secondary);border-radius:10px">${escapeHtml((item.answer || "").slice(0, 200))}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button onclick="editFaqItem(${item.id})" class="btn btn-primary" style="flex:1;min-width:110px;font-size:12px;padding:8px 12px">✏️ Modifier</button>
          <button onclick="toggleFaqActive(${item.id}, ${isActive})" class="btn btn-ghost" style="flex:1;min-width:110px;font-size:12px;padding:8px 12px">${isActive ? "⏸️ Désactiver" : "▶️ Activer"}</button>
          <button onclick="deleteFaqItem(${item.id})" class="btn btn-danger" style="flex:1;min-width:110px;font-size:12px;padding:8px 12px">🗑️ Supprimer</button>
        </div>
      </div>`;
  });
  container.innerHTML = html;
}

window.editFaqItem = async function(id) {
  const { data } = await sb.from("faq_items").select("*").eq("id", id).single();
  if (data) openFaqForm(data);
};

window.toggleFaqActive = async function(id, isActive) {
  const { error } = await sb.from("faq_items").update({ is_active: !isActive, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) { window.toast("Erreur : " + error.message, "error"); return; }
  loadFAQ();
};

window.deleteFaqItem = async function(id) {
  if (!confirm("Supprimer cette question ?")) return;
  const { error } = await sb.from("faq_items").delete().eq("id", id);
  if (error) { window.toast("Erreur : " + error.message, "error"); return; }
  loadFAQ();
};

// ============================================================
// DELETE LOG
// ============================================================
async function loadDeleteLog() {
  const container = $("deleteLogList");
  if (!container) return;
  container.innerHTML = `<p class="muted">${tr("Chargement...")}</p>`;

  const { data, error } = await sb.from("qr_delete_logs").select("*").order("deleted_at", { ascending: false }).limit(20);
  if (error || !data || data.length === 0) { container.innerHTML = `<p class="muted">${tr("Aucune suppression.")}</p>`; return; }

  let html = "";
  data.forEach(r => {
    const date = r.deleted_at ? new Date(r.deleted_at).toLocaleString() : "—";
    html += `<div class="log-row log-danger">
      <div class="log-top"><span class="log-result log-result-danger">🗑️ SUPPRESSION</span><span class="log-date">${escapeHtml(date)}</span></div>
      <div class="log-meta">${r.lot ? `<span>📦 Lot: <b>${escapeHtml(r.lot)}</b></span>` : ""}<span>🔢 ${r.count || 0} code(s)</span></div>
    </div>`;
  });
  container.innerHTML = html;
}

// ============================================================
// CHARTS
// ============================================================
function getChartColors() {
  const isDark = document.documentElement.classList.contains("dark");
  return { text: isDark ? "#94a3b8" : "#64748b", grid: isDark ? "rgba(148,163,184,0.08)" : "rgba(15,23,42,0.05)" };
}

async function loadCharts() {
  try {
    const { data, error } = await sb.rpc("admin_get_daily_verifications");
    if (error) throw error;

    const days = [];
    const counts = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dataMap = {};
    (data || []).forEach(d => {
      const dayStr = typeof d.day === 'string' ? d.day : new Date(d.day).toISOString().split('T')[0];
      dataMap[dayStr] = parseInt(d.count, 10) || 0;
    });

    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      days.push(d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }));
      counts.push(dataMap[key] || 0);
    }

    const colors = getChartColors();
    const ctx = $("chartDaily");
    if (ctx) {
      if (chartDaily) chartDaily.destroy();
      chartDaily = new Chart(ctx, {
        type: "line",
        data: {
          labels: days,
          datasets: [{
            label: "Vérifications",
            data: counts,
            borderColor: "#3b82f6",
            backgroundColor: "rgba(59,130,246,0.15)",
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: "#3b82f6",
            pointBorderColor: "#fff",
            pointBorderWidth: 2,
            pointRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { color: colors.text, precision: 0 }, grid: { color: colors.grid } },
            x: { ticks: { color: colors.text, font: { size: 10 } }, grid: { display: false } }
          }
        }
      });
    }
  } catch (e) {
    console.warn("chartDaily:", e);
  }

  try {
    const { data, error } = await sb.rpc("admin_get_results_distribution");
    if (error) throw error;

    const dist = { ORIGINAL: 0, USED: 0, NOT_FOUND: 0 };
    (data || []).forEach(r => {
      const key = r.result || 'NOT_FOUND';
      if (dist[key] !== undefined) {
        dist[key] = parseInt(r.count, 10) || 0;
      } else {
        dist.NOT_FOUND += parseInt(r.count, 10) || 0;
      }
    });

    const ctx = $("chartResults");
    if (ctx) {
      if (chartResults) chartResults.destroy();
      chartResults = new Chart(ctx, {
        type: "doughnut",
        data: {
          labels: ["✓ Original", "⚠ Déjà utilisé", "✗ Non original"],
          datasets: [{
            data: [dist.ORIGINAL, dist.USED, dist.NOT_FOUND],
            backgroundColor: ["#10b981", "#f59e0b", "#ef4444"],
            borderColor: "#fff",
            borderWidth: 3,
            hoverOffset: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "62%",
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: getChartColors().text,
                padding: 14,
                font: { size: 12, weight: "600" },
                usePointStyle: true,
                pointStyle: "circle"
              }
            }
          }
        }
      });
    }
  } catch (e) {
    console.warn("chartResults:", e);
  }

  try {
    const { data, error } = await sb.rpc("admin_get_top_lots");
    if (error) throw error;

    const labels = (data || []).map(t => t.lot || "—");
    const values = (data || []).map(t => parseInt(t.count, 10) || 0);

    const ctx = $("chartTopLots");
    if (ctx) {
      if (chartTopLots) chartTopLots.destroy();

      if (labels.length === 0) {
        const parent = ctx.parentElement;
        if (parent && !parent.querySelector(".empty-msg")) {
          parent.innerHTML = `<p class="muted empty-msg" style="text-align:center;padding:40px 0">${tr("Aucune donnée.")}</p>`;
        }
        return;
      }

      chartTopLots = new Chart(ctx, {
        type: "bar",
        data: {
          labels,
          datasets: [{
            label: "Vérifications",
            data: values,
            backgroundColor: [
              "rgba(16,185,129,0.85)",
              "rgba(59,130,246,0.85)",
              "rgba(245,158,11,0.85)",
              "rgba(168,85,247,0.85)",
              "rgba(236,72,153,0.85)"
            ],
            borderRadius: 8,
            borderSkipped: false,
            barThickness: 40
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          indexAxis: "y",
          plugins: { legend: { display: false } },
          scales: {
            x: {
              beginAtZero: true,
              ticks: { color: getChartColors().text, precision: 0 },
              grid: { color: getChartColors().grid }
            },
            y: {
              ticks: { color: getChartColors().text, font: { size: 12, weight: "600" } },
              grid: { display: false }
            }
          }
        }
      });
    }
  } catch (e) {
    console.warn("chartTopLots:", e);
  }
}
window.__reloadCharts = loadCharts;

// ============================================================
// ADVANCED SEARCH
// ============================================================
async function loadAdvancedSearch() {
  const resultsBox = $("advSearchResults");
  const statsBox = $("advSearchStats");
  if (!resultsBox) return;

  const text = ($("advSearchText")?.value || "").trim();
  const status = ($("advSearchStatus")?.value || "").trim();
  const limit = parseInt($("advSearchLimit")?.value || "100", 10);
  const dateFrom = $("advSearchDateFrom")?.value || "";
  const dateTo = $("advSearchDateTo")?.value || "";

  resultsBox.innerHTML = `<p class="muted">${tr("Recherche...")}</p>`;
  if (statsBox) statsBox.style.display = "none";

  try {
    const token = await getAdminToken();
    if (!token) { resultsBox.innerHTML = `<p class="muted">${tr("Connectez-vous.")}</p>`; return; }

    // S4-1: server-side admin search; never reads secret_code via PostgREST,
    // never returns the full code (display is masked server-side).
    const res = await fetch("/api/batch-manager?action=admin-search", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({ access_token: token, q: text, status, dateFrom, dateTo, limit })
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.status !== "OK") {
      resultsBox.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(json.message || ("HTTP " + res.status))}</p>`;
      return;
    }

    advSearchData = json.rows || [];
    if (advSearchData.length === 0) { resultsBox.innerHTML = `<p class="muted" style="text-align:center;padding:40px 0">${tr("Aucun résultat.")}</p>`; return; }

    const counts = { PENDING: 0, UNUSED: 0, USED: 0, DISABLED: 0, EXPIRED: 0 };
    advSearchData.forEach(r => { if (counts[r.secret_status] !== undefined) counts[r.secret_status]++; });

    if (statsBox) {
      statsBox.style.display = "grid";
      statsBox.innerHTML = `
        <div class="stat-card"><div class="stat-value">${advSearchData.length}</div><div class="stat-label">TOTAL</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--warning)">${counts.PENDING}</div><div class="stat-label">PENDING</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--success)">${counts.UNUSED}</div><div class="stat-label">UNUSED</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--primary)">${counts.USED}</div><div class="stat-label">USED</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--danger)">${counts.DISABLED}</div><div class="stat-label">DISABLED</div></div>`;
    }

    let html = "";
    advSearchData.forEach(r => {
      const cls = r.secret_status === "UNUSED" ? "success" : r.secret_status === "PENDING" ? "warning" : r.secret_status === "USED" ? "success" : "danger";
      const date = r.created_at ? new Date(r.created_at).toLocaleString() : "—";
      html += `<div class="log-row log-${cls}" style="padding:14px">
        <div class="log-top"><span class="log-result log-result-${cls}">${escapeHtml(r.secret_status)}</span><span class="log-date">${escapeHtml(date)}</span></div>
        <div class="log-code" style="font-size:14px">${escapeHtml(r.masked_code || "•••••••")}</div>
        <div class="log-meta">${r.brand ? `<span>🏷 ${escapeHtml(r.brand)}</span>` : ""}${r.lot ? `<span>📦 ${escapeHtml(r.lot)}</span>` : ""}</div>
      </div>`;
    });
    resultsBox.innerHTML = html;
  } catch (err) { resultsBox.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(err.message)}</p>`; }
}

// ============================================================
// ORDERS
// ============================================================
const ORDER_STATUS_LABELS = { IN_PRODUCTION: "🟡 En production", READY: "📦 Prête", HANDED_TO_CARRIER: "🟣 Confiée transporteur", SHIPPED: "🚚 Expédiée", AWAITING_PICKUP: "🟠 En attente retrait", AWAITING_HANDOVER: "⏳ En attente remise", DELIVERED: "✅ Livrée", PAID: "💰 Payée", CANCELLED: "❌ Annulée" };
const PAYMENT_LABELS = { UNPAID: "❌ Non payé", PARTIAL: "🟡 Partiel", PAID: "✅ Payé" };

async function loadOrders() {
  const container = $("ordersList");
  const statsBox = $("ordersStats");
  if (!container) return;

  container.innerHTML = `<p class="muted">${tr("Chargement...")}</p>`;
  if (statsBox) statsBox.innerHTML = "";

  const token = await getAdminToken();
  if (!token) return;

  const search = ($("ordersSearch")?.value || "").trim();
  const status = ($("ordersStatus")?.value || "").trim();
  const payment = ($("ordersPayment")?.value || "").trim();

  try {
    const res = await fetch("/api/orders?action=list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: token, search, status, payment_status: payment, limit: 200 })
    });
    const data = await res.json();

    if (data.status !== "OK") { container.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(data.message || "")}</p>`; return; }

    const orders = data.orders || [];

    if (statsBox) {
      const total = orders.length;
      const revenue = orders.reduce((s, o) => s + parseFloat(o.total_price || 0), 0);
      const paid = orders.filter(o => o.payment_status === "PAID").length;
      const unpaid = orders.filter(o => o.payment_status !== "PAID").reduce((s, o) => s + parseFloat(o.total_price || 0) - parseFloat(o.paid_amount || 0), 0);
      statsBox.innerHTML = `
        <div class="stat-card"><div class="stat-value">${total}</div><div class="stat-label">TOTAL</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--success)">${paid}</div><div class="stat-label">✅ PAYÉES</div></div>
        <div class="stat-card"><div class="stat-value" style="font-size:16px">${formatMoney(revenue)}</div><div class="stat-label">💰 REVENU</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--danger);font-size:16px">${formatMoney(unpaid)}</div><div class="stat-label">⚠️ IMPAYÉ</div></div>`;
    }

    if (orders.length === 0) { container.innerHTML = `<p class="muted" style="text-align:center;padding:40px 0">${tr("Aucune commande.")}</p>`; return; }

    let html = "";
    orders.forEach(o => {
      const date = o.created_at ? new Date(o.created_at).toLocaleDateString("fr-FR") : "—";
      const itemsHtml = (o.items || []).map(it => `<span class="brand-order-pill">Lot ${escapeHtml(it.lot_number)} × ${it.quantity}</span>`).join("");
      html += `
        <div class="log-row" style="padding:18px;border-left-color:var(--primary)">
          <div class="log-top">
            <div>
              <div style="font-family:monospace;font-weight:900;font-size:14px">${escapeHtml(o.order_number)}</div>
              <div style="font-weight:800;font-size:15px;margin-top:4px">🏢 ${escapeHtml(o.brand_name)}</div>
            </div>
            <div style="text-align:right">
              <span class="brand-status-pill ${o.order_status}">${ORDER_STATUS_LABELS[o.order_status] || o.order_status}</span>
              <div style="margin-top:6px"><span class="brand-payment-pill ${o.payment_status}">${PAYMENT_LABELS[o.payment_status] || o.payment_status}</span></div>
            </div>
          </div>
          <div class="log-meta" style="margin:10px 0">📅 ${escapeHtml(date)}${o.brand_phone ? ` • 📱 ${escapeHtml(o.brand_phone)}` : ""}</div>
          ${itemsHtml ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0">${itemsHtml}</div>` : ""}
          <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border);margin-top:10px">
            <div style="font-size:12px;color:var(--text-secondary)">${o.total_quantity} codes</div>
            <div style="font-size:18px;font-weight:900;color:var(--gold)">${formatMoney(o.total_price)}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
            <button onclick="openOrderDetails(${o.id})" class="btn btn-primary" style="flex:1;min-width:110px;font-size:12px;padding:8px 12px">👁 Détails</button>
            <button onclick="printOrderInvoice(${o.id})" class="btn btn-success" style="flex:1;min-width:110px;font-size:12px;padding:8px 12px">🖨 Facture</button>
          </div>
        </div>`;
    });
    container.innerHTML = html;
  } catch (err) { container.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(err.message)}</p>`; }
}

// ============================================================
// DEBTS
// ============================================================
async function loadDebts() {
  const container = $("debtsList");
  const statsBox = $("debtsStats");
  if (!container) return;
  container.innerHTML = `<p class="muted">${tr("Chargement...")}</p>`;
  if (statsBox) statsBox.innerHTML = "";

  try {
    const { data, error } = await sb.rpc("admin_get_debts");
    if (error) throw error;

    debtsData = data || [];
    const totalDue = debtsData.reduce((s, d) => s + parseFloat(d.total_due || 0), 0);
    const totalInv = debtsData.reduce((s, d) => s + (d.invoices_count || 0), 0);
    const critical = debtsData.filter(d => d.days_old >= 60).length;

    if (statsBox) {
      statsBox.innerHTML = `
        <div class="stat-card"><div class="stat-value" style="color:var(--danger);font-size:18px">${formatMoney(totalDue)}</div><div class="stat-label">💰 TOTAL DÛ</div></div>
        <div class="stat-card"><div class="stat-value">${debtsData.length}</div><div class="stat-label">🏢 MARQUES</div></div>
        <div class="stat-card"><div class="stat-value">${totalInv}</div><div class="stat-label">📋 FACTURES</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--danger)">${critical}</div><div class="stat-label">🔴 +60J</div></div>`;
    }

    const badge = $("debtsBadge");
    if (badge) { if (debtsData.length > 0) { badge.textContent = debtsData.length; badge.style.display = "inline-block"; } else badge.style.display = "none"; }

    const search = ($("debtsSearch")?.value || "").toLowerCase().trim();
    const sortBy = $("debtsSort")?.value || "days";
    const minAge = parseInt($("debtsAge")?.value || "0", 10);

    let filtered = debtsData.filter(d => {
      if (search && !d.brand_name.toLowerCase().includes(search)) return false;
      if (minAge > 0 && (d.days_old || 0) < minAge) return false;
      return true;
    });

    if (sortBy === "days") filtered.sort((a, b) => (b.days_old || 0) - (a.days_old || 0));
    else if (sortBy === "amount") filtered.sort((a, b) => parseFloat(b.total_due || 0) - parseFloat(a.total_due || 0));
    else if (sortBy === "invoices") filtered.sort((a, b) => (b.invoices_count || 0) - (a.invoices_count || 0));

    if (filtered.length === 0) { container.innerHTML = `<div style="text-align:center;padding:40px 20px;color:var(--success);font-size:14px;font-weight:800">✅ ${tr("Aucune dette")}</div>`; return; }

    let html = "";
    filtered.forEach(d => {
      const days = d.days_old || 0;
      let sev = "low";
      if (days >= 60) sev = "critical";
      else if (days >= 30) sev = "high";
      else if (days >= 15) sev = "medium";
      const sevColor = { low: "var(--success)", medium: "var(--warning)", high: "#f97316", critical: "var(--danger)" }[sev];

      const invoicesHtml = (d.invoices || []).map(inv => {
        const date = inv.created_at ? new Date(inv.created_at).toLocaleDateString("fr-FR") : "—";
        return `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);font-size:12px">
          <div><div style="font-family:monospace;font-weight:800">${escapeHtml(inv.order_number)}</div><div style="font-size:10px;color:var(--text-secondary);margin-top:2px">📅 ${escapeHtml(date)}</div></div>
          <div style="font-weight:900;color:var(--danger);white-space:nowrap;margin-left:8px">${formatMoney(inv.due)}</div>
        </div>`;
      }).join("");

      html += `
        <div class="log-row" style="padding:18px;border-left:4px solid ${sevColor}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;flex-wrap:wrap">
            <div style="flex:1;min-width:0">
              <div style="font-weight:900;font-size:16px;margin-bottom:4px">🏢 ${escapeHtml(d.brand_name)}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11px">
                <span style="padding:3px 9px;background:${sevColor}20;color:${sevColor};border-radius:100px;font-weight:800">📅 ${days} jours</span>
                <span style="padding:3px 9px;background:var(--bg-secondary);border-radius:100px;font-weight:800;color:var(--text-secondary)">📋 ${d.invoices_count} facture(s)</span>
              </div>
            </div>
            <div style="text-align:right">
              <div style="font-size:22px;font-weight:900;color:var(--danger)">${formatMoney(d.total_due)}</div>
              <div style="font-size:9px;color:var(--text-tertiary);font-weight:800;letter-spacing:1px">TOTAL DÛ</div>
            </div>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);margin-bottom:12px;display:flex;gap:12px;flex-wrap:wrap">
            ${d.brand_phone ? `<span>📱 ${escapeHtml(d.brand_phone)}</span>` : ""}
            ${d.brand_email ? `<span>📧 ${escapeHtml(d.brand_email)}</span>` : ""}
          </div>
          <div style="background:var(--bg-secondary);border:1px dashed var(--border);border-radius:10px;padding:10px 12px;margin-bottom:12px">${invoicesHtml}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="mark-paid-btn btn btn-success" data-order-ids="${(d.invoices || []).map(i => i.id).join(',')}" style="flex:1;min-width:110px;font-size:12px;padding:8px 12px">✅ Marquer payé</button>
            ${d.brand_phone ? `<a href="https://wa.me/${encodeURIComponent(d.brand_phone.replace(/[^0-9]/g,''))}" target="_blank" rel="noopener" class="btn btn-ghost" style="flex:1;min-width:110px;font-size:12px;padding:8px 12px;background:#25D366;color:#fff;border:0">💬 Rappel</a>` : ""}
          </div>
        </div>`;
    });
    container.innerHTML = html;

    container.querySelectorAll(".mark-paid-btn").forEach(btn => {
      btn.onclick = () => markDebtAsPaid(btn.dataset.orderIds);
    });
  } catch (err) { container.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(err.message)}</p>`; }
}

async function markDebtAsPaid(idsStr) {
  const ids = idsStr.split(",").map(s => parseInt(s, 10)).filter(n => n > 0);
  if (ids.length === 0) return;
  if (!confirm(`Marquer ${ids.length} facture(s) comme payées ?`)) return;

  const token = await getAdminToken();
  if (!token) return;
  try {
    for (const id of ids) {
      await fetch("/api/orders?action=update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ access_token: token, order_id: id, payment_status: "PAID", order_status: "PAID" })
      });
    }
    window.toast("✅ Factures marquées payées", "success");
    loadDebts();
    loadOrders();
  } catch (e) { window.toast("Erreur : " + e.message, "error"); }
}

// ============================================================
// INVENTORY
// ============================================================
async function loadInventory() {
  const container = $("inventoryMovements");
  const statsBox = $("inventoryStats");
  const alertBox = $("inventoryAlert");
  const alertText = $("inventoryAlertText");
  const badge = $("inventoryBadge");
  if (!container) return;

  container.innerHTML = `<p class="muted">${tr("Chargement...")}</p>`;
  if (statsBox) statsBox.innerHTML = "";

  try {
    const { data, error } = await sb.rpc("admin_get_inventory");
    if (error) throw error;
    if (data && data.error) throw new Error(data.error);

    inventoryData = data;
    const current = data.current_stock || 0;
    const totalIn = data.total_in || 0;
    const totalOut = data.total_out || 0;
    const minStock = data.min_stock || 1000;
    const isAlert = data.alert === true;

    if (statsBox) {
      statsBox.innerHTML = `
        <div class="stat-card"><div class="stat-value" style="color:${current <= minStock ? "var(--danger)" : "var(--success)"}">${current.toLocaleString("fr-FR")}</div><div class="stat-label">📦 STOCK</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--success)">+${totalIn.toLocaleString("fr-FR")}</div><div class="stat-label">📥 ENTRÉES</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--danger)">-${totalOut.toLocaleString("fr-FR")}</div><div class="stat-label">📤 SORTIES</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--text-secondary)">${minStock.toLocaleString("fr-FR")}</div><div class="stat-label">⚠️ SEUIL</div></div>`;
    }

    if (alertBox) {
      if (isAlert) { alertBox.classList.remove("hidden"); if (alertText) alertText.textContent = `Stock bas (${current.toLocaleString("fr-FR")}). Seuil min: ${minStock.toLocaleString("fr-FR")}.`; }
      else alertBox.classList.add("hidden");
    }

    if (badge) { if (isAlert) { badge.textContent = "!"; badge.style.display = "inline-block"; } else badge.style.display = "none"; }

    const movements = data.recent_movements || [];
    if (movements.length === 0) { container.innerHTML = `<p class="muted" style="text-align:center;padding:30px 0">${tr("Aucun mouvement.")}</p>`; return; }

    let html = "";
    movements.forEach(m => {
      const date = m.created_at ? new Date(m.created_at).toLocaleString("fr-FR") : "—";
      const sign = m.movement_type === "IN" ? "+" : m.movement_type === "OUT" ? "-" : "±";
      const absQty = Math.abs(m.quantity);
      const typeLabels = { IN: "📥 Entrée", OUT: "📤 Sortie", ADJUST: "⚙️ Ajustement" };
      const cls = m.movement_type === "IN" ? "success" : m.movement_type === "OUT" ? "danger" : "warning";
      html += `<div class="log-row log-${cls}" style="padding:14px;display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div style="flex:1;min-width:0">
          <div style="font-weight:800;font-size:13px;margin-bottom:4px">${escapeHtml(m.reason || typeLabels[m.movement_type])}</div>
          <div style="font-size:11px;color:var(--text-secondary)">📅 ${escapeHtml(date)}${m.reference ? ` • 🔗 ${escapeHtml(m.reference)}` : ""}</div>
        </div>
        <div style="font-size:18px;font-weight:900;white-space:nowrap;color:${cls === "success" ? "var(--success)" : cls === "danger" ? "var(--danger)" : "var(--warning)"}">${sign}${absQty.toLocaleString("fr-FR")}</div>
      </div>`;
    });
    container.innerHTML = html;
  } catch (err) { container.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(err.message)}</p>`; }
}

// ============================================================
// PRINT (Labels + Invoice)
// ============================================================
function printLabels(codes, brand, lot, logoUrl) {
  if (!codes || !codes.length) { window.toast("Aucun code.", "error"); return; }
  const mode = ($("printMode") && $("printMode").value) || "labels";
  const url = location.origin + "/verify";
  const w = window.open("", "_blank");
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(url)}`;

  if (mode === "list") {
    let html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Liste</title><style>@page{margin:12mm}body{font-family:Arial;padding:15px;margin:0}.toolbar{background:#111;color:#fff;padding:12px;text-align:center;margin-bottom:20px;border-radius:8px}.toolbar button{background:#fff;color:#111;border:0;padding:10px 24px;border-radius:6px;font-weight:bold;cursor:pointer}.header{text-align:center;margin-bottom:20px;padding-bottom:15px;border-bottom:3px solid #111}table{width:100%;border-collapse:collapse;font-size:13px}th{background:#111;color:#fff;padding:10px 8px;text-align:left}td{padding:9px 8px;border-bottom:1px solid #e5e7eb}.code-cell{font-family:'Courier New';font-weight:bold;font-size:15px;letter-spacing:3px}@media print{.toolbar{display:none!important}}</style></head><body><div class="toolbar"><button onclick="window.print()">🖨 IMPRIMER</button></div><div class="header">${logoUrl ? `<img src="${escapeHtml(logoUrl)}" style="max-height:50px;margin-bottom:10px">` : ""}<h1>${escapeHtml(brand)}</h1><p>Lot: ${escapeHtml(lot)} — Total: ${codes.length}</p></div><table><thead><tr><th>#</th><th>Code</th></tr></thead><tbody>`;
    codes.forEach((code, i) => { html += `<tr><td>${i + 1}</td><td class="code-cell">${escapeHtml(code)}</td></tr>`; });
    html += `</tbody></table></body></html>`;
    w.document.write(html); w.document.close(); return;
  }

  const size = ($("labelSize") && $("labelSize").value) || "60x90";
  let labelWidth = "60mm", labelHeight = "90mm", qrSize = "34mm", codeFontSize = "13px", brandFontSize = "11px";
  if (size === "50x50") { labelWidth = "50mm"; labelHeight = "50mm"; qrSize = "22mm"; codeFontSize = "9px"; brandFontSize = "8px"; }
  else if (size === "70x50") { labelWidth = "70mm"; labelHeight = "50mm"; qrSize = "28mm"; codeFontSize = "11px"; brandFontSize = "10px"; }

  let html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Impression</title><style>@page{margin:8mm}body{font-family:Arial;padding:10px;margin:0;background:#f5f5f5}.toolbar{background:#111;color:#fff;padding:12px;text-align:center;margin-bottom:15px;border-radius:8px}.toolbar button{background:#fff;color:#111;border:0;padding:10px 24px;border-radius:6px;font-weight:bold;cursor:pointer}.info{font-size:12px;color:#333;margin:15px 0;padding:14px;background:#fff8e1;border:1px solid #ffe082;border-radius:8px}.sheet{display:flex;flex-wrap:wrap;gap:4mm;background:#fff;padding:10px;border-radius:8px}.label{width:${labelWidth};height:${labelHeight};border:1px dashed #bbb;display:flex;flex-direction:column;page-break-inside:avoid;background:#fff;position:relative;border-radius:3mm;overflow:hidden}.label-top{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:3mm;text-align:center}.label-logo{max-height:8mm;max-width:40mm;margin-bottom:1.5mm}.label-brand{font-size:${brandFontSize};font-weight:bold;letter-spacing:2px;margin-bottom:2mm}.label-qr{width:${qrSize};height:${qrSize}}.label-inst{font-size:7px;color:#666;margin-top:2mm}.label-fold{height:6mm;display:flex;align-items:center;justify-content:center;font-size:6px;color:#888;border-top:1px dashed #666;border-bottom:1px dashed #666;background:repeating-linear-gradient(45deg,#f0f0f0,#f0f0f0 3px,#e8e8e8 3px,#e8e8e8 6px)}.label-bottom{height:28mm;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2mm;text-align:center}.label-code{font-family:'Courier New';font-size:${codeFontSize};font-weight:bold;letter-spacing:3px;padding:1.5mm 3mm;border:1px solid #ddd;border-radius:2mm;background:#fafafa}.label-hint{font-size:5.5px;color:#999;margin-top:1.5mm;font-style:italic}@media print{.toolbar,.info{display:none!important}.sheet{padding:0;gap:2mm}}</style></head><body><div class="toolbar"><button onclick="window.print()">🖨 IMPRIMER</button></div><div class="info"><b>📋 MODE D'EMPLOI :</b> Pliez le long de la ligne pointillée.</div><div class="sheet">`;

  codes.forEach(code => { html += `<div class="label"><div class="label-top">${logoUrl ? `<img class="label-logo" src="${escapeHtml(logoUrl)}">` : ""}<div class="label-brand">${escapeHtml(brand)}</div><img class="label-qr" src="${qrUrl}"><div class="label-inst">Scannez puis entrez le code</div></div><div class="label-fold">✂ - - - PLIEZ ICI - - - ✂</div><div class="label-bottom"><div class="label-code">${escapeHtml(code)}</div><div class="label-hint">Ne pas révéler avant l'achat</div></div></div>`; });
  html += `</div></body></html>`;
  w.document.write(html); w.document.close();
}

window.printOrderInvoice = async function(orderId) {
  const token = await getAdminToken();
  if (!token) return;
  try {
    const res = await fetch("/api/orders?action=get", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ access_token: token, order_id: orderId }) });
    const data = await res.json();
    if (data.status !== "OK") { window.toast("Erreur : " + (data.message || ""), "error"); return; }
    const o = data.order;
    const w = window.open("", "_blank");
    const itemsRows = (o.items || []).map(it => `<tr><td>Lot ${escapeHtml(it.lot_number)}</td><td style="text-align:right">${it.quantity}</td></tr>`).join("");
    const date = o.created_at ? new Date(o.created_at).toLocaleDateString("fr-FR") : "—";
    let html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Facture ${escapeHtml(o.order_number)}</title><style>@page{margin:15mm}*{box-sizing:border-box}body{font-family:-apple-system,Arial;padding:20px;margin:0;color:#0f172a;background:#f8fafc}.toolbar{background:#0f172a;color:#fff;padding:12px;text-align:center;margin-bottom:20px;border-radius:8px}.toolbar button{background:#16a34a;color:#fff;border:0;padding:10px 24px;border-radius:6px;font-weight:bold;cursor:pointer;font-size:14px}.invoice{background:#fff;border-radius:12px;padding:30px;max-width:800px;margin:0 auto;box-shadow:0 4px 20px rgba(0,0,0,0.08)}.header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:30px;padding-bottom:20px;border-bottom:3px solid #0f172a;flex-wrap:wrap;gap:20px}.brand-info h1{margin:0 0 8px;font-size:24px}.brand-info p{margin:4px 0;font-size:13px;color:#64748b}.invoice-meta{text-align:right}.invoice-meta h2{margin:0 0 8px;font-size:20px;color:#16a34a;font-family:'Courier New'}.invoice-meta p{margin:4px 0;font-size:13px}.client-info{margin-bottom:24px;padding:16px;background:#f8fafc;border-radius:10px}.client-info h3{margin:0 0 8px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#64748b}.client-info p{margin:4px 0;font-size:14px}.items-table{width:100%;border-collapse:collapse;margin:20px 0;font-size:14px}.items-table th{background:#0f172a;color:#fff;padding:12px 10px;text-align:left;font-size:11px}.items-table td{padding:12px 10px;border-bottom:1px solid #e2e8f0}.totals{margin-top:24px;margin-left:auto;max-width:320px}.totals-row{display:flex;justify-content:space-between;padding:8px 0;font-size:14px;border-bottom:1px dashed #e2e8f0}.totals-row.grand-total{padding:16px 0;font-size:20px;font-weight:900;border-top:3px solid #0f172a;border-bottom:3px solid #0f172a;color:#16a34a}.footer-info{margin-top:40px;padding-top:20px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center}@media print{.toolbar{display:none!important}body{background:#fff;padding:0}.invoice{box-shadow:none;padding:0}}</style></head><body><div class="toolbar"><button onclick="window.print()">🖨 IMPRIMER LA FACTURE</button></div><div class="invoice"><div class="header"><div class="brand-info"><h1>👑 Original</h1><p>+213 556 339 415</p><p>mepirf@gmail.com</p></div><div class="invoice-meta"><h2>${escapeHtml(o.order_number)}</h2><p><b>Date:</b> ${escapeHtml(date)}</p></div></div><div class="client-info"><h3>👤 Client</h3><p><b>${escapeHtml(o.brand_name)}</b></p>${o.brand_phone ? `<p>📱 ${escapeHtml(o.brand_phone)}</p>` : ""}${o.brand_email ? `<p>📧 ${escapeHtml(o.brand_email)}</p>` : ""}</div><table class="items-table"><thead><tr><th>Description</th><th style="text-align:right">Quantité</th></tr></thead><tbody>${itemsRows}</tbody></table><div class="totals"><div class="totals-row"><span>Sous-total</span><b>${formatMoney(o.subtotal)}</b></div>${parseFloat(o.discount_amount || 0) > 0 ? `<div class="totals-row"><span>Remise (${o.discount_percent}%)</span><b>-${formatMoney(o.discount_amount)}</b></div>` : ""}${parseFloat(o.delivery_cost || 0) > 0 ? `<div class="totals-row"><span>Livraison</span><b>${formatMoney(o.delivery_cost)}</b></div>` : ""}<div class="totals-row grand-total"><span>TOTAL</span><b>${formatMoney(o.total_price)}</b></div></div><div class="footer-info"><p>Merci pour votre confiance 🙏</p><p>ORDIZ — Protection contre la contrefaçon</p></div></div></body></html>`;
    w.document.write(html); w.document.close();
  } catch (e) { window.toast("Erreur : " + e.message, "error"); }
};

// ============================================================
// EXCEL
// ============================================================
function downloadExcel(data, filename, sheetName) {
  if (!data || data.length === 0) { window.toast("Aucune donnée.", "error"); return; }
  if (typeof XLSX === "undefined") { window.toast("XLSX non chargé.", "error"); return; }
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName || "Sheet1");
  const keys = Object.keys(data[0]);
  ws["!cols"] = keys.map(k => { let maxLen = k.length; data.forEach(row => { const v = String(row[k] || ""); if (v.length > maxLen) maxLen = v.length; }); return { wch: Math.min(maxLen + 2, 50) }; });
  XLSX.writeFile(wb, filename + "_" + new Date().toISOString().slice(0, 10) + ".xlsx");
}

// ============================================================
// EVENT LISTENERS
// ============================================================
const _lfb = $("loginForm");

async function refresh() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { const lp = $("loginPage"); if (lp) lp.classList.remove("hidden"); const aa = $("adminApp"); if (aa) aa.classList.add("hidden"); return; }
  const isAdmin = await checkAdminServer(session.access_token);
  if (!isAdmin) {
    await sb.auth.signOut(); const lp = $("loginPage"); if (lp) lp.classList.remove("hidden"); const aa = $("adminApp"); if (aa) aa.classList.add("hidden");
    const el = $("loginError"); if (el) { el.className = "result danger"; el.innerHTML = `<p style="margin:0">⛔ ${tr("Ce compte n'est pas autorisé.")}</p>`; el.classList.remove("hidden"); }
    return;
  }
  // S4-22 — if this admin has a verified TOTP factor but the session is AAL1, require MFA before showing the dashboard.
  try {
    const aal = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    const lvl = (aal && aal.data) ? aal.data : aal;
    // Require MFA only when the current session is NOT already AAL2 (and a verified factor exists).
    if (lvl && lvl.currentLevel !== 'aal2' && lvl.nextLevel === 'aal2') { showMfaChallenge(session); return; }
  } catch (e) { /* if AAL check is unavailable, fall through (do not lock out) */ }
    const lp = $("loginPage"); if (lp) lp.classList.add("hidden");
  
  // إظهار شاشة التحميل
  const loader = $("adminLoadingScreen");
  if (loader) loader.style.display = "flex";
  
  const aa = $("adminApp"); if (aa) aa.classList.remove("hidden");

  // إخفاء شاشة التحميل بعد تحميل البيانات (بعد 1.5 ثانية تقريباً)
  setTimeout(() => {
    if (loader) loader.style.display = "none";
  }, 1500);
  const url = location.origin + "/verify"; const pu = $("publicUrl"); if (pu) pu.textContent = url;
  const qr = $("qr"); if (qr && qr.innerHTML.trim() === "") new QRCode(qr, { text: url, width: 180, height: 180 });
loadStats(); loadLog(); loadFeedback(); loadCharts(); loadMessagesBadge(); loadFakesBadge();
try { if (sessionStorage.getItem("ordiz_audit_login") !== session.user.id) { await fetch("/api/batch-manager?action=audit-event", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: JSON.stringify({ event: "login" }) }); sessionStorage.setItem("ordiz_audit_login", session.user.id); } } catch (e) { console.warn("audit login event failed", e && e.message ? e.message : e); }
}

refresh();
window.__adminRefresh = refresh;

if (_lfb) _lfb.addEventListener("submit", async (e) => {
  e.preventDefault();
  const emailInput = $("email").value.trim();
  const passwordInput = $("password").value;
  const el = $("loginError");
  const lb = $("loginBtn");
  if (lb) { lb.disabled = true; lb.textContent = "CONNEXION..."; }
  const { data, error } = await sb.auth.signInWithPassword({ email: emailInput, password: passwordInput });
  if (error) { if (lb) { lb.disabled = false; lb.textContent = tr("SE CONNECTER"); } if (el) { el.className = "result danger"; el.innerHTML = `<p style="margin:0">${escapeHtml(error.message)}</p>`; el.classList.remove("hidden"); } return; }
  const isAdmin = await checkAdminServer(data.session.access_token);
  if (!isAdmin) { await sb.auth.signOut(); if (lb) { lb.disabled = false; lb.textContent = tr("SE CONNECTER"); } if (el) { el.className = "result danger"; el.innerHTML = `<p style="margin:0">⛔ ${tr("Ce compte n'est pas autorisé.")}</p>`; el.classList.remove("hidden"); } return; }
  if (el) el.classList.add("hidden"); if (lb) { lb.disabled = false; lb.textContent = tr("SE CONNECTER"); }
  refresh();
});

const _lb = $("logoutBtn");
if (_lb) _lb.onclick = async () => {
  try { const { data: { session } } = await sb.auth.getSession(); if (session) { await fetch("/api/batch-manager?action=audit-event", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: JSON.stringify({ event: "logout" }) }); } } catch (e) {}
  try { sessionStorage.removeItem("ordiz_audit_login"); } catch (e) {}
  await sb.auth.signOut(); location.reload();
};

const _rlb = $("refreshLogBtn"); if (_rlb) _rlb.onclick = () => loadLog();
const _rfb = $("refreshFeedbackBtn"); if (_rfb) _rfb.onclick = () => loadFeedback();
const _rbb = $("refreshBrandsBtn"); if (_rbb) _rbb.onclick = () => loadBrands();
const _rvb = $("refreshVisitorsBtn"); if (_rvb) _rvb.onclick = () => loadVisitors();
const _rfb2 = $("refreshFakesBtn"); if (_rfb2) _rfb2.onclick = () => { loadFakes(); loadFakesBadge(); };
const _rrb = $("refreshRiskBtn"); if (_rrb) _rrb.onclick = () => loadRiskDashboard();
const _rarb = $("riskAlertRefreshBtn"); if (_rarb) _rarb.onclick = () => loadRiskAlerts();
const _ragb = $("riskAlertGenerateBtn"); if (_ragb) _ragb.onclick = async () => { try { const { data: { session } } = await sb.auth.getSession(); if (!session) { window.toast("Session requise", "error"); return; } const res = await fetch("/api/batch-manager?action=risk-alerts-refresh", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: "{}" }); const d = await res.json().catch(() => ({})); if (!res.ok || d.status !== "OK") { window.toast("Erreur : " + (d.message || "régénération impossible"), "error"); return; } window.toast("Alertes actualisées", "success"); loadRiskAlerts(); } catch (e) { window.toast("Erreur : " + (e.message || "inattendue"), "error"); } };
const _ral = $("riskAlertLevel"); if (_ral) _ral.onchange = () => loadRiskAlerts();
const _ras = $("riskAlertStatus"); if (_ras) _ras.onchange = () => loadRiskAlerts();
const _rax = $("riskAlertSearch"); if (_rax) _rax.oninput = () => loadRiskAlerts();
const _asb = $("auditSearchBtn"); if (_asb) _asb.onclick = () => { auditOffset = 0; loadAuditLog(); };
const _arb = $("auditRefreshBtn"); if (_arb) _arb.onclick = () => { auditOffset = 0; loadAuditLog(); };
const _apb = $("auditPrevBtn"); if (_apb) _apb.onclick = () => { auditOffset = Math.max(0, auditOffset - AUDIT_LIMIT); loadAuditLog(); };
const _anb = $("auditNextBtn"); if (_anb) _anb.onclick = () => { auditOffset += AUDIT_LIMIT; loadAuditLog(); };
const _rfaq = $("refreshFaqBtn"); if (_rfaq) _rfaq.onclick = () => loadFAQ();
const _rob = $("refreshOrdersBtn"); if (_rob) _rob.onclick = () => loadOrders();
const _rdebts = $("refreshDebtsBtn"); if (_rdebts) _rdebts.onclick = () => loadDebts();
const _rinv = $("refreshInventoryBtn"); if (_rinv) _rinv.onclick = () => loadInventory();
const _rmb = $("refreshMessagesBtn"); if (_rmb) _rmb.onclick = () => { loadMessages(); loadMessagesBadge(); };

document.querySelectorAll(".tabs .tab").forEach(t => {
  t.addEventListener("click", () => {
    const parent = t.parentElement;
    parent.querySelectorAll(".tab").forEach(x => x.classList.remove("active"));
    t.classList.add("active");
    if (parent.id === "feedbackTabs") { currentFeedbackFilter = t.dataset.tab; loadFeedback(); }
    else if (parent.id === "messagesTabs") { currentMessagesFilter = t.dataset.tab; loadMessages(); }
    else if (parent.id === "visitorTabs") { currentVisitorFilter = t.dataset.tab; loadVisitors(); }
    else if (parent.id === "fakesTabs") { currentFakesFilter = t.dataset.tab; loadFakes(); }
        });
});

// ============================================================
// CREATE BATCH
// ============================================================
// ============================================================
// ✅ فحص فوري لحقل "Lot" وتلوينه إذا كان مستعملاً
// ============================================================
const lotInput = $("lot");
if (lotInput) {
  let lotCheckTimeout = null;
  
  lotInput.addEventListener("input", () => {
    // إزالة اللون الأحمر والرسالة القديمة
    lotInput.style.borderColor = "";
    lotInput.style.boxShadow = "";
    const oldMsg = document.getElementById("lot-error-msg");
    if (oldMsg) oldMsg.remove();

    const lotValue = lotInput.value.trim();
    if (!lotValue) return;

    // انتظار 500ms بعد توقف الكتابة (Debounce) لتجنب الضغط على قاعدة البيانات
    clearTimeout(lotCheckTimeout);
    lotCheckTimeout = setTimeout(async () => {
      try {
        const { data: existing } = await sb
          .from("qr_codes")
          .select("id")
          .ilike("lot", lotValue)
          .limit(1);

        if (existing && existing.length > 0) {
          // ❌ الاسم مستعمل: اجعل الحقل أحمر
          lotInput.style.borderColor = "#dc2626";
          lotInput.style.boxShadow = "0 0 0 4px rgba(220, 38, 38, 0.15)";
          
          // إضافة رسالة صغيرة تحت الحقل
          const msg = document.createElement("div");
          msg.id = "lot-error-msg";
          msg.style.cssText = "color: #dc2626; font-size: 11px; font-weight: 700; margin-top: 4px;";
          msg.textContent = "⚠️ رقم اللوت مستعمل بالفعل";
          lotInput.parentElement.appendChild(msg);
        } else {
          // ✅ الاسم متاح: اجعله أخضر
          lotInput.style.borderColor = "#16a34a";
          lotInput.style.boxShadow = "0 0 0 4px rgba(22, 163, 74, 0.15)";
        }
      } catch (e) {
        console.warn("Lot check error:", e);
      }
    }, 500);
  });
}
const _cb = $("createBtn");
if (_cb) _cb.onclick = async () => {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { window.toast("Connectez-vous.", "error"); return; }

  const brand = $("brand").value.trim();
  if (!brand) { window.toast("Marque obligatoire.", "error"); return; }

  const qty = Math.min(200000, Math.max(1, Number($("quantity").value) || 1));
  const statusRadio = document.querySelector('input[name="initial_status"]:checked');
  const initialStatus = statusRadio ? statusRadio.value : "PENDING";

  _cb.disabled = true;
  _cb.textContent = "CRÉATION...";
  const ar = $("adminResult"); if (ar) ar.className = "result hidden";
const lotValue = $("lot").value.trim();
  if (lotValue) {
    // فحص سريع من الواجهة (اختياري)
    const { data: existing } = await sb
      .from("qr_codes")
      .select("id")
      .ilike("lot", lotValue)
      .limit(1);

    if (existing && existing.length > 0) {
      if (ar) {
        ar.className = "result danger";
        ar.innerHTML = `<p>⚠️ رقم الدفعة "${lotValue}" مستعمل بالفعل. الرجاء اختيار رقم آخر.</p>`;
      }
      window.toast("رقم الدفعة مستعمل بالفعل", "error");
      _cb.disabled = false;
      _cb.textContent = "CRÉER LE LOT";
      return; // أوقف العملية
    }
  }
  try {
    const res = await fetch("/api/batch-manager?action=create", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token },
      body: JSON.stringify({
        brand, product_name: $("product_name").value.trim() || null, reference: $("reference").value.trim() || null,
        lot: $("lot").value.trim() || null, manufacture_date: $("manufacture_date").value || null,
        expiry_date: $("expiry_date").value || null, product_image: $("product_image").value.trim() || null,
        logo_url: $("logo_url").value.trim() || null, instagram_url: $("instagram_url").value.trim() || null,
        facebook_url: $("facebook_url").value.trim() || null, tiktok_url: $("tiktok_url").value.trim() || null,
        whatsapp: $("whatsapp").value.trim() || null, website_url: $("website_url").value.trim() || null,
        reorder_url: $("reorder_url").value.trim() || null,
        show_whatsapp: $("show_whatsapp").checked, show_website_url: $("show_website_url").checked,
        show_reorder_url: $("show_reorder_url").checked, show_instagram: $("show_instagram").checked,
        show_facebook: $("show_facebook").checked, show_tiktok: $("show_tiktok").checked,
        show_brand: $("show_brand").checked, show_product_name: $("show_product_name").checked,
        show_reference: $("show_reference").checked, show_logo: $("show_logo").checked,
        show_product_image: $("show_product_image").checked, show_thank_you: $("show_thank_you").checked,
        show_manufacture_date: $("show_manufacture_date").checked, show_expiry_date: $("show_expiry_date").checked,
        description: $("description").value.trim() || null, quantity: qty, initial_status: initialStatus,
        access_token: session.access_token
      })
    });

    const data = await res.json();

    if (data.status === "OK") {
      lastCodes = data.codes || [];
      lastLogo = $("logo_url").value.trim() || "";
      if (ar) {
        ar.className = "result success";
        ar.innerHTML = `<h2>${tr("✓ LOT CRÉÉ")}</h2><p>${data.inserted} ${tr("codes générés")}.</p>`;
      }
      const pb = $("printBtn"); if (pb) pb.classList.remove("hidden");
      const ebt = $("exportNewLotBtn"); if (ebt) ebt.classList.remove("hidden");
      loadStats();
      loadCharts();
    } else {
      if (ar) { ar.className = "result danger"; ar.innerHTML = `<p>${tr("Erreur : ")}${escapeHtml(data.message || "")}</p>`; }
    }
  } catch (err) {
    if (ar) { ar.className = "result danger"; ar.innerHTML = `<p>${tr("Erreur : ")}${escapeHtml(err.message)}</p>`; }
  } finally {
    _cb.disabled = false;
    _cb.textContent = "CRÉER LE LOT";
  }
};

const _pb = $("printBtn");
if (_pb) _pb.onclick = () => {
  printLabels(lastCodes, $("brand").value.trim() || "MARQUE", $("lot").value.trim() || "", lastLogo);
};

const _enlb = $("exportNewLotBtn");
if (_enlb) _enlb.onclick = () => {
  if (!lastCodes || lastCodes.length === 0) { window.toast("Aucun code.", "error"); return; }
  const brand = $("brand").value.trim() || "MARQUE";
  const lot = $("lot").value.trim() || "—";
  const rows = lastCodes.map((code, i) => ({ "#": i + 1, "Code": code, "Statut": "UNUSED", "Lot": lot, "Marque": brand }));
  downloadExcel(rows, "Codes_" + lot, "Codes");
};

// ============================================================
// SEARCH
// ============================================================
const _sBtn = $("searchBtn");
if (_sBtn) _sBtn.onclick = async () => {
  const code = ($("searchCode").value || "").trim().toUpperCase();
  const res = $("searchResult");
  if (!res) return;
  if (!code) { res.className = "result hidden"; return; }

  // S4-1: server-side lookup by SHA-256 hash; no plaintext read or full code return.
  const token = await getAdminToken();
  if (!token) { res.className = "result danger"; res.innerHTML = `<h2>${tr("Connectez-vous.")}</h2>`; return; }
  let data = null, error = null;
  try {
    const resp = await fetch("/api/batch-manager?action=admin-lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({ access_token: token, code })
    });
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok || json.status !== "OK") error = json.message || ("HTTP " + resp.status);
    else data = json.found ? [json.row] : [];
  } catch (e) { error = e.message; }

  if (error || !data || data.length === 0) {
    res.className = "result danger";
    res.innerHTML = `<h2>${tr("NON TROUVÉ")}</h2>`;
    return;
  }

  const r = data[0];
  const cls = r.secret_status === "UNUSED" ? "success" : r.secret_status === "USED" ? "warning" : "danger";
  res.className = "result " + cls;
  res.innerHTML = `<h2>${escapeHtml(r.secret_status || "—")}</h2>
    <div class="details">
      ${r.brand ? `<div><b>Marque</b><span>${escapeHtml(r.brand)}</span></div>` : ""}
      ${r.lot ? `<div><b>Lot</b><span>${escapeHtml(r.lot)}</span></div>` : ""}
    </div>`;
};

// ============================================================
// LOAD LOT
// ============================================================
const _llb = $("loadLotBtn");
if (_llb) _llb.onclick = async () => {
  const lot = ($("editLotSearch").value || "").trim();
  const info = $("lotInfo");
  if (!info) return;

  if (!lot) {
    info.className = "result danger";
    info.innerHTML = `<p>${tr("Entrez un lot.")}</p>`;
    return;
  }

  info.className = "result";
  info.innerHTML = `<p>${tr("Chargement...")}</p>`;

  // Supabase يقصّ كل طلب عند 1000 صف — نقرأ اللوت كاملاً على صفحات
  const PAGE = 1000;
  const MAX_ROWS = 30000;
  let all = [];
  let from = 0;
  let firstError = null;

  while (true) {
    const { data, error } = await sb
      .from("qr_codes")
      .select("id,secret_status,brand,lot,logo_url,product_name,reference,manufacture_date,expiry_date,description,product_image,instagram_url,facebook_url,tiktok_url,whatsapp,website_url,reorder_url,show_whatsapp,show_website_url,show_reorder_url,show_instagram,show_facebook,show_tiktok,show_brand,show_product_name,show_logo,show_product_image,show_reference,show_thank_you,show_manufacture_date,show_expiry_date")
      .eq("lot", lot)
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);

    if (error) { firstError = error; break; }
    if (!data || data.length === 0) break;

    all = all.concat(data);
    if (data.length < PAGE) break;

    from += data.length;
    if (all.length >= MAX_ROWS) break;
  }

  if (firstError || all.length === 0) {
    info.className = "result danger";
    info.innerHTML = `<h2>${tr("AUCUN RÉSULTAT")}</h2>`;
    return;
  }

  const r = all[0];
  loadedLot = lot;
  loadedLotBrand = r.brand || "MARQUE";
  loadedLotLot = r.lot || lot;
  loadedLotLogo = r.logo_url || "";

  info.className = "result success";
  info.innerHTML = `<h2>${all.length} code(s)</h2>` +
    (all.length >= MAX_ROWS ? `<p style="font-size:12px;opacity:.75">(الحد الأقصى ${MAX_ROWS})</p>` : "");

  showBatchStatus(all.map(row => row.secret_status));
  const plb = $("printLotBtn"); if (plb) plb.classList.remove("hidden");
  const eb = $("exportLotCodesBtn"); if (eb) eb.classList.remove("hidden");

  // ✏️ نموذج تعديل معلومات اللوط (كل حقول الإنشاء)
  const meta = all[0] || {};
  const mf = (v) => v ? String(v).slice(0, 10) : "";
  const ev = (v) => v ? String(v).replace(/"/g, "&quot;") : "";
  info.innerHTML += `
    <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--border);">
      <h3 style="font-size:14px;font-weight:800;margin:0 0 12px;">✏️ تعديل معلومات اللوط</h3>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">اسم الشركة</label><input id="editBrand" value="${ev(loadedLotBrand)}" placeholder="اسم الشركة"></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">اسم المنتج</label><input id="editProductName" value="${ev(meta.product_name)}" placeholder="مثال: سيروم 30 مل"></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">المرجع</label><input id="editReference" value="${ev(meta.reference)}" placeholder="REF-001"></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">تاريخ التصنيع</label><input type="date" id="editManufacture" value="${mf(meta.manufacture_date)}"></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">تاريخ الانتهاء</label><input type="date" id="editExpiry" value="${mf(meta.expiry_date)}"></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">رابط صورة المنتج</label><input id="editProductImage" value="${ev(meta.product_image)}" placeholder="https://...jpg"></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">رابط الشعار</label><input id="editLogoUrl" value="${ev(meta.logo_url)}" placeholder="https://...png"></div>
      </div>
      <div style="margin-top:10px;"><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">الوصف</label><textarea id="editDescription" rows="2" placeholder="وصف المنتج...">${(meta.description||"").replace(/</g,"&lt;")}</textarea></div>
      <h3 style="margin:14px 0 10px;font-size:13px;font-weight:800;color:var(--text);">📱 روابط التواصل (اختياري)</h3>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">WhatsApp</label><input id="editWhatsapp" value="${ev(meta.whatsapp)}" placeholder="+213555123456"><label style="display:flex;align-items:center;gap:6px;font-size:11px;margin-top:4px;"><input type="checkbox" id="editShowWhatsapp" ${meta.show_whatsapp !== false ? "checked" : ""}> إظهار</label></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">الموقع الرسمي</label><input id="editWebsite" value="${ev(meta.website_url)}" placeholder="https://..."><label style="display:flex;align-items:center;gap:6px;font-size:11px;margin-top:4px;"><input type="checkbox" id="editShowWebsite" ${meta.show_website_url !== false ? "checked" : ""}> إظهار</label></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">إعادة الطلب</label><input id="editReorder" value="${ev(meta.reorder_url)}" placeholder="https://..."><label style="display:flex;align-items:center;gap:6px;font-size:11px;margin-top:4px;"><input type="checkbox" id="editShowReorder" ${meta.show_reorder_url !== false ? "checked" : ""}> إظهار</label></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">Instagram</label><input id="editInstagram" value="${ev(meta.instagram_url)}" placeholder="https://instagram.com/..."><label style="display:flex;align-items:center;gap:6px;font-size:11px;margin-top:4px;"><input type="checkbox" id="editShowInstagram" ${meta.show_instagram !== false ? "checked" : ""}> إظهار</label></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">Facebook</label><input id="editFacebook" value="${ev(meta.facebook_url)}" placeholder="https://facebook.com/..."><label style="display:flex;align-items:center;gap:6px;font-size:11px;margin-top:4px;"><input type="checkbox" id="editShowFacebook" ${meta.show_facebook !== false ? "checked" : ""}> إظهار</label></div>
        <div style="grid-column:1/-1;"><label style="font-size:11px;font-weight:700;color:var(--text-tertiary);">TikTok</label><input id="editTiktok" value="${ev(meta.tiktok_url)}" placeholder="https://tiktok.com/@..."><label style="display:flex;align-items:center;gap:6px;font-size:11px;margin-top:4px;"><input type="checkbox" id="editShowTiktok" ${meta.show_tiktok !== false ? "checked" : ""}> إظهار</label></div>
      </div>
      <h3 style="margin:14px 0 10px;font-size:13px;font-weight:800;color:var(--text);">👁 إظهار في نتيجة التحقق</h3>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-tertiary);"><input type="checkbox" id="editShowBrand" ${meta.show_brand !== false ? "checked" : ""}> اسم الشركة</label>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-tertiary);"><input type="checkbox" id="editShowProductName" ${meta.show_product_name !== false ? "checked" : ""}> اسم المنتج</label>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-tertiary);"><input type="checkbox" id="editShowReference" ${meta.show_reference !== false ? "checked" : ""}> المرجع</label>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-tertiary);"><input type="checkbox" id="editShowLogo" ${meta.show_logo !== false ? "checked" : ""}> الشعار</label>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-tertiary);"><input type="checkbox" id="editShowProductImage" ${meta.show_product_image !== false ? "checked" : ""}> صورة المنتج</label>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-tertiary);"><input type="checkbox" id="editShowThankYou" ${meta.show_thank_you !== false ? "checked" : ""}> رسالة الشكر</label>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-tertiary);"><input type="checkbox" id="editShowManufactureDate" ${meta.show_manufacture_date !== false ? "checked" : ""}> تاريخ الإنتاج</label>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-tertiary);"><input type="checkbox" id="editShowExpiryDate" ${meta.show_expiry_date !== false ? "checked" : ""}> تاريخ الانتهاء</label>
      </div>
      <button id="saveLotBtn" class="btn btn-primary btn-block" style="margin-top:12px;">💾 حفظ التعديلات</button>
    </div>`;

  const _save = $("saveLotBtn");
  if (_save) _save.onclick = async () => {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { window.toast("انتهت الجلسة — سجّل الدخول مجدداً", "error"); return; }
    _save.disabled = true; _save.textContent = "⏳ جاري الحفظ...";
    try {
      const res = await fetch("/api/batch-manager?action=update-lot", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lot: loadedLot,
          brand: $("editBrand").value,
          filter_brand: loadedLotBrand,
          product_name: $("editProductName").value,
          reference: $("editReference").value,
          manufacture_date: $("editManufacture").value,
          expiry_date: $("editExpiry").value,
          description: $("editDescription").value,
          product_image: $("editProductImage").value,
          logo_url: $("editLogoUrl").value,
          instagram_url: $("editInstagram").value,
          facebook_url: $("editFacebook").value,
          tiktok_url: $("editTiktok").value,
          whatsapp: $("editWhatsapp").value,
          website_url: $("editWebsite").value,
          reorder_url: $("editReorder").value,
          show_whatsapp: $("editShowWhatsapp").checked,
          show_website_url: $("editShowWebsite").checked,
          show_reorder_url: $("editShowReorder").checked,
          show_instagram: $("editShowInstagram").checked,
          show_facebook: $("editShowFacebook").checked,
          show_tiktok: $("editShowTiktok").checked,
          show_brand: $("editShowBrand").checked,
          show_product_name: $("editShowProductName").checked,
          show_reference: $("editShowReference").checked,
          show_logo: $("editShowLogo").checked,
          show_product_image: $("editShowProductImage").checked,
          show_thank_you: $("editShowThankYou").checked,
          show_manufacture_date: $("editShowManufactureDate").checked,
          show_expiry_date: $("editShowExpiryDate").checked,
          access_token: session.access_token
        })
      });
      const result = await res.json();
      if (result.status === "OK") { window.toast("✅ " + result.message, "success"); }
      else { window.toast("خطأ: " + (result.message || ""), "error"); }
    } catch (e) { window.toast("خطأ: " + e.message, "error"); }
    finally { _save.disabled = false; _save.textContent = "💾 حفظ التعديلات"; }
  };

};

function showBatchStatus(statuses) {
  const box = $("batchStatusBox");
  const badge = $("batchStatusBadge");
  const actionsBox = $("batchActionsBox");
  const actBtn = $("activateBatchBtn");
  const disBtn = $("disableBatchBtn");
  if (!box || !badge || !actionsBox) return;

  const counts = { PENDING: 0, UNUSED: 0, USED: 0, DISABLED: 0, EXPIRED: 0 };
  statuses.forEach(s => { if (counts[s] !== undefined) counts[s]++; });

  let label = "—", color = "var(--text)", bg = "var(--bg-secondary)";
  if (counts.PENDING > 0 && counts.UNUSED === 0 && counts.USED === 0) { label = `⏳ EN ATTENTE — ${counts.PENDING}`; color = "var(--warning)"; bg = "var(--warning-soft)"; }
  else if (counts.UNUSED > 0) { label = `🟢 ACTIF — ${counts.UNUSED}`; color = "var(--success)"; bg = "var(--success-soft)"; }
  else if (counts.USED > 0) { label = `🔵 UTILISÉ — ${counts.USED}`; color = "var(--primary)"; bg = "var(--primary-soft)"; }
  else if (counts.DISABLED > 0) { label = `🔴 DÉSACTIVÉ — ${counts.DISABLED}`; color = "var(--danger)"; bg = "var(--danger-soft)"; }

  badge.textContent = label;
  badge.style.color = color;
  box.style.background = bg;
  box.classList.remove("hidden");
  if (actBtn) actBtn.style.display = counts.PENDING > 0 ? "block" : "none";
  if (disBtn) disBtn.style.display = counts.UNUSED > 0 ? "block" : "none";
  actionsBox.classList.toggle("hidden", counts.PENDING === 0 && counts.UNUSED === 0);
}

const _actBtn = $("activateBatchBtn");
if (_actBtn) _actBtn.onclick = async () => {
  if (!loadedLot) return;
  if (!confirm(`Activer le lot "${loadedLot}" ?`)) return;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return;
  try {
    const res = await fetch("/api/batch-actions?action=activate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lot: loadedLot, access_token: session.access_token })
    });
    const result = await res.json();
    if (result.status === "OK") { window.toast("✅ " + result.message, "success"); $("loadLotBtn").click(); }
    else window.toast("Erreur : " + (result.message || ""), "error");
  } catch (e) { window.toast("Erreur : " + e.message, "error"); }
};

const _disBtn = $("disableBatchBtn");
if (_disBtn) _disBtn.onclick = async () => {
  if (!loadedLot) return;
  if (!confirm(`Désactiver le lot "${loadedLot}" ?`)) return;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return;
  try {
    const res = await fetch("/api/batch-actions?action=disable", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lot: loadedLot, access_token: session.access_token })
    });
    const result = await res.json();
    if (result.status === "OK") { window.toast("🛑 " + result.message, "success"); $("loadLotBtn").click(); }
    else window.toast("Erreur : " + (result.message || ""), "error");
  } catch (e) { window.toast("Erreur : " + e.message, "error"); }
};

const _plb = $("printLotBtn");
if (_plb) _plb.onclick = async () => {
  if (!loadedLot) return;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return;
  try {
    const res = await fetch("/api/batch-manager?action=print", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token },
      body: JSON.stringify({ lot: loadedLot, access_token: session.access_token })
    });
    const data = await res.json();
    if (data.status !== "OK") { window.toast("Erreur : " + (data.message || ""), "error"); return; }
    const codes = (data.codes || []).map(c => c.code).filter(Boolean);
    if (codes.length === 0) { window.toast("Aucun code.", "error"); return; }

    try {
      await sb.rpc("admin_add_inventory_movement", {
        p_type: "OUT", p_quantity: -Math.abs(codes.length),
        p_reason: `Impression lot ${loadedLot}`,
        p_reference: `${data.brand || loadedLotBrand || "?"} - Lot ${loadedLot}`
      });
    } catch (e) { console.warn(e); }

    printLabels(codes, data.brand || loadedLotBrand || "MARQUE", data.lot || loadedLotLot, data.logo_url || loadedLotLogo);
  } catch (err) { window.toast("Erreur : " + err.message, "error"); }
};

const _elcb = $("exportLotCodesBtn");
if (_elcb) _elcb.onclick = async () => {
  if (!loadedLot) return;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return;
  try {
    const res = await fetch("/api/batch-manager?action=print", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token },
      body: JSON.stringify({ lot: loadedLot, access_token: session.access_token })
    });
    const data = await res.json();
    if (data.status !== "OK") { window.toast("Erreur", "error"); return; }
    const rows = (data.codes || []).map((c, i) => ({ "#": i + 1, "Code": c.code, "Statut": c.status || "UNUSED", "Lot": data.lot || loadedLot, "Marque": data.brand || loadedLotBrand }));
    downloadExcel(rows, "Codes_" + loadedLot, "Codes");
  } catch (err) { window.toast("Erreur : " + err.message, "error"); }
};

// ============================================================
// ADV SEARCH buttons
// ============================================================
const _advBtn = $("advSearchBtn");
if (_advBtn) _advBtn.onclick = () => loadAdvancedSearch();

const _advReset = $("advResetBtn");
if (_advReset) _advReset.onclick = () => {
  ["advSearchText", "advSearchStatus", "advSearchDateFrom", "advSearchDateTo"].forEach(id => { if ($(id)) $(id).value = ""; });
  if ($("advSearchLimit")) $("advSearchLimit").value = "100";
  const rb = $("advSearchResults"); if (rb) rb.innerHTML = "";
  const sb2 = $("advSearchStats"); if (sb2) sb2.style.display = "none";
  advSearchData = [];
};

const _advExport = $("advExportBtn");
if (_advExport) _advExport.onclick = async () => {
  const token = await getAdminToken();
  if (!token) { window.toast("Connectez-vous.", "error"); return; }
  const limit = parseInt($("advSearchLimit")?.value || "100", 10);
  try {
    // S4-1: advanced export goes through the existing admin-only server export
    // endpoint (same filters as admin-search); full codes are returned only here
    // for the authorized Excel export, exactly like "Tous les codes".
    const res = await fetch("/api/batch-manager?action=export", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({
        access_token: token,
        q: $("advSearchText")?.value?.trim() || "",
        status: $("advSearchStatus")?.value || "",
        dateFrom: $("advSearchDateFrom")?.value || "",
        dateTo: $("advSearchDateTo")?.value || "",
        limit
      })
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.status !== "OK") throw new Error(json.message || ("HTTP " + res.status));
    if (!json.rows || json.rows.length === 0) { window.toast("Aucun résultat.", "error"); return; }
    const rows = json.rows.map(r => ({ "Code": r.secret_code || "", "Statut": r.secret_status || "", "Marque": r.brand || "", "Lot": r.lot || "" }));
    downloadExcel(rows, "Recherche_Avancee", "Résultats");
  } catch (e) { window.toast("Erreur export: " + e.message, "error"); }
};

// ── تصدير كل الأكواد (بلا حد الـ 100) ──
// يمر عبر /api/batch-manager?action=export الذي يتحقق من صلاحية الأدمن في السيرفر،
// ويحترم الفلاتر الحالية (البحث، الحالة، التواريخ).
const _exportAll = $("exportAllCodesBtn");
if (_exportAll) _exportAll.onclick = async () => {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { window.toast("Connectez-vous.", "error"); return; }

  const label = _exportAll.textContent;
  _exportAll.disabled = true;
  _exportAll.textContent = "⏳ EXPORT...";

  try {
    const res = await fetch("/api/batch-manager?action=export", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + session.access_token
      },
      body: JSON.stringify({
        q: $("advSearchText")?.value?.trim() || "",
        status: $("advSearchStatus")?.value || "",
        dateFrom: $("advSearchDateFrom")?.value || "",
        dateTo: $("advSearchDateTo")?.value || "",
        limit: 10000
      })
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.status !== "OK") {
      throw new Error(json.message || ("HTTP " + res.status));
    }

    if (!json.rows || json.rows.length === 0) {
      window.toast("Aucun code à exporter.", "error");
      return;
    }

    const rows = json.rows.map(r => ({
      "Code": r.secret_code || "",
      "Marque": r.brand || "",
      "Produit": r.product_name || "",
      "Référence": r.reference || "",
      "Lot": r.lot || "",
      "Statut": r.secret_status || "",
      "Prix": r.product_price ?? "",
      "Créé le": r.created_at ? new Date(r.created_at).toLocaleString("fr-DZ") : ""
    }));

    downloadExcel(rows, "Codes_QR", "Codes");
    window.toast(
      rows.length + " codes exportés" + (json.truncated ? " (limite atteinte)" : "") + ".",
      "success"
    );
  } catch (e) {
    window.toast("Erreur export: " + e.message, "error");
  } finally {
    _exportAll.disabled = false;
    _exportAll.textContent = label;
  }
};

// ============================================================
// DEBTS filters
// ============================================================
["debtsSearch", "debtsSort", "debtsAge"].forEach(id => {
  const el = $(id); if (!el) return;
  if (id === "debtsSearch") {
    let timer; el.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(loadDebts, 400); });
  } else el.addEventListener("change", loadDebts);
});

// ============================================================
// ORDERS filters
// ============================================================
["ordersSearch", "ordersStatus", "ordersPayment"].forEach(id => {
  const el = $(id); if (!el) return;
  if (id === "ordersSearch") {
    let timer; el.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(loadOrders, 400); });
  } else el.addEventListener("change", loadOrders);
});

// ============================================================
// INVENTORY actions
// ============================================================
$("addStockBtn")?.addEventListener("click", async () => {
  const qtyStr = prompt("📥 Combien d'étiquettes avez-vous reçu ?");
  if (!qtyStr) return;
  const qty = parseInt(qtyStr, 10);
  if (isNaN(qty) || qty <= 0) { window.toast("Quantité invalide", "error"); return; }
  const reason = prompt("📝 Raison :", "Réception usine") || "Réception";
  try {
    const { data, error } = await sb.rpc("admin_add_inventory_movement", { p_type: "IN", p_quantity: qty, p_reason: reason, p_reference: null });
    if (error) throw error;
    if (data?.status === "OK") { window.toast(`✅ +${qty}`, "success"); loadInventory(); }
    else window.toast("Erreur : " + (data?.message || ""), "error");
  } catch (e) { window.toast("Erreur : " + e.message, "error"); }
});

$("adjustStockBtn")?.addEventListener("click", async () => {
  const qtyStr = prompt("⚙️ Ajustement (+ pour ajouter, - pour retirer)");
  if (!qtyStr) return;
  const qty = parseInt(qtyStr, 10);
  if (isNaN(qty) || qty === 0) { window.toast("Quantité invalide", "error"); return; }
  const reason = prompt("📝 Raison :", "Ajustement") || "Ajustement";
  try {
    const { data, error } = await sb.rpc("admin_add_inventory_movement", { p_type: "ADJUST", p_quantity: qty, p_reason: reason, p_reference: null });
    if (error) throw error;
    if (data?.status === "OK") { window.toast(`✅ ${qty > 0 ? "+" : ""}${qty}`, "success"); loadInventory(); }
    else window.toast("Erreur", "error");
  } catch (e) { window.toast("Erreur : " + e.message, "error"); }
});

$("settingsStockBtn")?.addEventListener("click", async () => {
  const current = inventoryData?.min_stock || 1000;
  const qtyStr = prompt(`🔧 Seuil d'alerte\n\nActuel : ${current}`, current);
  if (!qtyStr) return;
  const qty = parseInt(qtyStr, 10);
  if (isNaN(qty) || qty < 0) { window.toast("Valeur invalide", "error"); return; }
  try {
    const { data, error } = await sb.rpc("admin_update_inventory_settings", { p_min_stock: qty });
    if (error) throw error;
    if (data?.status === "OK") { window.toast(`✅ Seuil : ${qty}`, "success"); loadInventory(); }
  } catch (e) { window.toast("Erreur : " + e.message, "error"); }
});

// ============================================================
// FAQ form
// ============================================================
$("addFaqBtn")?.addEventListener("click", () => openFaqForm(null));
$("cancelFaqBtn")?.addEventListener("click", () => {
  resetFaqForm();
  const box = $("faqEditBox"); if (box) box.classList.add("hidden");
});

const _sfb = $("saveFaqBtn");
if (_sfb) _sfb.onclick = async () => {
  const qAr = ($("faqQuestionAr")?.value || "").trim();
  const aAr = ($("faqAnswerAr")?.value || "").trim();
  if (!qAr || qAr.length < 3) { window.toast("السؤال بالعربية مطلوب", "error"); return; }
  if (!aAr || aAr.length < 5) { window.toast("الجواب بالعربية مطلوب", "error"); return; }

  const payload = {
    question: qAr, answer: aAr,
    question_fr: ($("faqQuestionFr")?.value || "").trim() || null,
    answer_fr: ($("faqAnswerFr")?.value || "").trim() || null,
    question_en: ($("faqQuestionEn")?.value || "").trim() || null,
    answer_en: ($("faqAnswerEn")?.value || "").trim() || null,
    sort_order: parseInt($("faqSortOrder")?.value || "0", 10) || 0,
    is_active: $("faqIsActive")?.checked !== false,
    updated_at: new Date().toISOString()
  };

  _sfb.disabled = true; _sfb.textContent = "...";
  let error;
  if (editingFaqId) {
    const res = await sb.from("faq_items").update(payload).eq("id", editingFaqId);
    error = res.error;
  } else {
    const res = await sb.from("faq_items").insert(payload);
    error = res.error;
  }
  _sfb.disabled = false; _sfb.textContent = "💾 ENREGISTRER";
  if (error) { window.toast("Erreur : " + error.message, "error"); return; }
  resetFaqForm();
  const box = $("faqEditBox"); if (box) box.classList.add("hidden");
  loadFAQ();
};

// ============================================================
// DELETE lot
// ============================================================
const _pdb = $("previewDeleteBtn");
if (_pdb) _pdb.onclick = async () => {
  const lot = ($("deleteLotSearch").value || "").trim();
  const preview = $("deletePreview");
  const confirmBox = $("deleteConfirmBox");
  pendingDeleteLot = null;
  if (!lot) { if (preview) { preview.className = "result danger"; preview.innerHTML = `<p>${tr("Entrez un lot.")}</p>`; } return; }

  const { data, error } = await sb.from("qr_codes").select("secret_status").eq("lot", lot);
  if (error || !data || data.length === 0) {
    if (preview) { preview.className = "result danger"; preview.innerHTML = `<h2>${tr("AUCUN RÉSULTAT")}</h2>`; }
    return;
  }
  pendingDeleteLot = lot;
  pendingDeleteCount = data.length;
  if (preview) { preview.className = "result danger"; preview.innerHTML = `<h2>⚠️ PRÊT</h2><p>Lot : ${escapeHtml(lot)} — ${data.length} codes</p>`; }
  if ($("deleteConfirmInput")) $("deleteConfirmInput").value = "";
  if ($("confirmDeleteBtn")) $("confirmDeleteBtn").disabled = true;
  if (confirmBox) confirmBox.classList.remove("hidden");
};

$("deleteConfirmInput")?.addEventListener("input", (e) => {
  const v = e.target.value.trim().toUpperCase();
  const cdb = $("confirmDeleteBtn"); if (cdb) cdb.disabled = (v !== "DELETE");
});

const _cdb = $("confirmDeleteBtn");
if (_cdb) _cdb.onclick = async () => {
  if (!pendingDeleteLot) return;
  if ($("deleteConfirmInput").value.trim().toUpperCase() !== "DELETE") return;

  const lot = pendingDeleteLot;
  const count = pendingDeleteCount;
  _cdb.disabled = true;
  try {
    const { error } = await sb.from("qr_codes").delete().eq("lot", lot);
    if (error) throw error;
    try { await sb.from("qr_delete_logs").insert({ lot, count, action: "DELETE" }); } catch (e) {}
    const res = $("deleteResult");
    if (res) { res.className = "result success"; res.innerHTML = `<h2>${tr("✓ SUPPRESSION")}</h2><p>${count} ${tr("codes supprimés")}</p>`; }
    if ($("deletePreview")) $("deletePreview").classList.add("hidden");
    if ($("deleteConfirmBox")) $("deleteConfirmBox").classList.add("hidden");
    if ($("deleteLotSearch")) $("deleteLotSearch").value = "";
    pendingDeleteLot = null;
    loadStats();
    loadCharts();
  } catch (err) { window.toast("Erreur : " + err.message, "error"); }
  finally { _cdb.disabled = false; }
};

// ============================================================
// NEW ORDER MODAL
// ============================================================
const _nob = $("newOrderBtn");
if (_nob) _nob.onclick = () => openNewOrderModal();

async function openNewOrderModal() {
  const modal = $("newOrderModal");
  if (!modal) return;
  modal.classList.remove("hidden");

  ["orderBrand", "orderBrandPhone", "orderBrandEmail", "orderDeliveryCompany", "orderTrackingNumber", "orderWilaya", "orderBaladiya", "orderDeliveryAddress", "orderRecipientPhone", "orderShippingDate", "orderNotes"].forEach(id => { if ($(id)) $(id).value = ""; });
  if ($("orderUnitPrice")) $("orderUnitPrice").value = "15";
  if ($("orderDiscount")) $("orderDiscount").value = "0";
  if ($("orderDeliveryCost")) $("orderDeliveryCost").value = "0";
  if ($("orderTva")) $("orderTva").value = "0";

  const deliveryRadio = document.querySelector('input[name="orderDeliveryMethod"][value="delivery"]');
  if (deliveryRadio) deliveryRadio.checked = true;

  currentOrderItems = [{ lot_number: "", quantity: 0 }];
  renderOrderItems();
  updateOrderTotals();
  await loadBrandsForDatalist();
}

async function loadBrandsForDatalist() {
  const token = await getAdminToken();
  if (!token) return;
  try {
    const res = await fetch("/api/orders?action=list-brands", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: token })
    });
    const data = await res.json();
    if (data.status !== "OK") return;
    allBrandsCache = data.brands || [];
    const sel = $("orderBrand");
    if (sel) sel.innerHTML = `<option value="">— اختر العلامة المسجّلة —</option>` +
      allBrandsCache.map(b => `<option value="${escapeHtml(b.brand_name)}" data-uid="${escapeHtml(b.user_id || '')}">${escapeHtml(b.brand_name)}</option>`).join("");
  } catch (e) { console.warn(e); }
}

function renderOrderItems() {
  const container = $("orderItemsList");
  if (!container) return;

  if (currentOrderItems.length === 0) {
    container.innerHTML = `<p class="muted" style="font-size:12px;text-align:center;padding:14px 0">${tr("Aucun lot.")}</p>`;
    return;
  }

  let html = "";
  currentOrderItems.forEach((item, idx) => {
    html += `<div class="order-item-row">
      <div>
        <input data-item-idx="${idx}" data-field="lot" placeholder="N° de lot" value="${escapeHtml(item.lot_number)}">
        <div class="lot-check-hint" data-hint="${idx}"></div>
      </div>
      <input data-item-idx="${idx}" data-field="qty" type="number" min="1" placeholder="Qté" value="${item.quantity || ''}">
      <button data-remove-idx="${idx}" type="button">✕</button>
    </div>`;
  });
  container.innerHTML = html;

  container.querySelectorAll("input").forEach(inp => {
    inp.addEventListener("input", (e) => {
      const idx = parseInt(e.target.dataset.itemIdx, 10);
      const field = e.target.dataset.field;
      if (field === "lot") {
        currentOrderItems[idx].lot_number = e.target.value.trim();
        checkLot(idx);
      } else {
        currentOrderItems[idx].quantity = parseInt(e.target.value, 10) || 0;
      }
      updateOrderTotals();
    });
  });

  container.querySelectorAll("[data-remove-idx]").forEach(btn => {
    btn.onclick = () => {
      const idx = parseInt(btn.dataset.removeIdx, 10);
      currentOrderItems.splice(idx, 1);
      renderOrderItems();
      updateOrderTotals();
    };
  });
}

async function checkLot(idx) {
  const lot = currentOrderItems[idx]?.lot_number;
  const hint = document.querySelector(`[data-hint="${idx}"]`);
  if (!hint) return;
  if (!lot || lot.length < 1) { hint.textContent = ""; hint.className = "lot-check-hint"; return; }

  hint.textContent = "🔍 Vérification...";
  const token = await getAdminToken();
  if (!token) return;

  try {
    const res = await fetch("/api/orders?action=check-lots", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: token, lots: [lot] })
    });
    const data = await res.json();
    const result = data.results?.[0];

    if (!result || !result.exists) { hint.textContent = "❌ Lot introuvable"; hint.className = "lot-check-hint err"; }
    else { hint.textContent = `✅ ${result.count} codes — ${result.brand || "?"}`; hint.className = "lot-check-hint ok"; }
  } catch (e) { hint.textContent = "⚠️ Erreur"; hint.className = "lot-check-hint warn"; }
}

function updateOrderTotals() {
  const totalQty = currentOrderItems.reduce((s, it) => s + (it.quantity || 0), 0);
  const unitPrice = parseFloat($("orderUnitPrice")?.value || 0);
  const discountPct = parseFloat($("orderDiscount")?.value || 0);
  const deliveryCost = parseFloat($("orderDeliveryCost")?.value || 0);
  const tvaPct = parseFloat($("orderTva")?.value || 0);

  const subtotal = unitPrice * totalQty;
  const discountAmt = subtotal * (discountPct / 100);
  const afterDiscount = subtotal - discountAmt;
  const tvaAmt = afterDiscount * (tvaPct / 100);
  const total = afterDiscount + tvaAmt + deliveryCost;

  if ($("orderSubtotal")) $("orderSubtotal").textContent = formatMoney(subtotal);
  if ($("orderDiscountAmt")) $("orderDiscountAmt").textContent = "-" + formatMoney(discountAmt);
  if ($("orderTvaAmt")) $("orderTvaAmt").textContent = formatMoney(tvaAmt);
  if ($("orderDeliveryAmt")) $("orderDeliveryAmt").textContent = formatMoney(deliveryCost);
  if ($("orderTotalPrice")) $("orderTotalPrice").textContent = formatMoney(total);
}

["orderUnitPrice", "orderDiscount", "orderDeliveryCost", "orderTva"].forEach(id => {
  const el = $(id); if (el) el.addEventListener("input", updateOrderTotals);
});

document.querySelectorAll('input[name="orderDeliveryMethod"]').forEach(radio => {
  radio.addEventListener("change", () => {
    const method = document.querySelector('input[name="orderDeliveryMethod"]:checked')?.value;
    const fields = $("deliveryFields");
    if (fields) fields.style.display = method === "hand_to_hand" ? "none" : "block";
  });
});

const _aoi = $("addOrderItemBtn");
if (_aoi) _aoi.onclick = () => {
  currentOrderItems.push({ lot_number: "", quantity: 0 });
  renderOrderItems();
};

const _cnob = $("closeNewOrderBtn");
if (_cnob) _cnob.onclick = () => $("newOrderModal").classList.add("hidden");

const _cancelNob = $("cancelNewOrderBtn");
if (_cancelNob) _cancelNob.onclick = () => $("newOrderModal").classList.add("hidden");

const _cob = $("createOrderBtn");
if (_cob) _cob.onclick = async () => {
  const errBox = $("newOrderError");
  if (errBox) errBox.classList.add("hidden");

  const brandSel = $("orderBrand");
  const brandName = brandSel.value.trim();
  const brandUserId = (brandSel.selectedOptions[0]?.getAttribute("data-uid")) || null;
  const validItems = currentOrderItems.filter(it => it.lot_number && it.quantity > 0);

  if (!brandName) { if (errBox) { errBox.innerHTML = "<p style='margin:0'>Marque obligatoire</p>"; errBox.classList.remove("hidden"); } return; }
  if (validItems.length === 0) { if (errBox) { errBox.innerHTML = "<p style='margin:0'>Au moins un lot</p>"; errBox.classList.remove("hidden"); } return; }

  const token = await getAdminToken();
  if (!token) return;

  const method = document.querySelector('input[name="orderDeliveryMethod"]:checked')?.value || "delivery";

  const payload = {
    access_token: token, brand_name: brandName, brand_user_id: brandUserId,
    brand_phone: $("orderBrandPhone").value.trim() || null,
    brand_email: $("orderBrandEmail").value.trim() || null,
    items: validItems.map(it => ({ lot_number: it.lot_number, quantity: it.quantity })),
    unit_price: parseFloat($("orderUnitPrice").value || 0),
    discount_percent: parseFloat($("orderDiscount").value || 0),
    delivery_cost: parseFloat($("orderDeliveryCost").value || 0),
    tva: parseFloat($("orderTva").value || 0),
    delivery_method: method,
    delivery_company: $("orderDeliveryCompany").value.trim() || null,
    tracking_number: $("orderTrackingNumber").value.trim() || null,
    delivery_wilaya: $("orderWilaya").value.trim() || null,
    delivery_baladiya: $("orderBaladiya").value.trim() || null,
    delivery_address: $("orderDeliveryAddress").value.trim() || null,
    recipient_phone: $("orderRecipientPhone").value.trim() || null,
    shipping_date: $("orderShippingDate").value || null,
    notes: $("orderNotes").value.trim() || null
  };

  _cob.disabled = true;
  _cob.textContent = "⏳...";

  try {
    const res = await fetch("/api/orders?action=create", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.status === "OK") {
      const found = allBrandsCache.find(b => b.brand_name.toLowerCase() === brandName.toLowerCase());
      if (!found || !found.is_registered) {
        fetch("/api/orders?action=save-contact", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ access_token: token, brand_name: brandName, phone: $("orderBrandPhone").value.trim() || null, email: $("orderBrandEmail").value.trim() || null })
        }).catch(e => {});
      }
      window.toast(`✅ ${data.order.order_number} créée`, "success");
      $("newOrderModal").classList.add("hidden");
      loadOrders();
    } else {
      if (errBox) { errBox.innerHTML = `<p style='margin:0'>${escapeHtml(data.message || "Erreur")}</p>`; errBox.classList.remove("hidden"); }
    }
  } catch (e) { if (errBox) { errBox.innerHTML = "<p style='margin:0'>" + tr("Erreur réseau") + "</p>"; errBox.classList.remove("hidden"); } }
  finally { _cob.disabled = false; _cob.textContent = "✓ Créer la commande"; }
};

// ============================================================
// ORDER DETAILS MODAL
// ============================================================
window.openOrderDetails = async function(orderId) {
  const token = await getAdminToken();
  if (!token) return;
  const modal = $("orderDetailsModal");
  const body = $("orderDetailsBody");
  const footer = $("orderDetailsFooter");
  const title = $("orderDetailsTitle");
  if (!modal) return;

  modal.classList.remove("hidden");
  body.innerHTML = `<p class="muted" style="text-align:center;padding:30px 0">${tr("Chargement...")}</p>`;
  footer.innerHTML = "";

  try {
    const res = await fetch("/api/orders?action=get", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: token, order_id: orderId })
    });
    const data = await res.json();
    if (data.status !== "OK" || !data.order) { body.innerHTML = `<p class="muted">${tr("Erreur")}</p>`; return; }

    const o = data.order;
    currentOrderId = orderId;
    title.textContent = `📄 ${o.order_number}`;

    const statusOptions = Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => `<option value="${k}" ${o.order_status === k ? "selected" : ""}>${v}</option>`).join("");
    const paymentOptions = Object.entries(PAYMENT_LABELS).map(([k, v]) => `<option value="${k}" ${o.payment_status === k ? "selected" : ""}>${v}</option>`).join("");
    const itemsRows = (o.items || []).map(it => `<tr><td>Lot ${escapeHtml(it.lot_number)}</td><td style="text-align:right">${it.quantity}</td></tr>`).join("");

    body.innerHTML = `
      <div class="details">
        <div><b>Marque</b><span>${escapeHtml(o.brand_name)}</span></div>
        ${o.brand_phone ? `<div><b>Téléphone</b><span>${escapeHtml(o.brand_phone)}</span></div>` : ""}
        ${o.brand_email ? `<div><b>Email</b><span>${escapeHtml(o.brand_email)}</span></div>` : ""}
        <div><b>Date</b><span>${o.created_at ? new Date(o.created_at).toLocaleString("fr-FR") : "—"}</span></div>
        <div><b>Méthode</b><span>${o.delivery_method === "hand_to_hand" ? "🤝 Main à main" : "🚚 Livraison"}</span></div>
      </div>
      <h3 style="margin:20px 0 8px;font-size:13px;font-weight:900">📦 Articles</h3>
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr><th style="text-align:left;padding:8px 6px;background:var(--bg-secondary);font-size:10px;text-transform:uppercase">Lot</th><th style="text-align:right;padding:8px 6px;background:var(--bg-secondary);font-size:10px;text-transform:uppercase">Qté</th></tr></thead>
        <tbody>${itemsRows}</tbody>
      </table>
      <div class="details" style="margin-top:14px">
        <div><b>Sous-total</b><span>${formatMoney(o.subtotal)}</span></div>
        ${parseFloat(o.discount_amount || 0) > 0 ? `<div><b>Remise</b><span>-${formatMoney(o.discount_amount)}</span></div>` : ""}
        ${parseFloat(o.delivery_cost || 0) > 0 ? `<div><b>Livraison</b><span>${formatMoney(o.delivery_cost)}</span></div>` : ""}
        <div><b style="color:var(--gold)">TOTAL</b><span style="color:var(--gold);font-size:18px;font-weight:900">${formatMoney(o.total_price)}</span></div>
      </div>
      <div style="margin-top:22px;padding:16px;background:var(--bg-secondary);border:1px solid var(--border);border-radius:12px">
        <h3 style="margin:0 0 12px;font-size:12px;font-weight:900">⚙️ Modifier</h3>
        <label style="font-size:11px;font-weight:800;color:var(--text-secondary);display:block;margin-bottom:6px">STATUT</label>
        <select id="orderUpdateStatus" style="margin-bottom:12px">${statusOptions}</select>
        <label style="font-size:11px;font-weight:800;color:var(--text-secondary);display:block;margin-bottom:6px">PAIEMENT</label>
        <select id="orderUpdatePayment" style="margin-bottom:12px">${paymentOptions}</select>
        <label style="font-size:11px;font-weight:800;color:var(--text-secondary);display:block;margin-bottom:6px">MONTANT PAYÉ (DA)</label>
        <input id="orderUpdatePaidAmount" type="number" step="0.01" min="0" value="${o.paid_amount || 0}" style="margin-bottom:12px">
        <button id="saveOrderChangesBtn" class="btn btn-success btn-block">💾 ENREGISTRER</button>
      </div>
    `;

    footer.innerHTML = `
      <button id="printInvoiceFromDetails" class="btn btn-primary">🖨 Facture</button>
      <button id="deleteOrderBtn" class="btn btn-danger">🗑️ Supprimer</button>
    `;

    $("saveOrderChangesBtn").onclick = () => saveOrderChanges(o.id);
    $("printInvoiceFromDetails").onclick = () => printOrderInvoice(o.id);
    $("deleteOrderBtn").onclick = () => deleteOrder(o.id);
  } catch (e) { body.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(e.message)}</p>`; }
};

async function saveOrderChanges(orderId) {
  const token = await getAdminToken();
  if (!token) return;
  try {
    const res = await fetch("/api/orders?action=update", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        access_token: token, order_id: orderId,
        order_status: $("orderUpdateStatus")?.value,
        payment_status: $("orderUpdatePayment")?.value,
        paid_amount: parseFloat($("orderUpdatePaidAmount")?.value || 0)
      })
    });
    const data = await res.json();
    if (data.status === "OK") {
      window.toast("✅ Commande mise à jour", "success");
      $("orderDetailsModal").classList.add("hidden");
      loadOrders();
    } else window.toast("Erreur : " + (data.message || ""), "error");
  } catch (e) { window.toast("Erreur réseau", "error"); }
}

async function deleteOrder(orderId) {
  if (!confirm("Supprimer cette commande ?")) return;
  const token = await getAdminToken();
  if (!token) return;
  try {
    const res = await fetch("/api/orders?action=delete", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: token, order_id: orderId })
    });
    const data = await res.json();
    if (data.status === "OK") { window.toast(tr("✅ Supprimée"), "success"); $("orderDetailsModal").classList.add("hidden"); loadOrders(); }
    else window.toast("Erreur : " + (data.message || ""), "error");
  } catch (e) { window.toast("Erreur réseau", "error"); }
}

const _codb = $("closeOrderDetailsBtn");
if (_codb) _codb.onclick = () => $("orderDetailsModal").classList.add("hidden");

// ============================================================
// BRAND DETAILS MODAL
// ============================================================
window.openBrandDetails = async function(brandName) {
  const modal = $("brandDetailsModal");
  const body = $("brandDetailsBody");
  const footer = $("brandDetailsFooter");
  const title = $("brandDetailsTitle");
  if (!modal) return;

  modal.classList.remove("hidden");
  body.innerHTML = `<p class="muted" style="text-align:center;padding:30px 0">${tr("Chargement...")}</p>`;
  footer.innerHTML = "";
  title.textContent = `🏢 ${brandName}`;

  try {
    const brand = (window.__allBrands || allBrandsCache || []).find(b => b.brand_name.toLowerCase() === brandName.toLowerCase());
    if (!brand) { body.innerHTML = `<p class="muted">${tr("Marque introuvable.")}</p>`; return; }

    const token = await getAdminToken();
    let orders = [];
    if (token) {
      try {
        const res = await fetch("/api/orders?action=list", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ access_token: token, search: brandName, limit: 10 })
        });
        const data = await res.json();
        if (data.status === "OK") orders = (data.orders || []).filter(o => o.brand_name.toLowerCase() === brandName.toLowerCase());
      } catch (e) {}
    }

    const tierIcons = { VIP: "💎", GOLD: "🥇", SILVER: "🥈", REGULAR: "👤" };
    const tier = brand.tier || "REGULAR";

    let ordersHtml = "";
    if (orders.length === 0) ordersHtml = `<p style="text-align:center;padding:16px 0;color:var(--text-secondary);font-size:12px">${tr("Aucune commande")}</p>`;
    else {
      orders.slice(0, 5).forEach(o => {
        const date = o.created_at ? new Date(o.created_at).toLocaleDateString("fr-FR") : "—";
        const payIcon = o.payment_status === "PAID" ? "✅" : o.payment_status === "PARTIAL" ? "🟡" : "❌";
        ordersHtml += `<div style="padding:10px 12px;background:var(--bg-secondary);border-radius:10px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:10px">
          <div style="min-width:0;flex:1">
            <div style="font-family:monospace;font-weight:800;font-size:12px;word-break:break-all">${escapeHtml(o.order_number)}</div>
            <div style="font-size:10px;color:var(--text-secondary);margin-top:4px">📅 ${escapeHtml(date)} ${payIcon}</div>
          </div>
          <div style="font-weight:900;font-size:13px;color:var(--gold);white-space:nowrap">${formatMoney(o.total_price)}</div>
        </div>`;
      });
    }

    body.innerHTML = `
      <div style="text-align:center;padding:16px 0 20px">
        <div style="font-size:48px;margin-bottom:8px">🏢</div>
        <h2 style="margin:0 0 6px;font-size:22px;font-weight:900">${escapeHtml(brand.brand_name)}</h2>
        <div style="display:inline-flex;gap:6px;padding:4px 12px;background:var(--bg-secondary);border-radius:100px;font-size:11px;font-weight:800">
          ${brand.is_registered ? "✅ Inscrite" : "⚠️ Non inscrite"} · ${tierIcons[tier]} ${tier}
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:20px">
        <div style="text-align:center;padding:12px 8px;background:var(--bg-secondary);border-radius:12px">
          <div style="font-size:20px;font-weight:900">${brand.codes_count || 0}</div>
          <div style="font-size:9px;color:var(--text-secondary);font-weight:800">CODES</div>
        </div>
        <div style="text-align:center;padding:12px 8px;background:var(--bg-secondary);border-radius:12px">
          <div style="font-size:20px;font-weight:900">${brand.total_orders || 0}</div>
          <div style="font-size:9px;color:var(--text-secondary);font-weight:800">COMMANDES</div>
        </div>
        <div style="text-align:center;padding:12px 8px;background:var(--bg-secondary);border-radius:12px">
          <div style="font-size:14px;font-weight:900;color:var(--success)">${formatMoney(brand.total_spent || 0)}</div>
          <div style="font-size:9px;color:var(--text-secondary);font-weight:800">DÉPENSÉ</div>
        </div>
      </div>
      <div class="details" style="margin-bottom:20px">
        ${brand.email ? `<div><b>Email</b><span>${escapeHtml(brand.email)}</span></div>` : ""}
        ${brand.phone ? `<div><b>Téléphone</b><span>${escapeHtml(brand.phone)}</span></div>` : ""}
      </div>
      <h3 style="margin:20px 0 10px;font-size:13px;font-weight:900">📋 Dernières commandes</h3>
      ${ordersHtml}
    `;

    footer.innerHTML = `
      <button id="brandDetailsNewOrderBtn" class="btn btn-gold">➕ Nouvelle commande</button>
      ${brand.phone ? `<a href="https://wa.me/${encodeURIComponent(brand.phone.replace(/[^0-9]/g,''))}" target="_blank" class="btn btn-success" style="text-decoration:none">💬 WhatsApp</a>` : ""}
    `;

    const newOrderBtn = $("brandDetailsNewOrderBtn");
    if (newOrderBtn) {
      newOrderBtn.onclick = () => {
        $("brandDetailsModal").classList.add("hidden");
        openNewOrderModal().then(() => {
          if ($("orderBrand")) $("orderBrand").value = brand.brand_name;
          if ($("orderBrandPhone")) $("orderBrandPhone").value = brand.phone || "";
          if ($("orderBrandEmail")) $("orderBrandEmail").value = brand.email || "";
        });
      };
    }

  } catch (e) {
    body.innerHTML = `<p class="muted">${tr("Erreur : ")}${escapeHtml(e.message)}</p>`;
  }
};

const _cbdb = $("closeBrandDetailsBtn");
if (_cbdb) _cbdb.onclick = () => $("brandDetailsModal").classList.add("hidden");

// ============================================================
// EXPORT EXCEL BUTTONS
// ============================================================
const _edb = $("exportDebtsBtn");
if (_edb) _edb.onclick = () => {
  if (!debtsData || debtsData.length === 0) { window.toast("Aucune dette.", "error"); return; }
  const rows = debtsData.map(d => ({
    "Marque": d.brand_name,
    "Téléphone": d.brand_phone || "",
    "Email": d.brand_email || "",
    "Factures": d.invoices_count || 0,
    "Total dû": d.total_due || 0,
    "Jours": d.days_old || 0
  }));
  downloadExcel(rows, "Dettes", "Dettes");
};

const _efb = $("exportFeedbackBtn");
if (_efb) _efb.onclick = async () => {
  try {
    let query = sb.from("qr_feedback_safe").select("type,rating,comment,secret_code,ip,created_at").order("created_at", { ascending: false }).limit(5000);
    if (currentFeedbackFilter !== "all") query = query.eq("type", currentFeedbackFilter);
    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) { window.toast("Aucune donnée.", "error"); return; }
    const rows = data.map(r => ({
      "Type": r.type || "",
      "Note": r.rating || "",
      "Commentaire": r.comment || "",
      "Code": r.secret_code || "",
      "IP": r.ip || "",
      "Date": r.created_at || ""
    }));
    downloadExcel(rows, "Avis", "Avis");
  } catch (e) { window.toast("Erreur : " + e.message, "error"); }
};

const _emb = $("exportMessagesBtn");
if (_emb) _emb.onclick = async () => {
  try {
    let query = sb.from("brand_messages").select("*").order("created_at", { ascending: false }).limit(5000);
    if (currentMessagesFilter !== "all") query = query.eq("status", currentMessagesFilter);
    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) { window.toast("Aucune donnée.", "error"); return; }
    const rows = data.map(m => ({
      "Marque": m.brand_name || "",
      "Email": m.email || "",
      "Téléphone": m.phone || "",
      "Sujet": m.subject || "",
      "Message": m.message || "",
      "Statut": m.status || "",
      "Date": m.created_at || ""
    }));
    downloadExcel(rows, "Messages", "Messages");
  } catch (e) { window.toast("Erreur : " + e.message, "error"); }
};

const _ebrb = $("exportBrandsBtn");
if (_ebrb) _ebrb.onclick = () => {
  if (!allBrandsCache || allBrandsCache.length === 0) { window.toast("Aucune marque.", "error"); return; }
  const rows = allBrandsCache.map(b => ({
    "Marque": b.brand_name,
    "Inscrite": b.is_registered ? "Oui" : "Non",
    "Email": b.email || "",
    "Téléphone": b.phone || "",
    "Codes": b.codes_count || 0,
    "Commandes": b.total_orders || 0,
    "Dépensé": b.total_spent || 0,
    "Niveau": b.tier || "REGULAR"
  }));
  downloadExcel(rows, "Marques", "Marques");
};

const _efkb = $("exportFakesBtn");
if (_efkb) _efkb.onclick = async () => {
  try {
    let query = sb.from("fake_reports_safe").select("wilaya,product_brand,product_name,attempted_code,comment,status,ai_analyzed,ip,created_at").order("created_at", { ascending: false }).limit(5000);
    if (currentFakesFilter !== "all") query = query.eq("status", currentFakesFilter);
    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) { window.toast("Aucune donnée.", "error"); return; }
    const rows = data.map(r => ({
      "Wilaya": r.wilaya || "",
      "Marque": r.product_brand || "",
      "Produit": r.product_name || "",
      "Code essayé": maskHistoricalAttempt(r.attempted_code || ""),
      "Commentaire": r.comment || "",
      "Statut": r.status || "",
      "Analysé IA": r.ai_analyzed ? "Oui" : "Non",
      "IP": r.ip || "",
      "Date": r.created_at || ""
    }));
    downloadExcel(rows, "Contrefacons", "Contrefaçons");
  } catch (e) { window.toast("Erreur : " + e.message, "error"); }
};

// ============================================================
// FIN DU FICHIER admin.js (v6 — Full)
// ============================================================


// ═══ قائمة اللوتات + حذف اختياري ═══
const _lll = $("loadLotsListBtn");
if (_lll) _lll.onclick = async () => {
  const box = $("lotsList");
  if (!box) return;
  box.innerHTML = "<p style='color:var(--text-tertiary)'>" + tr("جارٍ التحميل...") + "</p>";
  let data = null, error = null;
  try {
    const res = await sb.rpc("admin_list_lots");
    data = res.data; error = res.error;
  } catch (e) { error = e; }

  if (error) { box.innerHTML = "<p class='danger'>تعذّر التحميل: " + escapeHtml(error.message || error) + "</p>"; return; }
  if (!data || !data.length) { box.innerHTML = "<p style='color:var(--text-tertiary)'>" + tr("لا توجد لوتات.") + "</p>"; return; }

  box.innerHTML = data.map(r => `
    <div style="display:flex;align-items:center;gap:12px;padding:11px 14px;border:1px solid var(--border);border-radius:10px;">
      <span style="font-size:16px;">📦</span>
      <b style="font-size:14px;">${escapeHtml(r.lot)}</b>
      <span style="color:var(--text-secondary);font-size:12.5px;">${escapeHtml(r.brand || "")}</span>
      <span class="num" style="color:var(--text-tertiary);font-size:12px;margin-right:auto;">${Number(r.total).toLocaleString("fr-DZ")} كود</span>
      <button class="btn btn-danger" style="padding:6px 14px;font-size:12.5px;" data-lot="${escapeHtml(r.lot)}">🗑️ حذف</button>
    </div>
  `).join("");

  box.querySelectorAll("button[data-lot]").forEach(b => {
    b.onclick = async () => {
      const lot = b.dataset.lot;
      if (!confirm("⚠️ حذف اللوط «" + lot + "» نهائياً؟ لا يمكن التراجع.")) return;
      b.disabled = true; b.textContent = "جارٍ...";
      const { error: delErr } = await sb.from("qr_codes").delete().eq("lot", lot);
      if (delErr) { window.toast("خطأ: " + delErr.message, "error"); b.disabled = false; b.textContent = "🗑️ حذف"; return; }
      window.toast("✓ حُذف اللوط «" + lot + "»", "success");
      _lll.click();
    };
  });
};

// ═══ إضافة أكواد إلى لوت موجود ═══
const _acb = $("addCodesBtn");
if (_acb) _acb.onclick = async () => {
  const lot = ($("addLot").value || "").trim();
  const qty = parseInt($("addQuantity").value, 10) || 0;
  const statusEl = document.querySelector('input[name="add_status"]:checked');
  const status = statusEl ? statusEl.value : "UNUSED";
  const box = $("addCodesResult");
  if (!lot) { box.className = "result danger"; box.innerHTML = "<p>" + tr("أدخل رقم اللوت") + "</p>"; box.classList.remove("hidden"); return; }
  if (!qty || qty < 1) { box.className = "result danger"; box.innerHTML = "<p>" + tr("أدخل عدداً صحيحاً أكبر من صفر") + "</p>"; box.classList.remove("hidden"); return; }
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { box.className = "result danger"; box.innerHTML = "<p>" + tr("سجّل الدخول كأدمن أولاً") + "</p>"; box.classList.remove("hidden"); return; }
  _acb.disabled = true; _acb.textContent = "جارٍ الإضافة...";
  try {
    const res = await fetch("/api/batch-manager?action=add-codes", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token },
      body: JSON.stringify({ lot: lot, quantity: qty, access_token: session.access_token, initial_status: status })
    });
    const data = await res.json();
    if (data.status === "OK") {
      box.className = "result success";
      box.innerHTML = "<h2>✓ تمت الإضافة</h2><p>أُضيف <b>" + data.added + "</b> كود إلى اللوت «" + escapeHtml(data.lot || lot) + "» (" + escapeHtml(data.brand || "") + ") — الحالة: " + (data.initial_status === "PENDING" ? "قيد الانتظار" : "مفعّلة") + "</p>";
      if (typeof loadStats === "function") loadStats();
    } else {
      box.className = "result danger";
      box.innerHTML = "<h2>⚠️ " + tr("خطأ") + "</h2><p>" + escapeHtml(data.message || "خطأ غير معروف") + "</p>";
    }
    box.classList.remove("hidden");
  } catch (e) {
    box.className = "result danger"; box.innerHTML = "<p>" + tr("تعذّر الاتصال بالخادم") + "</p>"; box.classList.remove("hidden");
  } finally {
    _acb.disabled = false; _acb.textContent = "➕ إضافة الأكواد";
  }
};
