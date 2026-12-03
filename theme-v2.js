/* ============================================================
   ORDIZ — Theme V2 (نسخة خفيفة — بلا جسيمات/هالة/إمالات)
   ============================================================ */
(function () {
  if (window.__v2Init) return;
  window.__v2Init = true;

  document.body.classList.add('v2');

  // خلفية ثابتة (CSS فقط)
  var bg = document.createElement('div');
  bg.className = 'v2-bg';
  document.body.appendChild(bg);

  // شريط تقدم علوي (خفيف)
  var prog = document.createElement('div');
  prog.className = 'v2-progress';
  document.body.appendChild(prog);
  addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - innerHeight;
    prog.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';
  }, { passive: true });

  // ظهور تدريجي خفيف (مرة واحدة لكل عنصر)
  function reveal() {
    document.querySelectorAll('section, .card, .feature-card, .pricing-card, .faq-item, .feature-landing, .step-landing, .report-card-landing').forEach(function (el) {
      if (el.classList.contains('v2-reveal') || el.classList.contains('v2-in')) return;
      el.classList.add('v2-reveal');
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('v2-in'); io.unobserve(x.target); } });
    }, { threshold: .1 });
    document.querySelectorAll('.v2-reveal').forEach(function (el) { io.observe(el); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reveal);
  else reveal();

  // عدادات (خفيفة)
  function counters() {
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        if (!x.isIntersecting) return;
        var el = x.target, n = +el.dataset.count, c = 0;
        var t = setInterval(function () {
          c += Math.ceil(n / 60); if (c >= n) { c = n; clearInterval(t); }
          el.textContent = c.toLocaleString('fr-DZ');
        }, 24);
        co.unobserve(el);
      });
    }, { threshold: .5 });
    document.querySelectorAll('[data-count]').forEach(function (el) { co.observe(el); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', counters);
  else counters();
})();
