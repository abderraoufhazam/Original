// api/verify-link.js — Resolve a shared verification link WITHOUT exposing any secret.
// The token is HMAC-signed by api/verify.js; this endpoint re-verifies the signature,
// looks up the CURRENT code status via a read-only RPC, and returns only safe public data.
import { createHmac, timingSafeEqual } from 'node:crypto';

function b64url(buf) { return Buffer.from(buf).toString('base64url'); }
function unb64url(s) { return Buffer.from(String(s || ''), 'base64url'); }

export default async function handler(req, res) {
  const origin = req.headers.origin;
  if (origin && (process.env.ALLOWED_ORIGINS || 'https://ordiz.online,https://www.ordiz.online,https://original-indol.vercel.app').split(',').map(o => o.trim()).includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') return res.status(200).end();

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ status: 'ERROR', message: 'Configuration manquante' });

  const token = String((req.query && req.query.s) || (req.body && req.body.s) || '').trim();
  if (!token || !token.includes('.')) return res.status(400).json({ status: 'ERROR', message: 'Lien invalide' });

  try {
    const [payloadB64, sigB64] = token.split('.');
    const payload = unb64url(payloadB64);
    const sig = unb64url(sigB64);
    const expected = createHmac('sha256', SERVICE_KEY).update(payload).digest();
    if (sig.length !== expected.length || !timingSafeEqual(sig, expected)) {
      return res.status(403).json({ status: 'ERROR', message: 'Lien invalide' });
    }
    const data = JSON.parse(payload.toString('utf8'));
    const codeHash = String(data.h || '');
    if (!/^[0-9a-f]{64}$/.test(codeHash)) return res.status(403).json({ status: 'ERROR', message: 'Lien invalide' });

    const rpc = await fetch(`${SUPABASE_URL}/rest/v1/rpc/verify_status_readonly`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify({ p_code_hash: codeHash })
    });
    if (!rpc.ok) return res.status(502).json({ status: 'ERROR', message: 'Service indisponible' });
    const result = await rpc.json();
    // Never return secret_code / hash / internal fields.
    return res.status(200).json(result);
  } catch (e) {
    console.error('verify-link error:', e && e.message);
    return res.status(500).json({ status: 'ERROR', message: 'Erreur inattendue' });
  }
}
