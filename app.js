// app.js — Vérification + Avis + i18n + Offline + Wilaya + AI

const form = document.getElementById("verifyForm");
const codeInput = document.getElementById("code");
const btn = document.getElementById("verifyBtn");
const result = document.getElementById("result");
const feedbackSection = document.getElementById("feedbackSection");
const reportSection = document.getElementById("reportSection");
const starsContainer = document.getElementById("stars");
const feedbackComment = document.getElementById("feedbackComment");
const feedbackSubmit = document.getElementById("feedbackSubmit");
const feedbackMsg = document.getElementById("feedbackMsg");
const reportBtn = document.getElementById("reportBtn");
const reportMsg = document.getElementById("reportMsg");

const wilayaModal = document.getElementById("wilayaModal");
const wilayaSelect = document.getElementById("wilayaSelect");
const wilayaComment = document.getElementById("wilayaComment");
const wilayaDescription = document.getElementById("wilayaDescription");
const wilayaBrand = document.getElementById("wilayaBrand");
const wilayaProductName = document.getElementById("wilayaProductName");
const wilayaImage = document.getElementById("wilayaImage");
const wilayaImagePreview = document.getElementById("wilayaImagePreview");
const wilayaImagePreviewImg = document.getElementById("wilayaImagePreviewImg");
const wilayaImageRemove = document.getElementById("wilayaImageRemove");
const wilayaAiLoading = document.getElementById("wilayaAiLoading");
const wilayaAiResult = document.getElementById("wilayaAiResult");
const wilayaSubmit = document.getElementById("wilayaSubmit");
const wilayaMsg = document.getElementById("wilayaMsg");
const wilayaClose = document.getElementById("wilayaClose");

let currentCode = "";
let currentRating = 0;
let lastResultData = null;
let currentImageDataUrl = null;

function vibrate(pattern = 30) {
  if ("vibrate" in navigator) {
    try { navigator.vibrate(pattern); } catch (e) {}
  }
}

function escapeHtml(v = "") {
  return String(v).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[c]));
}

function show(type, html) {
  result.className = "result " + type;
  result.innerHTML = html;
  const modal = document.getElementById("resultModal");
  if (modal) modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  if (type === "success") vibrate([80, 50, 80]);
  else if (type === "warning") vibrate([150, 80, 150]);
  else if (type === "danger") vibrate([250, 100, 250, 100, 250]);
}

window.closeResultModal = function () {
  const modal = document.getElementById("resultModal");
  if (modal) modal.classList.add("hidden");
  document.body.style.overflow = "";
  result.className = "result hidden";
};

// ============================================================
// OFFLINE HISTORY
// ============================================================
function saveVerification(code, status, product) {
  try {
    const key = "qr_verify_history";
    let history = JSON.parse(localStorage.getItem(key) || "[]");
    history.unshift({
      code: code,
      status: status,
      product: product ? { brand: product.brand || null, product_name: product.product_name || null } : null,
      date: new Date().toISOString()
    });
    history = history.slice(0, 10);
    localStorage.setItem(key, JSON.stringify(history));
  } catch (e) { console.warn("Save history error:", e); }
}

// ============================================================


// ============================================================
// التحققات السابقة (نافذة منبثقة)
// ============================================================
function historyStatus(status) {
  if (status === "ORIGINAL") return { icon: "✅", text: "منتج أصلي", cls: "h-orig" };
  if (status === "USED") return { icon: "⚠️", text: "الكود مستعمل", cls: "h-used" };
  if (status === "PENDING") return { icon: "⏳", text: "غير مفعّل", cls: "h-pending" };
  if (status === "FAKE" || status === "NOT_FOUND") return { icon: "❌", text: "منتج مقلد", cls: "h-fake" };
  return { icon: "❓", text: "غير معروف", cls: "" };
}

window.openHistoryModal = function () {
  try {
    const history = JSON.parse(localStorage.getItem("qr_verify_history") || "[]");
    const box = document.getElementById("historyModal");
    const list = document.getElementById("historyList");
    if (!box || !list) return;

    if (!history.length) {
      list.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:24px 0">لا توجد تحققات سابقة بعد.</p>';
    } else {
      list.innerHTML = history.slice(0, 10).map(h => {
        const s = historyStatus(h.status);
        const brand = (h.product && h.product.brand) || "—";
        return `<div class="hist-row">
          <span class="hist-code">${escapeHtml(h.code || "")}</span>
          <span class="hist-brand">${escapeHtml(brand)}</span>
          <span class="hist-result ${s.cls}">${s.icon} ${s.text}</span>
        </div>`;
      }).join("");
    }
    box.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  } catch (e) { console.warn("openHistoryModal:", e); }
};

window.closeHistoryModal = function () {
  const box = document.getElementById("historyModal");
  if (box) box.classList.add("hidden");
  document.body.style.overflow = "";
};

const historyBtn = document.getElementById("historyBtn");
if (historyBtn) historyBtn.addEventListener("click", window.openHistoryModal);

function loadOfflineHistory() {
  try {
    const key = "qr_verify_history";
    const history = JSON.parse(localStorage.getItem(key) || "[]");
    const listEl = document.getElementById("offlineHistoryList");
    if (!listEl) return;
    if (history.length === 0) { listEl.innerHTML = `<p class="muted" style="text-align:center;padding:20px">لا يوجد سجل محلي</p>`; return; }

    let html = "";
    history.forEach(item => {
      const statusMap = {
        "ORIGINAL": { class: "success", label: "أصلي", icon: "✅" },
        "USED": { class: "warning", label: "مستعمل", icon: "⚠️" },
        "PENDING": { class: "warning", label: "غير مفعّل", icon: "⏳" },
        "NOT_FOUND": { class: "danger", label: "مقلد", icon: "❌" },
        "DISABLED": { class: "danger", label: "معطل", icon: "🚫" },
        "EXPIRED": { class: "warning", label: "منتهي", icon: "⏰" }
      };
      const st = statusMap[item.status] || { class: "warning", label: item.status, icon: "❓" };
      const date = item.date ? new Date(item.date).toLocaleString("ar-DZ") : "";
      const productName = item.product?.product_name || item.product?.brand || "";

      html += `
        <div class="offline-history-item ${st.class}">
          <div class="offline-history-icon">${st.icon}</div>
          <div class="offline-history-info">
            <div class="offline-history-code">${escapeHtml(item.code)}</div>
            <div class="offline-history-meta">${productName ? escapeHtml(productName) + " • " : ""}${escapeHtml(date)}</div>
          </div>
          <div class="offline-history-status ${st.class}">${st.label}</div>
        </div>`;
    });
    listEl.innerHTML = html;
  } catch (e) { console.warn("Load history error:", e); }
}

// ============================================================
// WILAYA MODAL
// ============================================================
function openWilayaModal(reason) {
  if (!wilayaModal) return;
  wilayaModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  if (wilayaSelect) wilayaSelect.value = "";
  if (wilayaComment) wilayaComment.value = "";
  if (wilayaDescription) wilayaDescription.value = "";
  if (wilayaBrand) wilayaBrand.value = "";
  if (wilayaProductName) wilayaProductName.value = "";
  if (wilayaMsg) { wilayaMsg.classList.add("hidden"); wilayaMsg.textContent = ""; }
  if (wilayaAiResult) wilayaAiResult.classList.add("hidden");
  if (wilayaAiLoading) wilayaAiLoading.classList.add("hidden");
  const badge = document.getElementById("wilayaAiBadge"); if (badge) badge.textContent = "";
  const reasonEl = document.getElementById("wilayaReportReason");
  if (reasonEl) {
    const keyMap = { used: "reportReasonUsed", not_found: "reportReasonNotFound", invalid: "reportReasonInvalid" };
    const key = keyMap[reason] || null;
    if (key) { reasonEl.textContent = "⚠️ " + t(key); reasonEl.classList.remove("hidden"); }
    else { reasonEl.classList.add("hidden"); }
  }
  removeImage();
}

function closeWilayaModal() {
  if (!wilayaModal) return;
  wilayaModal.classList.add("hidden");
  document.body.style.overflow = "";
}

function removeImage() {
  currentImageDataUrl = null;
  if (wilayaImage) wilayaImage.value = "";
  if (wilayaImagePreview) wilayaImagePreview.classList.add("hidden");
  if (wilayaImagePreviewImg) wilayaImagePreviewImg.src = "";
  if (wilayaAiResult) wilayaAiResult.classList.add("hidden");
}

if (wilayaImage) {
  wilayaImage.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      wilayaMsg.textContent = "الصورة كبيرة جدًا (الحد الأقصى 4 ميغا).";
      wilayaMsg.className = "wilaya-msg error"; removeImage(); return;
    }
    if (!file.type.startsWith("image/")) {
      wilayaMsg.textContent = "الرجاء اختيار صورة صالحة.";
      wilayaMsg.className = "wilaya-msg error"; removeImage(); return;
    }
    try {
      const dataUrl = await compressImage(file, 512, 0.7);
      currentImageDataUrl = dataUrl;
      if (wilayaImagePreviewImg) wilayaImagePreviewImg.src = dataUrl;
      if (wilayaImagePreview) wilayaImagePreview.classList.remove("hidden");
      if (wilayaMsg) wilayaMsg.classList.add("hidden");
      await analyzeImageWithAI(dataUrl);
    } catch (err) {
      console.error("Image error:", err);
      wilayaMsg.textContent = "❌ " + (err.message || "خطأ في معالجة الصورة."); 
wilayaMsg.className = "wilaya-msg error"; 
removeImage();
    }
  });
}

async function analyzeImageWithAI(dataUrl) {
  if (wilayaAiLoading) wilayaAiLoading.classList.remove("hidden");
  if (wilayaAiResult) wilayaAiResult.classList.add("hidden");
  const badge = document.getElementById("wilayaAiBadge");

  try {
    const res = await fetch("/api/ai?mode=analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: dataUrl })
    });
    if (!res.ok) throw new Error("HTTP error " + res.status);
    const data = await res.json();
    if (!data || typeof data !== "object") throw new Error("Invalid response format");

    if (data.status === "OK") {
      const brand = (data.brand || "").trim();
      const productName = (data.product_name || "").trim();
      const desc = (data.description || "").trim();
      if (brand && wilayaBrand) wilayaBrand.value = brand;
      if (productName && wilayaProductName) wilayaProductName.value = productName;
      if (desc && wilayaDescription) wilayaDescription.value = desc;
      const partial = !brand || !productName || !desc;
      if (badge) badge.textContent = partial ? ("✨ " + t("aiPartial")) : ("✨ " + t("aiSuccess"));
      if (wilayaAiResult) wilayaAiResult.classList.remove("hidden");
    } else {
      // AI_FAILED: API responded but could not extract — manual entry remains fully available.
      if (badge) badge.textContent = "✍️ " + t("aiFailed");
      if (wilayaAiResult) wilayaAiResult.classList.remove("hidden");
    }
  } catch (err) {
    // AI_UNAVAILABLE: never block reporting — fields stay editable.
    console.warn("AI analyze error:", err);
    if (badge) badge.textContent = "✍️ " + t("aiUnavailable");
    if (wilayaAiResult) wilayaAiResult.classList.remove("hidden");
  } finally {
    if (wilayaAiLoading) wilayaAiLoading.classList.add("hidden");
  }
}

function compressImage(file, maxWidth = 800, quality = 0.7) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("لم يتم اختيار أي صورة."));
      return;
    }
    
    const reader = new FileReader();
    
    reader.onload = (ev) => {
      const img = new Image();
      
      img.onload = () => {
        try {
          let { width, height } = img;
          
          if (width > maxWidth) {
            height = Math.round(height * (maxWidth / width));
            width = maxWidth;
          }
          
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("المتصفح لا يدعم معالجة الصور."));
            return;
          }
          
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          
          if (!dataUrl || dataUrl === "data:,") {
            reject(new Error("فشل تحويل الصورة."));
            return;
          }
          
          resolve(dataUrl);
        } catch (e) {
          reject(new Error("خطأ أثناء معالجة الصورة: " + e.message));
        }
      };
      
      img.onerror = () => {
        reject(new Error("الصورة غير صالحة أو تالفة."));
      };
      
      img.src = ev.target.result;
    };
    
    reader.onerror = () => {
      reject(new Error("فشل قراءة الملف من الجهاز."));
    };
    
    reader.readAsDataURL(file);
  });
}

if (wilayaClose) wilayaClose.addEventListener("click", closeWilayaModal);
const _wo = document.querySelector(".wilaya-modal-overlay");
if (_wo) _wo.addEventListener("click", closeWilayaModal);

if (wilayaSubmit) {
  wilayaSubmit.addEventListener("click", async () => {
    const wilaya = (wilayaSelect?.value || "").trim();
    const comment = (wilayaComment?.value || "").trim();
    const description = (wilayaDescription?.value || "").trim();
    const brand = (wilayaBrand?.value || "").trim();
    const productName = (wilayaProductName?.value || "").trim();

    if (!wilaya) { wilayaMsg.textContent = "الرجاء اختيار الولاية"; wilayaMsg.className = "wilaya-msg error"; return; }
    if (!currentImageDataUrl) { wilayaMsg.textContent = "الرجاء تصوير المنتج أولًا"; wilayaMsg.className = "wilaya-msg error"; return; }
    if (!comment || comment.trim().length < 5) {
      wilayaMsg.textContent = "⚠️ يرجى كتابة تعليق توضيحي  .";
      wilayaMsg.className = "wilaya-msg error";
      wilayaMsg.classList.remove("hidden");
      wilayaSubmit.disabled = false;
      wilayaSubmit.textContent = "📩 إرسال البلاغ";
      return;
    }

    wilayaSubmit.disabled = true;
    wilayaSubmit.textContent = t("sendingReport");
    wilayaMsg.classList.add("hidden");

    try {
      const payload = {
        attempted_code: currentCode || null,
        wilaya: wilaya,
        comment: comment || null,
        product_description: description || null,
        product_brand: brand || null,
        product_name: productName || null,
        product_image: currentImageDataUrl || null
      };
      const res = await fetch("/api/submit?type=report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.status === "OK") {
        wilayaMsg.textContent = "✓ " + t("reportSuccess");
        wilayaMsg.className = "wilaya-msg success";
        wilayaMsg.classList.remove("hidden");
        setTimeout(() => { closeWilayaModal(); wilayaSubmit.disabled = false; wilayaSubmit.textContent = "📩 " + t("sendReport"); }, 2000);
      } else {
        wilayaMsg.textContent = "Erreur : " + (data.message || ""); wilayaMsg.className = "wilaya-msg error";
        wilayaMsg.classList.remove("hidden");
        wilayaSubmit.disabled = false; wilayaSubmit.textContent = "📩 " + t("sendReport");
      }
    } catch (e) {
      wilayaMsg.textContent = t("errorConn");
      wilayaMsg.className = "wilaya-msg error";
      wilayaMsg.classList.remove("hidden");
      wilayaSubmit.disabled = false; wilayaSubmit.textContent = "📩 " + t("sendReport");
    }
  });
}

// ============================================================
// RENDU DES RÉSULTATS
// ============================================================
// ============================================================
// S4-26 — Premium ORIGINAL experience + authenticity proof card
// ============================================================
function safeUrlX(u) {
  const s = String(u || "").trim();
  return /^https?:\/\//i.test(s) ? s : "";
}
function detailRow(icon, label, value) {
  return `<div class="card-detail-row"><span class="card-detail-icon">${icon}</span><span class="card-detail-label">${escapeHtml(label)}</span><span class="card-detail-value">${escapeHtml(value)}</span></div>`;
}
function currentLangCode() {
  return (localStorage.getItem("lang") || "fr").slice(0, 2);
}
function pickThankYou(p) {
  const k = "thank_you_" + currentLangCode();
  const custom = (p && p[k]) ? String(p[k]).trim() : "";
  return custom || t("thankYouDefault");
}
function buildContactButtons(p) {
  const items = [];
  const waDigits = String(p.whatsapp || "").replace(/[^0-9]/g, "");
  if (waDigits) {
    const productRef = (p.reference || p.product_name || "").trim();
    const msg = encodeURIComponent(t("whatsappPrefill").replace("{product}", productRef ? " (" + productRef + ")" : "").replace(/ +/g, " ").trim());
    items.push(`<a class="contact-btn contact-whatsapp" target="_blank" rel="noopener noreferrer" href="https://wa.me/${waDigits}?text=${msg}"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.1c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.2c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.3.4c-.1.1-.3.3-.1.6.1.3.6 1.1 1.4 1.8 1 .9 1.8 1.1 2 1.2.2.1.4.1.6-.1l.8-1c.2-.2.4-.2.6-.1l2 .9c.3.1.5.2.5.4.1.1.1.7-.1 1.4Z"/></svg><span>WhatsApp</span></a>`);
  }
  if (safeUrlX(p.website_url)) items.push(`<a class="contact-btn contact-website" target="_blank" rel="noopener noreferrer" href="${escapeHtml(safeUrlX(p.website_url))}"><span>🌐</span><span>${escapeHtml(t("websiteLabel"))}</span></a>`);
  if (safeUrlX(p.reorder_url)) items.push(`<a class="contact-btn contact-reorder" target="_blank" rel="noopener noreferrer" href="${escapeHtml(safeUrlX(p.reorder_url))}"><span>🛒</span><span>${escapeHtml(t("reorderLabel"))}</span></a>`);
  if (safeUrlX(p.tiktok_url)) items.push(`<a class="contact-btn contact-social" target="_blank" rel="noopener noreferrer" href="${escapeHtml(safeUrlX(p.tiktok_url))}"><img src="/tiktok.png" alt="TikTok"><span>TikTok</span></a>`);
  if (safeUrlX(p.instagram_url)) items.push(`<a class="contact-btn contact-social" target="_blank" rel="noopener noreferrer" href="${escapeHtml(safeUrlX(p.instagram_url))}"><img src="/instagram.png" alt="Instagram"><span>Instagram</span></a>`);
  if (safeUrlX(p.facebook_url)) items.push(`<a class="contact-btn contact-social" target="_blank" rel="noopener noreferrer" href="${escapeHtml(safeUrlX(p.facebook_url))}"><img src="/facebook.png" alt="Facebook"><span>Facebook</span></a>`);
  return items.length ? `<div class="contact-grid">${items.join("")}</div>` : "";
}
function ensureScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script"); s.src = src; s.onload = resolve; s.onerror = reject; document.head.appendChild(s);
  });
}
function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast(t("copyLink") + " ✓", "success")).catch(() => {});
  }
}
// ============================================================
// ============================================================
// ============================================================
// ============================================================
// S4-27.1: بطاقة أصالة اجتماعية فاخرة (Premium Social Media Graphic)
// مقاسان: مربع 1080×1080 + قصص 1080×1920 — تنزيل PNG + مشاركة
// (قالب S4-26 محفوظ في backup_s4_26_proof_block.js على main — لم يُحذف)
// ============================================================
const S4271_C = { navy: "#081426", royal: "#1457D9", electric: "#278BFF", green: "#00B887", silver: "#DFE6EF", white: "#FFFFFF" };
const S4271_TXT = {
  ar: { dateLabel: "تاريخ التحقق", thanks: "شكراً لثقتك. مع ORDIZ، يمكنك التحقق من أصالة المنتجات." },
  fr: { dateLabel: "Date de v\u00e9rification", thanks: "Merci pour votre confiance. Avec ORDIZ, v\u00e9rifiez l\u2019authenticit\u00e9 des produits." },
  en: { dateLabel: "Verification date", thanks: "Thank you for your trust. Verify product authenticity with ORDIZ." }
};
function s4271ThankYou(p) {
  const k = currentLangCode();
  const custom = (p && p["thank_you_" + k]) ? String(p["thank_you_" + k]).trim() : "";
  return custom || (S4271_TXT[k] ? S4271_TXT[k].thanks : S4271_TXT.ar.thanks);
}
function s4271Sizes(story) {
  return story
    ? { pad: "72px 80px 80px", heroImg: 560, heroLogo: 440, heroLogoPad: 60, heroFont: 64, badge: 236, badgeOverlap: -104, infoName: 34, infoBrand: 23, infoDate: 16, thanks: 17, thanksMt: 34, infoMt: 44, heroMt: 46, topLogoMax: 120, topBrand: 32, qr: 108 }
    : { pad: "44px 56px 48px", heroImg: 430, heroLogo: 320, heroLogoPad: 44, heroFont: 50, badge: 190, badgeOverlap: -82, infoName: 29, infoBrand: 20, infoDate: 15, thanks: 15.5, thanksMt: 14, infoMt: 20, heroMt: 24, topLogoMax: 92, topBrand: 27, qr: 96 };
}
function s4271Bg(C) {
  return `<div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(160deg,${C.navy} 0%,#0B1E3D 55%,${C.navy} 100%)"></div>
  <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:radial-gradient(circle at 12% 8%, rgba(20,87,217,.32), transparent 45%)"></div>
  <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:radial-gradient(circle at 88% 92%, rgba(0,184,135,.22), transparent 45%)"></div>
  <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:radial-gradient(circle at 80% 12%, rgba(39,139,255,.14), transparent 40%)"></div>
  <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(115deg, transparent 18%, rgba(223,230,239,.07) 38%, rgba(39,139,255,.14) 44%, rgba(0,184,135,.08) 48%, transparent 62%)"></div>
  <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:repeating-linear-gradient(0deg, rgba(223,230,239,.025) 0 1px, rgba(223,230,239,0) 1px 92px),repeating-linear-gradient(90deg, rgba(223,230,239,.025) 0 1px, rgba(223,230,239,0) 1px 92px)"></div>`;
}
function s4271Top(C, SZ, p) {
  const logo = p._logoData || safeUrlX(p.logo_url || "");
  return `<div style="position:relative;display:flex;align-items:center;justify-content:space-between;gap:20px;width:100%">
    <div style="display:flex;align-items:center;gap:16px;min-width:0">
      ${logo ? `<div style="background:#fff;border-radius:16px;padding:8px;flex-shrink:0;box-shadow:0 10px 30px -8px rgba(0,0,0,.5)"><img src="${escapeHtml(logo)}" style="max-width:${SZ.topLogoMax}px;max-height:${Math.round(SZ.topLogoMax * 0.56)}px;object-fit:contain;display:block" alt=""></div>` : ""}
      <div style="font-size:${SZ.topBrand}px;font-weight:900;color:${C.white};line-height:1.3;text-align:start;word-break:break-word">${escapeHtml(String(p.brand || "").trim())}</div>
    </div>
    <div style="display:flex;align-items:center;gap:9px;flex-shrink:0">
      <div style="width:${Math.round(SZ.topBrand * 1.2)}px;height:${Math.round(SZ.topBrand * 1.2)}px;border-radius:9px;background:#fff;padding:4px;display:flex;align-items:center;justify-content:center"><img src="/icon.png" style="width:100%;height:100%;object-fit:contain" alt=""></div>
      <div style="font-family:'Marcellus',serif;font-size:${Math.round(SZ.topBrand * 0.62)}px;letter-spacing:3px;color:${C.silver}">ORDIZ</div>
    </div>
  </div>`;
}
function s4271Hero(C, SZ, p) {
  const img = p._imgData || safeUrlX(p.product_image || "");
  const logo = p._logoData || safeUrlX(p.logo_url || "");
  if (img) {
    return `<div style="position:relative"><div style="border-radius:${Math.round(SZ.heroImg * 0.065)}px;overflow:hidden;box-shadow:0 ${Math.round(SZ.heroImg * 0.06)}px ${Math.round(SZ.heroImg * 0.16)}px -18px rgba(39,139,255,.45),0 0 0 1.5px rgba(223,230,239,.35);background:#0B1E3D"><img src="${escapeHtml(img)}" style="width:${SZ.heroImg}px;height:${SZ.heroImg}px;object-fit:cover;display:block" alt=""></div>
    <div style="position:absolute;top:12px;left:12px;right:12px;bottom:12px;border-radius:${Math.round(SZ.heroImg * 0.05)}px;border:1px solid rgba(223,230,239,.18)"></div></div>`;
  }
  if (logo) {
    return `<div style="background:rgba(255,255,255,.05);border:1.5px solid rgba(223,230,239,.25);border-radius:${Math.round(SZ.heroImg * 0.065)}px;padding:${SZ.heroLogoPad}px;box-shadow:0 30px 80px -20px rgba(0,0,0,.55)"><img src="${escapeHtml(logo)}" style="width:${SZ.heroLogo}px;height:${SZ.heroLogo}px;object-fit:contain;display:block" alt=""></div>`;
  }
  return `<div style="background:rgba(255,255,255,.05);border:1.5px solid rgba(223,230,239,.25);border-radius:${Math.round(SZ.heroImg * 0.065)}px;padding:${SZ.heroLogoPad}px ${Math.round(SZ.heroLogoPad * 1.3)}px;box-shadow:0 30px 80px -20px rgba(0,0,0,.55)"><div style="font-size:${SZ.heroFont}px;font-weight:900;color:${C.white};line-height:1.3;word-break:break-word">${escapeHtml(String(p.brand || "").trim())}</div></div>`;
}
function s4271Badge(C, SZ) {
  const d = SZ.badge;
  const ring = 6;
  return `<div style="position:relative;width:${d}px;height:${d}px;margin-top:${SZ.badgeOverlap}px;z-index:2;border-radius:50%;background:linear-gradient(160deg,#00D9A6,${C.green} 60%,#008F6B);box-shadow:0 0 0 ${ring}px ${C.navy},0 0 ${Math.round(d * 0.3)}px rgba(0,184,135,.65),0 ${Math.round(d * 0.08)}px ${Math.round(d * 0.22)}px -12px rgba(0,0,0,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
    <div style="font-size:${Math.round(d * 0.22)}px;color:#fff;font-weight:900;line-height:1">\u2713</div>
    <div style="font-size:${Math.round(d * 0.115)}px;color:#fff;font-weight:900;letter-spacing:2px;margin-top:4px">ORIGINAL</div>
    <div style="font-size:${Math.round(d * 0.055)}px;color:rgba(255,255,255,.9);font-weight:800;letter-spacing:2px;margin-top:3px">100% AUTHENTIC</div>
  </div>`;
}
function s4271Info(C, SZ, t, p, dateStr) {
  const parts = [];
  const name = String(p.product_name || "").trim();
  const brand = String(p.brand || "").trim();
  if (name) parts.push(`<div style="font-size:${SZ.infoName}px;font-weight:900;color:${C.white};line-height:1.35;word-break:break-word;max-width:820px">${escapeHtml(name)}</div>`);
  if (brand) parts.push(`<div style="font-size:${SZ.infoBrand}px;font-weight:700;color:${C.silver};margin-top:${parts.length ? "6px" : "0"};word-break:break-word;max-width:820px">${escapeHtml(brand)}</div>`);
  parts.push(`<div style="font-size:${SZ.infoDate}px;color:#8FA3C2;margin-top:8px;display:flex;align-items:center;gap:7px;justify-content:center"><span>\u23f0</span>${escapeHtml(t.dateLabel)}: <b style="color:${C.silver}">${escapeHtml(dateStr)}</b></div>`);
  return `<div style="position:relative;display:flex;flex-direction:column;align-items:center;text-align:center">${parts.join("")}</div>`;
}
function s4271Footer(C, SZ, shareUrl) {
  return `<div style="position:relative;display:flex;align-items:center;justify-content:space-between;gap:22px;width:100%;padding-top:18px;border-top:1px solid rgba(223,230,239,.18)">
    <div style="display:flex;align-items:center;gap:15px">
      <div style="background:#fff;border-radius:12px;padding:6px;flex-shrink:0"><div id="proofQr" style="width:${SZ.qr}px;height:${SZ.qr}px;display:flex;align-items:center;justify-content:center"></div></div>
      <div style="text-align:start">
        <div style="font-size:14px;font-weight:800;color:${C.silver};letter-spacing:1px">Scan to verify</div>
        <div style="font-size:12.5px;color:${C.electric};margin-top:4px;direction:ltr;text-align:start;word-break:break-all">${escapeHtml(shareUrl)}</div>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
      <div style="width:30px;height:30px;border-radius:8px;background:#fff;padding:4px;display:flex;align-items:center;justify-content:center"><img src="/icon.png" style="width:100%;height:100%;object-fit:contain" alt=""></div>
      <div style="font-family:'Marcellus',serif;font-size:15px;letter-spacing:3px;color:${C.silver}">ORDIZ</div>
    </div>
  </div>`;
}
function buildProofCard(p, shareUrl, format) {
  const lang = currentLangCode();
  const t = S4271_TXT[lang] || S4271_TXT.ar;
  const dir = (lang === "ar") ? "rtl" : "ltr";
  const story = (format === "story");
  const H = story ? 1920 : 1080;
  const C = S4271_C;
  const SZ = s4271Sizes(story);
  const now = new Date();
  const locale = (lang === "ar") ? "ar-DZ" : ((lang === "fr") ? "fr-FR" : "en-GB");
  const dateStr = now.toLocaleDateString(locale) + "  \u2022  " + now.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  return `<div dir="${dir}" style="position:relative;width:1080px;height:${H}px;overflow:hidden;font-family:'Cairo',Arial,sans-serif;text-align:center">
    ${s4271Bg(C)}
    <div style="position:relative;height:100%;display:flex;flex-direction:column;padding:${SZ.pad};box-sizing:border-box">
      ${s4271Top(C, SZ, p)}
      <div style="display:flex;flex-direction:column;align-items:center;margin-top:${SZ.heroMt}px">${s4271Hero(C, SZ, p)}${s4271Badge(C, SZ)}</div>
      <div style="margin-top:${SZ.infoMt}px">${s4271Info(C, SZ, t, p, dateStr)}</div>
      <div style="position:relative;font-size:${SZ.thanks}px;color:#8FA3C2;line-height:1.8;margin-top:${SZ.thanksMt}px;max-width:760px;text-align:center">${escapeHtml(s4271ThankYou(p))}</div>
      <div style="margin-top:auto">${s4271Footer(C, SZ, shareUrl)}</div>
    </div>
  </div>`;
}
function imgToDataUrl(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    try {
      fetch(url, { mode: "cors" })
        .then((res) => { if (!res.ok) throw new Error("bad status"); return res.blob(); })
        .then((blob) => {
          const objUrl = URL.createObjectURL(blob);
          return new Promise((res2, rej2) => {
            const img = new Image();
            img.onload = () => res2(img);
            img.onerror = () => rej2(new Error("decode fail"));
            img.src = objUrl;
          });
        })
        .then((img) => {
          try {
            const c = document.createElement("canvas");
            c.width = img.naturalWidth || img.width;
            c.height = img.naturalHeight || img.height;
            c.getContext("2d").drawImage(img, 0, 0);
            resolve(c.toDataURL("image/jpeg", 0.92));
          } catch (e) { resolve(null); }
        })
        .catch(() => resolve(null));
    } catch (e) { resolve(null); }
  });
}
async function renderProofCard(p, shareUrl, format) {
  const story = (format === "story");
  const [logoData, imgData] = await Promise.all([
    imgToDataUrl(safeUrlX(p.logo_url || "")),
    imgToDataUrl(safeUrlX(p.product_image || ""))
  ]);
  let card = document.getElementById("proofCard");
  if (!card) { card = document.createElement("div"); card.id = "proofCard"; document.body.appendChild(card); }
  card.innerHTML = buildProofCard(Object.assign({}, p, { _logoData: logoData, _imgData: imgData }), shareUrl, story ? "story" : "square");
  const qrEl = document.getElementById("proofQr");
  if (qrEl && typeof QRCode !== "undefined") {
    qrEl.innerHTML = "";
    new QRCode(qrEl, { text: shareUrl, width: story ? 108 : 96, height: story ? 108 : 96, correctLevel: QRCode.CorrectLevel.M, colorDark: "#081426", colorLight: "#ffffff" });
  }
  const imgs = Array.from(card.querySelectorAll("img"));
  await Promise.all(imgs.map((im) => (im.complete ? Promise.resolve() : new Promise((res) => { im.onload = res; im.onerror = res; setTimeout(res, 5000); }))));
  imgs.forEach((im) => {
    if (im.naturalWidth && im.offsetWidth && im.offsetHeight) {
      im.style.width = im.offsetWidth + "px";
      im.style.height = im.offsetHeight + "px";
      im.style.maxWidth = "none";
      im.style.maxHeight = "none";
    }
  });
  try {
    await Promise.all([
      document.fonts.load('900 40px "Cairo"'),
      document.fonts.load('700 17px "Cairo"'),
      document.fonts.load('400 30px "Marcellus"')
    ]);
  } catch (e) { /* ignore */ }
  const canvas = await html2canvas(card, { backgroundColor: "#081426", scale: 2, useCORS: true, logging: false });
  return canvas;
}
async function downloadProof(p, shareUrl, thank) {
  try {
    await ensureScript("https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js");
    await ensureScript("https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js");
    const canvas = await renderProofCard(p, shareUrl, "square");
    const link = document.createElement("a");
    link.download = "ORDIZ-original-" + Date.now() + ".png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    toast("✓ " + t("downloadProof"), "success");
  } catch (e) { console.error("downloadProof:", e); toast("فشل إنشاء البطاقة", "error"); }
}
async function downloadProofStory(p, shareUrl) {
  try {
    await ensureScript("https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js");
    await ensureScript("https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js");
    const canvas = await renderProofCard(p, shareUrl, "story");
    const link = document.createElement("a");
    link.download = "ORDIZ-original-story-" + Date.now() + ".png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    toast("✓ " + t("downloadProof"), "success");
  } catch (e) { console.error("downloadProofStory:", e); toast("فشل إنشاء البطاقة", "error"); }
}
async function shareProof(p, shareUrl, thank) {
  try {
    await ensureScript("https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js");
    await ensureScript("https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js");
    const canvas = await renderProofCard(p, shareUrl, "square");
    const blob = await new Promise((resolve, reject) => {
      try { canvas.toBlob(b => (b ? resolve(b) : reject(new Error("blob failed"))), "image/png"); }
      catch (e) { reject(e); }
    });
    const file = new File([blob], "ORDIZ-original-" + Date.now() + ".png", { type: "image/png" });
    const canShareFile = typeof navigator.canShare === "function" && typeof navigator.share === "function" && navigator.canShare({ files: [file] });
    if (canShareFile) {
      try {
        await navigator.share({ files: [file], title: t("proofCardTitle"), text: [t("proofVerified"), p.brand || "", p.product_name || ""].filter(Boolean).join(" — ") });
        return;
      } catch (e) { if (e && e.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.download = "ORDIZ-original-" + Date.now() + ".png";
    a.href = canvas.toDataURL("image/png");
    a.click();
    const text = [t("proofCardTitle"), t("proofVerified"), p.brand || "", p.product_name || "", shareUrl].filter(Boolean).join("\n");
    try { await navigator.clipboard.writeText(text); toast("✓ " + t("copyLink"), "success"); }
    catch (e) { toast(t("errorConn"), "error"); }
  } catch (e) { console.error("shareProof:", e); toast("فشل مشاركة البطاقة", "error"); }
}

function renderPremiumOriginal(data) {
  const p = data.product || {};
  window.__lastVerifiedProduct = { brand: p.brand || null, product_name: p.product_name || null, reference: p.reference || null, lot: p.lot || null, manufacture_date: p.manufacture_date || null, expiry_date: p.expiry_date || null };
  const shareUrl = data.share_url || (location.origin + "/verify");
  const thank = pickThankYou(p);
  const contactHtml = buildContactButtons(p);
  const detailsHtml = [
    (p.show_manufacture_date !== false && p.manufacture_date) ? detailRow("📅", t("fabricationLabel"), p.manufacture_date) : "",
    (p.show_expiry_date !== false && p.expiry_date) ? detailRow("⏰", t("expirationLabel"), p.expiry_date) : ""
  ].join("");
  show("success", `
    <div class="premium">
      <div class="p-head">
        <div class="p-check"><svg viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <div class="p-head-text">
          <div class="p-title">${escapeHtml(t("originalTitle"))} 100%</div>
          <div class="p-date">🕒 ${escapeHtml(t("verifiedOn"))}: ${escapeHtml(new Date().toLocaleString())}</div>
        </div>
      </div>
      <div class="p-identity">
        <div class="p-names">
          ${(p.show_brand !== false && p.brand) ? `<div class="p-brand">${escapeHtml(p.brand)}</div>` : ""}
          ${(p.show_product_name !== false && p.product_name) ? `<div class="p-product">${escapeHtml(p.product_name)}</div>` : ""}
        </div>
        ${((p.show_logo !== false && p.logo_url) || (p.show_product_image !== false && p.product_image)) ? `<div class="p-media">${(p.show_logo !== false && p.logo_url) ? `<img class="p-logo" src="${escapeHtml(safeUrlX(p.logo_url))}" alt="" onerror="this.style.display='none'">` : ""}${(p.show_product_image !== false && p.product_image) ? `<img class="p-img" src="${escapeHtml(safeUrlX(p.product_image))}" alt="" onerror="this.style.display='none'">` : ""}</div>` : ""}
      </div>
      ${p.show_thank_you !== false ? `<div class="p-thanks">${escapeHtml(thank)}</div>` : ""}
      ${(p.show_reference !== false && p.reference) ? `<div class="p-reference"><span class="p-ref-label">${escapeHtml(t("productLabel"))}</span><span class="p-ref-value">${escapeHtml(p.reference)}</span></div>` : ""}
      ${contactHtml}
      <div class="p-actions">
        <button type="button" class="proof-action proof-download" id="proofDownload" title="${escapeHtml(t("downloadProof"))}" aria-label="${escapeHtml(t("downloadProof"))}">⬇️</button>
        <button type="button" class="proof-action proof-story" id="proofDownloadStory" title="نسخة القصص 9:16" aria-label="نسخة القصص 9:16">📲</button>
        <button type="button" class="proof-action proof-share" id="proofShare" title="${escapeHtml(t("shareProof"))}" aria-label="${escapeHtml(t("shareProof"))}">📤</button>
      </div>
      ${detailsHtml ? `<details class="p-details"><summary>📋 ${escapeHtml(t("detailsLabel"))}</summary><div class="card-details">${detailsHtml}</div></details>` : ""}
    </div>
  `);
  setTimeout(() => {
    const dl = document.getElementById("proofDownload"); if (dl) dl.onclick = () => downloadProof(p, shareUrl, thank);
    const dst = document.getElementById("proofDownloadStory"); if (dst) dst.onclick = () => downloadProofStory(p, shareUrl);
    const sh = document.getElementById("proofShare"); if (sh) sh.onclick = () => shareProof(p, shareUrl, thank);
    const cp = document.getElementById("shareLinkCopy"); if (cp) cp.onclick = () => copyText(shareUrl);
  }, 50);
}

function renderResult(data) {
  if (!data) { result.className = "result hidden"; return; }

  if (data.status === "ORIGINAL") {
    if (data.is_shop_lot === true) {
      window.__lastVerifiedProduct = null;
      show("success", `
        <div class="product-card" style="border-color:#22c55e;">
          <div class="card-badge" style="background:linear-gradient(135deg,#0f172a,#1e293b);"><span class="card-badge-icon">🛡️</span><span>منتج من محل موثوق</span></div>
          <div class="card-header" style="margin-top:14px;"><h2 class="card-brand" style="color:#16a34a;font-size:22px;">✅ منتج أصلي</h2><p class="card-product" style="font-size:14px;line-height:1.7;margin-top:10px;">هذا المنتج يباع في <b style="color:#16a34a;">محل موثوق من ORDIZ</b></p></div>
          <div style="background:linear-gradient(160deg,#fef3c7,#fde68a);border:2px solid #f59e0b;border-radius:16px;padding:18px 16px;margin:18px 0;text-align:right;">
            <div style="font-size:14px;font-weight:900;color:#92400e;margin-bottom:12px;display:flex;align-items:center;gap:8px;"><span>⚠️</span><span>في حالة كان المنتج مقلدًا:</span></div>
            <ul style="list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:10px;">
              <li style="font-size:13.5px;color:#78350f;line-height:1.6;padding-right:22px;position:relative;"><span style="position:absolute;right:0;top:0;">•</span><b>أبلغنا فورًا</b> عبر الزر أدناه</li>
              <li style="font-size:13.5px;color:#78350f;line-height:1.6;padding-right:22px;position:relative;"><span style="position:absolute;right:0;top:0;">•</span>سيتم <b>تعويضك بـ 50%</b> من سعر المنتج</li>
              <li style="font-size:11.5px;color:#a16207;line-height:1.5;margin-top:6px;font-style:italic;padding-right:22px;">(بعد تأكدنا من أن المنتج مقلد فعلًا)</li>
            </ul>
          </div>
          <div class="card-actions" style="margin-top:16px;"><button type="button" class="card-action-btn primary" onclick="document.getElementById('reportBtn').click()"><span>🚨</span><span>أبلغنا الآن</span></button></div>
        </div>`);
      reportSection.classList.remove("hidden");
      return;
    }

    renderPremiumOriginal(data);

    feedbackSection.classList.remove("hidden");
    reportSection.classList.remove("hidden");

  } else {
    // Rule: ONLY "ORIGINAL" shows the authenticity confirmation.
    // Every other code state routes DIRECTLY to the report screen (no optional button).
    window.__lastVerifiedProduct = null;
    const s = data.status;
    if (s === "ERROR") {
      // Transient service / rate-limit error (not a code outcome): show a retry, not the report screen.
      show("danger", `<div class="icon">×</div><h2>${escapeHtml(t("errorTitle"))}</h2><p>${escapeHtml((data && data.message) || t("errorMsg"))}</p>`);
      return;
    }
    let reason = "not_found"; // NOT_FOUND / NULL / UNKNOWN / missing / any other
    if (s === "USED") reason = "used";
    else if (s === "INVALID" || s === "DISABLED" || s === "EXPIRED" || s === "PENDING") reason = "invalid";
    closeResultModal();
    openWilayaModal(reason);
  }
}

window.__reapplyMessages = function () {
  if (lastResultData) renderResult(lastResultData);
  if (!btn.disabled) btn.textContent = t("verifyBtn"); else btn.textContent = t("verifying");
  if (!feedbackMsg.classList.contains("hidden") && feedbackMsg.textContent.includes("✓")) feedbackMsg.textContent = t("feedbackThanks");
  if (!reportMsg.classList.contains("hidden") && reportMsg.textContent.includes("✓")) reportMsg.textContent = t("reportThanks");
};

// ============================================================
// ÉTOILES & FEEDBACK
// ============================================================
if (starsContainer) {
  starsContainer.querySelectorAll("button").forEach(b => {
    b.addEventListener("click", () => {
      currentRating = parseInt(b.dataset.star, 10);
      starsContainer.querySelectorAll("button").forEach(x => {
        x.classList.toggle("active", parseInt(x.dataset.star, 10) <= currentRating);
      });
    });
  });
}

if (feedbackSubmit) {
  feedbackSubmit.addEventListener("click", async () => {
    if (!currentRating) { feedbackMsg.textContent = t("feedbackSelectRating"); feedbackMsg.style.color = "#dc2626"; feedbackMsg.classList.remove("hidden"); return; }
    feedbackSubmit.disabled = true; feedbackSubmit.textContent = "...";
    try {
      const res = await fetch("/api/submit?type=feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ secret_code: currentCode, type: "rating", rating: currentRating, comment: feedbackComment.value.trim() }) });
      const data = await res.json();
      if (data.status === "OK") {
        feedbackMsg.textContent = t("feedbackThanks"); feedbackMsg.style.color = "#16a34a"; feedbackMsg.classList.remove("hidden");
        feedbackSection.style.opacity = "0.6"; feedbackSection.style.pointerEvents = "none";
      } else { feedbackMsg.textContent = "Erreur : " + (data.message || ""); feedbackMsg.style.color = "#dc2626"; feedbackMsg.classList.remove("hidden"); }
    } catch (e) { feedbackMsg.textContent = t("errorConn"); feedbackMsg.style.color = "#dc2626"; feedbackMsg.classList.remove("hidden"); }
    finally { feedbackSubmit.disabled = false; feedbackSubmit.textContent = t("feedbackSubmit"); }
  });
}

if (reportBtn) {
  reportBtn.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); openWilayaModal(); });
}

function resetFeedbackSections() {
  feedbackSection.classList.add("hidden"); reportSection.classList.add("hidden");
  feedbackSection.style.opacity = "1"; feedbackSection.style.pointerEvents = "auto";
  reportSection.style.opacity = "1"; reportSection.style.pointerEvents = "auto";
  starsContainer.querySelectorAll("button").forEach(b => b.classList.remove("active"));
  currentRating = 0; feedbackComment.value = ""; feedbackMsg.classList.add("hidden"); reportMsg.classList.add("hidden");
}

// ============================================================
// VÉRIFICATION
// ============================================================
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const code = codeInput.value.trim().toUpperCase();
  if (!code) return;
  currentCode = code; lastResultData = null; window.__lastVerifiedProduct = null; resetFeedbackSections();
  btn.disabled = true; btn.textContent = t("verifying"); result.className = "result hidden";
  try {
    const r = await fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ secret_code: code }) });
    const data = await r.json();
    lastResultData = data; renderResult(data); saveVerification(code, data.status, data.product);
  } catch {
    show("danger", `<h2>${escapeHtml(t("errorTitle"))}</h2><p>${escapeHtml(t("errorMsg"))}</p>`);
  } finally { btn.disabled = false; btn.textContent = t("verifyBtn"); }
});

// ── تعبئة الكود تلقائياً من الرابط (مثال: /verify?code=ABC1234) ──
(function autoVerifyFromUrl() {
  try {
    const p = new URLSearchParams(location.search);
    const q = (p.get("code") || "").trim().toUpperCase();
    if (q && form && codeInput) {
      codeInput.value = q;
      form.dispatchEvent(new Event("submit", { cancelable: true }));
    }
  } catch (e) {}
})();

// ── S4-26: رابط المشاركة /verify?s=<token> → read-only current status (no secret, no report routing) ──
(function initShareLink() {
  try {
    const p = new URLSearchParams(location.search);
    const s = (p.get("s") || "").trim();
    if (!s) return;
    (async () => {
      try {
        const r = await fetch("/api/verify?s=" + encodeURIComponent(s));
        const d = await r.json();
        const pr = (d && d.product) || {};
        if (!d || d.status === "ERROR" || r.status >= 400) {
          show("danger", `<div class="icon">×</div><h2>${escapeHtml(t("errorTitle"))}</h2><p>${escapeHtml((d && d.message) || t("errorMsg"))}</p>`);
          return;
        }
        const verified = d.status === "USED" || d.status === "ORIGINAL";
        const label = verified ? t("shareUsedStatus") : t("shareNotVerified");
        const color = verified ? "#16a34a" : "#64748b";
        show(verified ? "success" : "warning", `
          <div class="company-block">
            ${pr.logo_url ? `<img class="company-logo" src="${escapeHtml(safeUrlX(pr.logo_url))}" alt="">` : ""}
            ${pr.brand ? `<div class="company-name">${escapeHtml(pr.brand)}</div>` : ""}
            ${pr.product_name ? `<div class="company-product">${escapeHtml(pr.product_name)}</div>` : ""}
          </div>
          <div style="text-align:center;padding:12px 0 18px;">
            <div style="font-size:19px;font-weight:900;color:${color}">${escapeHtml(label)}</div>
            <div class="muted" style="font-size:13px;margin-top:8px;">${escapeHtml(t("verifyOnline"))}</div>
          </div>
        `);
      } catch (e) { show("danger", `<h2>${escapeHtml(t("errorTitle"))}</h2><p>${escapeHtml(t("errorMsg"))}</p>`); }
    })();
  } catch (e) {}
})();

if (typeof applyTranslations === "function") { applyTranslations(); }

// ============================================================
// ONLINE / OFFLINE
// ============================================================
function updateOnlineStatus() {
  const banner = document.getElementById("offlineBanner");
  const history = document.getElementById("offlineHistory");
  const isOnline = navigator.onLine;
  if (isOnline) {
    if (banner) banner.classList.add("hidden");
    if (history) history.classList.add("hidden");
  } else {
    if (banner) banner.classList.remove("hidden");
    if (history) { history.classList.remove("hidden"); loadOfflineHistory(); }
  }
}
window.addEventListener("online", updateOnlineStatus);
window.addEventListener("offline", updateOnlineStatus);
setTimeout(updateOnlineStatus, 1000);
window.__applyOfflineHistory = loadOfflineHistory;

// ============================================================
// PULL TO REFRESH
// ============================================================
(function initPullToRefresh() {
  let startY = 0, currentY = 0, pulling = false;
  const THRESHOLD = 80, MAX_PULL = 140;
  const indicator = document.createElement("div");
  indicator.className = "ptr-indicator";
  indicator.innerHTML = '<div class="spinner"></div><span>جاري التحديث...</span>';
  document.body.appendChild(indicator);

  document.addEventListener("touchstart", (e) => { if (window.scrollY === 0 && !pulling) startY = e.touches[0].clientY; }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (startY === 0) return;
    currentY = e.touches[0].clientY - startY;
    if (currentY > 0 && currentY < MAX_PULL && window.scrollY === 0) {
      pulling = true; indicator.style.transition = "none";
      indicator.style.transform = `translateX(-50%) translateY(${Math.min(currentY - 70, 0)}px)`;
    }
  }, { passive: true });
  document.addEventListener("touchend", async () => {
    if (!pulling) { startY = 0; return; }
    if (currentY >= THRESHOLD) {
      indicator.style.transition = "transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1)";
      indicator.style.transform = "translateX(-50%) translateY(0)";
      if (typeof vibrate === "function") vibrate(30);
      try {
        const codeInput = document.getElementById("code"); if (codeInput) codeInput.value = "";
        const resultBox = document.getElementById("result"); if (resultBox) { resultBox.className = "result hidden"; resultBox.innerHTML = ""; }
        const feedbackSection = document.getElementById("feedbackSection"); if (feedbackSection) feedbackSection.classList.add("hidden");
        const reportSection = document.getElementById("reportSection"); if (reportSection) reportSection.classList.add("hidden");
        window.currentRating = 0;
        const starsContainer = document.getElementById("stars"); if (starsContainer) starsContainer.querySelectorAll("button").forEach(b => b.classList.remove("active"));
        if (typeof resetFeedbackSections === "function") resetFeedbackSections();
        await new Promise(r => setTimeout(r, 500));
      } catch (e) { console.warn("Refresh error:", e); }
      setTimeout(() => { indicator.style.transform = "translateX(-50%) translateY(-80px)"; }, 400);
    } else {
      indicator.style.transition = "transform 200ms ease";
      indicator.style.transform = "translateX(-50%) translateY(-80px)";
    }
    pulling = false; startY = 0; currentY = 0;
  });
})();

// ============================================================
// ENHANCED TOAST SYSTEM
// ============================================================
window.showToast = function(message, type = "info", title = "") {
  let container = document.getElementById("toastContainer");
  if (!container) { container = document.createElement("div"); container.id = "toastContainer"; container.className = "toast-container"; document.body.appendChild(container); }
  const icons = { success: "✓", error: "✕", warning: "!", info: "i" };
  const defaultTitles = { success: "نجح", error: "خطأ", warning: "تحذير", info: "معلومة" };
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<div class="toast-icon">${icons[type] || "i"}</div><div class="toast-content"><div class="toast-title">${title || defaultTitles[type] || ""}</div><div class="toast-message">${String(message).replace(/[<>]/g, "")}</div></div>`;
  container.appendChild(toast);
  if (typeof vibrate === "function") { if (type === "success") vibrate(30); else if (type === "error") vibrate([50, 30, 50]); }
  setTimeout(() => { toast.classList.add("toast-out"); setTimeout(() => toast.remove(), 300); }, 3500);
};
window.toast = window.showToast;

// ============================================================
// PRODUCT CARD — SAVE & SHARE
// ============================================================
async function saveProductCard(p) {
  if (typeof html2canvas === "undefined") {
    try { await new Promise((resolve, reject) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"; s.onload = resolve; s.onerror = reject; document.head.appendChild(s); }); }
    catch (e) { toast("فشل تحميل الأداة", "error"); return; }
  }
  const cardId = window.__currentProductCardId; const cardEl = cardId ? document.getElementById(cardId) : null;
  if (!cardEl) { toast("لم يتم العثور على البطاقة", "error"); return; }
  try {
    toast("جاري إنشاء الصورة...", "info", "الرجاء الانتظار");
    if (typeof vibrate === "function") vibrate(30);
    const canvas = await html2canvas(cardEl, { backgroundColor: "#ffffff", scale: 2, useCORS: true, logging: false });
    const link = document.createElement("a");
    const brandSlug = (p.brand || "product").replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, "-");
    link.download = `ORDIZ-${brandSlug}-${Date.now()}.png`; link.href = canvas.toDataURL("image/png"); link.click();
    toast("تم حفظ البطاقة في التنزيلات", "success", "✓ تم");
    if (typeof vibrate === "function") vibrate([80, 50, 80]);
  } catch (e) { console.error("Save card error:", e); toast("فشل حفظ البطاقة", "error"); }
}

async function shareProductCard(p) {
  const brand = p.brand || "", productName = p.product_name || "";
  const text = [t("shareTitle"), "", brand ? `🏢 ${brand}` : "", productName ? `📦 ${productName}` : "", "", t("shareVerified")].filter(Boolean).join("\n");
  const url = location.origin;
  if (navigator.share) {
    try { await navigator.share({ title: t("shareTitle"), text: text, url: url }); if (typeof vibrate === "function") vibrate(30); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(text + "\n" + url); toast("تم نسخ النص — الصقه في أي مكان", "success", "✓ تم"); if (typeof vibrate === "function") vibrate(30); }
  catch (e) { toast("فشل النسخ", "error"); }
}

// ============================================================
// SCAN LABEL
// ============================================================
(function initScanLabel() {
  const scanBtn = document.getElementById("scanLabelBtn"); const imageInput = document.getElementById("labelImageInput"); const codeInput = document.getElementById("code");
  if (!scanBtn || !imageInput || !codeInput) return;
  scanBtn.addEventListener("click", () => { imageInput.click(); });
  imageInput.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    if (!file.type.startsWith("image/")) { if (typeof toast === "function") toast("اختر صورة صالحة", "error"); return; }
    if (file.size > 5 * 1024 * 1024) { if (typeof toast === "function") toast("الصورة كبيرة جدًا (5MB كحد أقصى)", "error"); return; }
    const originalText = scanBtn.textContent; scanBtn.textContent = "⏳"; scanBtn.disabled = true;
    try {
      const dataUrl = await compressLabelImage(file);
      const res = await fetch("/api/ai?mode=read-label", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: dataUrl }) });
      const data = await res.json();
      if (data.status === "OK" && data.code) {
        codeInput.value = data.code; codeInput.focus();
        if (typeof vibrate === "function") vibrate(30);
        if (typeof toast === "function") { const isHigh = data.confidence === "high"; toast(isHigh ? "✅ تم قراءة الكود" : "⚠️ تحقق من الكود قبل التحقق", isHigh ? "success" : "warning"); }
      } else { if (typeof toast === "function") toast(data.message || "لم نتمكن من قراءة الكود، اكتبه يدويًا", "warning"); }
    } catch (err) { console.error("Scan error:", err); if (typeof toast === "function") toast("خطأ في المسح", "error"); }
    finally { scanBtn.textContent = originalText; scanBtn.disabled = false; imageInput.value = ""; }
  });
  function compressLabelImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width, height = img.height; const maxWidth = 800;
          if (width > maxWidth) { height = Math.round(height * (maxWidth / width)); width = maxWidth; }
          const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
          const ctx = canvas.getContext("2d"); ctx.drawImage(img, 0, 0, width, height);
          try { resolve(canvas.toDataURL("image/jpeg", 0.7)); } catch (e) { reject(e); }
        };
        img.onerror = reject; img.src = ev.target.result;
      };
      reader.onerror = reject; reader.readAsDataURL(file);
    });
  }
})();
