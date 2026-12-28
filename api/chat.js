// POST /api/chat  { vraag, eerder: [{v, a}] }
// Omgevingsvariabelen in Vercel: MISTRAL_API_KEY (verplicht voor AI), MISTRAL_MODEL (optioneel).
const { maakBot } = require('./_kern.js');
const antwoord = maakBot(require('./_corpus.json'));

const PER_10_MIN = 20;
const teller = new Map(); // per serverinstantie: een eerste rem, geen waterdichte limiet
function teVeel(ip) {
  const nu = Date.now();
  if (teller.size > 5000) teller.clear();
  const t = (teller.get(ip) || []).filter(x => nu - x < 600000);
  t.push(nu); teller.set(ip, t);
  return t.length > PER_10_MIN;
}

async function mistral(messages) {
  const r = await fetch(process.env.MISTRAL_URL || 'https://api.mistral.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.MISTRAL_API_KEY },
    body: JSON.stringify({ model: process.env.MISTRAL_MODEL || 'mistral-small-latest', messages, temperature: 0.1, max_tokens: 350 }),
    signal: AbortSignal.timeout(12000)
  });
  if (!r.ok) throw new Error('mistral ' + r.status);
  return (await r.json()).choices[0].message.content;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (req.method !== 'POST') return res.status(405).json({ fout: 'Alleen POST' });
  let host = '';
  try { host = new URL(req.headers.origin).host; } catch (e) { /* geen geldige origin */ }
  if (host !== req.headers.host) return res.status(403).json({ fout: 'Niet toegestaan' });
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0];
  if (teVeel(ip)) return res.status(429).json({ antwoord: 'Je hebt veel vragen achter elkaar gesteld. Probeer het over een paar minuten opnieuw.', bronnen: [] });
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch (e) { body = null; }
  if (!body || typeof body !== 'object') return res.status(400).json({ fout: 'Ongeldige vraag' });
  const uit = await antwoord(body, process.env.MISTRAL_API_KEY ? mistral : null);
  if (uit.reden) console.warn('chat terugval:', uit.reden); // nooit de vraag zelf loggen
  delete uit.reden;
  res.status(200).json(uit);
};
