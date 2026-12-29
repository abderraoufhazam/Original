// ============================================================
// ORDIZ — S5-02 لوحة الإدارة: طبقة i18n + الثيم + طيّ الشريط
// ترجمة عبر قاموس: المفتاح = النص المصدر (عربي/فرنسي)، القيمة = {ar, fr, en}
// ============================================================
(function () {
  const LANG_ORDER = ["ar", "fr", "en"];
  let LANG = (localStorage.getItem("adminLang") || "ar").slice(0, 2);
  if (!LANG_ORDER.includes(LANG)) LANG = "ar";

  // القاموس: المصدر → الترجمة
  const DICT = {
    // ===== التنقل =====
    "نظرة عامة": { ar: "نظرة عامة", fr: "Vue d'ensemble", en: "Overview" },
    "إنشاء دفعة": { ar: "إنشاء دفعة", fr: "Créer un lot", en: "Create batch" },
    "البحث عن كود": { ar: "البحث عن كود", fr: "Rechercher un code", en: "Search code" },
    "بحث متقدم": { ar: "بحث متقدم", fr: "Recherche avancée", en: "Advanced search" },
    "إدارة دفعة": { ar: "إدارة دفعة", fr: "Gérer un lot", en: "Manage batch" },
    "إضافة أكواد": { ar: "إضافة أكواد", fr: "Ajouter des codes", en: "Add codes" },
    "حذف": { ar: "حذف", fr: "Supprimer", en: "Delete" },
    "الطلبات": { ar: "الطلبات", fr: "Commandes", en: "Orders" },
    "الديون": { ar: "الديون", fr: "Dettes", en: "Debts" },
    "المخزون": { ar: "المخزون", fr: "Inventaire", en: "Inventory" },
    "العلامات": { ar: "العلامات", fr: "Marques", en: "Brands" },
    "الرسائل": { ar: "الرسائل", fr: "Messages", en: "Messages" },
    "آراء الزبائن": { ar: "آراء الزبائن", fr: "Avis clients", en: "Feedback" },
    "الزوار": { ar: "الزوار", fr: "Visiteurs", en: "Visitors" },
    "بلاغات غير موجهة": { ar: "بلاغات غير موجهة", fr: "Signalements non attribués", en: "Unassigned reports" },
    "التقليد": { ar: "التقليد", fr: "Contrefaçons", en: "Fake reports" },
    "Risk Dashboard": { ar: "لوحة المخاطر", fr: "Tableau des risques", en: "Risk dashboard" },
    "Risk Alerts": { ar: "تنبيهات المخاطر", fr: "Alertes de risque", en: "Risk alerts" },
    "Audit Log": { ar: "سجل التدقيق", fr: "Journal d'audit", en: "Audit log" },
    "السجل": { ar: "السجل", fr: "Journal", en: "Log" },
    "خريطة الجزائر": { ar: "خريطة الجزائر", fr: "Carte d'Algérie", en: "Algeria map" },
    "الأسئلة": { ar: "الأسئلة", fr: "FAQ", en: "FAQ" },
    "MFA": { ar: "MFA", fr: "MFA", en: "MFA" },
    "الطباعة": { ar: "الطباعة", fr: "Impression", en: "Print settings" },
    "الرئيسية": { ar: "الرئيسية", fr: "Principal", en: "Main" },
    "الأكواد": { ar: "الأكواد", fr: "Codes", en: "Codes" },
    "التجارة": { ar: "التجارة", fr: "Commerce", en: "Commerce" },
    "المستخدمون": { ar: "المستخدمون", fr: "Utilisateurs", en: "Users" },
    "الأمان": { ar: "الأمان", fr: "Sécurité", en: "Security" },
    "المحتوى": { ar: "المحتوى", fr: "Contenu", en: "Content" },
    "مدير المنصة": { ar: "مدير المنصة", fr: "Administrateur", en: "Platform admin" },
    "الأكواد والدفعات": { ar: "الأكواد والدفعات", fr: "Codes et lots", en: "Codes & lots" },
    "العلامات والطلبات": { ar: "العلامات والطلبات", fr: "Marques et commandes", en: "Brands & orders" },
    "ربط لوت بشركة": { ar: "ربط لوت بشركة", fr: "Lier un lot à une marque", en: "Link a lot to a brand" },
    "التحقق والبلاغات": { ar: "التحقق والبلاغات", fr: "Vérifications et signalements", en: "Verifications & reports" },
    "التواصل والمحتوى": { ar: "التواصل والمحتوى", fr: "Communication et contenu", en: "Communication & content" },
    "الأمان والإدارة": { ar: "الأمان والإدارة", fr: "Sécurité et administration", en: "Security & administration" },
    "لوحة الإدارة": { ar: "لوحة الإدارة", fr: "Tableau de bord", en: "Admin panel" },
    "Administration": { ar: "الإدارة", fr: "Administration", en: "Administration" },
    "Accédez au panneau de contrôle": { ar: "ادخل إلى لوحة التحكم", fr: "Accédez au panneau de contrôle", en: "Access the control panel" },
    "أهلاً بك في لوحة الإدارة 👋": { ar: "أهلاً بك في لوحة الإدارة 👋", fr: "Bienvenue dans le panneau d'administration 👋", en: "Welcome to the admin panel 👋" },
    "إليك ملخص أداء منصتك في الوقت الفعلي.": { ar: "إليك ملخص أداء منصتك في الوقت الفعلي.", fr: "Voici un résumé en temps réel des performances de votre plateforme.", en: "Here's a real-time summary of your platform's performance." },
    "➕ إنشاء دفعة": { ar: "➕ إنشاء دفعة", fr: "➕ Créer un lot", en: "➕ Create batch" },
    "متاح": { ar: "متاح", fr: "Disponible", en: "Available" },
    "مستعمل": { ar: "مستعمل", fr: "Utilisé", en: "Used" },
    "معطّل": { ar: "معطّل", fr: "Désactivé", en: "Disabled" },
    "منتهي": { ar: "منتهي", fr: "Expiré", en: "Expired" },
    "إظهار": { ar: "إظهار", fr: "Afficher", en: "Show" },
    "اسم الشركة": { ar: "اسم الشركة", fr: "Nom de l'entreprise", en: "Company name" },
    "اسم المنتج": { ar: "اسم المنتج", fr: "Nom du produit", en: "Product name" },
    "المرجع": { ar: "المرجع", fr: "Référence", en: "Reference" },
    "الشعار": { ar: "الشعار", fr: "Logo", en: "Logo" },
    "صورة المنتج": { ar: "صورة المنتج", fr: "Image du produit", en: "Product image" },
    "رسالة الشكر": { ar: "رسالة الشكر", fr: "Message de remerciement", en: "Thank-you message" },
    "تاريخ الإنتاج": { ar: "تاريخ الإنتاج", fr: "Date de fabrication", en: "Manufacture date" },
    "تاريخ الانتهاء": { ar: "تاريخ الانتهاء", fr: "Date d'expiration", en: "Expiry date" },
    "إضافة أكواد إلى لوت": { ar: "إضافة أكواد إلى لوت", fr: "Ajouter des codes à un lot", en: "Add codes to a lot" },
    "الطلبات والفواتير": { ar: "الطلبات والفواتير", fr: "Commandes et factures", en: "Orders & invoices" },
    "سجل التحققات": { ar: "سجل التحققات", fr: "Journal des vérifications", en: "Verification log" },
    "رسائل العلامات": { ar: "رسائل العلامات", fr: "Messages des marques", en: "Brand messages" },
    "حذف جماعي": { ar: "حذف جماعي", fr: "Suppression groupée", en: "Bulk delete" },
    "MFA / الأمان": { ar: "MFA / الأمان", fr: "MFA / Sécurité", en: "MFA / Security" },
    "خيارات الطباعة": { ar: "خيارات الطباعة", fr: "Options d'impression", en: "Print options" },
    "🔄 تحديث": { ar: "🔄 تحديث", fr: "🔄 Actualiser", en: "🔄 Refresh" },
    "🔄 تحميل قائمة اللوتات": { ar: "🔄 تحميل قائمة اللوتات", fr: "🔄 Charger la liste des lots", en: "🔄 Load lots list" },
    "➕ إضافة الأكواد": { ar: "➕ إضافة الأكواد", fr: "➕ Ajouter les codes", en: "➕ Add codes" },
    "📈 التحققات — آخر 14 يوم": { ar: "📈 التحققات — آخر 14 يوم", fr: "📈 Vérifications — 14 derniers jours", en: "📈 Verifications — last 14 days" },
    "🥧 توزيع النتائج": { ar: "🥧 توزيع النتائج", fr: "🥧 Répartition des résultats", en: "🥧 Results distribution" },
    "📊 أكثر 5 دفعات تحققاً": { ar: "📊 أكثر 5 دفعات تحققاً", fr: "📊 Top 5 lots vérifiés", en: "📊 Top 5 verified lots" },
    "🔗 QR المشترك": { ar: "🔗 QR المشترك", fr: "🔗 QR partagé", en: "🔗 Shared QR" },
    "هذا الـQR موحّد لكل الملصقات.": { ar: "هذا الـQR موحّد لكل الملصقات.", fr: "Ce QR est unique pour toutes les étiquettes.", en: "This QR is unified for all labels." },
    "⚙️ الحالة": { ar: "⚙️ الحالة", fr: "⚙️ Statut", en: "⚙️ Status" },
    "👁 إظهار في نتيجة التحقق": { ar: "👁 إظهار في نتيجة التحقق", fr: "👁 Afficher dans le résultat de vérification", en: "👁 Show in verification result" },
    "📞 Contact (optionnel)": { ar: "📞 جهات الاتصال (اختياري)", fr: "📞 Contact (optionnel)", en: "📞 Contact (optional)" },
    "📱 Réseaux sociaux (optionnel)": { ar: "📱 الشبكات الاجتماعية (اختياري)", fr: "📱 Réseaux sociaux (optionnel)", en: "📱 Social media (optional)" },
    // ===== أزرار عامة =====
    "حفظ": { ar: "حفظ", fr: "Enregistrer", en: "Save" },
    "إلغاء": { ar: "إلغاء", fr: "Annuler", en: "Cancel" },
    "إغلاق": { ar: "إغلاق", fr: "Fermer", en: "Close" },
    "تصدير": { ar: "تصدير", fr: "Exporter", en: "Export" },
    "بحث": { ar: "بحث", fr: "Rechercher", en: "Search" },
    "تحديث": { ar: "تحديث", fr: "Actualiser", en: "Refresh" },
    "طباعة": { ar: "طباعة", fr: "Imprimer", en: "Print" },
    // ===== حالات التحميل/الفارغ/الخطأ =====
    "Chargement...": { ar: "جارٍ التحميل…", fr: "Chargement…", en: "Loading…" },
    "Chargement des indicateurs...": { ar: "جارٍ تحميل المؤشرات…", fr: "Chargement des indicateurs…", en: "Loading indicators…" },
    "Chargement des alertes...": { ar: "جارٍ تحميل التنبيهات…", fr: "Chargement des alertes…", en: "Loading alerts…" },
    "Chargement du journal...": { ar: "جارٍ تحميل السجل…", fr: "Chargement du journal…", en: "Loading audit log…" },
    "Chargement de la sécurité du compte...": { ar: "جارٍ تحميل أمان الحساب…", fr: "Chargement de la sécurité…", en: "Loading account security…" },
    "Aucune vérification.": { ar: "لا توجد تحققات.", fr: "Aucune vérification.", en: "No verifications." },
    "Aucun avis.": { ar: "لا توجد آراء.", fr: "Aucun avis.", en: "No feedback." },
    "Aucun message.": { ar: "لا توجد رسائل.", fr: "Aucun message.", en: "No messages." },
    "Non connecté.": { ar: "غير متصل.", fr: "Non connecté.", en: "Not connected." },
    "Erreur :": { ar: "خطأ: ", fr: "Erreur : ", en: "Error: " },
    "Aucune marque.": { ar: "لا توجد علامات.", fr: "Aucune marque.", en: "No brands." },
    "Aucune visite.": { ar: "لا توجد زيارات.", fr: "Aucune visite.", en: "No visits." },
    "Aucun signalement.": { ar: "لا توجد بلاغات.", fr: "Aucun signalement.", en: "No reports." },
    "Session requise.": { ar: "الجلسة مطلوبة.", fr: "Session requise.", en: "Session required." },
    "Analyse indisponible": { ar: "التحليل غير متاح", fr: "Analyse indisponible", en: "Analysis unavailable" },
    "Alertes indisponibles": { ar: "التنبيهات غير متاحة", fr: "Alertes indisponibles", en: "Alerts unavailable" },
    "Journal indisponible": { ar: "السجل غير متاح", fr: "Journal indisponible", en: "Log unavailable" },
    "Aucune alerte.": { ar: "لا توجد تنبيهات.", fr: "Aucune alerte.", en: "No alerts." },
    "Aucun événement.": { ar: "لا توجد أحداث.", fr: "Aucun événement.", en: "No events." },
    "Aucune question.": { ar: "لا توجد أسئلة.", fr: "Aucune question.", en: "No FAQ items." },
    "Aucune suppression.": { ar: "لا توجد عمليات حذف.", fr: "Aucune suppression.", en: "No deletions." },
    "Aucune donnée.": { ar: "لا توجد بيانات.", fr: "Aucune donnée.", en: "No data." },
    "Recherche...": { ar: "جارٍ البحث…", fr: "Recherche…", en: "Searching…" },
    "Connectez-vous.": { ar: "سجّل الدخول.", fr: "Connectez-vous.", en: "Sign in." },
    "Aucun résultat.": { ar: "لا توجد نتائج.", fr: "Aucun résultat.", en: "No results." },
    "Aucune commande.": { ar: "لا توجد طلبات.", fr: "Aucune commande.", en: "No orders." },
    "Aucune dette": { ar: "لا توجد ديون", fr: "Aucune dette", en: "No debts" },
    "Aucun mouvement.": { ar: "لا توجد حركات.", fr: "Aucun mouvement.", en: "No movements." },
    "Entrez un lot.": { ar: "أدخل رقماً للوت.", fr: "Entrez un lot.", en: "Enter a lot." },
    "AUCUN RÉSULTAT": { ar: "لا توجد نتيجة", fr: "Aucun résultat", en: "No result" },
    "NON TROUVÉ": { ar: "غير موجود", fr: "Non trouvé", en: "Not found" },
    "Marque obligatoire": { ar: "العلامة إلزامية", fr: "Marque obligatoire", en: "Brand required" },
    "Au moins un lot": { ar: "لوت واحد على الأقل", fr: "Au moins un lot", en: "At least one lot" },
    "Erreur réseau": { ar: "خطأ في الشبكة", fr: "Erreur réseau", en: "Network error" },
    "Marque introuvable.": { ar: "العلامة غير موجودة.", fr: "Marque introuvable.", en: "Brand not found." },
    "جارٍ التحميل...": { ar: "جارٍ التحميل…", fr: "Chargement…", en: "Loading…" },
    "لا توجد لوتات.": { ar: "لا توجد لوتات.", fr: "Aucun lot.", en: "No lots." },
    "أدخل رقم اللوت": { ar: "أدخل رقم اللوت", fr: "Entrez le numéro de lot", en: "Enter lot number" },
    "سجّل الدخول كأدمن أولاً": { ar: "سجّل الدخول كأدمن أولاً", fr: "Connectez-vous en tant qu'admin", en: "Sign in as admin first" },
    "تعذّر الاتصال بالخادم": { ar: "تعذّر الاتصال بالخادم", fr: "Impossible de contacter le serveur", en: "Could not reach the server" },
    "Aucun lot.": { ar: "لا توجد لوتات.", fr: "Aucun lot.", en: "No lots." },
    // ===== حالة الأكواد =====
    "UNUSED": { ar: "غير مستخدم", fr: "Inutilisé", en: "Unused" },
    "USED": { ar: "مستعمل", fr: "Utilisé", en: "Used" },
    "PENDING": { ar: "قيد الانتظار", fr: "En attente", en: "Pending" },
    "DISABLED": { ar: "معطّل", fr: "Désactivé", en: "Disabled" },
    "EXPIRED": { ar: "منتهي", fr: "Expiré", en: "Expired" },
    // ===== حالة الطلبات =====
    "NEW": { ar: "جديد", fr: "Nouveau", en: "New" },
    "REVIEWED": { ar: "تمت المراجعة", fr: "Révisé", en: "Reviewed" },
    "ARCHIVED": { ar: "مؤرشف", fr: "Archivé", en: "Archived" },
    "READ": { ar: "مقروء", fr: "Lu", en: "Read" },
    "UNPAID": { ar: "غير مدفوع", fr: "Non payé", en: "Unpaid" },
    "PAID": { ar: "مدفوع", fr: "Payé", en: "Paid" },
    "PARTIAL": { ar: "جزئي", fr: "Partiel", en: "Partial" },
    "Aucun indicateur.": { ar: "لا توجد مؤشرات.", fr: "Aucun indicateur.", en: "No indicators." },
    "Aucun cas à revoir.": { ar: "لا توجد حالات للمراجعة.", fr: "Aucun cas à revoir.", en: "No cases to review." },
    "Aucun facteur TOTP actif.": { ar: "لا يوجد عامل TOTP نشط.", fr: "Aucun facteur TOTP actif.", en: "No active TOTP factor." },
    "Aucune commande": { ar: "لا توجد طلبات", fr: "Aucune commande", en: "No orders" },
    "Entrez le code à 6 chiffres de votre application d'authentification.": { ar: "أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة.", fr: "Entrez le code à 6 chiffres de votre application d'authentification.", en: "Enter the 6-digit code from your authenticator app." },
    "Erreur": { ar: "خطأ", fr: "Erreur", en: "Error" },
    "MFA indisponible": { ar: "MFA غير متاح", fr: "MFA indisponible", en: "MFA unavailable" },
    "Impossible de générer le QR": { ar: "تعذّر إنشاء رمز QR", fr: "Impossible de générer le QR", en: "Could not generate QR" },
    "impossible de générer": { ar: "تعذّر الإنشاء", fr: "impossible de générer", en: "could not generate" },
    "SE CONNECTER": { ar: "تسجيل الدخول", fr: "SE CONNECTER", en: "SIGN IN" },
    "Ce compte n'est pas autorisé.": { ar: "هذا الحساب غير مصرّح به.", fr: "Ce compte n'est pas autorisé.", en: "This account is not authorized." },
    "NON TROUVÉ": { ar: "غير موجود", fr: "NON TROUVÉ", en: "NOT FOUND" },
    "AUCUN RÉSULTAT": { ar: "لا توجد نتيجة", fr: "AUCUN RÉSULTAT", en: "NO RESULT" },
    "✅ Supprimée": { ar: "✅ تم الحذف", fr: "✅ Supprimée", en: "✅ Deleted" },
    "✓ LOT CRÉÉ": { ar: "✓ تم إنشاء الدفعة", fr: "✓ LOT CRÉÉ", en: "✓ LOT CREATED" },
    "codes générés": { ar: "كود مُولّد", fr: "codes générés", en: "codes generated" },
    "✓ SUPPRESSION": { ar: "✓ الحذف", fr: "✓ SUPPRESSION", en: "✓ DELETED" },
    "codes supprimés": { ar: "كود محذوف", fr: "codes supprimés", en: "codes deleted" },
    "تعذّر التحميل: ": { ar: "تعذّر التحميل: ", fr: "Impossible de charger : ", en: "Could not load: " },
    "أدخل عدداً صحيحاً أكبر من صفر": { ar: "أدخل عدداً صحيحاً أكبر من صفر", fr: "Entrez un nombre entier supérieur à zéro", en: "Enter an integer greater than zero" },
    "تمت الإضافة": { ar: "تمت الإضافة", fr: "Ajouté", en: "Added" },
    "أُضيف": { ar: "أُضيف", fr: "ajouté", en: "added" },
    "خطأ غير معروف": { ar: "خطأ غير معروف", fr: "Erreur inconnue", en: "Unknown error" },
    "قيد الانتظار": { ar: "قيد الانتظار", fr: "En attente", en: "Pending" },
    "مفعّلة": { ar: "مفعّلة", fr: "Active", en: "Active" }
  };

  function tr(s) {
    if (s == null) return s;
    const e = DICT[s];
    if (e && e[LANG]) return e[LANG];
    return s;
  }
  window.tr = tr;
  window.__i18n = { dict: DICT, get lang() { return LANG; } };

  function applyLang() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === "ar" ? "rtl" : "ltr";
    // ترجمة العناصر الثابتة: data-i18n يحمل نصاً مصدراً أو مفتاحاً في data-i18n-key
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      // التقاط المفتاح المصدر مرة واحدة فقط حتى لا تُترجم النصوص المترجَمة لاحقاً
      if (!el.dataset.i18nSrc) {
        const explicit = el.getAttribute("data-i18n");
        el.dataset.i18nSrc = (explicit && explicit !== "1")
          ? explicit
          : (el.getAttribute("data-i18n-key") || el.textContent.trim());
      }
      el.textContent = tr(el.dataset.i18nSrc);
    });
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
      el.placeholder = tr(el.getAttribute("data-i18n-ph"));
    });
    const lb = document.getElementById("langLabel");
    if (lb) lb.textContent = LANG.toUpperCase();
    if (window.__reloadCharts) window.__reloadCharts();
  }

  function cycleLang() {
    const i = LANG_ORDER.indexOf(LANG);
    LANG = LANG_ORDER[(i + 1) % LANG_ORDER.length];
    localStorage.setItem("adminLang", LANG);
    applyLang();
  }

  // الثيم
  function applyTheme() {
    const t = localStorage.getItem("theme");
    document.documentElement.setAttribute("data-theme", t === "dark" ? "dark" : "light");
    document.documentElement.classList.toggle("dark", t === "dark");
  }
  function toggleTheme() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    localStorage.setItem("theme", dark ? "light" : "dark");
    applyTheme();
  }

  // طيّ الشريط الجانبي + درج الموبايل
  function toggleSidebar() {
    const sb = document.getElementById("sidebar");
    if (!sb) return;
    if (window.innerWidth <= 1024) {
      sb.classList.toggle("open");
      const ov = document.getElementById("overlay");
      if (ov) ov.classList.toggle("show", sb.classList.contains("open"));
    } else {
      sb.classList.toggle("collapsed");
      localStorage.setItem("adminSidebar", sb.classList.contains("collapsed") ? "1" : "0");
    }
  }
  function closeSidebar() {
    const sb = document.getElementById("sidebar");
    if (sb) sb.classList.remove("open");
    const ov = document.getElementById("overlay");
    if (ov) ov.classList.remove("show");
  }

  // التهيئة
  function init() {
    applyTheme();
    applyLang();
    const saved = localStorage.getItem("adminSidebar");
    if (saved === "1") {
      const sb = document.getElementById("sidebar");
      if (sb) sb.classList.add("collapsed");
    }
  }
  window.adminI18n = { tr, applyLang, cycleLang, toggleTheme, toggleSidebar, closeSidebar, init };
  document.addEventListener("DOMContentLoaded", init);
})();
