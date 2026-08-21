const clientPromise = require('../lib/mongodb');

const rateLimit = {};

function checkRateLimit(ip, limit, windowMs) {
  const now = Date.now();
  if (!rateLimit[ip]) rateLimit[ip] = [];
  rateLimit[ip] = rateLimit[ip].filter(function(t) { return now - t < windowMs; });
  if (rateLimit[ip].length >= limit) return false;
  rateLimit[ip].push(now);
  return true;
}

function sanitize(val, maxLen) {
  if (!val || typeof val !== 'string') return null;
  return val.substring(0, maxLen);
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim()
          || req.headers['x-real-ip']
          || 'unknown';

  if (!checkRateLimit(ip, 30, 60000)) {
    return res.status(429).json({ error: 'Too many requests' });
  }

  try {
    const body = req.body;
    if (!body || typeof body !== 'object') return res.status(400).json({ error: 'Invalid body' });

    const host = req.headers.host || '';
    let project = 'unknown';
    if (host.includes('manohardental')) project = 'manohar_dental';
    else if (host.includes('tranquil')) project = 'tranquil';
    else if (host.includes('elenor')) project = 'elenor';

    const ua = req.headers['user-agent'] || '';
    const device = /mobile|android|iphone/i.test(ua) ? 'Mobile' : 'Desktop';
    const browser = /chrome/i.test(ua) ? 'Chrome' : /firefox/i.test(ua) ? 'Firefox' : /safari/i.test(ua) ? 'Safari' : 'Other';
    const os = /android/i.test(ua) ? 'Android' : /iphone|ipad/i.test(ua) ? 'iOS' : /windows/i.test(ua) ? 'Windows' : /mac/i.test(ua) ? 'Mac' : 'Other';

    const session_id = body.session_id || ('sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9));

    const visitor = {
      project: project,
      created_at: new Date(),
      session_id: session_id,
      ip_address: ip,
      gclid: sanitize(body.gclid, 200),
      utm_source: sanitize(body.utm_source, 100),
      utm_medium: sanitize(body.utm_medium, 100),
      utm_campaign: sanitize(body.utm_campaign, 200),
      utm_term: sanitize(body.utm_term, 200),
      utm_content: sanitize(body.utm_content, 200),
      landing_page: sanitize(body.page, 500),
      referrer: sanitize(body.referrer, 500),
      user_agent: ua.substring(0, 500),
      country: null,
      device: device,
      browser: browser,
      os: os,
      is_bot: /bot|crawler|spider|scraper/i.test(ua)
    };

    const db = (await clientPromise).db('client_tracking');

    var eventId = body.event_id;
    if (eventId) {
      var recent = await db.collection('page_events').findOne({
        event_id: eventId,
        created_at: { $gte: new Date(Date.now() - 10000) }
      });
      if (recent) return res.status(200).json({ ok: true, deduped: true });
    }

    var visitorResult = await db.collection('visitors').insertOne(visitor);

    if (body.event_type) {
      await db.collection('page_events').insertOne({
        project: project,
        visitor_id: visitorResult.insertedId,
        session_id: session_id,
        event_type: body.event_type,
        page: visitor.landing_page,
        metadata: body.metadata || {},
        event_id: eventId || null,
        created_at: new Date()
      });
    }

    return res.status(200).json({ ok: true, visitor_id: visitorResult.insertedId });
  } catch (err) {
    console.error('Track visitor error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
