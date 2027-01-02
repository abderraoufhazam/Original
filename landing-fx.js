// ============================================================
// ORDIZ — S5-04 الصفحة الرئيسية: نظام لغات مستقل + تفاعلات خفيفة
// قاموس محلي خاص بالصفحة الرئيسية فقط (لا يلمس i18n.js/i18n-content.js)
// ============================================================
(function () {
  var LANG_ORDER = ['ar', 'fr', 'en'];
  var LANG = (function () {
    try { var s = localStorage.getItem('lang'); if (s && LANG_ORDER.indexOf(s) !== -1) return s; } catch (e) {}
    return 'ar';
  })();

  var DICT = {
    // ===== التنقل =====
    'nav.how': { ar: 'كيف يعمل', fr: 'Comment ça marche', en: 'How it works' },
    'nav.feats': { ar: 'المميزات', fr: 'Fonctionnalités', en: 'Features' },
    'nav.label': { ar: 'الملصق', fr: "L'étiquette", en: 'The label' },
    'nav.stats': { ar: 'الإحصائيات', fr: 'Statistiques', en: 'Statistics' },
    'nav.pricing': { ar: 'الأسعار', fr: 'Tarifs', en: 'Pricing' },
    'nav.faq': { ar: 'الأسئلة', fr: 'FAQ', en: 'FAQ' },
    'nav.verify': { ar: 'تحقق', fr: 'Vérifier', en: 'Verify' },
    'nav.order': { ar: 'اطلب ملصقات', fr: 'Commander des étiquettes', en: 'Order labels' },
    'nav.login': { ar: 'دخول', fr: 'Connexion', en: 'Sign in' },
    'nav.signup': { ar: 'ابدأ الآن', fr: 'Commencer', en: 'Get started' },
    'nav.howworks': { ar: 'طريقة العمل معنا', fr: 'Notre méthode de travail', en: 'How we work' },
    'stages.title': { ar: 'طريقة العمل معنا', fr: 'Notre méthode de travail', en: 'How we work' },
    'stage.1': { ar: 'المرحلة 1', fr: 'Étape 1', en: 'Step 1' },
    'stage.2': { ar: 'المرحلة 2', fr: 'Étape 2', en: 'Step 2' },
    'stage.3': { ar: 'المرحلة 3', fr: 'Étape 3', en: 'Step 3' },
    'stage.4': { ar: 'المرحلة 4', fr: 'Étape 4', en: 'Step 4' },
    'stage.5': { ar: 'المرحلة 5', fr: 'Étape 5', en: 'Step 5' },

    // ===== Hero =====
    'hero.badge': { ar: 'منصة جزائرية لمكافحة التقليد', fr: 'Plateforme algérienne anti-contrefaçon', en: 'Algerian anti-counterfeiting platform' },
    'hero.title1': { ar: 'كل منتج أصلي', fr: 'Chaque produit authentique', en: 'Every authentic product' },
    'hero.title2': { ar: 'يستحق الحماية', fr: 'mérite protection', en: 'deserves protection' },
    'hero.desc': { ar: 'امسح رمز QR، اخدش الطبقة الأمنية، وأدخل الكود المكوّن من 7 أحرف للتأكد من أن منتجك أصلي 100%.', fr: "Scannez le QR, grattez la couche de sécurité et saisissez le code à 7 caractères pour vérifier que votre produit est 100% authentique.", en: "Scan the QR, scratch the security layer, and enter the 7-character code to verify your product is 100% authentic." },
    'hero.ctaVerify': { ar: 'تحقق من منتجك', fr: 'Vérifier votre produit', en: 'Verify your product' },
    'hero.ctaBrand': { ar: 'احمِ علامتك', fr: 'Protégez votre marque', en: 'Protect your brand' },
    'demo.name': { ar: 'علامتك التجارية', fr: 'Votre marque', en: 'Your Brand' },
    'demo.lot': { ar: 'الدفعة 03', fr: 'Lot 03', en: 'Batch 03' },
    'demo.original': { ar: 'منتج أصلي 100%', fr: 'Produit 100% authentique', en: '100% authentic product' },
    'demo.status': { ar: 'الحالة', fr: 'Statut', en: 'Status' },
    'demo.originalVal': { ar: 'أصلي', fr: 'Authentique', en: 'Authentic' },
    'demo.scans': { ar: 'مرات الفحص', fr: 'Vérifications', en: 'Scans' },

    // ===== شريط التحقق =====
    'verify.title': { ar: 'تحقق من أصالة منتجك', fr: "Vérifiez l'authenticité de votre produit", en: "Verify your product's authenticity" },
    'verify.ph': { ar: 'أدخل رمز التحقق', fr: 'Saisissez le code de vérification', en: 'Enter verification code' },
    'verify.btn': { ar: 'تحقق الآن', fr: 'Vérifier maintenant', en: 'Verify now' },

    // ===== كيف يعمل =====
    'how.kicker': { ar: 'كيف تعمل', fr: 'Comment ça marche', en: 'How it works' },
    'how.title': { ar: 'ثلاث خطوات تفصل بين الأصلي والمقلّد', fr: "Trois étapes séparent l'authentique de la contrefaçon", en: 'Three steps separate authentic from counterfeit' },
    'how.step1t': { ar: 'امسح رمز QR', fr: 'Scannez le QR', en: 'Scan the QR code' },
    'how.step1d': { ar: 'امسح الرمز المطبوع على الملصق الأمني.', fr: "Scannez le code imprimé sur l'étiquette de sécurité.", en: 'Scan the code printed on the security label.' },
    'how.step2t': { ar: 'اخدش الطبقة', fr: 'Grattez la couche', en: 'Scratch the layer' },
    'how.step2d': { ar: 'اكشط الطبقة الهولوغرامية لكشف الكود السري.', fr: 'Grattez la couche holographique pour révéler le code secret.', en: 'Scratch the holographic layer to reveal the secret code.' },
    'how.step3t': { ar: 'أدخل الكود', fr: 'Saisissez le code', en: 'Enter the code' },
    'how.step3d': { ar: 'أدخل الكود المكوّن من 7 أحرف واحصل على النتيجة فوراً.', fr: 'Saisissez le code à 7 caractères et obtenez le résultat instantanément.', en: 'Enter the 7-character code and get the result instantly.' },

    // ===== المميزات =====
    'feats.kicker': { ar: 'المميزات', fr: 'Fonctionnalités', en: 'Features' },
    'feats.title': { ar: 'حماية لا مثيل لها لمنتجك', fr: 'Une protection inégalée pour votre produit', en: 'Unmatched protection for your product' },
    'feat1t': { ar: 'تشفير قوي جداً', fr: 'Chiffrement très robuste', en: 'Very strong encryption' },
    'feat1d': { ar: 'أكواد مشفّرة AES-256 لا يمكن تخمينها.', fr: 'Codes chiffrés AES-256 impossibles à deviner.', en: 'AES-256 encrypted codes impossible to guess.' },
    'feat2t': { ar: 'تتبّع جغرافي', fr: 'Suivi géographique', en: 'Geographic tracking' },
    'feat2d': { ar: 'اعرف أين ومتى تم فحص منتجك.', fr: 'Sachez où et quand votre produit a été vérifié.', en: 'Know where and when your product was verified.' },
    'feat3t': { ar: 'تحليل بالذكاء الاصطناعي', fr: 'Analyse par IA', en: 'AI analysis' },
    'feat3d': { ar: 'تحليل تلقائي لبلاغات التقليد.', fr: 'Analyse automatique des signalements de contrefaçon.', en: 'Automatic analysis of counterfeit reports.' },
    'feat4t': { ar: 'ملصق وحيد الاستعمال', fr: 'Étiquette à usage unique', en: 'Single-use label' },
    'feat4d': { ar: 'طبقة خدش تكشف أي تلاعب فوراً.', fr: 'Une couche à gratter révèle toute manipulation.', en: 'A scratch layer instantly reveals tampering.' },
    'feat5t': { ar: 'لوحة تحكم كاملة', fr: 'Tableau de bord complet', en: 'Full dashboard' },
    'feat5d': { ar: 'تابع تحققاتك وبلاغاتك في مكان واحد.', fr: 'Suivez vérifications et signalements au même endroit.', en: 'Track verifications and reports in one place.' },
    'feat6t': { ar: 'يعمل بلا إنترنت', fr: 'Fonctionne hors ligne', en: 'Works offline' },
    'feat6d': { ar: 'الملصق المادي يعمل دون أي اتصال.', fr: "L'étiquette physique fonctionne sans connexion.", en: 'The physical label works without any connection.' },

    // ===== الملصق =====
    'label.kicker': { ar: 'الملصق الأمني', fr: "L'étiquette de sécurité", en: 'The security label' },
    'label.title': { ar: 'ملصق هولوغرامي 1.5 × 2.5 سم', fr: 'Étiquette holographique 1,5 × 2,5 cm', en: 'Holographic label 1.5 × 2.5 cm' },
    'label.desc': { ar: 'طبقة هولوغرامية أمنية + رمز QR + كود سري مخفي تحت طبقة الخدش.', fr: "Couche holographique sécurisée + QR + code secret caché sous la couche à gratter.", en: 'Secured holographic layer + QR + secret code hidden under the scratch layer.' },
    'label.i1': { ar: 'مقاوم للماء والتلف', fr: "Résistant à l'eau et à l'usure", en: 'Water and wear resistant' },
    'label.i2': { ar: 'كود تحقق فريد لكل ملصق', fr: 'Code de vérification unique par étiquette', en: 'Unique verification code per label' },
    'label.i3': { ar: 'اسم الدفعة مطبوع بوضوح', fr: 'Nom du lot imprimé clairement', en: 'Batch name printed clearly' },
    'label.i4': { ar: 'متوفر بأي كمية', fr: 'Disponible en toute quantité', en: 'Available in any quantity' },

    // ===== الإحصائيات =====
    'stats.kicker': { ar: 'الإحصائيات', fr: 'Statistiques', en: 'Statistics' },
    'stats.title': { ar: 'ثقة مبنية على أرقام حقيقية', fr: 'Une confiance bâtie sur des chiffres réels', en: 'Trust built on real numbers' },
    'stats.s1': { ar: 'تحقق ناجح', fr: 'Vérifications réussies', en: 'Successful verifications' },
    'stats.s2': { ar: 'علامة محمية', fr: 'Marques protégées', en: 'Protected brands' },
    'stats.s3': { ar: 'بلاغ تقليد', fr: 'Signalements de contrefaçon', en: 'Counterfeit reports' },
    'stats.s4': { ar: 'منتج مقلد أُحبط', fr: 'Contrefaçons déjouées', en: 'Counterfeits thwarted' },
    'stats.note': { ar: 'أرقام تعريفية توضيحية', fr: 'Chiffres indicatifs', en: 'Indicative figures' },

    // ===== الأسعار =====
    'pricing.kicker': { ar: 'الأسعار', fr: 'Tarifs', en: 'Pricing' },
    'pricing.title': { ar: 'اختر الكمية المناسبة لعلامتك', fr: 'Choisissez la quantité adaptée à votre marque', en: 'Choose the right quantity for your brand' },
    'plan1.name': { ar: 'البداية', fr: 'Début', en: 'Starter' },
    'plan2.name': { ar: 'النمو', fr: 'Croissance', en: 'Growth' },
    'plan3.name': { ar: 'المؤسسات', fr: 'Entreprises', en: 'Enterprise' },
    'plan.pop': { ar: 'الأكثر طلباً', fr: 'Le plus demandé', en: 'Most popular' },
    'plan.qty1': { ar: '5,000 ملصق', fr: '5 000 étiquettes', en: '5,000 labels' },
    'plan.qty2': { ar: '50,000 ملصق', fr: '50 000 étiquettes', en: '50,000 labels' },
    'plan.qty3': { ar: '100,000+ ملصق', fr: '100 000+ étiquettes', en: '100,000+ labels' },
    'plan.f1': { ar: 'أكواد مشفّرة فريدة', fr: 'Codes chiffrés uniques', en: 'Unique encrypted codes' },
    'plan.f2': { ar: 'لوحة تحكم العلامة', fr: 'Tableau de bord de marque', en: 'Brand dashboard' },
    'plan.f3': { ar: 'دعم فني', fr: 'Support technique', en: 'Technical support' },
    'free.badge': { ar: 'المنصة مجانية بالكامل — تدفع فقط ثمن الملصقات', fr: 'La plateforme est 100% gratuite — vous ne payez que les étiquettes', en: 'The platform is 100% free — you only pay for labels' },

    // ===== الشهادات =====
    'testi.kicker': { ar: 'آراء العملاء', fr: 'Témoignages', en: 'Testimonials' },
    'testi.title': { ar: 'علامات وثقت بنا', fr: 'Des marques nous font confiance', en: 'Brands that trust us' },
    'testi1.p': { ar: 'قلّصنا التقليد بنسبة 80% خلال ثلاثة أشهر فقط.', fr: 'Nous avons réduit la contrefaçon de 80% en trois mois seulement.', en: 'We reduced counterfeiting by 80% in just three months.' },
    'testi1.n': { ar: 'Rutin Cosmetic', fr: 'Rutin Cosmetic', en: 'Rutin Cosmetic' },
    'testi1.c': { ar: 'الجزائر العاصمة', fr: 'Alger', en: 'Algiers' },
    'testi2.p': { ar: 'عملاؤنا يثقون بمنتجاتنا أكثر من أي وقت مضى.', fr: 'Nos clients font plus confiance à nos produits que jamais.', en: 'Our customers trust our products more than ever.' },
    'testi2.n': { ar: 'MAKE Cosmetics', fr: 'MAKE Cosmetics', en: 'MAKE Cosmetics' },
    'testi2.c': { ar: 'وهران', fr: 'Oran', en: 'Oran' },
    'testi3.p': { ar: 'أفضل حل لحماية منتجاتنا من التقليد.', fr: 'La meilleure solution pour protéger nos produits.', en: 'The best solution to protect our products.' },
    'testi3.n': { ar: 'Lina Care', fr: 'Lina Care', en: 'Lina Care' },
    'testi3.c': { ar: 'سطيف', fr: 'Sétif', en: 'Sétif' },

    // ===== FAQ =====
    'faq.kicker': { ar: 'الأسئلة الشائعة', fr: 'FAQ', en: 'FAQ' },
    'faq.title': { ar: 'كل ما تريد معرفته', fr: 'Tout ce que vous devez savoir', en: 'Everything you need to know' },
    'faq.q1': { ar: 'كيف يتأكد الزبون من أصالة المنتج؟', fr: "Comment le client vérifie-t-il l'authenticité ?", en: 'How does the customer verify authenticity?' },
    'faq.a1': { ar: 'يمسح رمز QR، يخدش الطبقة، ويدخل الكود المكوّن من 7 أحرف.', fr: 'Il scanne le QR, gratte la couche et saisit le code à 7 caractères.', en: 'They scan the QR, scratch the layer, and enter the 7-character code.' },
    'faq.q2': { ar: 'ما أقل كمية يمكن طلبها؟', fr: 'Quelle est la quantité minimale ?', en: 'What is the minimum quantity?' },
    'faq.a2': { ar: 'يمكنك البدء بكمية صغيرة ثم التوسّع حسب حاجة علامتك.', fr: 'Vous pouvez commencer petit puis grandir selon vos besoins.', en: 'You can start small and scale as your brand grows.' },
    'faq.q3': { ar: 'هل الكود آمن ضد التقليد؟', fr: 'Le code est-il protégé contre la contrefaçon ?', en: 'Is the code secure against counterfeiting?' },
    'faq.a3': { ar: 'نعم، الأكواد مشفّرة ووحيدة الاستعمال ولا يمكن تخمينها.', fr: 'Oui, les codes sont chiffrés, à usage unique et impossibles à deviner.', en: 'Yes, codes are encrypted, single-use, and impossible to guess.' },
    'faq.q4': { ar: 'كيف أبلغ عن منتج مقلد؟', fr: 'Comment signaler une contrefaçon ?', en: 'How do I report a counterfeit?' },
    'faq.a4': { ar: 'استخدم زر الإبلاغ في الصفحة وأرفق صورة المنتج.', fr: 'Utilisez le bouton de signalement et joignez une photo.', en: 'Use the report button and attach a product photo.' },

    // ===== CTA =====
    'cta.title': { ar: 'جاهز لحماية علامتك؟', fr: 'Prêt à protéger votre marque ?', en: 'Ready to protect your brand?' },
    'cta.sub': { ar: 'ابدأ الآن واحصل على ملصقاتك الأمنية الأولى.', fr: 'Commencez maintenant et recevez vos premières étiquettes.', en: 'Start now and get your first security labels.' },
    'cta.btn': { ar: 'اطلب دفعتك الأولى', fr: 'Commandez votre premier lot', en: 'Order your first batch' },

    // ===== Footer =====
    'footer.desc': { ar: 'منصة جزائرية لحماية العلامات التجارية والمنتجات من التقليد.', fr: 'Plateforme algérienne de protection des marques et produits contre la contrefaçon.', en: 'Algerian platform protecting brands and products from counterfeiting.' },
    'footer.platform': { ar: 'المنصة', fr: 'Plateforme', en: 'Platform' },
    'footer.company': { ar: 'الشركة', fr: 'Entreprise', en: 'Company' },
    'footer.legal': { ar: 'قانوني', fr: 'Légal', en: 'Legal' },
    'footer.rights': { ar: 'جميع الحقوق محفوظة', fr: 'Tous droits réservés', en: 'All rights reserved' }
  };

  function tr(key) { var e = DICT[key]; if (e && e[LANG]) return e[LANG]; return key; }
  window.__landingI18n = { tr: tr, get lang() { return LANG; } };

  function applyLang() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = (LANG === 'ar') ? 'rtl' : 'ltr';
    var els = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute('data-i18n');
      if (k) els[i].textContent = tr(k);
    }
    var phs = document.querySelectorAll('[data-i18n-ph]');
    for (var j = 0; j < phs.length; j++) {
      phs[j].setAttribute('placeholder', tr(phs[j].getAttribute('data-i18n-ph')));
    }
    var lbl = document.getElementById('langLabel');
    if (lbl) lbl.textContent = LANG === 'ar' ? 'ع' : LANG.toUpperCase();
  }

  function setLang(lang) {
    if (LANG_ORDER.indexOf(lang) === -1) return;
    LANG = lang;
    try { localStorage.setItem('lang', lang); } catch (e) {}
    applyLang();
  }

  // ===== شريط التحقق =====
  window.goVerify = function (e) {
    if (e && e.preventDefault) e.preventDefault();
    var inp = document.getElementById('homeCode');
    var code = inp ? inp.value.trim() : '';
    window.location.href = code ? ('/verify?code=' + encodeURIComponent(code)) : '/verify';
  };

  // ===== قائمة الجوال =====
  function setupMobileMenu() {
    var burger = document.getElementById('burger');
    var menu = document.getElementById('mobileMenu');
    if (!burger || !menu) return;
    burger.addEventListener('click', function () {
      var show = menu.style.display !== 'flex';
      menu.style.display = show ? 'flex' : 'none';
    });
  }

  // ===== FAQ =====
  function setupFaq() {
    var qs = document.querySelectorAll('.faq-q');
    for (var i = 0; i < qs.length; i++) {
      qs[i].addEventListener('click', function () {
        var item = this.parentElement;
        var wasOpen = item.classList.contains('open');
        var all = document.querySelectorAll('.faq-item.open');
        for (var j = 0; j < all.length; j++) all[j].classList.remove('open');
        if (!wasOpen) item.classList.add('open');
      });
    }
  }

  // ===== الظهور التدريجي (خفيف) =====
  function setupReveal() {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      var els = document.querySelectorAll('.reveal');
      for (var i = 0; i < els.length; i++) els[i].classList.add('in');
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    var els2 = document.querySelectorAll('.reveal');
    for (var k = 0; k < els2.length; k++) io.observe(els2[k]);
  }

  // ===== خلفية رموز الحماية (مليئة بالحياة: دروع الشعار + أقفال + تحقق + بصمة + QR + شبكة) =====
  function setupBackground() {
    var host = document.querySelector('.bg-symbols');
    if (!host) return;
    var SVGS = {
      shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M12 2l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V5z"/><path d="M9 12l2 2 4-4"/></svg>',
      lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
      check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 5L20 6"/></svg>',
      finger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="8" r="2.2"/><path d="M6 17c1.6-3 4-4.5 6-4.5s4.4 1.5 6 4.5"/></svg>',
      qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/></svg>',
      net: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="6" cy="6" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="9" cy="18" r="2"/><path d="M7.5 7.5L16 8.5M8 7.5L9.5 16.5M17 10l-7 6.5"/></svg>'
    };
    var mobile = typeof window !== 'undefined' && window.innerWidth < 768;
    var plan = [];
    var i;
    for (i = 0; i < (mobile ? 6 : 14); i++) plan.push('shield');   // شعار ORDIZ بكثرة
    for (i = 0; i < (mobile ? 2 : 5); i++) plan.push('lock');
    for (i = 0; i < (mobile ? 2 : 4); i++) plan.push('check');
    for (i = 0; i < (mobile ? 1 : 3); i++) plan.push('finger');
    for (i = 0; i < (mobile ? 1 : 3); i++) plan.push('qr');
    for (i = 0; i < (mobile ? 1 : 3); i++) plan.push('net');

    var frag = document.createDocumentFragment();
    for (i = 0; i < plan.length; i++) {
      var kind = plan[i];
      var s = document.createElement('span');
      s.className = 'sym' + (kind === 'shield' ? ' shield' : (kind === 'lock' || kind === 'finger' ? ' green' : (kind === 'qr' || kind === 'net' ? ' gray' : '')));
      var size = 20 + Math.round(Math.random() * 52); // 20..72
      s.style.cssText =
        'width:' + size + 'px;height:' + size + 'px;' +
        'left:' + (1 + Math.random() * 96).toFixed(1) + '%;' +
        'top:' + (1 + Math.random() * 96).toFixed(1) + '%;' +
        'animation-delay:' + (Math.random() * 8).toFixed(1) + 's;' +
        'animation-duration:' + (13 + Math.random() * 9).toFixed(1) + 's;';
      s.innerHTML = SVGS[kind];
      frag.appendChild(s);
    }

    // شعار ORDIZ النصي (متكرر في الخلفية)
    for (i = 0; i < (mobile ? 3 : 10); i++) {
      var w = document.createElement('span');
      w.className = 'sym wordmark';
      w.textContent = 'ORDIZ';
      var fs = 30 + Math.round(Math.random() * 60); // 30..90
      w.style.cssText =
        'font-family:var(--font-num);font-weight:700;letter-spacing:3px;font-size:' + fs + 'px;' +
        'left:' + (2 + Math.random() * 88).toFixed(1) + '%;' +
        'top:' + (2 + Math.random() * 88).toFixed(1) + '%;' +
        'animation-delay:' + (Math.random() * 8).toFixed(1) + 's;' +
        'animation-duration:' + (18 + Math.random() * 12).toFixed(1) + 's;';
      frag.appendChild(w);
    }

    host.appendChild(frag);
  }

  // ===== تكبير صور المراحل (Lightbox) =====
  function setupLightbox() {
    var box = document.getElementById('lightbox');
    var img = document.getElementById('lightboxImg');
    var close = document.getElementById('lightboxClose');
    if (!box || !img) return;
    var items = document.querySelectorAll('.stage-item img');
    for (var i = 0; i < items.length; i++) {
      items[i].addEventListener('click', function () {
        img.src = this.src;
        box.style.display = 'flex';
      });
    }
    function hide() { box.style.display = 'none'; img.src = ''; }
    if (close) close.addEventListener('click', hide);
    box.addEventListener('click', function (e) { if (e.target === box) hide(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
  }

  // ===== التهيئة =====
  function init() {
    applyLang();
    setupMobileMenu();
    setupFaq();
    setupReveal();
    setupLightbox();
    setupBackground();
    // ربط مبدّل اللغة (قائمة منسدلة)
    var langBtn = document.getElementById('langBtn');
    if (langBtn) {
      langBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var sw = document.getElementById('langSwitch');
        if (sw) sw.classList.toggle('open');
      });
    }
    var menuBtns = document.querySelectorAll('.lang-menu button');
    for (var mi = 0; mi < menuBtns.length; mi++) {
      menuBtns[mi].addEventListener('click', function () {
        setLang(this.getAttribute('data-lang'));
        var sw = document.getElementById('langSwitch');
        if (sw) sw.classList.remove('open');
      });
    }
    document.addEventListener('click', function () {
      var sw = document.getElementById('langSwitch');
      if (sw) sw.classList.remove('open');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
