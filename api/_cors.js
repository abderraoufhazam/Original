// api/_cors.js — قائمة سماح CORS (بدل *) لأمن أعلى
export const CORS_ALLOWED = [
  'https://www.ordiz.online',
  'https://ordiz.online',
  'https://original.vercel.app',
  'https://original-temurf.vercel.app',
  'https://original-git-main-temurf.vercel.app',
];

export function applyCors(req, res) {
  const origin = req.headers.origin;
  if (origin && CORS_ALLOWED.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
}
