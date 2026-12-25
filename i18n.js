// i18n.js — Traductions FR / AR / EN

const TRANSLATIONS = {
  fr: {
    pageTitle: "Vérification d'authenticité — Produit dz ORG",
    title: "Vérification d'authenticité",
    subtitle: "Entrez le code de sécurité caché sous la zone à gratter.",
    placeholder: "CODE DE SÉCURITÉ",
    verifyBtn: "VÉRIFIER",
    verifying: "VÉRIFICATION...",
    footerSmall: "Le code de sécurité ne peut être vérifié qu'une seule fois.",
    footerBy: "Application vérifiée par",
    followUs: "Suivez-nous sur les réseaux sociaux",

    originalTitle: "PRODUIT ORIGINAL",
    originalMsg: "Code authentifié avec succès.",
    usedTitle: "CODE DÉJÀ UTILISÉ",
    usedMsg: "Ce code a déjà été vérifié. Si vous pensez qu'il s'agit d'une erreur, contactez la marque.",
    pendingTitle: "PRODUIT NON ACTIVÉ",
    pendingMsg: "Ce code n'a pas encore été activé. Contactez la marque.",
    invalidTitle: "CODE INVALIDE",
    invalidMsg: "Ce code n'est plus actif.",
    notOriginalTitle: "PRODUIT NON ORIGINAL",
    notOriginalMsg: "Le code de sécurité saisi est invalide.",
    errorTitle: "ERREUR DE CONNEXION",
    errorMsg: "Veuillez réessayer.",

    brandLabel: "Marque",
    productLabel: "Produit",
    referenceLabel: "Référence",
    lotLabel: "Lot",
    fabricationLabel: "Fabrication",
    expirationLabel: "Expiration",
    descriptionLabel: "Description",
    purchasePlaceLabel: "Lieu d'achat / Commentaire",
    detailsLabel: "Détails",
    proofCardTitle: "Preuve d'authenticité",
    proofVerified: "Ce produit a été vérifié comme authentique.",
    downloadProof: "Télécharger la preuve",
    shareProof: "Partager la preuve",
    copyLink: "Copier le lien",
    verifyOnline: "Vérifiez ce résultat sur ORDIZ",
    contactUs: "Nous contacter",
    reorderLabel: "Commander à nouveau",
    websiteLabel: "Site officiel",
    thankYouDefault: "Merci de votre confiance. Nous nous engageons à vous offrir des produits authentiques de la plus haute qualité.",
    shareUsedStatus: "Ce code a été vérifié avec succès.",
    shareNotVerified: "Ce code n'a pas encore été vérifié.",
    whatsappPrefill: "Bonjour, j'ai vérifié l'un de vos produits via ORDIZ et je souhaite vous contacter au sujet du produit.",

    feedbackTitle: "⭐ Notez ce produit",
    feedbackSubtitle: "Votre avis compte pour nous.",
    feedbackPlaceholder: "Ajoutez un commentaire (optionnel)",
    feedbackSubmit: "ENVOYER MON AVIS",
    feedbackSelectRating: "Veuillez sélectionner une note (1 à 5 étoiles).",
    feedbackThanks: "✓ Merci pour votre avis !",

    reportTitle: "🚨 Signaler un problème",
    reportSubtitle: "Vous pensez que ce produit est une contrefaçon ? Signalez-le-nous.",
    reportBtn: "SIGNALER UNE CONTREFAÇON",
    reportConfirm: "Confirmer le signalement de contrefaçon ?",
    reportThanks: "✓ Signalement enregistré. Merci.",

    errorConn: "Erreur de connexion.",
    installBtn: "📱 INSTALLER L'APPLICATION",
    offlineMsg: "Vous êtes hors ligne. Connectez-vous pour vérifier.",

    howToTitle: "Comment vérifier ?",
    howToStep1: "Grattez la couche de protection.",
    howToStep2: "Saisissez le code à 7 caractères (lettres et chiffres).",
    howToStep3: "Appuyez sur VÉRIFIER.",
    codeHint: "Code de 7 caractères, sans espaces.",
    verifiedOn: "Vérifié le",
    companySection: "Entreprise",
    productSection: "Produit",
    reportReasonUsed: "Ce code a déjà été vérifié.",
    reportReasonNotFound: "Ce code n'existe pas dans notre système.",
    reportReasonInvalid: "Ce code est invalide ou n'est plus actif.",
    reportHelpTitle: "Aidez-nous à protéger les consommateurs",
    reportHelpSubtitle: "Photographiez le produit et complétez les informations (même sans analyse automatique).",
    aiSuccess: "Données extraites de l'image — vous pouvez les modifier.",
    aiPartial: "Quelques données extraites — complétez le reste.",
    aiFailed: "Analyse automatique impossible — saisissez les informations manuellement.",
    aiUnavailable: "Service d'analyse indisponible — saisissez les informations manuellement.",
    manualEntry: "Saisie manuelle",
    reportSuccess: "Signalement envoyé. Merci de nous aider !",
    sendReport: "Envoyer le signalement",
    sendingReport: "Envoi en cours..."
  },

  ar: {
    pageTitle: "التحقق من الأصالة — Produit dz ORG",
    title: "التحقق من الأصالة",
    subtitle: "أدخل الكود السري المخفي تحت طبقة الخدش.",
    placeholder: "الكود السري",
    verifyBtn: "تحقق",
    verifying: "جاري التحقق...",
    footerSmall: "الكود السري يُستعمل مرة واحدة فقط.",
    footerBy: "التطبيق موثّق من",
    followUs: "تابعونا على وسائل التواصل الاجتماعي",

    originalTitle: "منتج أصلي",
    originalMsg: "تم التحقق من الكود بنجاح.",
    usedTitle: "كود مستعمل من قبل",
    usedMsg: "تم استعمال هذا الكود سابقًا. إذا كنت تعتقد أنه خطأ، اتصل بالعلامة التجارية.",
    pendingTitle: "منتج غير مفعّل",
    pendingMsg: "هذا الكود لم يُفعّل بعد. تواصل مع العلامة التجارية.",
    invalidTitle: "كود غير صالح",
    invalidMsg: "هذا الكود لم يعد نشطًا.",
    notOriginalTitle: "منتج غير أصلي",
    notOriginalMsg: "الكود السري الذي أدخلته غير صالح.",
    errorTitle: "خطأ في الاتصال",
    errorMsg: "الرجاء المحاولة مجددًا.",

    brandLabel: "العلامة",
    productLabel: "المنتج",
    referenceLabel: "المرجع",
    lotLabel: "الدفعة",
    fabricationLabel: "الإنتاج",
    expirationLabel: "الانتهاء",
    descriptionLabel: "الوصف",
    purchasePlaceLabel: "مكان الشراء / تعليق",
    detailsLabel: "التفاصيل",
    proofCardTitle: "إثبات الأصالة",
    proofVerified: "تم التحقق من أصالة هذا المنتج.",
    downloadProof: "تنزيل الإثبات",
    shareProof: "مشاركة الإثبات",
    copyLink: "نسخ الرابط",
    verifyOnline: "تحقق من هذه النتيجة عبر ORDIZ",
    contactUs: "تواصل معنا",
    reorderLabel: "إعادة طلب المنتج",
    websiteLabel: "الموقع الرسمي",
    thankYouDefault: "شكراً لثقتكم بمنتجاتنا. اختياركم لنا يسعدنا، ونسعى دائماً لتقديم الأفضل لكم.",
    shareUsedStatus: "تم التحقق من هذا الرمز بنجاح.",
    shareNotVerified: "لم يتم التحقق من هذا الرمز بعد.",
    whatsappPrefill: "مرحباً، قمت بالتحقق من أحد منتجاتكم عبر ORDIZ، وأرغب في التواصل معكم بخصوص المنتج.",

    feedbackTitle: "⭐ قيّم هذا المنتج",
    feedbackSubtitle: "رأيك يهمنا.",
    feedbackPlaceholder: "أضف تعليقًا (اختياري)",
    feedbackSubmit: "إرسال رأيي",
    feedbackSelectRating: "الرجاء اختيار تقييم (من 1 إلى 5 نجوم).",
    feedbackThanks: "✓ شكرًا على رأيك!",

    reportTitle: "🚨 الإبلاغ عن مشكلة",
    reportSubtitle: "تعتقد أن هذا المنتج مقلّد؟ أبلغنا.",
    reportBtn: "الإبلاغ عن تقليد",
    reportConfirm: "تأكيد الإبلاغ عن التقليد؟",
    reportThanks: "✓ تم تسجيل الإبلاغ. شكرًا.",

    errorConn: "خطأ في الاتصال.",
    installBtn: "📱 تثبيت التطبيق",
    offlineMsg: "أنت غير متصل بالإنترنت. اتصل للتحقق.",

    howToTitle: "كيف تتحقق؟",
    howToStep1: "اخدش طبقة الحماية.",
    howToStep2: "أدخل الرمز المكوّن من 7 أحرف وأرقام.",
    howToStep3: "اضغط على زر تحقق.",
    codeHint: "رمز من 7 أحرف وأرقام، بدون مسافات.",
    verifiedOn: "تاريخ التحقق",
    companySection: "الشركة",
    productSection: "المنتج",
    reportReasonUsed: "هذا الرمز سبق التحقق منه من قبل.",
    reportReasonNotFound: "هذا الرمز غير موجود في نظامنا.",
    reportReasonInvalid: "هذا الرمز غير صالح أو لم يعد نشطاً.",
    reportHelpTitle: "ساعدنا في حماية المستهلكين",
    reportHelpSubtitle: "صوّر المنتج واملأ المعلومات (حتى بدون التحليل التلقائي).",
    aiSuccess: "تم استخراج البيانات من الصورة — يمكنك تعديلها.",
    aiPartial: "تم استخراج بعض البيانات — أكمل الباقي.",
    aiFailed: "تعذّر التحليل التلقائي — املأ البيانات يدوياً.",
    aiUnavailable: "خدمة التحليل غير متاحة حالياً — املأ البيانات يدوياً.",
    manualEntry: "تعبئة يدوية",
    reportSuccess: "تم إرسال البلاغ. شكراً لمساعدتنا!",
    sendReport: "إرسال البلاغ",
    sendingReport: "جاري الإرسال..."
  },

  en: {
    pageTitle: "Authenticity Verification — Produit dz ORG",
    title: "Authenticity Verification",
    subtitle: "Enter the security code hidden under the scratch area.",
    placeholder: "SECURITY CODE",
    verifyBtn: "VERIFY",
    verifying: "VERIFYING...",
    footerSmall: "The security code can only be verified once.",
    footerBy: "App verified by",
    followUs: "Follow us on social media",

    originalTitle: "ORIGINAL PRODUCT",
    originalMsg: "Code successfully authenticated.",
    usedTitle: "CODE ALREADY USED",
    usedMsg: "This code has already been verified. If you believe this is an error, contact the brand.",
    pendingTitle: "PRODUCT NOT ACTIVATED",
    pendingMsg: "This code has not been activated yet. Contact the brand.",
    invalidTitle: "INVALID CODE",
    invalidMsg: "This code is no longer active.",
    notOriginalTitle: "NON-ORIGINAL PRODUCT",
    notOriginalMsg: "The security code entered is invalid.",
    errorTitle: "CONNECTION ERROR",
    errorMsg: "Please try again.",

    brandLabel: "Brand",
    productLabel: "Product",
    referenceLabel: "Reference",
    lotLabel: "Batch",
    fabricationLabel: "Manufacturing",
    expirationLabel: "Expiration",
    descriptionLabel: "Description",
    purchasePlaceLabel: "Place of purchase / Comment",
    detailsLabel: "Details",
    proofCardTitle: "Proof of authenticity",
    proofVerified: "This product has been verified as authentic.",
    downloadProof: "Download proof",
    shareProof: "Share proof",
    copyLink: "Copy link",
    verifyOnline: "Verify this result on ORDIZ",
    contactUs: "Contact us",
    reorderLabel: "Reorder",
    websiteLabel: "Official website",
    thankYouDefault: "Thank you for your trust. We are committed to providing you with authentic products of the highest quality.",
    shareUsedStatus: "This code has been successfully verified.",
    shareNotVerified: "This code has not been verified yet.",
    whatsappPrefill: "Hello, I verified one of your products via ORDIZ and I would like to contact you regarding the product.",

    feedbackTitle: "⭐ Rate this product",
    feedbackSubtitle: "Your opinion matters to us.",
    feedbackPlaceholder: "Add a comment (optional)",
    feedbackSubmit: "SUBMIT MY REVIEW",
    feedbackSelectRating: "Please select a rating (1 to 5 stars).",
    feedbackThanks: "✓ Thank you for your review!",

    reportTitle: "🚨 Report a problem",
    reportSubtitle: "Think this product is counterfeit? Report it to us.",
    reportBtn: "REPORT A COUNTERFEIT",
    reportConfirm: "Confirm the counterfeit report?",
    reportThanks: "✓ Report submitted. Thank you.",

    errorConn: "Connection error.",
    installBtn: "📱 INSTALL THE APP",
    offlineMsg: "You are offline. Connect to verify.",

    howToTitle: "How to verify?",
    howToStep1: "Scratch off the protective layer.",
    howToStep2: "Enter the 7-character code (letters and numbers).",
    howToStep3: "Press VERIFY.",
    codeHint: "7-character code, no spaces.",
    verifiedOn: "Verified on",
    companySection: "Company",
    productSection: "Product",
    reportReasonUsed: "This code has already been verified.",
    reportReasonNotFound: "This code does not exist in our system.",
    reportReasonInvalid: "This code is invalid or no longer active.",
    reportHelpTitle: "Help us protect consumers",
    reportHelpSubtitle: "Photograph the product and complete the information (even without automatic analysis).",
    aiSuccess: "Data extracted from the image — you can edit it.",
    aiPartial: "Some data extracted — complete the rest.",
    aiFailed: "Automatic analysis failed — enter the information manually.",
    aiUnavailable: "Analysis service unavailable — enter the information manually.",
    manualEntry: "Manual entry",
    reportSuccess: "Report submitted. Thank you for helping us!",
    sendReport: "Submit report",
    sendingReport: "Sending..."
  }
};

let currentLang = localStorage.getItem("lang") || "fr";

if (!localStorage.getItem("lang")) {
  const browserLang = (navigator.language || "fr").toLowerCase().slice(0, 2);
  if (browserLang === "ar") currentLang = "ar";
  else if (browserLang === "en") currentLang = "en";
  else currentLang = "fr";
}

function t(key) {
  return (TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang][key]) ||
         (TRANSLATIONS.fr[key]) || key;
}

function applyTranslations() {
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
      el.placeholder = t(key);
    } else {
      el.textContent = t(key);
    }
  });

  document.title = t("pageTitle");

  if (currentLang === "ar") {
    document.documentElement.dir = "rtl";
    document.documentElement.lang = "ar";
  } else {
    document.documentElement.dir = "ltr";
    document.documentElement.lang = currentLang;
  }

  document.querySelectorAll(".lang-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.lang === currentLang);
  });
}

function setLanguage(lang) {
  currentLang = lang;
  localStorage.setItem("lang", lang);
  applyTranslations();
  if (typeof window.__reapplyMessages === "function") {
    window.__reapplyMessages();
  }
}
