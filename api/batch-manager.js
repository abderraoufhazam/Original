// api/batch-manager.js
// API Ù…ÙˆØ­Ù‘Ø¯: create (Ø¥Ù†Ø´Ø§Ø¡ Ø¯ÙØ¹Ø©) + print (ÙÙƒ ØªØ´ÙÙŠØ± Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©)
// Ø§Ù„Ø§Ø³ØªØ®Ø¯Ø§Ù…:
//   POST /api/batch-manager?action=create   { brand, quantity, ... }
//   POST /api/batch-manager?action=print    { lot }

import { hashCode, encryptCode, generateSecretCode, decryptCode, encryptCodeWith, decryptCodeWith, maskCode } from './_crypto.js';
import { getClientIp } from './_turnstile.js';
import { createHash, randomBytes } from 'node:crypto';

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map(e => e.trim().toLowerCase())
  .filter(Boolean);

// S4-12 / F-01: new codes are NEVER written with plaintext secret_code.
// Only the hash and encrypted value are stored; the old S4_WRITE_PLAINTEXT switch is removed.

// 🔒 S3: جلب كل سجلات LOT عبر الصفحات (لا نعتمد على limit=1000)
async function fetchAllLotRows(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, lot, selectColumns, hardCap = 25000) {
  const PAGE = 1000;
  const rows = [];
  let offset = 0;
  const svc = { 'apikey': SUPABASE_SERVICE_ROLE_KEY, 'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` };
  while (true) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/qr_codes?lot=eq.${encodeURIComponent(lot)}&select=${selectColumns}&order=id.asc&limit=${PAGE}&offset=${offset}`,
      { headers: svc }
    );
    if (!res.ok) return { ok: false, kind: 'read', status: res.status };
    const page = await res.json();
    if (!Array.isArray(page) || page.length === 0) break;   // لا مزيد من الصفوف
    if (rows.length + page.length > hardCap) {
      // 🔒 تجاوز السقف => لا نتابع ببيانات جزئية أبداً
      return { ok: false, kind: 'overflow', limit: hardCap };
    }
    rows.push(...page);
    if (page.length < PAGE) break;   // آخر صفحة
    offset += PAGE;
  }
  return { ok: true, rows };
}
export default async function handler(req, res) {
  // âœ… CORS Ù…Ø­Ù…ÙŠ â€” Ù‚Ø§Ø¦Ù…Ø© Ø£ØµÙˆÙ„ Ù…Ø³Ù…ÙˆØ­Ø©
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://ordiz.online,https://www.ordiz.online,https://original-indol.vercel.app')
  .split(',').map(o => o.trim()).filter(Boolean);
const _origin = req.headers.origin;
// S5-01: السماح بنطاقات المعاينة *.vercel.app (الوصول لا يزال محمياً بمصادقة Supabase)
if (_origin && (ALLOWED_ORIGINS.includes(_origin) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(_origin))) {
  res.setHeader('Access-Control-Allow-Origin', _origin);
  res.setHeader('Vary', 'Origin');
}
res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'ERROR', message: 'Method not allowed' });
  }

  const action = (req.query && req.query.action) || (req.body && req.body.action);

  if (action === 'create') return handleCreate(req, res);
  if (action === 'update-lot') return handleUpdateLot(req, res);
  if (action === 'print')  return handlePrint(req, res);
  if (action === 'export') return handleExportCodes(req, res);
  if (action === 'admin-search') return handleAdminSearch(req, res);
  if (action === 'admin-lookup') return handleAdminLookup(req, res);
  if (action === 'stats')  return handleWilayaStats(req, res);
  if (action === 'rekey')  return handleRekey(req, res);
  if (action === 'rekey-status') return handleRekeyStatus(req, res);
  if (action === 'reports') return handleWilayaReports(req, res);
  if (action === 'trend')   return handleWilayaTrend(req, res);
if (action === 'add-codes') return handleAddCodes(req, res);
if (action === 'risk-overview') return handleCounterfeitRiskOverview(req, res);
if (action === 'brand-risk') return handleBrandRiskSummary(req, res);
if (action === 'brand-overview') return handleBrandOverview(req, res);
if (action === 'brand-verifications') return handleBrandVerifications(req, res);
if (action === 'brand-reports') return handleBrandReports(req, res);
if (action === 'brand-set-password') return handleBrandSetPassword(req, res);
if (action === 'brand-has-password') return handleBrandHasPassword(req, res);
if (action === 'link-lots') return handleLinkLots(req, res);
if (action === 'lots-status') return handleListLotsStatus(req, res);
if (action === 'archive-report') return handleArchiveReport(req, res);
if (action === 'risk-review') return handleRecordRiskReview(req, res);
if (action === 'audit-log') return handleAdminAuditLog(req, res);
if (action === 'audit-event') return handleAdminAuditEvent(req, res);
if (action === 'risk-alerts') return handleRiskAlerts(req, res);
if (action === 'risk-alert-read') return handleRiskAlertRead(req, res);
if (action === 'risk-alerts-refresh') return handleRiskAlertsRefresh(req, res);
if (action === 'recovery-generate') return handleRecoveryGenerate(req, res);
if (action === 'recovery-use') return handleRecoveryUse(req, res);

  return res.status(400).json({
    status: 'ERROR',
    message: 'Action invalide. Utilisez ?action=create ou ?action=print'
  });
}

// ============================================================
// ACTION 1: CREATE â€” Ø¥Ù†Ø´Ø§Ø¡ Ø¯ÙØ¹Ø© Ø¬Ø¯ÙŠØ¯Ø©
// ============================================================

// ============================================================
// ACTION: UPDATE-LOT — تعديل معلومات لوط (أدمن أو مالك العلامة)
// ============================================================
function sanitizeUrl(u) {
  const s = String(u || '').trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s.slice(0, 500);
  return null;
}
function showFlag(v) {
  return !(v === false || v === 'false' || v === '0' || v === 0);
}

async function handleUpdateLot(req, res) {
  try {
    const {
      lot, brand, product_name, reference, manufacture_date, expiry_date,
      description, product_image, logo_url, instagram_url, facebook_url, tiktok_url,
      whatsapp, website_url, reorder_url,
      show_whatsapp, show_website_url, show_reorder_url, show_instagram, show_facebook, show_tiktok,
      show_brand, show_product_name, show_logo, show_product_image, show_reference, show_thank_you, show_manufacture_date, show_expiry_date,
      filter_brand,
      access_token
    } = req.body || {};

    if (!lot || !lot.trim()) return res.status(400).json({ status: 'ERROR', message: 'lot obligatoire' });
    if (!brand || !brand.trim()) return res.status(400).json({ status: 'ERROR', message: 'brand obligatoire' });
    if (!access_token) return res.status(401).json({ status: 'ERROR', message: 'غير مصادق عليه' });

    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    }

    const userRes = await fetch(SUPABASE_URL + '/auth/v1/user', {
      headers: { 'apikey': SUPABASE_SERVICE_ROLE_KEY, 'Authorization': 'Bearer ' + access_token }
    });
    if (!userRes.ok) return res.status(401).json({ status: 'ERROR', message: 'Token invalide' });

    const userData = await userRes.json();
    const userId = userData && userData.id;
    const userEmail = String(userData.email || '').toLowerCase();

    // 🔒 S3: جلب كل سجلات اللوت (Pagination) — لا أول صف فقط
    const all = await fetchAllLotRows(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, lot.trim(), 'user_id');
    if (!all.ok) {
      return res.status(all.kind === 'overflow' ? 409 : 500).json({
        status: 'ERROR',
        message: all.kind === 'overflow'
          ? `الدفعة أكبر من الحد المسموح للفحص (${all.limit} سجل)؛ لا يُسمح بالتعديل على نتائج جزئية.`
          : 'تعذّر قراءة اللوت (فشل استعلام)'
      });
    }
    const lotRows = all.rows;
    if (lotRows.length === 0) return res.status(404).json({ status: 'ERROR', message: 'الدفعة غير موجودة' });

    const ownerIds = [...new Set(lotRows.map(r => r.user_id).filter(Boolean))];
    const hasNull = lotRows.some(r => !r.user_id);
    if (ownerIds.length > 1 || (ownerIds.length === 1 && hasNull)) {
      return res.status(409).json({ status: 'ERROR', message: 'الدفعة تحتوي أكواداً بمالكين مختلفين أو غير معروفين؛ يرجى مراجعة الأدمن.' });
    }
    const ownerId = ownerIds.length === 1 ? ownerIds[0] : null;

    const isAdmin = ADMIN_EMAILS.includes(userEmail);
    const isOwner = ownerId && ownerId === userId;
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ status: 'ERROR', message: 'لا تملك صلاحية تعديل هذه الدفعة.' });
    }

    const fields = {
      product_name: product_name && product_name.trim ? product_name.trim() || null : null,
      reference: reference && reference.trim ? reference.trim() || null : null,
      manufacture_date: manufacture_date || null,
      expiry_date: expiry_date || null,
      description: description && description.trim ? description.trim() || null : null,
      product_image: product_image || null,
      logo_url: logo_url || null,
      instagram_url: instagram_url || null,
      facebook_url: facebook_url || null,
      tiktok_url: tiktok_url || null,
      whatsapp: (whatsapp || '').replace(/[^0-9+]/g, '').slice(0, 20) || null,
      website_url: sanitizeUrl(website_url),
      reorder_url: sanitizeUrl(reorder_url),
      show_whatsapp: showFlag(show_whatsapp),
      show_website_url: showFlag(show_website_url),
      show_reorder_url: showFlag(show_reorder_url),
      show_instagram: showFlag(show_instagram),
      show_facebook: showFlag(show_facebook),
      show_tiktok: showFlag(show_tiktok),
      show_brand: showFlag(show_brand),
      show_product_name: showFlag(show_product_name),
      show_logo: showFlag(show_logo),
      show_product_image: showFlag(show_product_image),
      show_reference: showFlag(show_reference),
      show_thank_you: showFlag(show_thank_you),
      show_manufacture_date: showFlag(show_manufacture_date),
      show_expiry_date: showFlag(show_expiry_date)
    };
    if (brand && brand.trim) fields.brand = brand.trim();

    // 🔒 S3: نطاق PATCH — المالك: lot + user_id؛ الأدمن: lot + brand (القديم)
    const filterBrand = String((filter_brand || brand) || '').trim();
    const filter = isAdmin
      ? `lot=eq.${encodeURIComponent(lot.trim())}&brand=eq.${encodeURIComponent(filterBrand)}`
      : `lot=eq.${encodeURIComponent(lot.trim())}&user_id=eq.${encodeURIComponent(userId)}`;

    const updRes = await fetch(`${SUPABASE_URL}/rest/v1/qr_codes?${filter}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(fields)
    });

    if (!updRes.ok) {
      const errText = await updRes.text();
      console.error('update-lot error:', updRes.status, errText.slice(0, 200));
      return res.status(500).json({ status: 'ERROR', message: 'فشل تحديث الدفعة', detail: errText.slice(0, 200) });
    }

    await auditReq(req, 'lot.update', { target_type: 'lot', target_id: (req.body && (req.body.lot || req.body.original_lot || req.body.old_lot)) || null, detail: { fields: Object.keys(req.body || {}).filter(k => !/token|secret|code/i.test(k)).slice(0, 20) } });
    return res.status(200).json({ status: 'OK', message: 'تم تحديث معلومات الدفعة.' });
  } catch (e) {
    console.error('handleUpdateLot error:', e);
    return res.status(500).json({ status: 'ERROR', message: String(e).slice(0, 200) });
  }
}



async function handleCreate(req, res) {
  try {
    const {
      brand, product_name, reference, lot,
      manufacture_date, expiry_date, product_image, logo_url,
      instagram_url, facebook_url, tiktok_url, description,
      whatsapp, website_url, reorder_url,
      show_whatsapp, show_website_url, show_reorder_url, show_instagram, show_facebook, show_tiktok,
      show_brand, show_product_name, show_logo, show_product_image, show_reference, show_thank_you, show_manufacture_date, show_expiry_date,
      quantity, access_token, initial_status, brand_user_id
    } = req.body || {};

    if (!brand || typeof brand !== 'string' || brand.trim() === '') {
      return res.status(400).json({ status: 'ERROR', message: 'Marque obligatoire' });
    }
    const MIN_BATCH = 1;
    const MAX_BATCH = 200000;
    const rawQty = parseInt(quantity, 10) || 0;

    if (!rawQty || rawQty < MIN_BATCH) {
      return res.status(400).json({
        status: 'ERROR',
        message: 'أدخل كمية صحيحة أكبر من صفر',
        minimum: MIN_BATCH
      });
    }

    const qty = Math.min(MAX_BATCH, rawQty);
    if (!access_token) {
      return res.status(401).json({ status: 'ERROR', message: 'غير مصادق عليه' });
    }

    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    }

    const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${access_token}`
      }
    });

    if (!userRes.ok) {
      return res.status(401).json({ status: 'ERROR', message: 'Token invalide' });
    }

    const userData = await userRes.json();
    const userId = userData && userData.id;
    if (!userId) return res.status(401).json({ status: 'ERROR', message: 'Token invalide' });

    const userEmail = String(userData.email || '').toLowerCase();
    const isAdmin = ADMIN_EMAILS.includes(userEmail);
    const svcHeaders = { 'apikey': SUPABASE_SERVICE_ROLE_KEY, 'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` };

    // 🔒 S3: العلامة القانونية للمتصل — فشل القراءة يوقف العملية (500)
    const brandsRes = await fetch(
      `${SUPABASE_URL}/rest/v1/brands?user_id=eq.${encodeURIComponent(userId)}&select=brand_name&limit=1`,
      { headers: svcHeaders }
    );
    if (!brandsRes.ok) return res.status(500).json({ status: 'ERROR', message: 'تعذّر التحقق من العلامة (فشل استعلام)' });
    const brandsRows = await brandsRes.json();
    const callerBrand = (Array.isArray(brandsRows) && brandsRows.length > 0) ? brandsRows[0].brand_name : null;

    let brandUserId = null;
    let finalBrand = null;

    if (isAdmin) {
      if (brand_user_id) {
        const tRes = await fetch(
          `${SUPABASE_URL}/rest/v1/brands?user_id=eq.${encodeURIComponent(brand_user_id)}&select=user_id,brand_name`,
          { headers: svcHeaders }
        );
        if (!tRes.ok) return res.status(500).json({ status: 'ERROR', message: 'تعذّر التحقق من brand_user_id (فشل استعلام)' });
        const tBrands = await tRes.json();
        const tMatch = (tBrands || []).filter(b =>
          (b.brand_name || '').toLowerCase() === brand.trim().toLowerCase()
        );
        if (tMatch.length === 1) { brandUserId = tMatch[0].user_id; finalBrand = tMatch[0].brand_name; }
        else if (tMatch.length === 0) return res.status(400).json({ status: 'ERROR', message: 'brand_user_id لا يملك علامة مطابقة للاسم.' });
        else return res.status(400).json({ status: 'ERROR', message: 'تطابق غير فريد لعلامة هذا المستخدم.' });
      } else {
        const allRes = await fetch(`${SUPABASE_URL}/rest/v1/brands?select=user_id,brand_name`, { headers: svcHeaders });
        if (!allRes.ok) return res.status(500).json({ status: 'ERROR', message: 'تعذّر جلب العلامات (فشل استعلام)' });
        const allBrands = await allRes.json();
        const matches = (allBrands || []).filter(b =>
          (b.brand_name || '').toLowerCase() === brand.trim().toLowerCase()
        );
        if (matches.length === 1) { brandUserId = matches[0].user_id; finalBrand = matches[0].brand_name; }
        else if (matches.length === 0) { brandUserId = null; finalBrand = brand.trim(); }
        else return res.status(400).json({ status: 'ERROR', message: 'اسم العلامة غير فريد؛ حدّد brand_user_id صراحةً.' });
      }
    } else {
      if (!callerBrand) return res.status(403).json({ status: 'ERROR', message: 'لا تملك علامة تجارية مسجلة.' });
      if (callerBrand.toLowerCase() !== brand.trim().toLowerCase()) {
        return res.status(403).json({ status: 'ERROR', message: 'لا تملك صلاحية إنشاء دفعة لهذه العلامة.' });
      }
      brandUserId = userId;
      finalBrand = callerBrand;
    }

    // ✅ التحقق من عدم وجود دفعة بنفس رقم اللوت
    const lotToCheck = lot?.trim();
    if (lotToCheck) {
      const checkRes = await fetch(
        `${SUPABASE_URL}/rest/v1/qr_codes?lot=ilike.${encodeURIComponent(lotToCheck)}&select=id&limit=1`,
        { headers: { 'apikey': SUPABASE_SERVICE_ROLE_KEY, 'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` } }
      );

      if (checkRes.ok) {
        const existing = await checkRes.json();
        if (existing && existing.length > 0) {
          return res.status(400).json({
            status: 'ERROR',
            message: `رقم الدفعة "${lotToCheck}" مستعمل بالفعل. الرجاء اختيار رقم آخر أو حذف الدفعة القديمة أولاً.`
          });
        }
      }
    }

    const codes = [];
    const rows = [];
    const status = (initial_status === 'PENDING') ? 'PENDING' : 'UNUSED';

    for (let i = 0; i < qty; i++) {
      const code = generateSecretCode();
      codes.push(code);
      rows.push({
        secret_code: null,
        secret_code_hash: hashCode(code),
        secret_code_encrypted: encryptCode(code),
        secret_status: status,
        brand: finalBrand,
        user_id: brandUserId,
        product_name: product_name?.trim() || null,
        reference: reference?.trim() || null,
        lot: lot?.trim() || null,
        manufacture_date: manufacture_date || null,
        expiry_date: expiry_date || null,
        product_image: product_image?.trim() || null,
        logo_url: logo_url?.trim() || null,
        instagram_url: instagram_url?.trim() || null,
        facebook_url: facebook_url?.trim() || null,
        tiktok_url: tiktok_url?.trim() || null,
        whatsapp: (whatsapp || '').replace(/[^0-9+]/g, '').slice(0, 20) || null,
        website_url: sanitizeUrl(website_url),
        reorder_url: sanitizeUrl(reorder_url),
        show_whatsapp: showFlag(show_whatsapp),
        show_website_url: showFlag(show_website_url),
        show_reorder_url: showFlag(show_reorder_url),
        show_instagram: showFlag(show_instagram),
        show_facebook: showFlag(show_facebook),
        show_tiktok: showFlag(show_tiktok),
        show_brand: showFlag(show_brand),
        show_product_name: showFlag(show_product_name),
        show_logo: showFlag(show_logo),
        show_product_image: showFlag(show_product_image),
        show_reference: showFlag(show_reference),
        show_thank_you: showFlag(show_thank_you),
        show_manufacture_date: showFlag(show_manufacture_date),
        show_expiry_date: showFlag(show_expiry_date),
        description: description?.trim() || null
      });
    }

    const chunkSize = 500;
    let inserted = 0;

    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const insertRes = await fetch(`${SUPABASE_URL}/rest/v1/qr_codes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_SERVICE_ROLE_KEY,
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify(chunk)
      });

      if (!insertRes.ok) {
        const err = await insertRes.text();
        console.error('Insert error:', err);
        return res.status(500).json({
          status: 'ERROR',
          message: 'Erreur insertion',
          detail: err.slice(0, 300),
          inserted: inserted
        });
      }
inserted += chunk.length;
}

await auditReq(req, 'lot.create', { target_type: 'lot', target_id: lot || null, detail: { inserted, brand: finalBrand || null, initial_status: status } });
return res.status(200).json({
status: 'OK',
inserted: inserted,
      codes: codes,
      lot: lot || null,
      brand: finalBrand,
      initial_status: status
    });

  } catch (error) {
    console.error('Handler error:', error);
    return res.status(500).json({
      status: 'ERROR',
      message: 'Erreur inattendue',
      detail: String(error).slice(0, 300)
    });
  }
}



// ============================================================
// ACTION: ADD-CODES — إضافة أكواد إلى لوت موجود (دون تغيير القديم)
// ============================================================
async function handleAddCodes(req, res) {
  try {
    const { lot, quantity, access_token, initial_status } = req.body || {};
    const lotTrim = String(lot || '').trim();
    const qty = Math.min(200000, parseInt(quantity, 10) || 0);

    if (!lotTrim) return res.status(400).json({ status: 'ERROR', message: 'رقم اللوت مطلوب' });
    if (!qty || qty < 1) return res.status(400).json({ status: 'ERROR', message: 'أدخل كمية صحيحة أكبر من صفر' });
    if (!access_token) return res.status(401).json({ status: 'ERROR', message: 'غير مصادق عليه' });

    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    }

    const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { 'apikey': SUPABASE_SERVICE_ROLE_KEY, 'Authorization': `Bearer ${access_token}` }
    });
    if (!userRes.ok) return res.status(401).json({ status: 'ERROR', message: 'Token invalide' });
    const userData = await userRes.json();
    const userId = userData && userData.id;
    const userEmail = String(userData.email || '').toLowerCase();
    const svcHeaders = { 'apikey': SUPABASE_SERVICE_ROLE_KEY, 'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` };

    // 🔒 S3: جلب كل سجلات اللوت (Pagination) — لا أول صف فقط
    const all = await fetchAllLotRows(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, lotTrim,
      'brand,product_name,reference,manufacture_date,expiry_date,product_image,logo_url,instagram_url,facebook_url,tiktok_url,description,user_id');
    if (!all.ok) {
      return res.status(all.kind === 'overflow' ? 409 : 500).json({
        status: 'ERROR',
        message: all.kind === 'overflow'
          ? `اللوت أكبر من الحد المسموح للفحص (${all.limit} سجل)؛ لا يُسمح بإضافة أكواد على نتائج جزئية.`
          : 'تعذّر قراءة اللوت (فشل استعلام)'
      });
    }
    const lotRows = all.rows;
    if (lotRows.length === 0) return res.status(404).json({ status: 'ERROR', message: `اللوت "${lotTrim}" غير موجود` });

    const ownerIds = [...new Set(lotRows.map(r => r.user_id).filter(Boolean))];
    const hasNull = lotRows.some(r => !r.user_id);
    if (ownerIds.length > 1 || (ownerIds.length === 1 && hasNull)) {
      return res.status(409).json({ status: 'ERROR', message: 'اللوت يحتوي أكواداً بمالكين مختلفين أو غير معروفين؛ يرجى مراجعة الأدمن.' });
    }
    const lotOwnerId = ownerIds.length === 1 ? ownerIds[0] : null;
    const meta = lotRows[0];

    const isAdmin = ADMIN_EMAILS.includes(userEmail);
    const isOwner = lotOwnerId && lotOwnerId === userId;
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ status: 'ERROR', message: 'لا تملك صلاحية الإضافة لهذه العلامة' });
    }

    const status = (initial_status === 'PENDING') ? 'PENDING' : 'UNUSED';
    const rows = [];
    const codes = [];
    for (let i = 0; i < qty; i++) {
      const code = generateSecretCode();
      codes.push(code);
      rows.push({
          secret_code: null,
        secret_code_hash: hashCode(code),
        secret_code_encrypted: encryptCode(code),
        secret_status: status,
        brand: meta.brand || null,
        user_id: meta.user_id || null,
        product_name: meta.product_name || null,
        reference: meta.reference || null,
        lot: lotTrim,
        manufacture_date: meta.manufacture_date || null,
        expiry_date: meta.expiry_date || null,
        product_image: meta.product_image || null,
        logo_url: meta.logo_url || null,
        instagram_url: meta.instagram_url || null,
        facebook_url: meta.facebook_url || null,
        tiktok_url: meta.tiktok_url || null,
        description: meta.description || null
      });
    }

    const chunkSize = 500;
    let inserted = 0;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const insertRes = await fetch(`${SUPABASE_URL}/rest/v1/qr_codes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_SERVICE_ROLE_KEY,
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify(chunk)
      });
      if (!insertRes.ok) {
        const err = await insertRes.text();
        console.error('add-codes insert error:', err);
        return res.status(500).json({ status: 'ERROR', message: 'خطأ في الإدراج', detail: err.slice(0, 300), inserted });
      }
inserted += chunk.length;
}

await auditReq(req, 'lot.add_codes', { target_type: 'lot', target_id: lotTrim || null, detail: { inserted, brand: meta.brand || null, initial_status: status } });
return res.status(200).json({
status: 'OK',
inserted,
      added: inserted,
      codes,
      lot: lotTrim,
      brand: meta.brand || null,
      initial_status: status
    });
  } catch (error) {
    console.error('handleAddCodes error:', error);
    return res.status(500).json({ status: 'ERROR', message: 'خطأ غير متوقع', detail: String(error).slice(0, 300) });
  }
}


// ============================================================
// ACTION 2: PRINT â€” ÙÙƒ ØªØ´ÙÙŠØ± Ø¯ÙØ¹Ø© Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©
// ============================================================
async function handlePrint(req, res) {
  try {
    const { lot, access_token } = req.body || {};

    if (!lot || typeof lot !== 'string' || lot.trim() === '') {
      return res.status(400).json({ status: 'ERROR', message: 'Lot obligatoire' });
    }
    if (!access_token) {
      return res.status(401).json({ status: 'ERROR', message: 'غير مصادق عليه' });
    }

    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    }

    const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${access_token}`
      }
    });

    if (!userRes.ok) {
      return res.status(401).json({ status: 'ERROR', message: 'Token invalide' });
    }

    // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
    // ðŸ”’ ÙØ­Øµ Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ©: Ø§Ù„Ø£Ø¯Ù…Ù† Ø£Ùˆ ØµØ§Ø­Ø¨ Ø§Ù„Ø¯ÙØ¹Ø© ÙÙ‚Ø·
    // Ù‚Ø¨Ù„ Ù‡Ø°Ø§ Ø§Ù„Ø¥ØµÙ„Ø§Ø­ ÙƒØ§Ù† Ø£ÙŠ Ù…Ø³ØªØ®Ø¯Ù… Ù…Ø³Ø¬Ù‘Ù„ ÙŠØ³ØªØ·ÙŠØ¹ Ù‚Ø±Ø§Ø¡Ø© Ø£ÙƒÙˆØ§Ø¯
    // Ø£ÙŠ Ø¯ÙØ¹Ø© Ø¨Ù…Ø¹Ø±ÙØ© Ø±Ù‚Ù…Ù‡Ø§ ÙÙ‚Ø· (ØªØ¬Ø§ÙˆØ² ØµÙ„Ø§Ø­ÙŠØ§Øª / IDOR).
    // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
    const user = await userRes.json();
    const userId = user && user.id;

    if (!userId) {
      return res.status(401).json({ status: 'ERROR', message: 'Token invalide' });
    }

    const svcHeaders = {
      'apikey': SUPABASE_SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
    };
    const cleanLot = lot.trim();

    // 1) Ù‡Ù„ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø£Ø¯Ù…Ù†ØŸ
    let isAdmin = false;
    try {
      const adminRes = await fetch(
        `${SUPABASE_URL}/rest/v1/admins?user_id=eq.${encodeURIComponent(userId)}&select=user_id`,
        { headers: svcHeaders }
      );
      if (adminRes.ok) {
        const admins = await adminRes.json();
        if (Array.isArray(admins) && admins.length > 0) isAdmin = true;
      }
    } catch (e) {
      console.warn('print: admins check failed', e);
    }

    if (!isAdmin) {
      const email = String(user.email || '').toLowerCase().trim();
      if (email && ADMIN_EMAILS.includes(email)) isAdmin = true;
    }

    // 2) Ø¥Ù† Ù„Ù… ÙŠÙƒÙ† Ø£Ø¯Ù…Ù† â†’ ÙŠØ¬Ø¨ Ø£Ù† ØªÙƒÙˆÙ† Ø§Ù„Ø¯ÙØ¹Ø© Ù…Ù…Ù„ÙˆÙƒØ© Ù„Ù‡
    if (!isAdmin) {
      const ownRes = await fetch(
        `${SUPABASE_URL}/rest/v1/qr_codes?lot=eq.${encodeURIComponent(cleanLot)}&select=user_id&limit=1`,
        { headers: svcHeaders }
      );

      if (!ownRes.ok) {
        return res.status(500).json({ status: 'ERROR', message: 'خطأ في التحقق' });
      }

      const own = await ownRes.json();
      const ownerId = Array.isArray(own) && own.length > 0 ? own[0].user_id : null;

      if (!ownerId || ownerId !== userId) {
        return res.status(403).json({
          status: 'ERROR',
          message: 'رفض الوصول: هذه الدفعة لا تخصّك'
        });
      }
    }

    // Supabase ÙŠØ¹ÙŠØ¯ 1000 ØµÙ ÙƒØ­Ø¯ Ø£Ù‚ØµÙ‰ â€” Ù†Ù‚Ø±Ø£ Ø§Ù„Ù„ÙˆØª Ø¹Ù„Ù‰ ØµÙØ­Ø§Øª Ø­ØªÙ‰ Ø§Ù„Ù†Ù‡Ø§ÙŠØ©
    const PAGE_SIZE = 1000;
    const HARD_CAP = 25000;
    let rows = [];
    let offset = 0;

    while (true) {
      const pageRes = await fetch(
        `${SUPABASE_URL}/rest/v1/qr_codes?lot=eq.${encodeURIComponent(cleanLot)}` +
        `&select=id,secret_code_encrypted,secret_status,brand,product_name,reference,manufacture_date,expiry_date,logo_url,created_at` +
        `&order=created_at.asc,id.asc&limit=${PAGE_SIZE}&offset=${offset}`,
        {
          headers: {
            'apikey': SUPABASE_SERVICE_ROLE_KEY,
            'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
          }
        }
      );

      if (!pageRes.ok) {
        const err = await pageRes.text();
        console.error('Fetch error:', err);
        return res.status(500).json({ status: 'ERROR', message: 'Erreur rÃ©cupÃ©ration' });
      }

      const batch = await pageRes.json();

      if (!Array.isArray(batch) || batch.length === 0) break;
      rows = rows.concat(batch);
      offset += batch.length;

      if (batch.length < PAGE_SIZE) break;
      if (rows.length >= HARD_CAP) break;
    }

    if (!rows.length) {
      return res.status(404).json({ status: 'ERROR', message: 'Aucun code trouvÃ©' });
    }

    const codes = [];
    const decryptionErrors = [];

    for (const row of rows) {
      try {
        let code = null;

        if (row.secret_code_encrypted) {
          code = decryptCode(row.secret_code_encrypted);
        } else {
          // S4: no plaintext fallback; a row without encrypted payload cannot be printed.
          decryptionErrors.push({ id: row.id, error: 'missing_encrypted_code' });
        }

        if (code) {
          codes.push({
            id: row.id,
            code: code,
            status: row.secret_status
          });
        }
      } catch (e) {
        decryptionErrors.push({ id: row.id, error: String(e).slice(0, 100) });
      }
    }

    const ip = getClientIp(req) || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';

    fetch(`${SUPABASE_URL}/rest/v1/qr_print_logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        lot: lot.trim(),
        count: codes.length,
        ip: ip,
        user_agent: userAgent
      })
    }).catch(err => console.error('Log error:', err));

const first = rows[0];

await auditReq(req, 'codes.print', { target_type: 'lot', target_id: lot.trim(), detail: { count: codes.length } });
return res.status(200).json({
status: 'OK',
lot: lot.trim(),
      brand: first.brand || 'MARQUE',
      product_name: first.product_name || null,
      reference: first.reference || null,
      logo_url: first.logo_url || null,
      count: codes.length,
      codes: codes,
      decryptionErrors: decryptionErrors.length > 0 ? decryptionErrors : undefined
    });

  } catch (error) {
    console.error('Handler error:', error);
    return res.status(500).json({
      status: 'ERROR',
      message: 'Erreur inattendue',
      detail: String(error).slice(0, 300)
    });
  }
}

// ============================================================
// ACTION 3: EXPORT â€” ØªØµØ¯ÙŠØ± ÙƒÙ„ Ø§Ù„Ø£ÙƒÙˆØ§Ø¯ (Ù„Ù„Ø£Ø¯Ù…Ù† ÙÙ‚Ø·)
// ============================================================
// ÙŠÙØ±Ø¬Ø¹ secret_code Ø§Ù„ØµØ±ÙŠØ­ Ù…Ø¹ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¯ÙØ¹Ø©ØŒ Ù„ØªØµØ¯ÙŠØ±Ù‡Ø§ Excel Ù…Ù† Ù„ÙˆØ­Ø© Ø§Ù„ØªØ­ÙƒÙ….
// Ø§Ù„ÙØ­Øµ Ù‡Ù†Ø§ ÙÙŠ Ø§Ù„Ø³ÙŠØ±ÙØ± (Ø¬Ø¯ÙˆÙ„ admins Ø«Ù… ADMIN_EMAILS) Ù…Ø¹ service_roleØŒ
// ÙÙ„Ø§ ÙŠØ¹ØªÙ…Ø¯ Ø£Ù…Ù†Ù Ø§Ù„Ø£ÙƒÙˆØ§Ø¯ Ø¹Ù„Ù‰ Ø³ÙŠØ§Ø³Ø§Øª RLS ÙÙŠ Ø§Ù„Ù‚Ø§Ø¹Ø¯Ø©.
//
//   POST /api/batch-manager?action=export
//   { access_token, q?, status?, dateFrom?, dateTo?, limit? }

const EXPORT_PAGE_SIZE = 1000;   // Ø³Ù‚Ù Supabase Ù„ÙƒÙ„ Ø·Ù„Ø¨
const EXPORT_MAX_ROWS = 10000;   // Ø³Ù‚Ù Ø§Ù„ØªØµØ¯ÙŠØ± Ø§Ù„ÙˆØ§Ø­Ø¯
const EXPORT_STATUSES = ['PENDING', 'UNUSED', 'USED', 'DISABLED', 'EXPIRED'];
const EXPORT_COLUMNS = [
  'id', 'secret_code_encrypted', 'brand', 'product_name', 'reference', 'lot',
  'secret_status', 'created_at', 'shop_name', 'is_shop_lot', 'product_price'
].join(',');

// ØªÙ†Ø¸ÙŠÙ Ù†Øµ Ø§Ù„Ø¨Ø­Ø« Ù…Ù† Ù…Ø­Ø§Ø±Ù ØªÙÙØ³Ø¯ ØµÙŠØ§ØºØ© ÙÙ„ØªØ± PostgREST (or=(...) )
function sanitizeExportTerm(value) {
return String(value || '')
.replace(/[^\p{L}\p{N}\s._-]/gu, ' ')
.replace(/\s+/g, ' ')
.trim()
.slice(0, 100);
}

// ÙŠØªØ­Ù‚Ù‚ Ø£Ù† ØµØ§Ø­Ø¨ Ø§Ù„ØªÙˆÙƒÙ† Ø£Ø¯Ù…Ù† ÙØ¹Ù„Ø§Ù‹
// S4-21 — server-side denied-access audit (fire-and-forget; no secrets).
async function logDeniedAccess(req, reason, SUPABASE_URL, SERVICE_KEY, actor) {
  try {
    if (!SUPABASE_URL || !SERVICE_KEY) return;
    const h = req.headers || {};
    const attempted = (req.query && req.query.action) || (req.body && req.body.action) || null;
    const ip = String(h['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 80) || null;
    const ua = String(h['user-agent'] || '').slice(0, 300) || null;
    const NIL = '00000000-0000-0000-0000-000000000000';
    await fetch(`${SUPABASE_URL}/rest/v1/admin_audit_log`, { method: 'POST', headers: { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' }, body: JSON.stringify({ admin_user_id: actor || NIL, action: 'security.access.denied', api_action: attempted ? String(attempted).slice(0, 100) : null, target_type: 'admin_api', target_id: null, result: 'FAILURE', ip, user_agent: ua, source: 'api', detail: { reason: String(reason || '').slice(0, 80) } }) });
  } catch (e) { /* never break the request on audit failure */ }
}

// S4-22 — MFA enforcement helpers (safe: only enforce when a verified TOTP factor is present and AAL is known as non-AAL2).
function hasVerifiedTotpFactor(user) {
  const f = (user && user.factors) || [];
  return Array.isArray(f) && f.some(x => x.status === 'verified' && (x.factor_type === 'totp' || x.type === 'totp'));
}
function aalOf(token) {
  try {
    const p = String(token || '').split('.')[1]; if (!p) return null;
    const b = Buffer.from(p, 'base64url').toString('utf8'); const claims = JSON.parse(b);
    return (typeof claims.aal === 'string') ? claims.aal : null;
  } catch (e) { return null; }
}

async function requireAdminToken(req, SUPABASE_URL, SERVICE_KEY, skipMfa = false) {
  const raw = req.headers.authorization || (req.body && req.body.access_token) || '';
  const token = String(raw).replace(/^Bearer\s+/i, '').trim();

  if (!token) { await logDeniedAccess(req, 'missing_token', SUPABASE_URL, SERVICE_KEY, null); return { ok: false, code: 401, message: 'غير مصادق عليه' }; }

  let user;
  try {
    const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${token}` }
    });
    if (!userRes.ok) { await logDeniedAccess(req, 'invalid_token', SUPABASE_URL, SERVICE_KEY, null); return { ok: false, code: 401, message: 'Token invalide' }; }
    user = await userRes.json();
  } catch (e) {
    console.error('export: user lookup failed', e);
    await logDeniedAccess(req, 'auth_lookup_failed', SUPABASE_URL, SERVICE_KEY, null);
    return { ok: false, code: 401, message: 'Token invalide' };
  }

  if (!user || !user.id) { await logDeniedAccess(req, 'invalid_token', SUPABASE_URL, SERVICE_KEY, null); return { ok: false, code: 401, message: 'Token invalide' }; }

  const svc = { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}` };

  const mfaEnforced = !skipMfa && hasVerifiedTotpFactor(user) && aalOf(token) !== 'aal2';

  // 1) Ø¬Ø¯ÙˆÙ„ admins
  try {
    const adminRes = await fetch(
      `${SUPABASE_URL}/rest/v1/admins?user_id=eq.${encodeURIComponent(user.id)}&select=user_id`,
      { headers: svc }
    );
    if (adminRes.ok) {
      const rows = await adminRes.json();
      if (Array.isArray(rows) && rows.length > 0) {
        if (mfaEnforced) { await logDeniedAccess(req, 'mfa_required', SUPABASE_URL, SERVICE_KEY, user.id); return { ok: false, code: 403, message: 'MFA requise (AAL2)' }; }
        return { ok: true, user };
      }
    }
  } catch (e) {
    console.warn('export: admins check failed', e);
  }

  // 2) Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ©
  const email = String(user.email || '').toLowerCase().trim();
  if (email && ADMIN_EMAILS.includes(email)) {
    if (mfaEnforced) { await logDeniedAccess(req, 'mfa_required', SUPABASE_URL, SERVICE_KEY, user.id); return { ok: false, code: 403, message: 'MFA requise (AAL2)' }; }
    return { ok: true, user };
  }

  await logDeniedAccess(req, 'forbidden_not_admin', SUPABASE_URL, SERVICE_KEY, user.id);
  return { ok: false, code: 403, message: 'رفض الوصول' };
}

// ============================================================
// S4-23 — Recovery Codes (break-glass: disable MFA). Codes are shown once and stored only as sha256.
// ============================================================
async function serverAudit(req, SUPABASE_URL, SERVICE_KEY, adminUserId, action, result, detail) {
  try {
    if (!SUPABASE_URL || !SERVICE_KEY) return;
    const h = req.headers || {};
    const ip = String(h['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 80) || null;
    const ua = String(h['user-agent'] || '').slice(0, 300) || null;
    await fetch(`${SUPABASE_URL}/rest/v1/admin_audit_log`, { method: 'POST', headers: { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' }, body: JSON.stringify({ admin_user_id: adminUserId, action, api_action: null, target_type: 'admin', target_id: null, result, ip, user_agent: ua, source: 'api', detail: detail || {} }) });
  } catch (e) { /* audit must not break the flow */ }
}

function normalizeRecoveryCode(v) {
  return String(v || '').replace(/[^0-9a-fA-F]/g, '').toLowerCase();
}

async function handleRecoveryGenerate(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok) return res.status(auth.code || 401).json({ status: 'ERROR', message: auth.message });
    const COUNT = 10;
    const codes = []; const rows = [];
    for (let i = 0; i < COUNT; i++) {
      const raw = randomBytes(10).toString('hex'); // 20 hex chars, 80 bits
      codes.push(raw.match(/.{1,4}/g).join('-'));
      rows.push({ admin_user_id: auth.user.id, code_hash: createHash('sha256').update(raw).digest('hex') });
    }
    const svc = { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' };
    // Revoke any previous unused codes so only the newest set is valid.
    await fetch(`${SUPABASE_URL}/rest/v1/admin_recovery_codes?admin_user_id=eq.${encodeURIComponent(auth.user.id)}&used_at=is.null`, { method: 'PATCH', headers: svc, body: JSON.stringify({ revoked: true }) });
    const ins = await fetch(`${SUPABASE_URL}/rest/v1/admin_recovery_codes`, { method: 'POST', headers: svc, body: JSON.stringify(rows) });
    if (!ins.ok) { console.error('recovery generate insert failed:', ins.status); return res.status(502).json({ status: 'ERROR', message: 'Enregistrement impossible' }); }
    await serverAudit(req, SUPABASE_URL, SERVICE_KEY, auth.user.id, 'auth.recovery.generated', 'SUCCESS', { count: COUNT });
    // Codes returned once, never stored in plaintext or logged.
    return res.status(200).json({ status: 'OK', codes });
  } catch (e) { console.error('handleRecoveryGenerate error:', e); return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' }); }
}

async function handleRecoveryUse(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    // skipMfa=true: an AAL1 admin (locked out of MFA) must still be able to redeem a recovery code.
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY, true);
    if (!auth.ok) return res.status(auth.code || 401).json({ status: 'ERROR', message: auth.message });
    const code = normalizeRecoveryCode((req.body && req.body.code) || '');
    if (!/^[0-9a-f]{20}$/.test(code)) return res.status(400).json({ status: 'ERROR', message: 'Code invalide' });
    const hash = createHash('sha256').update(code).digest('hex');
    const svc = { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' };
    // Atomically consume: only an unused, unrevoked code for this admin can be marked used.
    const consume = await fetch(`${SUPABASE_URL}/rest/v1/admin_recovery_codes?admin_user_id=eq.${encodeURIComponent(auth.user.id)}&code_hash=eq.${hash}&used_at=is.null&revoked=is.false`, { method: 'PATCH', headers: { ...svc, 'Prefer': 'return=representation' }, body: JSON.stringify({ used_at: new Date().toISOString() }) });
    const consumed = consume.ok ? await consume.json() : [];
    if (!consume.ok || !Array.isArray(consumed) || consumed.length === 0) {
      await serverAudit(req, SUPABASE_URL, SERVICE_KEY, auth.user.id, 'auth.recovery.failed', 'FAILURE', { reason: 'invalid_or_used' });
      return res.status(403).json({ status: 'ERROR', message: 'Code invalide ou déjà utilisé' });
    }
    // Disable all verified TOTP factors for this admin (break-glass).
    const fRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${auth.user.id}/factors`, { headers: { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}` } });
    const factors = fRes.ok ? await fRes.json() : [];
    let disabled = 0;
    for (const f of (Array.isArray(factors) ? factors : [])) {
      if (f.status === 'verified' && (f.factor_type === 'totp' || f.type === 'totp')) {
        const del = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${auth.user.id}/factors/${f.id}`, { method: 'DELETE', headers: { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}` } });
        if (del.ok) disabled++;
      }
    }
    await serverAudit(req, SUPABASE_URL, SERVICE_KEY, auth.user.id, 'auth.recovery.used', 'SUCCESS', { factors_disabled: disabled });
    return res.status(200).json({ status: 'OK', mfa_disabled: true, factors_disabled: disabled });
  } catch (e) { console.error('handleRecoveryUse error:', e); return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' }); }
}

async function handleExportCodes(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    }

    // ðŸ”’ Ø§Ù„Ø£Ø¯Ù…Ù† ÙÙ‚Ø·
    const auth = await requireAdminToken(req, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    if (!auth.ok) {
      return res.status(auth.code).json({ status: 'ERROR', message: auth.message });
    }

    const body = req.body || {};
    const limitRaw = parseInt(body.limit, 10);
    const limit = Math.min(EXPORT_MAX_ROWS, Math.max(1, Number.isFinite(limitRaw) ? limitRaw : EXPORT_MAX_ROWS));

    const filters = [];

    const term = sanitizeExportTerm(body.q);
    if (term) {
      const p = `*${term}*`;
      const orParts = [
        `brand.ilike.${p}`,
        `product_name.ilike.${p}`,
        `lot.ilike.${p}`,
        `reference.ilike.${p}`
      ];
      // Ø¨Ø­Ø« Ø¨ÙƒÙˆØ¯ ÙƒØ§Ù…Ù„ (7 Ù…Ø­Ø§Ø±Ù) â†’ Ø¹Ø¨Ø± Ø§Ù„Ø¨ØµÙ…Ø©ØŒ Ø¨Ù„Ø§ Ø§Ù„Ø­Ø§Ø¬Ø© Ù„Ù„Ù†Øµ Ø§Ù„ØµØ±ÙŠØ­
      const codeCandidate = term.replace(/\s+/g, '').toUpperCase();
      if (/^[A-Z0-9]{7}$/.test(codeCandidate)) {
        orParts.push(`secret_code_hash.eq.${hashCode(codeCandidate)}`);
      }
      filters.push('or=(' + orParts.join(',') + ')');
    }

    const status = String(body.status || '').toUpperCase().trim();
    if (status && EXPORT_STATUSES.includes(status)) {
      filters.push(`secret_status=eq.${status}`);
    }

    if (body.dateFrom) {
      const d = new Date(body.dateFrom);
      if (!isNaN(d.getTime())) filters.push(`created_at=gte.${d.toISOString()}`);
    }

    if (body.dateTo) {
      const d = new Date(body.dateTo);
      if (!isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        filters.push(`created_at=lte.${d.toISOString()}`);
      }
    }

    const filterQuery = filters.length ? '&' + filters.join('&') : '';
    const svc = { 'apikey': SUPABASE_SERVICE_ROLE_KEY, 'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` };

    const rows = [];
    let offset = 0;

    while (rows.length < limit) {
      const pageSize = Math.min(EXPORT_PAGE_SIZE, limit - rows.length);
      const url = `${SUPABASE_URL}/rest/v1/qr_codes?select=${EXPORT_COLUMNS}`
        + `${filterQuery}&order=created_at.desc&limit=${pageSize}&offset=${offset}`;

      const r = await fetch(url, { headers: svc });

      if (!r.ok) {
        const errText = await r.text();
        console.error('export: query failed', r.status, errText);
        return res.status(500).json({ status: 'ERROR', message: 'Erreur serveur' });
      }

      const batch = await r.json();
      if (!Array.isArray(batch) || batch.length === 0) break;

      rows.push(...batch);
      offset += batch.length;

      if (batch.length < pageSize) break; // Ø¢Ø®Ø± ØµÙØ­Ø©
    }

    // ÙÙƒÙ‘ Ø§Ù„ØªØ´ÙÙŠØ± Ø¹Ù„Ù‰ Ø§Ù„Ø³ÙŠØ±ÙØ± â€” Ø§Ù„Ù†Øµ Ø§Ù„ØµØ±ÙŠØ­ Ù„Ø§ ÙŠØ¹ÙˆØ¯ Ù…Ø®Ø²Ù‘Ù†Ø§Ù‹ ÙÙŠ Ø§Ù„Ù‚Ø§Ø¹Ø¯Ø©
    const outRows = rows.map((r) => {
      let plain = null;
      if (r.secret_code_encrypted) {
        try { plain = decryptCode(r.secret_code_encrypted); } catch (e) { plain = null; }
      }
      // S4: no plaintext fallback; export decodes only the encrypted payload.
      const copy = Object.assign({}, r);
      delete copy.secret_code_encrypted;
      copy.secret_code = plain;
  return copy;
});

await auditReq(req, 'codes.export', { target_type: 'export', target_id: null, detail: { rows: outRows.length, truncated: outRows.length >= limit, filters_present: !!(req.body && (req.body.q || req.body.status || req.body.dateFrom || req.body.dateTo)) } });
return res.status(200).json({
status: 'OK',
count: outRows.length,
      truncated: outRows.length >= limit,
      rows: outRows
    });

  } catch (error) {
    console.error('handleExportCodes error:', error);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}

// ============================================================
// S4-1: Admin-only search / lookup — never returns the full code.
//   POST /api/batch-manager?action=admin-search
//     { access_token, q?, status?, dateFrom?, dateTo?, limit? }
//   POST /api/batch-manager?action=admin-lookup
//     { access_token, code }
//
// Search reads non-secret metadata + secret_code_encrypted only; the masked
// display value is decrypted server-side. Full codes remain available only via
// the existing admin print/export endpoints (labels/Excel), unchanged.
// ============================================================

const ADMIN_SEARCH_DEFAULT_LIMIT = 100;
const ADMIN_SEARCH_MAX_LIMIT = 1000;
const ADMIN_SEARCH_COLUMNS = [
  'id', 'brand', 'lot', 'reference', 'product_name', 'secret_status', 'created_at', 'secret_code_encrypted'
].join(',');

function adminDisplayMask(row) {
  if (!row || !row.secret_code_encrypted) return null;
  try {
    return maskCode(decryptCode(row.secret_code_encrypted));
  } catch (e) {
    // Never fail the whole search/list because one legacy row cannot be decrypted.
    return null;
  }
}

function adminSearchRow(row) {
  return {
    id: row.id,
    brand: row.brand || null,
    lot: row.lot || null,
    reference: row.reference || null,
    product_name: row.product_name || null,
    secret_status: row.secret_status || null,
    created_at: row.created_at || null,
    masked_code: adminDisplayMask(row)
  };
}

function adminSearchFilters(body) {
  const filters = [];
  const term = sanitizeExportTerm(body.q);
  if (term) {
    const p = `*${term}*`;
    const orParts = [
      `brand.ilike.${p}`,
      `product_name.ilike.${p}`,
      `lot.ilike.${p}`,
      `reference.ilike.${p}`
    ];
    // Full 7-character code => lookup by hash; the old ilike-on-secret_code is gone.
    const codeCandidate = term.replace(/\s+/g, '').toUpperCase();
    if (/^[A-Z0-9]{7}$/.test(codeCandidate)) {
      orParts.push(`secret_code_hash.eq.${hashCode(codeCandidate)}`);
    }
    filters.push('or=(' + orParts.join(',') + ')');
  }

  const status = String(body.status || '').toUpperCase().trim();
  if (status && EXPORT_STATUSES.includes(status)) filters.push(`secret_status=eq.${status}`);

  if (body.dateFrom) {
    const d = new Date(body.dateFrom);
    if (!isNaN(d.getTime())) filters.push(`created_at=gte.${d.toISOString()}`);
  }
  if (body.dateTo) {
    const d = new Date(body.dateTo);
    if (!isNaN(d.getTime())) {
      d.setHours(23, 59, 59, 999);
      filters.push(`created_at=lte.${d.toISOString()}`);
    }
  }
  return filters;
}

async function handleAdminSearch(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    }

    const auth = await requireAdminToken(req, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    if (!auth.ok) return res.status(auth.code).json({ status: 'ERROR', message: auth.message });

    const body = req.body || {};
    const limitRaw = parseInt(body.limit, 10);
    const limit = Math.min(
      ADMIN_SEARCH_MAX_LIMIT,
      Math.max(1, Number.isFinite(limitRaw) ? limitRaw : ADMIN_SEARCH_DEFAULT_LIMIT)
    );
    const filters = adminSearchFilters(body);
    const query = filters.length ? '&' + filters.join('&') : '';
    const svc = { 'apikey': SUPABASE_SERVICE_ROLE_KEY, 'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` };

    const url = `${SUPABASE_URL}/rest/v1/qr_codes?select=${ADMIN_SEARCH_COLUMNS}${query}&order=created_at.desc&limit=${limit}`;
    const r = await fetch(url, { headers: svc });
    if (!r.ok) {
      const errText = await r.text();
      console.error('admin-search: query failed', r.status, errText);
      return res.status(500).json({ status: 'ERROR', message: 'Erreur serveur' });
    }
    const raw = await r.json();
    const rows = Array.isArray(raw) ? raw.map(adminSearchRow) : [];
    return res.status(200).json({ status: 'OK', count: rows.length, limit, rows });
  } catch (error) {
    console.error('handleAdminSearch error:', error);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}

async function handleAdminLookup(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    }

    const auth = await requireAdminToken(req, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    if (!auth.ok) return res.status(auth.code).json({ status: 'ERROR', message: auth.message });

    const body = req.body || {};
    const code = String(body.code || '').replace(/[\s-]/g, '').toUpperCase();
    if (!/^[A-Z0-9]{7}$/.test(code)) {
      return res.status(400).json({ status: 'ERROR', message: 'Code invalide' });
    }

    const svc = { 'apikey': SUPABASE_SERVICE_ROLE_KEY, 'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` };
    const url = `${SUPABASE_URL}/rest/v1/qr_codes?secret_code_hash=eq.${hashCode(code)}&select=${ADMIN_SEARCH_COLUMNS}&limit=1`;
    const r = await fetch(url, { headers: svc });
    if (!r.ok) {
      const errText = await r.text();
      console.error('admin-lookup: query failed', r.status, errText);
      return res.status(500).json({ status: 'ERROR', message: 'Erreur serveur' });
    }
    const raw = await r.json();
    const found = Array.isArray(raw) && raw.length > 0;
    return res.status(200).json({ status: 'OK', found, row: found ? adminSearchRow(raw[0]) : null });
  } catch (error) {
    console.error('handleAdminLookup error:', error);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}

// ============================================================
// ACTION: STATS â€” Ø¥Ø­ØµØ§Ø¡Ø§Øª Ø§Ù„ÙˆÙ„Ø§ÙŠØ§Øª
//   Ø§Ù„Ø£Ø¯Ù…Ù†: ÙƒÙ„ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Â· Ø§Ù„Ø¹Ù„Ø§Ù…Ø©: Ø¨ÙŠØ§Ù†Ø§ØªÙ‡Ø§ ÙÙ‚Ø· (ØªÙØ±Ø¶Ù‡Ø§ Ø§Ù„Ø¯Ø§Ù„Ø©)
// ============================================================


// ============================================================
// ACTION: STATS — إحصائيات الولايات (قراءة مباشرة من qr_verifications)
// ============================================================

// ── خريطة اسم الولاية → الرمز (مطابقة لـ verify.js) ──
const WILAYA_NAME_TO_CODE = {
  "أدرار": "01",
  "الشلف": "02",
  "الأغواط": "03",
  "أم البواقي": "04",
  "باتنة": "05",
  "بجاية": "06",
  "بسكرة": "07",
  "بشار": "08",
  "البليدة": "09",
  "البويرة": "10",
  "تمنراست": "11",
  "تبسة": "12",
  "تلمسان": "13",
  "تيارت": "14",
  "تيزي وزو": "15",
  "الجزائر": "16",
  "الجلفة": "17",
  "جيجل": "18",
  "سطيف": "19",
  "سعيدة": "20",
  "سكيكدة": "21",
  "سيدي بلعباس": "22",
  "عنابة": "23",
  "قالمة": "24",
  "قسنطينة": "25",
  "المدية": "26",
  "مستغانم": "27",
  "المسيلة": "28",
  "معسكر": "29",
  "ورقلة": "30",
  "وهران": "31",
  "البيض": "32",
  "إليزي": "33",
  "برج بوعريريج": "34",
  "بومرداس": "35",
  "الطارف": "36",
  "تندوف": "37",
  "تيسمسيلت": "38",
  "الوادي": "39",
  "خنشلة": "40",
  "سوق أهراس": "41",
  "تيبازة": "42",
  "ميلة": "43",
  "عين الدفلى": "44",
  "النعامة": "45",
  "عين تموشنت": "46",
  "غرداية": "47",
  "غليزان": "48",
  "تيميمون": "49",
  "برج باجي مختار": "50",
  "أولاد جلال": "51",
  "بني عباس": "52",
  "عين صالح": "53",
  "عين قزام": "54",
  "تقرت": "55",
  "جانت": "56",
  "المغير": "57",
  "المنيعة": "58"
};

function normW(s) {
  return String(s || "").replace(/[\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
}
const WILAYA_NORM_TO_CODE = {};
for (const k in WILAYA_NAME_TO_CODE) WILAYA_NORM_TO_CODE[normW(k)] = WILAYA_NAME_TO_CODE[k];

function resolveWilayaCode(city) {
  const c = String(city || "").trim();
  const m = c.match(/^(\d{2})\s*[-–]\s*/);
  if (m) return m[1];
  return WILAYA_NORM_TO_CODE[normW(c)] || null;
}

// ============================================================
// S5-01: لوحة العلامة التجارية — قراءة فقط (Overview / Verifications / Reports)
// عزل البيانات يُفرض من جهة الخادم: الرمز → userId + أسماء العلامة المرتبطة بأكوادها.
// لا تُعاد أي أسرار (أكواد، hashes، IP، user_agent) في الاستجابات.
// ============================================================
async function resolveBrandContext(token) {
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let brandName = '';
  let userId = '';
  try {
    const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${token}` } });
    if (u.ok) {
      const ud = await u.json();
      brandName = String((ud.user_metadata && ud.user_metadata.brand_name) || '').trim();
      userId = String(ud.id || '');
    }
  } catch (e) { /* ignore */ }
  return resolveBrandContextFromUser(userId, brandName);
}

async function resolveBrandContextFromUser(userId, brandName) {
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  brandName = String(brandName || '').trim();
  const aliases = new Set([norm(brandName)]);
  const ownedLots = new Set();
  if (userId) {
    try {
      const h = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` };
      const bres = await fetch(`${SUPABASE_URL}/rest/v1/brands?user_id=eq.${encodeURIComponent(userId)}&select=brand_name&limit=1`, { headers: h });
      if (bres.ok) {
        const b = await bres.json();
        if (b && b[0] && b[0].brand_name) aliases.add(norm(b[0].brand_name));
      }
      let offset = 0;
      while (offset < 100000) {
        const cres = await fetch(`${SUPABASE_URL}/rest/v1/qr_codes?user_id=eq.${encodeURIComponent(userId)}&select=brand,lot&limit=1000&offset=${offset}`, { headers: h });
        if (!cres.ok) break;
        const cs = await cres.json();
        if (!Array.isArray(cs) || cs.length === 0) break;
        cs.forEach((c) => {
          if (c && c.brand) aliases.add(norm(c.brand));
          if (c && c.lot) ownedLots.add(norm(c.lot));
        });
        if (cs.length < 1000) break;
        offset += 1000;
      }
    } catch (e) { /* ignore */ }
  }
  return { userId, brandName, aliases, ownedLots, norm };
}

const S5_VERIFY_SAFE_COLS = 'id,result,brand,product_name,lot,city,country,created_at,user_id';
const S5_REPORT_SAFE_COLS = 'id,wilaya,status,created_at,product_brand,product_name,product_image,comment,product_description,ai_analyzed,user_id';

function s5Bucket(d, period) {
  const dt = new Date(d);
  if (!isNaN(dt.getTime())) {
    if (period === '365') {
      const start = new Date(dt.getTime());
      const day = (dt.getDay() + 6) % 7;
      start.setDate(start.getDate() - day);
      return start.toISOString().slice(0, 10);
    }
    if (period === 'all') return dt.toISOString().slice(0, 7);
    return dt.toISOString().slice(0, 10);
  }
  return '';
}

async function fetchBrandRows(SUPABASE_URL, SERVICE_KEY) {
  const h = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` };
  async function fetchAll(table, cols) {
    const rows = [];
    let offset = 0;
    while (offset < 500000) {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=${cols}&limit=1000&offset=${offset}`, { headers: h });
      if (!r.ok) break;
      const page = await r.json();
      if (!Array.isArray(page) || page.length === 0) break;
      rows.push(...page);
      if (page.length < 1000) break;
      offset += 1000;
    }
    return rows;
  }
  const [verifications, reports] = await Promise.all([
    fetchAll('qr_verifications', S5_VERIFY_SAFE_COLS),
    fetchAll('fake_reports', S5_REPORT_SAFE_COLS)
  ]);
  return { verifications, reports };
}

async function fetchBrandLotMeta(SUPABASE_URL, SERVICE_KEY, userId) {
  // خريطة lot → (product_name, product_image, logo_url) من أكواد العلامة نفسها فقط
  const map = {};
  if (!userId) return map;
  const h = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` };
  let offset = 0;
  while (offset < 100000) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/qr_codes?user_id=eq.${encodeURIComponent(userId)}&select=lot,product_name,product_image,logo_url&limit=1000&offset=${offset}`, { headers: h });
    if (!r.ok) break;
    const rows = await r.json();
    if (!Array.isArray(rows) || rows.length === 0) break;
    rows.forEach((c) => {
      const lot = String(c.lot || '');
      if (!lot) return;
      if (!map[lot]) map[lot] = { product_name: null, product_image: null, logo_url: null };
      if (c.product_name && !map[lot].product_name) map[lot].product_name = c.product_name;
      if (c.product_image && !map[lot].product_image) map[lot].product_image = c.product_image;
      if (c.logo_url && !map[lot].logo_url) map[lot].logo_url = c.logo_url;
    });
    if (rows.length < 1000) break;
    offset += 1000;
  }
  return map;
}

function filterBrandRows(ctx, verifications, reports) {
  const vrows = (verifications || []).filter((r) => (r.user_id && String(r.user_id) === ctx.userId) || (ctx.ownedLots && ctx.ownedLots.has(ctx.norm(r.lot))));
  const rrows = (reports || []).filter((r) => ctx.aliases.has(ctx.norm(r.product_brand)) || (r.user_id && String(r.user_id) === ctx.userId));
  return { vrows, rrows };
}

function computeBrandOverviewData(ctx, verifications, reports, period) {
  const { vrows, rrows } = filterBrandRows(ctx, verifications, reports);
  const counts = {
    total_verifications: vrows.length,
    original: vrows.filter((r) => r.result === 'ORIGINAL').length,
    used: vrows.filter((r) => r.result === 'USED').length,
    not_found: vrows.filter((r) => r.result !== 'ORIGINAL' && r.result !== 'USED').length,
    total_reports: rrows.length,
    new_reports: rrows.filter((r) => r.status === 'NEW').length,
    under_review: rrows.filter((r) => r.status === 'NEW' && r.ai_analyzed === true).length,
    archived_reports: rrows.filter((r) => r.status !== 'NEW').length
  };
  const results = {};
  vrows.forEach((r) => { const k = r.result || 'OTHER'; results[k] = (results[k] || 0) + 1; });
  const reportStatus = {};
  rrows.forEach((r) => {
    const k = (r.status === 'NEW' && r.ai_analyzed === true) ? 'UNDER_REVIEW' : (r.status || 'OTHER');
    reportStatus[k] = (reportStatus[k] || 0) + 1;
  });
  const vs = {};
  const rs = {};
  vrows.forEach((r) => {
    if (!r.created_at) return;
    const b = s5Bucket(r.created_at, period);
    if (!vs[b]) vs[b] = { total: 0, original: 0, used: 0, not_found: 0 };
    vs[b].total++;
    if (r.result === 'ORIGINAL') vs[b].original++;
    else if (r.result === 'USED') vs[b].used++;
    else vs[b].not_found++;
  });
  rrows.forEach((r) => {
    if (!r.created_at) return;
    const b = s5Bucket(r.created_at, period);
    if (!rs[b]) rs[b] = { total: 0 };
    rs[b].total++;
  });
  const mkSeries = (obj) => Object.keys(obj).sort().map((d) => Object.assign({ d }, obj[d]));
  return { counts, results, reportStatus, series: { verifications: mkSeries(vs), reports: mkSeries(rs) } };
}

function queryBrandVerifications(ctx, verifications, lotMeta, q) {
  let rows = (verifications || []).filter((r) => (r.user_id && String(r.user_id) === ctx.userId) || (ctx.ownedLots && ctx.ownedLots.has(ctx.norm(r.lot))));
  const search = String(q.search || '').trim().toLowerCase();
  const status = String(q.status || '').trim();
  const from = q.from ? new Date(q.from).getTime() : null;
  const to = q.to ? new Date(q.to).getTime() : null;
  if (search) rows = rows.filter((r) => [r.product_name, r.brand, r.lot].some((v) => String(v || '').toLowerCase().includes(search)));
  if (status) rows = rows.filter((r) => r.result === status);
  if (from) rows = rows.filter((r) => new Date(r.created_at).getTime() >= from);
  if (to) rows = rows.filter((r) => new Date(r.created_at).getTime() <= to);
  const sort = q.sort === 'asc' ? 'asc' : 'desc';
  rows.sort((a, b) => (sort === 'asc' ? 1 : -1) * (new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()));
  const pageSize = Math.min(Math.max(parseInt(q.pageSize, 10) || 25, 1), 50);
  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  const total = rows.length;
  const slice = rows.slice((page - 1) * pageSize, page * pageSize);
  const out = slice.map((r) => {
    const meta = lotMeta[String(r.lot || '')] || {};
    return {
      id: r.id,
      created_at: r.created_at,
      result: r.result,
      brand: r.brand,
      product_name: r.product_name || meta.product_name || null,
      product_image: meta.product_image || null,
      logo_url: meta.logo_url || null,
      lot: r.lot,
      city: r.city || null,
      country: r.country || null
    };
  });
  return { total, page, pageSize, rows: out };
}

function queryBrandReports(ctx, reports, q) {
  let rows = (reports || []).filter((r) => ctx.aliases.has(ctx.norm(r.product_brand)) || (r.user_id && String(r.user_id) === ctx.userId));
  const search = String(q.search || '').trim().toLowerCase();
  const status = String(q.status || '').trim();
  const from = q.from ? new Date(q.from).getTime() : null;
  const to = q.to ? new Date(q.to).getTime() : null;
  if (search) rows = rows.filter((r) => [r.product_brand, r.product_name, r.wilaya].some((v) => String(v || '').toLowerCase().includes(search)));
  if (status) rows = rows.filter((r) => r.status === status);
  if (from) rows = rows.filter((r) => new Date(r.created_at).getTime() >= from);
  if (to) rows = rows.filter((r) => new Date(r.created_at).getTime() <= to);
  const sort = q.sort === 'asc' ? 'asc' : 'desc';
  rows.sort((a, b) => (sort === 'asc' ? 1 : -1) * (new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()));
  const pageSize = Math.min(Math.max(parseInt(q.pageSize, 10) || 25, 1), 50);
  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  const total = rows.length;
  const slice = rows.slice((page - 1) * pageSize, page * pageSize);
  const out = slice.map((r) => ({
    id: r.id,
    wilaya: r.wilaya || null,
    status: r.status,
    created_at: r.created_at,
    product_brand: r.product_brand,
    product_name: r.product_name || null,
    product_image: r.product_image || null,
    comment: r.comment || null,
    product_description: r.product_description || null,
    under_review: r.status === 'NEW' && r.ai_analyzed === true
  }));
  return { total, page, pageSize, rows: out };
}

async function handleBrandSetPassword(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_O3vqQ2MqwpZYhFRNfFBqFQ_IROe0g_m';
    const body = req.body || {};
    const token = String(req.headers.authorization || body.access_token || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ status: 'ERROR', message: 'Unauthorized' });
    const newPw = String(body.new_password || '');
    const oldPw = String(body.old_password || '');
    if (newPw.length < 8) return res.status(400).json({ status: 'ERROR', message: 'TOO_SHORT' });
    // هوية المستخدم من رمز جلسته
    let userId = '';
    let email = '';
    try {
      const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${token}` } });
      if (u.ok) { const ud = await u.json(); userId = String(ud.id || ''); email = String(ud.email || ''); }
    } catch (e) { /* ignore */ }
    if (!userId) return res.status(401).json({ status: 'ERROR', message: 'Unauthorized' });

    // 🔒 الحماية: نحدد خادمياً هل يملك المستخدم كلمة سر (لا نثق بالواجهة)
    let hasPassword = false;
    let existingMeta = {};
    try {
      const au = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } });
      if (au.ok) {
        const a = await au.json();
        existingMeta = a.user_metadata || {};
        const identities = a.identities || [];
        hasPassword = identities.some((i) => i && i.provider === 'email') || existingMeta.has_password === true;
      }
    } catch (e) { /* ignore */ }

    // يملك كلمة سر => كلمة المرور الحالية إلزامية
    if (hasPassword && !oldPw) return res.status(400).json({ status: 'ERROR', message: 'OLD_REQUIRED' });
    // لا يسمح بتعيين نفس الكلمة القديمة
    if (oldPw && newPw === oldPw) return res.status(400).json({ status: 'ERROR', message: 'SAME_PASSWORD' });
    // التحقق من كلمة المرور الحالية إن زُوّدت
    if (oldPw) {
      const tok = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': ANON },
        body: JSON.stringify({ email, password: oldPw })
      });
      if (!tok.ok) return res.status(400).json({ status: 'ERROR', message: 'WRONG_PASSWORD' });
    }
    // تحديث كلمة المرور + وضع علامة "يملك كلمة سر" في metadata (تبقى بعد إعادة التحميل)
    const mergedMeta = Object.assign({}, existingMeta, { has_password: true });
    const upd = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify({ password: newPw, user_metadata: mergedMeta })
    });
    if (!upd.ok) {
      const errText = await upd.text();
      console.error('admin password update failed:', upd.status, errText.slice(0, 200));
      return res.status(502).json({ status: 'ERROR', message: 'UPDATE_FAILED' });
    }
    return res.status(200).json({ status: 'OK' });
  } catch (e) {
    console.error('handleBrandSetPassword error:', e);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}

async function handleBrandHasPassword(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const body = req.body || {};
    const token = String(req.headers.authorization || body.access_token || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ status: 'ERROR', message: 'Unauthorized' });
    let userId = '';
    try {
      const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${token}` } });
      if (u.ok) { const ud = await u.json(); userId = String(ud.id || ''); }
    } catch (e) { /* ignore */ }
    if (!userId) return res.status(401).json({ status: 'ERROR', message: 'Unauthorized' });
    let has_password = false;
    try {
      const au = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } });
      if (au.ok) {
        const a = await au.json();
        const identities = a.identities || [];
        const meta = a.user_metadata || {};
        has_password = identities.some((i) => i && i.provider === 'email') || meta.has_password === true;
      }
    } catch (e) { /* ignore */ }
    return res.status(200).json({ status: 'OK', has_password: has_password });
  } catch (e) {
    console.error('handleBrandHasPassword error:', e);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}

// S5-02.x: ربط لوت(ات) بعلامة تجارية صراحةً (أدمن فقط) — يحدّث user_id على كل أكواد اللوت
async function handleLinkLots(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok) return res.status(auth.code || 401).json({ status: 'ERROR', message: auth.message });
    const body = req.body || {};
    const userId = String(body.user_id || '').trim();
    const lots = (Array.isArray(body.lots) ? body.lots : (body.lots ? [body.lots] : [])).map((l) => String(l).trim()).filter(Boolean);
    if (!userId) return res.status(400).json({ status: 'ERROR', message: 'user_id مطلوب' });
    if (!lots.length) return res.status(400).json({ status: 'ERROR', message: 'حدّد لوتاً واحداً على الأقل' });

    const svc = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` };
    const bres = await fetch(`${SUPABASE_URL}/rest/v1/brands?user_id=eq.${encodeURIComponent(userId)}&select=user_id,brand_name&limit=1`, { headers: svc });
    if (!bres.ok) return res.status(502).json({ status: 'ERROR', message: 'فشل التحقق من العلامة' });
    const b = await bres.json();
    if (!Array.isArray(b) || b.length === 0) return res.status(400).json({ status: 'ERROR', message: 'المعرّف لا يمثل علامة مسجّلة' });

    const results = [];
    for (const lot of lots) {
      const upd = await fetch(`${SUPABASE_URL}/rest/v1/qr_codes?lot=eq.${encodeURIComponent(lot)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}`, 'Prefer': 'return=minimal' },
        body: JSON.stringify({ user_id: userId })
      });
      results.push({ lot, ok: upd.ok });
    }
    await serverAudit(req, SUPABASE_URL, SERVICE_KEY, auth.user.id, 'lot.link', 'OK', { user_id: userId, lots });
    return res.status(200).json({ status: 'OK', linked: results });
  } catch (e) {
    console.error('handleLinkLots error:', e);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}

// S5-02.x: جلب حالة كل اللوتات (مرتبط بشركة أم لا) — قراءة فقط، أدمن فقط
async function handleListLotsStatus(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok) return res.status(auth.code || 401).json({ status: 'ERROR', message: auth.message });
    const svc = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` };

    // 1) خريطة user_id -> brand_name
    const brandMap = {};
    let boff = 0;
    while (boff < 100000) {
      const br = await fetch(`${SUPABASE_URL}/rest/v1/brands?select=user_id,brand_name&limit=1000&offset=${boff}`, { headers: svc });
      if (!br.ok) break;
      const bs = await br.json();
      if (!Array.isArray(bs) || bs.length === 0) break;
      bs.forEach((b) => { if (b && b.user_id) brandMap[b.user_id] = b.brand_name; });
      if (bs.length < 1000) break;
      boff += 1000;
    }

    // 2) كل اللوتات + أول مالك غير فارغ
    const lotOwners = {};
    let off = 0;
    while (off < 500000) {
      const cr = await fetch(`${SUPABASE_URL}/rest/v1/qr_codes?select=lot,user_id&limit=1000&offset=${off}`, { headers: svc });
      if (!cr.ok) break;
      const cs = await cr.json();
      if (!Array.isArray(cs) || cs.length === 0) break;
      cs.forEach((c) => {
        const lot = String(c.lot || '').trim();
        if (!lot) return;
        if (!(lot in lotOwners)) {
          lotOwners[lot] = { user_id: c.user_id ? String(c.user_id) : null, brand_name: c.user_id ? (brandMap[c.user_id] || null) : null };
        } else if (!lotOwners[lot].user_id && c.user_id) {
          lotOwners[lot] = { user_id: String(c.user_id), brand_name: brandMap[c.user_id] || null };
        }
      });
      if (cs.length < 1000) break;
      off += 1000;
    }

    const lots = Object.keys(lotOwners).sort().map((lot) => ({
      lot,
      brand_user_id: lotOwners[lot].user_id,
      brand_name: lotOwners[lot].brand_name
    }));
    return res.status(200).json({ status: 'OK', lots });
  } catch (e) {
    console.error('handleListLotsStatus error:', e);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}

async function handleBrandOverview(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const body = req.body || {};
    const token = String(req.headers.authorization || body.access_token || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ status: 'ERROR', message: 'Unauthorized' });
    const ctx = await resolveBrandContext(token);
    if (!ctx.userId && !ctx.brandName) return res.status(403).json({ status: 'ERROR', message: 'Forbidden' });
    const period = String(body.period || '30');
    const { verifications, reports } = await fetchBrandRows(SUPABASE_URL, SERVICE_KEY);
    return res.status(200).json(Object.assign({ status: 'OK' }, computeBrandOverviewData(ctx, verifications, reports, period)));
  } catch (e) {
    console.error('handleBrandOverview error:', e);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}

async function handleBrandVerifications(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const body = req.body || {};
    const token = String(req.headers.authorization || body.access_token || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ status: 'ERROR', message: 'Unauthorized' });
    const ctx = await resolveBrandContext(token);
    if (!ctx.userId && !ctx.brandName) return res.status(403).json({ status: 'ERROR', message: 'Forbidden' });

    const { verifications } = await fetchBrandRows(SUPABASE_URL, SERVICE_KEY);
    const lotMeta = await fetchBrandLotMeta(SUPABASE_URL, SERVICE_KEY, ctx.userId);
    return res.status(200).json(Object.assign({ status: 'OK' }, queryBrandVerifications(ctx, verifications, lotMeta, body)));
  } catch (e) {
    console.error('handleBrandVerifications error:', e);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}

async function handleBrandReports(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const body = req.body || {};
    const token = String(req.headers.authorization || body.access_token || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ status: 'ERROR', message: 'Unauthorized' });
    const ctx = await resolveBrandContext(token);
    if (!ctx.userId && !ctx.brandName) return res.status(403).json({ status: 'ERROR', message: 'Forbidden' });

    const { reports } = await fetchBrandRows(SUPABASE_URL, SERVICE_KEY);
    return res.status(200).json(Object.assign({ status: 'OK' }, queryBrandReports(ctx, reports, body)));
  } catch (e) {
    console.error('handleBrandReports error:', e);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}

// S5-01: تصدير الدوال النقية للاختبارات (لا يؤثر على سلوك الدالة الرئيسية)
export { resolveBrandContextFromUser, computeBrandOverviewData, queryBrandVerifications, queryBrandReports, fetchBrandRows, fetchBrandLotMeta };

async function handleWilayaStats(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_O3vqQ2MqwpZYhFRNfFBqFQ_IROe0g_m';
    if (!SUPABASE_URL || !SERVICE_KEY) {
      return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    }

    const body = req.body || {};
    const token = String(req.headers.authorization || body.access_token || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ status: 'ERROR', message: 'غير مصادق عليه' });

    // اسم العلامة من حساب المستخدم + معرف المستخدم
    let brandName = '';
    let userId = '';
    try {
      const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${token}` } });
      if (u.ok) { const ud = await u.json(); brandName = String((ud.user_metadata && ud.user_metadata.brand_name) || '').trim(); userId = String(ud.id || ''); }
    } catch (e) {}
    if (!brandName) return res.status(200).json({ status: 'OK', from: null, to: null, rows: [] });

    const now = Date.now();
    const from = body.from || new Date(now - 30 * 86400000).toISOString();
    const to = body.to || new Date(now + 86400000).toISOString();

    const h = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` };
    const enc = encodeURIComponent;

    // مطابقة متسامحة: تجاهل الحالة والمسافات والرموز
    const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const aliases = new Set([norm(brandName)]);
    const ownedLots = new Set();
    if (userId) {
      try {
        const bres = await fetch(`${SUPABASE_URL}/rest/v1/brands?user_id=eq.${enc(userId)}&select=brand_name&limit=1`, { headers: h });
        if (bres.ok) { const b = await bres.json(); if (b && b[0] && b[0].brand_name) aliases.add(norm(b[0].brand_name)); }
        let coff = 0;
        while (coff < 100000) {
          const cres = await fetch(`${SUPABASE_URL}/rest/v1/qr_codes?user_id=eq.${enc(userId)}&select=brand,lot&limit=1000&offset=${coff}`, { headers: h });
          if (!cres.ok) break;
          const cs = await cres.json();
          if (!Array.isArray(cs) || cs.length === 0) break;
          (cs || []).forEach(c => { if (c && c.brand) aliases.add(norm(c.brand)); if (c && c.lot) ownedLots.add(norm(c.lot)); });
          if (cs.length < 1000) break;
          coff += 1000;
        }
      } catch (e) {}
    }

    // S5-01: جلب كل الصفوف بالصفحات (سقف PostgREST 1000) حتى لا تسقط التحققات التاريخية
    async function fetchAllRows(base) {
      const rows = [];
      let offset = 0;
      while (offset < 500000) {
        const r = await fetch(`${base}&limit=1000&offset=${offset}`, { headers: h });
        if (!r.ok) break;
        const page = await r.json();
        if (!Array.isArray(page) || page.length === 0) break;
        rows.push(...page);
        if (page.length < 1000) break;
        offset += 1000;
      }
      return rows;
    }
    const [vrowsAll, rrowsAll] = await Promise.all([
      fetchAllRows(`${SUPABASE_URL}/rest/v1/qr_verifications?select=city,result,brand,lot,user_id&created_at=gte.${enc(from)}&created_at=lte.${enc(to)}&order=id.asc`),
      fetchAllRows(`${SUPABASE_URL}/rest/v1/fake_reports?select=wilaya,product_brand&created_at=gte.${enc(from)}&created_at=lte.${enc(to)}&order=id.asc`)
    ]);

    const vrows = vrowsAll.filter(r => (r.user_id && String(r.user_id) === userId) || ownedLots.has(norm(r.lot)));
    const rrows = rrowsAll.filter(r => aliases.has(norm(r.product_brand)));

    const agg = {};
    const ensure = (code) => {
      if (!code) return null;
      if (!agg[code]) agg[code] = { code, verifications: 0, v_original: 0, v_used: 0, v_notfound: 0, reports: 0 };
      return agg[code];
    };

    (vrows || []).forEach(r => {
      const a = ensure(resolveWilayaCode(r.city));
      if (!a) return;
      a.verifications++;
      if (r.result === 'ORIGINAL') a.v_original++;
      else if (r.result === 'USED') a.v_used++;
      else if (r.result === 'NOT_FOUND' || r.result === 'FAKE') a.v_notfound++;
    });
    (rrows || []).forEach(r => {
      const a = ensure(resolveWilayaCode(r.wilaya));
      if (a) a.reports++;
    });

    return res.status(200).json({ status: 'OK', from, to, rows: Object.values(agg) });
  } catch (e) {
    console.error('handleWilayaStats error:', e);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}


// ============================================================
// ACTION: REPORTS â€” Ø¨Ù„Ø§ØºØ§Øª ÙˆÙ„Ø§ÙŠØ© Ù…Ø­Ø¯Ø¯Ø©
// ============================================================
// S4-18.2 — write an admin audit row (service-role insert; never secrets/raw codes/tokens).
async function auditReq(req, action, opts = {}) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SERVICE_KEY) return;
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok || !auth.user?.id) return;
    const h = req.headers || {};
    const ip = String(h['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 80) || null;
    const ua = String(h['user-agent'] || '').slice(0, 300) || null;
    const body = { admin_user_id: auth.user.id, action, api_action: opts.api_action || action, target_type: opts.target_type || null, target_id: opts.target_id == null ? null : String(opts.target_id).slice(0, 200), result: opts.result || 'SUCCESS', ip, user_agent: ua, source: 'api', detail: opts.detail || {} };
    const r = await fetch(`${SUPABASE_URL}/rest/v1/admin_audit_log`, { method: 'POST', headers: { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' }, body: JSON.stringify(body) });
    if (!r.ok) console.error('audit insert failed:', r.status);
  } catch (e) { console.error('auditReq error:', e && e.message ? e.message : e); }
}

async function handleArchiveReport(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok) return res.status(auth.code || 401).json({ status: 'ERROR', message: auth.message });
    const rawId = (req.body && req.body.id != null) ? req.body.id : (req.query && req.query.id);
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) return res.status(400).json({ status: 'ERROR', message: 'Identifiant invalide' });
    const svc = { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'return=representation' };
    // Archive only: UPDATE status; never DELETE. Historical row and its contents stay intact.
    const r = await fetch(`${SUPABASE_URL}/rest/v1/fake_reports?id=eq.${id}`, { method: 'PATCH', headers: svc, body: JSON.stringify({ status: 'ARCHIVED' }) });
    if (!r.ok) { console.error('archive-report failed:', r.status); return res.status(502).json({ status: 'ERROR', message: 'Archivage impossible' }); }
    const rows = await r.json().catch(() => []);
    if (!Array.isArray(rows) || rows.length !== 1 || rows[0].status !== 'ARCHIVED') return res.status(404).json({ status: 'ERROR', message: 'Signalement introuvable' });
    await auditReq(req, 'report.archive', { target_type: 'fake_report', target_id: id, detail: { status: 'ARCHIVED' } });
    return res.status(200).json({ status: 'OK', id, report_status: 'ARCHIVED' });
  } catch (e) { console.error('handleArchiveReport error:', e); return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' }); }
}

async function handleRecordRiskReview(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_O3vqQ2MqwpZYhFRNfFBqFQ_IROe0g_m';
    if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok) return res.status(auth.code || 401).json({ status: 'ERROR', message: auth.message });
    const token = String(req.headers.authorization || (req.body && req.body.access_token) || '').replace(/^Bearer\s+/i, '').trim();
    const b = req.body || {};
    const allowed = ['PENDING_REVIEW', 'UNDER_REVIEW', 'CONFIRMED_SUSPICIOUS', 'FALSE_POSITIVE', 'RESOLVED'];
    if (!b.risk_ref || !/^[0-9a-f]{8,64}$/.test(String(b.risk_ref)) || !allowed.includes(String(b.decision))) return res.status(400).json({ status: 'ERROR', message: 'Paramètres invalides' });
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_record_risk_review`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'apikey': ANON, 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ p_risk_ref: String(b.risk_ref), p_decision: String(b.decision), p_reason: String(b.reason || '').slice(0, 500), p_notes: String(b.notes || '').slice(0, 2000) }) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.status !== 'OK') return res.status(502).json({ status: 'ERROR', message: 'Enregistrement impossible' });
    await auditReq(req, 'risk.review', { target_type: 'risk_case', target_id: String(b.risk_ref), detail: { decision: String(b.decision), has_reason: !!b.reason, has_notes: !!b.notes } });
    return res.status(200).json(data);
  } catch (e) { console.error('handleRecordRiskReview error:', e); return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' }); }
}

async function handleAdminAuditLog(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_O3vqQ2MqwpZYhFRNfFBqFQ_IROe0g_m';
    if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok) return res.status(auth.code || 401).json({ status: 'ERROR', message: auth.message });
    const token = String(req.headers.authorization || (req.body && req.body.access_token) || '').replace(/^Bearer\s+/i, '').trim();
    const b = Object.assign({}, req.query || {}, req.body || {});
    const iso = (v) => { if (!v) return null; const d = new Date(String(v)); return isNaN(d.getTime()) ? null : d.toISOString(); };
    const payload = { p_limit: Math.min(Math.max(Number(b.limit) || 50, 1), 200), p_offset: Math.max(Number(b.offset) || 0, 0), p_action: b.action_filter ? String(b.action_filter) : null, p_admin: b.admin ? String(b.admin) : null, p_from: iso(b.from), p_to: iso(b.to), p_search: b.search ? String(b.search).slice(0, 100) : null };
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_get_audit_log`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'apikey': ANON, 'Authorization': `Bearer ${token}` }, body: JSON.stringify(payload) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.status !== 'OK') return res.status(502).json({ status: 'ERROR', message: 'Journal indisponible' });
    return res.status(200).json(data);
  } catch (e) { console.error('handleAdminAuditLog error:', e); return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' }); }
}

async function handleAdminAuditEvent(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok) return res.status(auth.code || 401).json({ status: 'ERROR', message: auth.message });
    const ev = String((req.body && req.body.event) || '');
    const ALLOWED = {
      'login': 'auth.login', 'logout': 'auth.logout', 'failed_login': 'auth.failed_login',
      'session.expired': 'auth.session.expired',
      'mfa.enabled': 'auth.mfa.enabled', 'mfa.disabled': 'auth.mfa.disabled', 'mfa.challenge': 'auth.mfa.challenge',
      'recovery.used': 'auth.recovery.used', 'password.reset': 'auth.password.reset', 'session.revoked': 'auth.session.revoked',
      'user.create': 'user.create', 'user.update': 'user.update', 'user.delete': 'user.delete',
      'user.role.change': 'user.role.change', 'user.permission.change': 'user.permission.change', 'user.suspend': 'user.suspend', 'user.activate': 'user.activate',
      'brand.create': 'brand.create', 'brand.update': 'brand.update', 'brand.suspend': 'brand.suspend', 'brand.activate': 'brand.activate', 'brand.permission.change': 'brand.permission.change',
      'codes.status.change': 'codes.status.change',
      'security.settings.update': 'security.settings.update', 'security.login_protection': 'security.login_protection', 'security.mfa.policy': 'security.mfa.policy',
      'security.suspicious_activity': 'security.suspicious_activity', 'security.access.denied': 'security.access.denied',
      'backup.create': 'backup.create', 'backup.verify': 'backup.verify', 'backup.restore': 'backup.restore'
    };
    if (!Object.prototype.hasOwnProperty.call(ALLOWED, ev)) return res.status(400).json({ status: 'ERROR', message: 'Événement invalide' });
    const h = req.headers || {}; const ip = String(h['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 80) || null; const ua = String(h['user-agent'] || '').slice(0, 300) || null;
    const r = await fetch(`${SUPABASE_URL}/rest/v1/admin_audit_log`, { method: 'POST', headers: { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' }, body: JSON.stringify({ admin_user_id: auth.user.id, action: ALLOWED[ev], api_action: 'audit-event', target_type: 'admin', target_id: auth.user.id, result: 'SUCCESS', ip, user_agent: ua, source: 'browser', detail: { event: ev } }) });
    if (!r.ok) { console.error('audit event failed:', r.status); return res.status(502).json({ status: 'ERROR', message: 'Journal indisponible' }); }
    return res.status(200).json({ status: 'OK' });
  } catch (e) { console.error('handleAdminAuditEvent error:', e); return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' }); }
}

async function handleRiskAlerts(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_O3vqQ2MqwpZYhFRNfFBqFQ_IROe0g_m';
    if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok) return res.status(auth.code || 401).json({ status: 'ERROR', message: auth.message });
    const token = String(req.headers.authorization || (req.body && req.body.access_token) || '').replace(/^Bearer\s+/i, '').trim();
    const b = Object.assign({}, req.query || {}, req.body || {});
    const payload = { p_limit: Math.min(Math.max(Number(b.limit) || 50, 1), 200), p_offset: Math.max(Number(b.offset) || 0, 0), p_status: b.status ? String(b.status) : null, p_level: b.level ? String(b.level) : null, p_search: b.search ? String(b.search).slice(0, 100) : null };
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_risk_alerts`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'apikey': ANON, 'Authorization': `Bearer ${token}` }, body: JSON.stringify(payload) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.status !== 'OK') return res.status(502).json({ status: 'ERROR', message: 'Alertes indisponibles' });
    return res.status(200).json(data);
  } catch (e) { console.error('handleRiskAlerts error:', e); return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' }); }
}

async function handleRiskAlertRead(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_O3vqQ2MqwpZYhFRNfFBqFQ_IROe0g_m';
    if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok) return res.status(auth.code || 401).json({ status: 'ERROR', message: auth.message });
    const token = String(req.headers.authorization || (req.body && req.body.access_token) || '').replace(/^Bearer\s+/i, '').trim();
    const id = Number((req.body && req.body.id != null) ? req.body.id : (req.query && req.query.id));
    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) return res.status(400).json({ status: 'ERROR', message: 'Identifiant invalide' });
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/mark_risk_alert_read`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'apikey': ANON, 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ p_id: id }) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.status !== 'OK') return res.status(502).json({ status: 'ERROR', message: 'Mise à jour impossible' });
    await auditReq(req, 'risk.alert.read', { target_type: 'risk_alert', target_id: id, detail: { status: 'READ' } });
    return res.status(200).json(data);
  } catch (e) { console.error('handleRiskAlertRead error:', e); return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' }); }
}

async function handleRiskAlertsRefresh(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_O3vqQ2MqwpZYhFRNfFBqFQ_IROe0g_m';
    if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok) return res.status(auth.code || 401).json({ status: 'ERROR', message: auth.message });
    const token = String(req.headers.authorization || (req.body && req.body.access_token) || '').replace(/^Bearer\s+/i, '').trim();
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/refresh_risk_alerts`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'apikey': ANON, 'Authorization': `Bearer ${token}` }, body: '{}' });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.status !== 'OK') return res.status(502).json({ status: 'ERROR', message: 'Actualisation impossible' });
    await auditReq(req, 'risk.alerts.refresh', { target_type: 'risk_alerts', target_id: null, detail: { created: data.created, unread_high: data.unread_high, unread_medium: data.unread_medium } });
    return res.status(200).json(data);
  } catch (e) { console.error('handleRiskAlertsRefresh error:', e); return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' }); }
}

async function handleCounterfeitRiskOverview(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_O3vqQ2MqwpZYhFRNfFBqFQ_IROe0g_m';
    if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok) return res.status(auth.code || 401).json({ status: 'ERROR', message: auth.message });
    const token = String(req.headers.authorization || (req.body && req.body.access_token) || '').replace(/^Bearer\s+/i, '').trim();
    const [r, rr] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_get_counterfeit_risk_overview`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'apikey': ANON, 'Authorization': `Bearer ${token}` }, body: '{}' }),
      fetch(`${SUPABASE_URL}/rest/v1/admin_risk_reviews?select=risk_ref,decision,reason,notes,created_at,admin_user_id&order=created_at.desc&limit=500`, { headers: { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}` } }).catch(() => null)
    ]);
    if (!r.ok) { console.error('risk-overview rpc failed:', r.status); return res.status(502).json({ status: 'ERROR', message: 'Analyse indisponible' }); }
    const data = await r.json();
    // S4-18.5: attach latest human review decision per risk_ref (admin only, read); fetched in parallel with RPC.
    try {
      if (rr && rr.ok) { const rev = await rr.json(); const map = {}; for (const x of rev) { if (!map[x.risk_ref]) map[x.risk_ref] = x; } data.top_risky = (data.top_risky || []).map(x => Object.assign({}, x, { review: map[x.risk_ref] || null })); }
    } catch (e) { console.warn('risk review merge failed:', e && e.message ? e.message : e); }
    return res.status(200).json(data);
  } catch (e) { console.error('handleCounterfeitRiskOverview error:', e); return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' }); }
}

async function handleBrandRiskSummary(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_O3vqQ2MqwpZYhFRNfFBqFQ_IROe0g_m';
    if (!SUPABASE_URL) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    const token = String(req.headers.authorization || (req.body && req.body.access_token) || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ status: 'ERROR', message: 'غير مصادق عليه' });
    const period = (req.body && req.body.period) || null;
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/brand_get_risk_summary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': ANON, 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ p_period: period })
    });
    if (!r.ok) { console.error('brand-risk rpc failed:', r.status); return res.status(502).json({ status: 'ERROR', message: 'Analyse indisponible' }); }
    const data = await r.json();
    return res.status(200).json(data);
  } catch (e) { console.error('handleBrandRiskSummary error:', e); return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' }); }
}

async function handleWilayaReports(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_O3vqQ2MqwpZYhFRNfFBqFQ_IROe0g_m';

    if (!SUPABASE_URL || !SERVICE_KEY) {
      return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    }

    const body = req.body || {};
    const token = String(req.headers.authorization || body.access_token || '')
      .replace(/^Bearer\s+/i, '').trim();

    if (!token) return res.status(401).json({ status: 'ERROR', message: 'غير مصادق عليه' });

    const code = String(body.code || '').trim();
    if (!/^\d{1,2}$/.test(code)) {
      return res.status(400).json({ status: 'ERROR', message: 'Code wilaya invalide' });
    }

    const now = Date.now();
    const from = body.from || new Date(now - 30 * 86400000).toISOString();
    const to = body.to || new Date(now + 86400000).toISOString();

    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/wilaya_reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': ANON,
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ p_code: code, p_from: from, p_to: to })
    });

    if (!r.ok) {
      const errText = await r.text();
      console.error('wilaya_reports failed:', r.status, errText.slice(0, 300));
      return res.status(500).json({ status: 'ERROR', message: 'Erreur serveur', detail: errText.slice(0, 160) });
    }

    const rawRows = await r.json();
    // S4-12 / F-03: never return historical raw attempted codes to the browser/API clients.
    // SQL wilaya_reports also masks; this is defense-in-depth before/without the migration.
    const rows = (Array.isArray(rawRows) ? rawRows : []).map((row) => {
      if (!row || row.attempted_code == null) return row;
      const value = String(row.attempted_code);
      return { ...row, attempted_code: value.includes('•') ? value : maskCode(value) };
    });
    return res.status(200).json({ status: 'OK', code, from, to, count: rows.length, rows });
  } catch (e) {
    console.error('handleWilayaReports error:', e);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}

// ============================================================
// ACTION: TREND â€” Ø§Ù„Ø§ØªØ¬Ø§Ù‡ Ø§Ù„ÙŠÙˆÙ…ÙŠ Ù„ÙˆÙ„Ø§ÙŠØ©
// ============================================================
async function handleWilayaTrend(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_O3vqQ2MqwpZYhFRNfFBqFQ_IROe0g_m';

    if (!SUPABASE_URL || !SERVICE_KEY) {
      return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    }

    const body = req.body || {};
    const token = String(req.headers.authorization || body.access_token || '')
      .replace(/^Bearer\s+/i, '').trim();

    if (!token) return res.status(401).json({ status: 'ERROR', message: 'غير مصادق عليه' });

    const code = String(body.code || '').trim();
    if (!/^\d{1,2}$/.test(code)) {
      return res.status(400).json({ status: 'ERROR', message: 'Code wilaya invalide' });
    }

    const now = Date.now();
    const from = body.from || new Date(now - 30 * 86400000).toISOString();
    const to = body.to || new Date(now + 86400000).toISOString();

    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/wilaya_trend`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': ANON,
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ p_code: code, p_from: from, p_to: to })
    });

    if (!r.ok) {
      const errText = await r.text();
      console.error('wilaya_trend failed:', r.status, errText.slice(0, 300));
      return res.status(500).json({ status: 'ERROR', message: 'Erreur serveur', detail: errText.slice(0, 160) });
    }

    const rows = await r.json();
    return res.status(200).json({ status: 'OK', code, from, to, rows });
  } catch (e) {
    console.error('handleWilayaTrend error:', e);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}

// ============================================================
// ACTION: REKEY â€” Ø¥Ø¹Ø§Ø¯Ø© ØªØ´ÙÙŠØ± Ø§Ù„Ø£ÙƒÙˆØ§Ø¯ Ø¨Ù…ÙØªØ§Ø­ Ø¬Ø¯ÙŠØ¯
//   Ù„Ø§ ÙŠÙ‚Ø±Ø£ Ø§Ù„Ù…ÙØªØ§Ø­ Ø§Ù„Ù‚Ø¯ÙŠÙ…: ÙŠØ³ØªØ®Ø¯Ù… process.env.ENCRYPTION_KEY ÙÙŠ Ø§Ù„Ø³ÙŠØ±ÙØ±
// ============================================================
async function handleRekey(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_O3vqQ2MqwpZYhFRNfFBqFQ_IROe0g_m';

    if (!SUPABASE_URL || !SERVICE_KEY) {
      return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    }

    const body = req.body || {};
    const token = String(req.headers.authorization || body.access_token || '')
      .replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ status: 'ERROR', message: 'غير مصادق عليه' });

    // Ø§Ù„Ø£Ø¯Ù…Ù† ÙÙ‚Ø·
    const adm = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!adm.ok) {
      return res.status(adm.code || 403).json({ status: 'ERROR', message: adm.message || 'AccÃ¨s refusÃ©' });
    }

    const newKey = String(body.new_key || '').trim();
    if (newKey.length < 16) {
      return res.status(400).json({ status: 'ERROR', message: 'new_key trop courte (min 16)' });
    }

    const size = Math.min(500, Math.max(1, Number(body.batch) || 300));

    // 1) Ø§Ù‚Ø±Ø£ Ø¯ÙØ¹Ø© Ù„Ù… ØªÙØ¹Ø§Ø¯ ØªØ´ÙÙŠØ±Ù‡Ø§ Ø¨Ø¹Ø¯
    const listRes = await fetch(
      `${SUPABASE_URL}/rest/v1/qr_codes?select=id,secret_code_encrypted&enc_key_id=eq.1&limit=${size}`,
      { headers: { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}` } }
    );
    if (!listRes.ok) {
      const t2 = await listRes.text();
      return res.status(500).json({ status: 'ERROR', message: 'Lecture Ã©chouÃ©e', detail: t2.slice(0, 150) });
    }
    const rows = await listRes.json();

    if (!rows.length) {
      return res.status(200).json({ status: 'OK', processed: 0, remaining: 0, done: true });
    }

    // 2) ÙÙƒÙ‘ Ø¨Ø§Ù„Ù‚Ø¯ÙŠÙ… Ø«Ù… Ø£Ø¹Ø¯ Ø§Ù„ØªØ´ÙÙŠØ± Ø¨Ø§Ù„Ø¬Ø¯ÙŠØ¯ (Ø¹Ù„Ù‰ Ø§Ù„Ø³ÙŠØ±ÙØ±)
    const payload = [];
    let skipped = 0;
    for (const r of rows) {
      if (!r.secret_code_encrypted) { skipped++; continue; }
      let plain;
      try {
        plain = decryptCode(r.secret_code_encrypted);
      } catch (e) {
        skipped++;
        continue;
      }
      payload.push({ id: r.id, enc: encryptCodeWith(plain, newKey) });
    }

    if (!payload.length) {
      return res.status(500).json({
        status: 'ERROR',
        message: 'Ù„Ø§ ÙŠÙ…ÙƒÙ† ÙÙƒ ØªØ´ÙÙŠØ± Ø£ÙŠ ØµÙ â€” Ø§Ù„Ù…ÙØªØ§Ø­ Ø§Ù„Ø­Ø§Ù„ÙŠ Ù„Ø§ ÙŠØ·Ø§Ø¨Ù‚ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª',
        skipped
      });
    }

    // 3) ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø¯ÙØ¹Ø© Ø¨Ø·Ù„Ø¨ ÙˆØ§Ø­Ø¯
    const upRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/rekey_batch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SERVICE_KEY,
        'Authorization': `Bearer ${SERVICE_KEY}`
      },
      body: JSON.stringify({ p_rows: payload })
    });
    if (!upRes.ok) {
      const t3 = await upRes.text();
      return res.status(500).json({ status: 'ERROR', message: 'Mise Ã  jour Ã©chouÃ©e', detail: t3.slice(0, 150) });
    }

    const updated = await upRes.json();

    // 4) ÙƒÙ… Ø¨Ù‚ÙŠØŸ
    const stRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/rekey_status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SERVICE_KEY,
        'Authorization': `Bearer ${SERVICE_KEY}`
      },
      body: '{}'
    });
    const st = stRes.ok ? (await stRes.json())[0] : null;

    return res.status(200).json({
      status: 'OK',
      processed: Number(updated) || payload.length,
      skipped,
      remaining: st ? Number(st.pending) : null,
      done: st ? Number(st.pending) === 0 : false
    });
  } catch (e) {
    console.error('handleRekey error:', e);
    return res.status(500).json({ status: 'ERROR', message: String(e).slice(0, 160) });
  }
}

async function handleRekeyStatus(req, res) {
  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SERVICE_KEY) {
      return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });
    }
    const auth = await requireAdminToken(req, SUPABASE_URL, SERVICE_KEY);
    if (!auth.ok) return res.status(auth.code).json({ status: 'ERROR', message: auth.message });
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/rekey_status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SERVICE_KEY,
        'Authorization': `Bearer ${SERVICE_KEY}`
      },
      body: '{}'
    });
    if (!r.ok) return res.status(500).json({ status: 'ERROR', message: 'RPC manquante' });
    const st = (await r.json())[0] || { pending: 0, done: 0 };
    return res.status(200).json({ status: 'OK', pending: Number(st.pending), done: Number(st.done) });
  } catch (e) {
    return res.status(500).json({ status: 'ERROR', message: String(e).slice(0, 160) });
  }
}
