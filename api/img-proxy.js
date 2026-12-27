// api/img-proxy.js
// وسيط صور: يجلب الصورة من مضيفها الأصلي عبر الخادم ويعيدها بترويسة CORS
// (يتجاوز قيود CSP على المتصفح وحجب المضيفين، ويرفض المضيفين غير المسموحين)
// S4-26.2
const ALLOWED = [
  'i.postimg.cc', 'postimg.cc', 'postimages.org', 'i.postimages.org',
  'imgto.link', 'imagepaste.org', 'freetextospeech.com',
  'supabase.co', 'supabase.in'
];

export default async function handler(req, res) {
  try {
    const url = String(req.query.url || '');
    if (!/^https?:\/\//i.test(url)) return res.status(400).end('bad');
    let host = '';
    try { host = new URL(url).hostname.toLowerCase(); } catch (e) { return res.status(400).end('bad'); }
    if (!ALLOWED.some((h) => host === h || host.endsWith('.' + h))) {
      return res.status(403).end('forbidden');
    }
    const up = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'
      },
      redirect: 'follow'
    });
    if (!up.ok) return res.status(404).end('nf');
    const buf = Buffer.from(await up.arrayBuffer());
    if (buf.length > 10 * 1024 * 1024) return res.status(413).end('big');
    const ct = up.headers.get('content-type') || 'image/jpeg';
    res.setHeader('Content-Type', ct);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.status(200).send(buf);
  } catch (e) {
    res.status(404).end('err');
  }
}
