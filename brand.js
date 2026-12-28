// ============================================================
// ORDIZ — S5-01 Premium Brand Dashboard (logic)
// بيانات حقيقية فقط، عزل خادمي، بدون أسرار في الواجهة
// ============================================================
const $ = (id) => document.getElementById(id);
function escapeHtml(v = "") {
  return String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
}
function toast(message, type = "info") {
  const container = $("toastContainer");
  if (!container) return;
  const icons = { success: "✅", error: "❌", info: "ℹ️", warning: "⚠️" };
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `<span>${icons[type] || "ℹ️"}</span><span>${escapeHtml(message)}</span>`;
  container.appendChild(t);
  setTimeout(() => { t.style.opacity = "0"; t.style.transform = "translateY(-12px)"; setTimeout(() => t.remove(), 300); }, 3200);
}

// ============================================================
// i18n — العربية / الفرنسية / الإنجليزية
// ============================================================
const I18N = {
  ar: {
    loading: "جارٍ التحميل…", hello: "مرحباً", hero_sub: "أداء علامتك التجارية في الوقت الفعلي — التحققات وبلاغات التقليد",
    account_active: "حساب نشط",
    nav_overview: "نظرة عامة", nav_verifications: "عمليات التحقق", nav_reports: "بلاغات التقليد", nav_account: "الحساب",
    nav_lots: "دفعاتي", nav_orders: "طلباتي", nav_map: "خريطة منتجاتي",
    stat_total_verif: "إجمالي التحققات", stat_total_verif_sub: "كل عمليات التحقق",
    stat_original: "أصلية", stat_original_sub: "ORIGINAL", stat_used: "مستعملة", stat_used_sub: "USED",
    stat_reports: "بلاغات التقليد", stat_reports_sub: "إجمالي البلاغات",
    stat_new_reports: "بلاغات جديدة", stat_new_reports_sub: "بحالة NEW",
    stat_review: "قيد المراجعة", stat_review_sub: "تمت مراجعتها آلياً",
    chart_activity: "نشاط التحقق", chart_results: "نتائج التحقق", chart_reports_trend: "اتجاه بلاغات التقليد", chart_reports_status: "حالات البلاغات",
    extras_title: "أقسام إضافية", extra_risk: "مؤشرات المخاطر", extra_lots: "دفعاتي", extra_orders: "طلباتي", extra_map: "خريطة منتجاتي",
    risk_title: "مؤشرات المخاطر", lots_title: "دفعاتي (إحصائيات)", orders_title: "طلباتي", map_title: "خريطة منتجاتي",
    period_all: "كل الفترات", period_day: "اليوم", period_month: "الشهر", period_year: "السنة",
    verif_search_ph: "بحث: منتج، علامة، لوت…", res_original: "أصلية", res_used: "مستعملة", res_notfound: "غير موجودة", res_fake: "مقلد",
    sort_newest: "الأحدث أولاً", sort_oldest: "الأقدم أولاً",
    th_date: "التاريخ", th_result: "النتيجة", th_product: "المنتج", th_brand: "العلامة", th_lot: "اللوت", th_city: "المدينة",
    th_report_no: "رقم البلاغ", th_wilaya: "الولاية", th_status: "الحالة", th_attach: "المرفقات",
    report_search_ph: "بحث: علامة، منتج، ولاية…", rep_new: "جديد", rep_archived: "مؤرشف", rep_review: "قيد المراجعة",
    acc_title: "ملف العلامة التجارية", acc_name: "اسم العلامة", acc_email: "البريد الإلكتروني", acc_website: "الموقع",
    acc_rename: "✏️ تغيير اسم العلامة", rename_title: "تغيير اسم العلامة",
    rename_note: "سيتم تحديث الاسم في كل الأماكن: الأكواد، الطلبات، الفواتير، السجلات.",
    cancel: "إلغاء", save: "حفظ", close: "إغلاق", details: "تفاصيل",
    verif_details: "تفاصيل عملية التحقق", report_details: "تفاصيل البلاغ",
    d_result: "النتيجة", d_brand: "العلامة التجارية", d_product: "اسم المنتج", d_lot: "اللوت", d_date: "التاريخ", d_city: "المدينة",
    d_report_no: "رقم البلاغ", d_status: "الحالة", d_wilaya: "الولاية", d_description: "وصف المشكلة", d_comment: "التعليق", d_image: "الصورة",
    empty_verif: "لا توجد عمليات تحقق.", empty_reports: "لا توجد بلاغات.",
    page_of: "صفحة", of: "من", rows: "نتيجة", prev: "السابق", next: "التالي",
    brand_only: "علامة تجارية عامة",
    logout_confirm: "هل تريد تسجيل الخروج؟",
    risk_high: "عالية", risk_medium: "متوسطة", risk_low: "منخفضة", risk_repeat: "رموز تحققت أكثر من مرة", risk_linked: "رموز مرتبطة ببلاغات",
    risk_note: "مؤشرات إرشادية تتطلب مراجعة بشرية — ليست دليلاً على التقليد ولا اتهاماً.",
    rename_ok: "تم تغيير اسم العلامة بنجاح", rename_err: "خطأ", rename_empty: "اكتب الاسم الجديد"
    ,
    acc_password: "كلمة المرور",
    pw_old_ph: "كلمة المرور الحالية", pw_new_ph: "كلمة المرور الجديدة", pw_confirm_ph: "تأكيد كلمة المرور الجديدة",
    pw_submit: "حفظ كلمة المرور",
    pw_google_note: "أنشأت حسابك عبر Google — ضع كلمة مرور جديدة لتتمكن من الدخول بالبريد أو باسم العلامة التجارية.",
    pw_change_note: "لتغيير كلمة المرور أدخل كلمة المرور الحالية ثم الجديدة مرتين.",
    pw_minlen: "كلمة المرور يجب أن تكون 8 أحرف على الأقل.",
    pw_mismatch: "كلمتا المرور غير متطابقتين.",
    pw_old_wrong: "كلمة المرور الحالية غير صحيحة.",
    pw_old_required: "أدخل كلمة المرور الحالية.",
    pw_same_password: "كلمة المرور الجديدة يجب أن تختلف عن الحالية.",
    pw_ok: "تم حفظ كلمة المرور بنجاح — يمكنك الآن الدخول بالبريد أو باسم العلامة التجارية وكلمة السر."
  },
  fr: {
    loading: "Chargement…", hello: "Bonjour", hero_sub: "Performances de votre marque en temps réel — vérifications et signalements",
    account_active: "Compte actif",
    nav_overview: "Vue d'ensemble", nav_verifications: "Vérifications", nav_reports: "Signalements", nav_account: "Compte",
    nav_lots: "Mes lots", nav_orders: "Mes commandes", nav_map: "Carte de mes produits",
    stat_total_verif: "Vérifications totales", stat_total_verif_sub: "Toutes les vérifications",
    stat_original: "Originales", stat_original_sub: "ORIGINAL", stat_used: "Utilisées", stat_used_sub: "USED",
    stat_reports: "Signalements", stat_reports_sub: "Total des signalements",
    stat_new_reports: "Nouveaux", stat_new_reports_sub: "Statut NEW",
    stat_review: "En revue", stat_review_sub: "Revue automatique",
    chart_activity: "Activité de vérification", chart_results: "Résultats des vérifications", chart_reports_trend: "Tendance des signalements", chart_reports_status: "Statuts des signalements",
    extras_title: "Sections additionnelles", extra_risk: "Indicateurs de risque", extra_lots: "Mes lots", extra_orders: "Mes commandes", extra_map: "Carte de mes produits",
    risk_title: "Indicateurs de risque", lots_title: "Mes lots (Statistiques)", orders_title: "Mes commandes", map_title: "Carte de mes produits",
    period_all: "Toutes périodes", period_day: "Aujourd'hui", period_month: "30 jours", period_year: "Année",
    verif_search_ph: "Recherche : produit, marque, lot…", res_original: "Original", res_used: "Utilisé", res_notfound: "Introuvable", res_fake: "Contrefaçon",
    sort_newest: "Plus récent", sort_oldest: "Plus ancien",
    th_date: "Date", th_result: "Résultat", th_product: "Produit", th_brand: "Marque", th_lot: "Lot", th_city: "Ville",
    th_report_no: "N° signalement", th_wilaya: "Wilaya", th_status: "Statut", th_attach: "Pièces",
    report_search_ph: "Recherche : marque, produit, wilaya…", rep_new: "Nouveau", rep_archived: "Archivé", rep_review: "En revue",
    acc_title: "Profil de la marque", acc_name: "Nom de la marque", acc_email: "E-mail", acc_website: "Site web",
    acc_rename: "✏️ Changer le nom de la marque", rename_title: "Changer le nom de la marque",
    rename_note: "Le nom sera mis à jour partout : codes, commandes, factures, historiques.",
    cancel: "Annuler", save: "Enregistrer", close: "Fermer", details: "Détails",
    verif_details: "Détail de la vérification", report_details: "Détail du signalement",
    d_result: "Résultat", d_brand: "Marque", d_product: "Nom du produit", d_lot: "Lot", d_date: "Date", d_city: "Ville",
    d_report_no: "N° signalement", d_status: "Statut", d_wilaya: "Wilaya", d_description: "Description du problème", d_comment: "Commentaire", d_image: "Image",
    empty_verif: "Aucune vérification.", empty_reports: "Aucun signalement.",
    page_of: "Page", of: "sur", rows: "résultats", prev: "Précédent", next: "Suivant",
    brand_only: "Marque générale",
    logout_confirm: "Voulez-vous vous déconnecter ?",
    risk_high: "Élevé", risk_medium: "Moyen", risk_low: "Faible", risk_repeat: "Codes revérifiés", risk_linked: "Codes liés à des signalements",
    risk_note: "Indicateurs heuristiques nécessitant une revue humaine — pas une preuve ni une accusation.",
    rename_ok: "Nom de la marque mis à jour", rename_err: "Erreur", rename_empty: "Saisissez le nouveau nom"
    ,
    acc_password: "Mot de passe",
    pw_old_ph: "Mot de passe actuel", pw_new_ph: "Nouveau mot de passe", pw_confirm_ph: "Confirmer le nouveau mot de passe",
    pw_submit: "Enregistrer le mot de passe",
    pw_google_note: "Votre compte a été créé via Google — définissez un nouveau mot de passe pour vous connecter par e-mail ou par nom de marque.",
    pw_change_note: "Pour changer le mot de passe, saisissez l'actuel puis le nouveau deux fois.",
    pw_minlen: "Le mot de passe doit contenir au moins 8 caractères.",
    pw_mismatch: "Les deux mots de passe ne correspondent pas.",
    pw_old_wrong: "Le mot de passe actuel est incorrect.",
    pw_old_required: "Saisissez le mot de passe actuel.",
    pw_same_password: "Le nouveau mot de passe doit être différent de l'actuel.",
    pw_ok: "Mot de passe enregistré — vous pouvez désormais vous connecter par e-mail ou par nom de marque + mot de passe."
  },
  en: {
    loading: "Loading…", hello: "Hello", hero_sub: "Your brand performance in real time — verifications and counterfeit reports",
    account_active: "Active account",
    nav_overview: "Overview", nav_verifications: "Verifications", nav_reports: "Counterfeit Reports", nav_account: "Account",
    nav_lots: "My lots", nav_orders: "My orders", nav_map: "My products map",
    stat_total_verif: "Total Verifications", stat_total_verif_sub: "All verifications",
    stat_original: "Original", stat_original_sub: "ORIGINAL", stat_used: "Used", stat_used_sub: "USED",
    stat_reports: "Counterfeit Reports", stat_reports_sub: "Total reports",
    stat_new_reports: "New Reports", stat_new_reports_sub: "Status NEW",
    stat_review: "Under Review", stat_review_sub: "Auto-reviewed",
    chart_activity: "Verification Activity", chart_results: "Verification Results", chart_reports_trend: "Counterfeit Reports Trend", chart_reports_status: "Reports Status Distribution",
    extras_title: "Additional sections", extra_risk: "Risk indicators", extra_lots: "My lots", extra_orders: "My orders", extra_map: "My products map",
    risk_title: "Risk indicators", lots_title: "My lots (Statistics)", orders_title: "My orders", map_title: "My products map",
    period_all: "All time", period_day: "Today", period_month: "30 days", period_year: "Year",
    verif_search_ph: "Search: product, brand, lot…", res_original: "Original", res_used: "Used", res_notfound: "Not found", res_fake: "Fake",
    sort_newest: "Newest first", sort_oldest: "Oldest first",
    th_date: "Date", th_result: "Result", th_product: "Product", th_brand: "Brand", th_lot: "Lot", th_city: "City",
    th_report_no: "Report #", th_wilaya: "Wilaya", th_status: "Status", th_attach: "Attachments",
    report_search_ph: "Search: brand, product, wilaya…", rep_new: "New", rep_archived: "Archived", rep_review: "Under review",
    acc_title: "Brand profile", acc_name: "Brand name", acc_email: "Email", acc_website: "Website",
    acc_rename: "✏️ Rename brand", rename_title: "Rename brand",
    rename_note: "The name will be updated everywhere: codes, orders, invoices, records.",
    cancel: "Cancel", save: "Save", close: "Close", details: "Details",
    verif_details: "Verification details", report_details: "Report details",
    d_result: "Result", d_brand: "Brand", d_product: "Product name", d_lot: "Lot", d_date: "Date", d_city: "City",
    d_report_no: "Report #", d_status: "Status", d_wilaya: "Wilaya", d_description: "Problem description", d_comment: "Comment", d_image: "Image",
    empty_verif: "No verifications.", empty_reports: "No reports.",
    page_of: "Page", of: "of", rows: "rows", prev: "Previous", next: "Next",
    brand_only: "General brand",
    logout_confirm: "Do you want to log out?",
    risk_high: "High", risk_medium: "Medium", risk_low: "Low", risk_repeat: "Re-verified codes", risk_linked: "Codes linked to reports",
    risk_note: "Heuristic indicators requiring human review — not proof and not an accusation.",
    rename_ok: "Brand name updated", rename_err: "Error", rename_empty: "Enter the new name"
    ,
    acc_password: "Password",
    pw_old_ph: "Current password", pw_new_ph: "New password", pw_confirm_ph: "Confirm new password",
    pw_submit: "Save password",
    pw_google_note: "Your account was created with Google — set a new password to sign in with email or with your brand name.",
    pw_change_note: "To change the password, enter the current one, then the new one twice.",
    pw_minlen: "Password must be at least 8 characters.",
    pw_mismatch: "The two passwords do not match.",
    pw_old_wrong: "The current password is incorrect.",
    pw_old_required: "Enter the current password.",
    pw_same_password: "The new password must be different from the current one.",
    pw_ok: "Password saved — you can now sign in with email or with brand name + password."
  }
};
let LANG = (localStorage.getItem("lang") || "ar").slice(0, 2);
if (!I18N[LANG]) LANG = "ar";
function tr(key) { return (I18N[LANG] && I18N[LANG][key]) || key; }
function applyLang() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = (LANG === "ar") ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = tr(el.getAttribute("data-i18n")); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = tr(el.getAttribute("data-i18n-ph")); });
  $("langLabel").textContent = LANG.toUpperCase();
  $("pageTitle").textContent = tr("nav_" + currentPage);
}
const RES_LABELS = { ORIGINAL: () => tr("res_original"), USED: () => tr("res_used"), NOT_FOUND: () => tr("res_notfound"), FAKE: () => tr("res_fake") };
const RES_PILL = { ORIGINAL: "original", USED: "used", NOT_FOUND: "notfound", FAKE: "notfound" };
function resultLabel(r) { return (RES_LABELS[r] || (() => r || "—"))(); }
function reportStatusLabel(s, underReview) {
  if (s === "NEW" && underReview) return { label: tr("rep_review"), cls: "review" };
  if (s === "NEW") return { label: tr("rep_new"), cls: "new" };
  if (s === "ARCHIVED") return { label: tr("rep_archived"), cls: "archived" };
  return { label: s || "—", cls: "archived" };
}
function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  const loc = LANG === "ar" ? "ar-DZ" : (LANG === "fr" ? "fr-FR" : "en-GB");
  return d.toLocaleDateString(loc, { day: "2-digit", month: "short", year: "numeric" }) + " " + d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" });
}

// ============================================================
// API (عزل خادمي — الرمز يحدد العلامة)
// ============================================================
async function api(action, body) {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) throw new Error("Session requise");
  const res = await fetch("/api/batch-manager?action=" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token },
    body: JSON.stringify(body || {})
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok || d.status !== "OK") throw new Error((d && d.message) || "Erreur");
  return d;
}

// ============================================================
// التنقل
// ============================================================
let currentPage = "overview";
function switchPage(page) {
  currentPage = page;
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const el = $("page-" + page);
  if (el) el.classList.add("active");
  document.querySelectorAll(".nav-item").forEach(n => n.classList.toggle("active", n.getAttribute("data-page") === page));
  $("pageTitle").textContent = tr("nav_" + page);
  $("sidebar").classList.remove("open");
  $("overlay").classList.remove("show");
  if (page === "verifications") loadVerifications();
  if (page === "reports") loadReports();
  if (page === "lots") loadLots();
  if (page === "orders") loadOrders();
  if (page === "map") {
    const frame = $("brandMapFrame");
    if (frame && !frame.getAttribute("src")) frame.setAttribute("src", "/brand-map?embed=1");
  }
  if (page === "account") loadAccount();
}

// ============================================================
// الرسوم البيانية
// ============================================================
const CHART_COLORS = { royal: "#1457D9", electric: "#278BFF", emerald: "#00B887", amber: "#F59E0B", red: "#EF4444", silver: "#94A3B8", navy: "#081426" };
let chartActivity = null, chartResults = null, chartReportsTrend = null, chartReportStatus = null;
function chartDefaults() {
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  return {
    color: dark ? "#94A3B8" : "#64748B",
    borderColor: dark ? "#1E2C47" : "#DFE6EF"
  };
}
function destroyCharts() {
  [chartActivity, chartResults, chartReportsTrend, chartReportStatus].forEach(c => { if (c) { c.destroy(); c = null; } });
  chartActivity = chartResults = chartReportsTrend = chartReportStatus = null;
}
function renderActivityChart(series) {
  const canvas = $("chartActivity");
  if (!canvas || typeof Chart === "undefined") return;
  const dk = chartDefaults();
  const labels = (series || []).map(p => p.d);
  chartActivity = new Chart(canvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: tr("stat_total_verif"), data: (series || []).map(p => p.total), borderColor: CHART_COLORS.royal, backgroundColor: "rgba(20,87,217,.10)", fill: true, tension: .35, pointRadius: 2 },
        { label: tr("stat_original"), data: (series || []).map(p => p.original), borderColor: CHART_COLORS.emerald, backgroundColor: "rgba(0,184,135,.08)", fill: true, tension: .35, pointRadius: 2 },
        { label: tr("stat_used"), data: (series || []).map(p => p.used), borderColor: CHART_COLORS.electric, backgroundColor: "rgba(39,139,255,.08)", fill: true, tension: .35, pointRadius: 2 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { x: { ticks: { color: dk.color, maxTicksLimit: 8, font: { size: 10 } }, grid: { color: dk.borderColor } }, y: { beginAtZero: true, ticks: { precision: 0, color: dk.color, font: { size: 10 } }, grid: { color: dk.borderColor } } },
      plugins: { legend: { labels: { color: dk.color, boxWidth: 10, font: { size: 11 } } } }
    }
  });
}
function renderResultsChart(results) {
  const canvas = $("chartResults");
  if (!canvas || typeof Chart === "undefined") return;
  const dk = chartDefaults();
  const keys = Object.keys(results || {});
  chartResults = new Chart(canvas, {
    type: "doughnut",
    data: {
      labels: keys.map(k => resultLabel(k)),
      datasets: [{ data: keys.map(k => results[k]), backgroundColor: keys.map(k => k === "ORIGINAL" ? CHART_COLORS.emerald : k === "USED" ? CHART_COLORS.royal : k === "FAKE" ? CHART_COLORS.amber : CHART_COLORS.red), borderWidth: 2, borderColor: dk.borderColor }]
    },
    options: { responsive: true, maintainAspectRatio: false, cutout: "62%", plugins: { legend: { position: "bottom", labels: { color: dk.color, boxWidth: 10, font: { size: 11 } } } } }
  });
}
function renderReportsTrendChart(series) {
  const canvas = $("chartReportsTrend");
  if (!canvas || typeof Chart === "undefined") return;
  const dk = chartDefaults();
  chartReportsTrend = new Chart(canvas, {
    type: "bar",
    data: {
      labels: (series || []).map(p => p.d),
      datasets: [{ label: tr("stat_reports"), data: (series || []).map(p => p.total), backgroundColor: "rgba(239,68,68,.55)", borderColor: CHART_COLORS.red, borderWidth: 1, borderRadius: 4 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { x: { ticks: { color: dk.color, maxTicksLimit: 8, font: { size: 10 } }, grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0, color: dk.color, font: { size: 10 } }, grid: { color: dk.borderColor } } },
      plugins: { legend: { display: false } }
    }
  });
}
function renderReportStatusChart(reportStatus) {
  const canvas = $("chartReportStatus");
  if (!canvas || typeof Chart === "undefined") return;
  const dk = chartDefaults();
  const keys = Object.keys(reportStatus || {});
  const colorOf = k => k === "NEW" ? CHART_COLORS.amber : k === "UNDER_REVIEW" ? CHART_COLORS.electric : CHART_COLORS.silver;
  const labelOf = k => k === "NEW" ? tr("rep_new") : k === "UNDER_REVIEW" ? tr("rep_review") : k === "ARCHIVED" ? tr("rep_archived") : k;
  chartReportStatus = new Chart(canvas, {
    type: "doughnut",
    data: { labels: keys.map(labelOf), datasets: [{ data: keys.map(k => reportStatus[k]), backgroundColor: keys.map(colorOf), borderWidth: 2, borderColor: dk.borderColor }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: "62%", plugins: { legend: { position: "bottom", labels: { color: dk.color, boxWidth: 10, font: { size: 11 } } } } }
  });
}

// ============================================================
// نظرة عامة
// ============================================================
let overviewPeriod = "30";
let overviewData = null;
async function loadOverview() {
  try {
    const d = await api("brand-overview", { period: overviewPeriod });
    overviewData = d;
    const c = d.counts || {};
    const setNum = (id, v) => { const el = $(id); if (el) el.textContent = Number(v || 0).toLocaleString(LANG === "ar" ? "ar-DZ" : "fr-FR"); };
    setNum("sTotalVerifications", c.total_verifications);
    setNum("sOriginal", c.original);
    setNum("sUsed", c.used);
    setNum("sTotalReports", c.total_reports);
    setNum("sNewReports", c.new_reports);
    setNum("sUnderReview", c.under_review);
    const badge = $("navReportsBadge");
    if (badge) { badge.textContent = c.new_reports || ""; badge.style.display = (c.new_reports > 0) ? "" : "none"; }
    destroyCharts();
    renderActivityChart(d.series.verifications);
    renderResultsChart(d.results);
    renderReportsTrendChart(d.series.reports);
    renderReportStatusChart(d.reportStatus);
  } catch (e) {
    toast(tr("rename_err") + ": " + e.message, "error");
  }
}

// ============================================================
// عمليات التحقق
// ============================================================
const verifState = { page: 1, search: "", status: "", from: "", to: "", sort: "desc" };
let verifRows = [];
async function loadVerifications() {
  try {
    const d = await api("brand-verifications", { page: verifState.page, pageSize: 10, search: verifState.search, status: verifState.status, from: verifState.from, to: verifState.to, sort: verifState.sort });
    verifRows = d.rows || [];
    renderVerifRows();
    renderPagination("verif", d.total, d.page, d.pageSize, (p) => { verifState.page = p; loadVerifications(); });
  } catch (e) { $("verifTbody").innerHTML = `<tr><td colspan="7" class="table-empty">${escapeHtml(e.message)}</td></tr>`; }
}
function renderVerifRows() {
  const tb = $("verifTbody");
  if (!verifRows.length) { tb.innerHTML = `<tr><td colspan="7" class="table-empty">${escapeHtml(tr("empty_verif"))}</td></tr>`; return; }
  tb.innerHTML = verifRows.map((r, i) => {
    const pillCls = RES_PILL[r.result] || "archived";
    const productCell = r.product_image
      ? `<div style="display:flex;align-items:center;gap:10px"><img class="table-img" src="${escapeHtml(r.product_image)}" alt="" onerror="this.style.display='none'"><span style="font-weight:800">${escapeHtml(r.product_name || tr("brand_only"))}</span></div>`
      : `<span style="font-weight:700">${escapeHtml(r.product_name || "—")}</span>`;
    return `<tr>
      <td style="white-space:nowrap">${escapeHtml(fmtDate(r.created_at))}</td>
      <td><span class="pill ${pillCls}"><span class="dot"></span>${escapeHtml(resultLabel(r.result))}</span></td>
      <td>${productCell}</td>
      <td>${escapeHtml(r.brand || "—")}</td>
      <td>${escapeHtml(r.lot || "—")}</td>
      <td>${escapeHtml(r.city || "—")}</td>
      <td><button class="btn btn-ghost" style="padding:6px 12px" onclick="openVerifModal(${i})">${escapeHtml(tr("details"))}</button></td>
    </tr>`;
  }).join("");
}
function openVerifModal(i) {
  const r = verifRows[i];
  if (!r) return;
  const body = $("verifModalBody");
  const pillCls = RES_PILL[r.result] || "archived";
  body.innerHTML = `
    ${r.product_image ? `<img class="detail-img" src="${escapeHtml(r.product_image)}" alt="" onerror="this.style.display='none'">` : ""}
    <div class="detail-row"><div class="detail-k">${tr("d_result")}</div><div class="detail-v"><span class="pill ${pillCls}"><span class="dot"></span>${escapeHtml(resultLabel(r.result))}</span></div></div>
    ${r.product_name ? `<div class="detail-row"><div class="detail-k">${tr("d_product")}</div><div class="detail-v">${escapeHtml(r.product_name)}</div></div>` : ""}
    <div class="detail-row"><div class="detail-k">${tr("d_brand")}</div><div class="detail-v">${escapeHtml(r.brand || "—")}</div></div>
    ${r.lot ? `<div class="detail-row"><div class="detail-k">${tr("d_lot")}</div><div class="detail-v">${escapeHtml(r.lot)}</div></div>` : ""}
    <div class="detail-row"><div class="detail-k">${tr("d_date")}</div><div class="detail-v">${escapeHtml(fmtDate(r.created_at))}</div></div>
    ${r.city ? `<div class="detail-row"><div class="detail-k">${tr("d_city")}</div><div class="detail-v">${escapeHtml(r.city)}</div></div>` : ""}
  `;
  $("verifModal").classList.remove("hidden");
}

// ============================================================
// بلاغات التقليد
// ============================================================
const reportState = { page: 1, search: "", status: "", from: "", to: "", sort: "desc" };
let reportRows = [];
async function loadReports() {
  try {
    const d = await api("brand-reports", { page: reportState.page, pageSize: 10, search: reportState.search, status: reportState.status, from: reportState.from, to: reportState.to, sort: reportState.sort });
    reportRows = d.rows || [];
    renderReportRows();
    renderPagination("reports", d.total, d.page, d.pageSize, (p) => { reportState.page = p; loadReports(); });
  } catch (e) { $("reportsTbody").innerHTML = `<tr><td colspan="7" class="table-empty">${escapeHtml(e.message)}</td></tr>`; }
}
function renderReportRows() {
  const tb = $("reportsTbody");
  if (!reportRows.length) { tb.innerHTML = `<tr><td colspan="7" class="table-empty">${escapeHtml(tr("empty_reports"))}</td></tr>`; return; }
  tb.innerHTML = reportRows.map((r, i) => {
    const st = reportStatusLabel(r.status, r.under_review);
    return `<tr>
      <td style="font-weight:900;color:var(--royal)">#R-${escapeHtml(String(r.id))}</td>
      <td><div style="font-weight:800">${escapeHtml(r.product_brand || "—")}</div><div class="muted">${escapeHtml(r.product_name || "")}</div></td>
      <td>${escapeHtml(r.wilaya || "—")}</td>
      <td style="white-space:nowrap">${escapeHtml(fmtDate(r.created_at))}</td>
      <td><span class="pill ${st.cls}"><span class="dot"></span>${escapeHtml(st.label)}</span></td>
      <td>${r.product_image ? "📎" : "—"}</td>
      <td><button class="btn btn-ghost" style="padding:6px 12px" onclick="openReportModal(${i})">${escapeHtml(tr("details"))}</button></td>
    </tr>`;
  }).join("");
}
function openReportModal(i) {
  const r = reportRows[i];
  if (!r) return;
  const st = reportStatusLabel(r.status, r.under_review);
  const body = $("reportModalBody");
  body.innerHTML = `
    <div class="detail-row"><div class="detail-k">${tr("d_report_no")}</div><div class="detail-v">#R-${escapeHtml(String(r.id))}</div></div>
    <div class="detail-row"><div class="detail-k">${tr("d_status")}</div><div class="detail-v"><span class="pill ${st.cls}"><span class="dot"></span>${escapeHtml(st.label)}</span></div></div>
    <div class="detail-row"><div class="detail-k">${tr("d_brand")}</div><div class="detail-v">${escapeHtml(r.product_brand || "—")}</div></div>
    ${r.product_name ? `<div class="detail-row"><div class="detail-k">${tr("d_product")}</div><div class="detail-v">${escapeHtml(r.product_name)}</div></div>` : ""}
    ${r.product_description ? `<div class="detail-row"><div class="detail-k">${tr("d_description")}</div><div class="detail-v">${escapeHtml(r.product_description)}</div></div>` : ""}
    ${r.comment ? `<div class="detail-row"><div class="detail-k">${tr("d_comment")}</div><div class="detail-v">${escapeHtml(r.comment)}</div></div>` : ""}
    ${r.wilaya ? `<div class="detail-row"><div class="detail-k">${tr("d_wilaya")}</div><div class="detail-v">${escapeHtml(r.wilaya)}</div></div>` : ""}
    <div class="detail-row"><div class="detail-k">${tr("d_date")}</div><div class="detail-v">${escapeHtml(fmtDate(r.created_at))}</div></div>
    ${r.product_image ? `<img class="detail-img" src="${escapeHtml(r.product_image)}" alt="" onerror="this.style.display='none'">` : ""}
  `;
  $("reportModal").classList.remove("hidden");
}

// ============================================================
// الترقيم
// ============================================================
function renderPagination(prefix, total, page, pageSize, go) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const info = $(prefix === "verif" ? "verifInfo" : "reportsInfo");
  const btns = $(prefix === "verif" ? "verifPagination" : "reportsPagination");
  if (info) info.textContent = `${tr("page_of")} ${page} ${tr("of")} ${pages} · ${total.toLocaleString("fr-FR")} ${tr("rows")}`;
  if (!btns) return;
  let html = `<button class="page-btn" ${page <= 1 ? "disabled" : ""} onclick="__go('${prefix}', ${page - 1})">${tr("prev")}</button>`;
  const start = Math.max(1, page - 2), end = Math.min(pages, page + 2);
  for (let p = start; p <= end; p++) html += `<button class="page-btn ${p === page ? "on" : ""}" onclick="__go('${prefix}', ${p})">${p}</button>`;
  html += `<button class="page-btn" ${page >= pages ? "disabled" : ""} onclick="__go('${prefix}', ${page + 1})">${tr("next")}</button>`;
  btns.innerHTML = html;
}
function __go(prefix, p) {
  if (prefix === "verif") { verifState.page = p; loadVerifications(); }
  else { reportState.page = p; loadReports(); }
}

// ============================================================
// الأقسام الإضافية (الحفاظ على الوظائف الحالية)
// ============================================================
let riskPeriod = "all";
async function loadBrandRisk() {
  const c = $("brandRiskContent");
  if (!c) return;
  c.innerHTML = `<p class="muted">${tr("loading")}</p>`;
  try {
    const d = await api("brand-risk", { period: riskPeriod });
    const rc = d.risk_counts || {};
    const repeat = Number(d.repeat_verification_codes || 0);
    const linked = Number(d.linked_report_codes || 0);
    const top = d.top_risky || [];
    c.innerHTML = `
      <p class="muted" style="margin-bottom:12px">${tr("risk_note")}</p>
      <div class="risk-grid">
        <div class="risk-item high"><div class="rk">HIGH · ${tr("risk_high")}</div><div class="rv">${Number(rc.HIGH || 0)}</div></div>
        <div class="risk-item med"><div class="rk">MEDIUM · ${tr("risk_medium")}</div><div class="rv">${Number(rc.MEDIUM || 0)}</div></div>
        <div class="risk-item"><div class="rk">LOW · ${tr("risk_low")}</div><div class="rv">${Number(rc.LOW || 0)}</div></div>
        <div class="risk-item med"><div class="rk">${tr("risk_repeat")}</div><div class="rv">${repeat}</div></div>
        <div class="risk-item high"><div class="rk">${tr("risk_linked")}</div><div class="rv">${linked}</div></div>
      </div>
      ${top.length ? `<div class="card-list" style="margin-top:12px">${top.slice(0, 6).map(t => `<div class="mini-card"><div><div class="t">${escapeHtml(t.risk_ref || "—")}</div><div class="s">${escapeHtml((t.risk_reasons || []).slice(0, 3).join(" · "))}</div></div><span class="pill ${t.risk_level === "HIGH" ? "notfound" : t.risk_level === "MEDIUM" ? "review" : "archived"}"><span class="dot"></span>${escapeHtml(t.risk_level || "")}</span></div>`).join("")}</div>` : ""}`;
  } catch (e) { c.innerHTML = `<p class="muted">${escapeHtml(e.message)}</p>`; }
}
async function loadLots() {
  const c = $("lotsStatsList");
  if (!c) return;
  c.innerHTML = `<div class="table-card"><div class="table-empty">${tr("loading")}</div></div>`;
  try {
    const { data, error } = await sb.rpc("brand_get_batches");
    if (error) throw error;
    if (!data || !data.length) { c.innerHTML = `<div class="table-card"><div class="table-empty">—</div></div>`; return; }
    c.innerHTML = data.map(b => `<div class="mini-card">
      <div><div class="t">Lot ${escapeHtml(b.lot)}</div><div class="s">${escapeHtml(b.product_name || tr("brand_only"))}</div></div>
      <div class="mini-stats">
        <div class="mini-stat"><b>${Number(b.unused || 0)}</b><span>${tr("stat_original_sub")}</span></div>
        <div class="mini-stat"><b>${Number(b.used || 0)}</b><span>${tr("stat_used")}</span></div>
        <div class="mini-stat"><b>${Number(b.disabled || 0)}</b><span>—</span></div>
        <div class="mini-stat"><b>${Number(b.total || 0)}</b><span>Total</span></div>
      </div>
    </div>`).join("");
  } catch (e) { c.innerHTML = `<div class="table-card"><div class="table-empty">${escapeHtml(e.message)}</div></div>`; }
}
async function loadOrders() {
  const c = $("ordersList");
  if (!c) return;
  c.innerHTML = `<div class="table-card"><div class="table-empty">${tr("loading")}</div></div>`;
  try {
    const { data, error } = await sb.rpc("brand_get_orders");
    if (error) throw error;
    if (!data || !data.length) { c.innerHTML = `<div class="table-card"><div class="table-empty">—</div></div>`; return; }
    c.innerHTML = data.map(o => `<div class="mini-card">
      <div><div class="t">${escapeHtml(o.order_number || "—")}</div><div class="s">${escapeHtml(fmtDate(o.created_at))}</div></div>
      <span class="pill ${o.order_status === "PAID" ? "original" : "used"}"><span class="dot"></span>${escapeHtml(o.order_status || "—")}</span>
    </div>`).join("");
  } catch (e) { c.innerHTML = `<div class="table-card"><div class="table-empty">${escapeHtml(e.message)}</div></div>`; }
}

// ============================================================
// الحساب
// ============================================================
async function loadAccount() {
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    const { data: bm } = await sb.from("brands").select("brand_name,email,whatsapp,website_url").eq("user_id", session.user.id).limit(1);
    const b = (bm && bm[0]) || {};
    $("accBrandName").textContent = b.brand_name || session.user.user_metadata?.brand_name || "—";
    $("accEmail").textContent = session.user.email || "—";
    const w = b.whatsapp, web = b.website_url;
    $("accWhatsRow").style.display = w ? "" : "none";
    if (w) $("accWhats").textContent = w;
    $("accWebRow").style.display = web ? "" : "none";
    if (web) $("accWeb").textContent = web;
    // كلمة المرور: هل يملك الحساب كلمة مرور أصلاً؟ (فحص خادمي — يبقى صحيحاً بعد إعادة التحميل)
    try {
      const pw = await api("brand-has-password");
      hasPassword = !!pw.has_password;
    } catch (e) {
      const identities = (session.user && session.user.identities) || [];
      hasPassword = identities.some((i) => i.provider === "email");
    }
    $("pwOldRow").style.display = hasPassword ? "" : "none";
    $("pwNote").textContent = hasPassword ? tr("pw_change_note") : tr("pw_google_note");
  } catch (e) { /* ignore */ }
}
let hasPassword = false;
function showPwMsg(msg, isErr) {
  const m = $("pwMsg");
  if (!m) return;
  m.classList.remove("hidden");
  m.textContent = msg;
  m.style.color = isErr ? "#EF4444" : "#00B887";
}
async function submitPassword() {
  const m = $("pwMsg"); if (m) m.classList.add("hidden");
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { showPwMsg(tr("rename_err"), true); return; }
  const newPw = $("pwNew").value;
  const newPw2 = $("pwNew2").value;
  if (newPw.length < 8) { showPwMsg(tr("pw_minlen"), true); return; }
  if (newPw !== newPw2) { showPwMsg(tr("pw_mismatch"), true); return; }
  let old = "";
  if (hasPassword) {
    old = $("pwOld").value;
    if (!old) { showPwMsg(tr("pw_old_required"), true); return; }
  }
  $("pwSubmit").disabled = true;
  try {
    // يتم التحديث من الخادم (يتجاوز اشتراط إعادة المصادقة لحسابات Google)
    const res = await fetch("/api/batch-manager?action=brand-set-password", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token },
      body: JSON.stringify({ old_password: old || undefined, new_password: newPw })
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || d.status !== "OK") {
      if (d.message === "WRONG_PASSWORD") { showPwMsg(tr("pw_old_wrong"), true); return; }
      if (d.message === "OLD_REQUIRED") { showPwMsg(tr("pw_old_required"), true); return; }
      if (d.message === "SAME_PASSWORD") { showPwMsg(tr("pw_same_password"), true); return; }
      showPwMsg(d.message === "TOO_SHORT" ? tr("pw_minlen") : (d.message || tr("rename_err")), true);
      return;
    }
    hasPassword = true;
    $("pwOldRow").style.display = "";
    $("pwNote").textContent = tr("pw_change_note");
    $("pwOld").value = ""; $("pwNew").value = ""; $("pwNew2").value = "";
    showPwMsg(tr("pw_ok"), false);
    toast("✅ " + tr("pw_ok"), "success");
  } catch (e) {
    showPwMsg(tr("rename_err"), true);
  } finally {
    $("pwSubmit").disabled = false;
  }
}
async function submitRename() {
  const newName = $("renameBrandInput").value.trim();
  if (!newName) { showRenameMsg(tr("rename_empty"), true); return; }
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { showRenameMsg("Session requise.", true); return; }
  $("confirmRenameBtn").disabled = true;
  try {
    const res = await fetch("/api/submit?type=brand-rename", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: session.access_token, new_brand_name: newName })
    });
    const d = await res.json();
    if (d.status === "OK") {
      showRenameMsg(tr("rename_ok"), false);
      toast("✅ " + tr("rename_ok"), "success");
      setTimeout(() => window.location.reload(), 900);
    } else showRenameMsg(d.message || tr("rename_err"), true);
  } catch (e) { showRenameMsg(tr("rename_err"), true); }
  finally { $("confirmRenameBtn").disabled = false; }
}
function showRenameMsg(msg, isErr) {
  const m = $("renameBrandMsg");
  if (!m) return;
  m.classList.remove("hidden");
  m.textContent = msg;
  m.style.color = isErr ? "#EF4444" : "#00B887";
}

// ============================================================
// التهيئة
// ============================================================
async function init() {
  applyLang();
  // المظهر
  const savedTheme = localStorage.getItem("theme");
  document.documentElement.setAttribute("data-theme", savedTheme === "dark" ? "dark" : "light");
  $("themeBtn").textContent = savedTheme === "dark" ? "☀️" : "🌙";
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { window.location.href = "/login"; return; }
    const meta = session.user.user_metadata || {};
    const role = meta.role || "brand";
    if (role !== "brand") { window.location.href = "/admin.html"; return; }
    $("userEmail").textContent = session.user.email || "";
    $("userAvatar").textContent = ((meta.brand_name || "O")[0] || "O").toUpperCase();
    let brandName = meta.brand_name || "Marque";
    try {
      const { data: bm } = await sb.from("brands").select("brand_name").eq("user_id", session.user.id).limit(1);
      if (bm && bm[0] && bm[0].brand_name) brandName = bm[0].brand_name;
    } catch (e) { /* ignore */ }
    $("heroName").textContent = brandName;
    $("brandLoading").style.display = "none";
    $("brandApp").style.display = "";
    loadOverview();
    loadBrandRisk();
    loadLots();
    loadOrders();
  } catch (e) {
    $("brandLoading").innerHTML = `<div>${escapeHtml(e.message || "Erreur")}</div>`;
  }
}

// ============================================================
// الأحداث
// ============================================================
document.querySelectorAll("#sidebarNav .nav-item").forEach(btn => {
  btn.addEventListener("click", () => switchPage(btn.getAttribute("data-page")));
});
$("menuToggle").addEventListener("click", () => { $("sidebar").classList.add("open"); $("overlay").classList.add("show"); });
$("overlay").addEventListener("click", () => { $("sidebar").classList.remove("open"); $("overlay").classList.remove("show"); });
$("themeBtn").addEventListener("click", () => {
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  document.documentElement.setAttribute("data-theme", dark ? "light" : "dark");
  localStorage.setItem("theme", dark ? "light" : "dark");
  $("themeBtn").textContent = dark ? "🌙" : "☀️";
  if (overviewData) { destroyCharts(); renderActivityChart(overviewData.series.verifications); renderResultsChart(overviewData.results); renderReportsTrendChart(overviewData.series.reports); renderReportStatusChart(overviewData.reportStatus); }
});
$("langBtn").addEventListener("click", () => {
  const order = ["ar", "fr", "en"];
  const i = order.indexOf(LANG);
  LANG = order[(i + 1) % order.length];
  localStorage.setItem("lang", LANG);
  applyLang();
  if (overviewData) { destroyCharts(); renderActivityChart(overviewData.series.verifications); renderResultsChart(overviewData.results); renderReportsTrendChart(overviewData.series.reports); renderReportStatusChart(overviewData.reportStatus); }
  if (verifRows.length) renderVerifRows();
  if (reportRows.length) renderReportRows();
});
$("logoutBtn").addEventListener("click", async () => {
  if (!confirm(tr("logout_confirm"))) return;
  await sb.auth.signOut();
  window.location.href = "/";
});
// فلاتر التحققات
$("verifSearch").addEventListener("input", debounce(() => { verifState.search = $("verifSearch").value.trim(); verifState.page = 1; loadVerifications(); }, 400));
$("verifStatus").addEventListener("change", () => { verifState.status = $("verifStatus").value; verifState.page = 1; loadVerifications(); });
$("verifFrom").addEventListener("change", () => { verifState.from = $("verifFrom").value; verifState.page = 1; loadVerifications(); });
$("verifTo").addEventListener("change", () => { verifState.to = $("verifTo").value; verifState.page = 1; loadVerifications(); });
$("verifSort").addEventListener("change", () => { verifState.sort = $("verifSort").value; verifState.page = 1; loadVerifications(); });
$("verifRefresh").addEventListener("click", loadVerifications);
// فلاتر البلاغات
$("reportSearch").addEventListener("input", debounce(() => { reportState.search = $("reportSearch").value.trim(); reportState.page = 1; loadReports(); }, 400));
$("reportStatus").addEventListener("change", () => { reportState.status = $("reportStatus").value; reportState.page = 1; loadReports(); });
$("reportFrom").addEventListener("change", () => { reportState.from = $("reportFrom").value; reportState.page = 1; loadReports(); });
$("reportTo").addEventListener("change", () => { reportState.to = $("reportTo").value; reportState.page = 1; loadReports(); });
$("reportSort").addEventListener("change", () => { reportState.sort = $("reportSort").value; reportState.page = 1; loadReports(); });
$("reportRefresh").addEventListener("click", loadReports);
// فترات الرسم
document.querySelectorAll("#verifPeriodBtns .period-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#verifPeriodBtns .period-btn").forEach(b => b.classList.remove("on"));
    btn.classList.add("on");
    overviewPeriod = btn.getAttribute("data-period");
    loadOverview();
  });
});
// المخاطر
$("riskPeriod").addEventListener("change", () => { riskPeriod = $("riskPeriod").value; loadBrandRisk(); });
// النوافذ
$("closeRenameModal").addEventListener("click", () => $("renameModal").classList.add("hidden"));
$("cancelRenameBtn").addEventListener("click", () => $("renameModal").classList.add("hidden"));
$("renameBrandBtn").addEventListener("click", () => { $("renameModal").classList.remove("hidden"); $("renameBrandInput").value = ""; $("renameBrandMsg").classList.add("hidden"); });
$("confirmRenameBtn").addEventListener("click", submitRename);
$("pwSubmit").addEventListener("click", submitPassword);
document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => { const m = $(b.getAttribute("data-close")); if (m) m.classList.add("hidden"); }));
document.querySelectorAll(".modal-overlay").forEach(m => m.addEventListener("click", (e) => { if (e.target === m) m.classList.add("hidden"); }));

function debounce(fn, ms) { let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); }; }

init();
