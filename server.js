const http = require('http');
const fs = require('fs');
const path = require('path');
const { parseDigialm } = require('./parser');

const PORT = process.env.PORT || 3000;
const MAX = 8 * 1024 * 1024;
// Only these domains are fetched (protects against SSRF). Extend with the ALLOWED_HOSTS env variable.
const ALLOWED = (process.env.ALLOWED_HOSTS || 'digialm.com').split(',').map(s => s.trim());

function checkUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new Error('That link is not valid.'); }
  const ok = ALLOWED.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
  if (!['http:', 'https:'].includes(u.protocol) || !ok || u.port || u.username)
    throw new Error('This website is not supported yet. Save the page and use "Upload file" instead.');
  return u;
}

const BROWSER = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-IN,en;q=0.9'
};

async function fetchSheet(raw) {
  let u = checkUrl(raw);
  u.hash = '';
  const signal = AbortSignal.timeout(25000);
  let retried = false;
  for (let hop = 0; hop < 5; hop++) {
    // FETCH_PROXY (optional): address of a small relay running in India (see worker/relay.js)
    const target = process.env.FETCH_PROXY ? new URL(process.env.FETCH_PROXY + '?u=' + encodeURIComponent(u.href)) : u;
    const r = await fetch(target, { redirect: 'manual', signal, headers: BROWSER });
    if (r.status >= 300 && r.status < 400) { u = checkUrl(new URL(r.headers.get('location'), u).href); continue; }
    if (r.status === 404 && !retried && u.pathname.includes('//')) {
      // some links contain a double slash; try the cleaned path once
      retried = true;
      u = new URL(u.href); u.pathname = u.pathname.replace(/\/{2,}/g, '/');
      continue;
    }
    if (!r.ok) throw new Error(r.status === 404 || r.status === 403
      ? 'The exam website did not return this response sheet. The link has probably expired or was copied incompletely. Please open the response sheet again, copy the full link, or save the page and use "Upload file".'
      : `The response sheet could not be opened (status ${r.status}). Please try again, or use "Upload file".`);
    const chunks = []; let size = 0;
    for await (const c of r.body) {
      size += c.length;
      if (size > MAX) throw new Error('The page is too large.');
      chunks.push(c);
    }
    return { html: Buffer.concat(chunks).toString('utf8'), url: u.href };
  }
  throw new Error('Too many redirects.');
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > MAX * 1.5) { reject(new Error('The file is too large.')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

// Other website addresses allowed to use this server, e.g. your Static Site (comma separated)
const SITES = (process.env.SITE_ORIGIN || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);

const hits = new Map(); // simple rate limit: 20 request / minute / IP
setInterval(() => hits.clear(), 60000).unref();
const send = (res, code, type, body) => {
  res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'X-App': 'marksmeter', 'Cache-Control': 'no-cache' }); res.end(body);
};
const FILES = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'],
  '/exams.js': ['exams.js', 'text/javascript'], '/score.js': ['score.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css'],
  '/analysis.js': ['analysis.js', 'text/javascript'],
  '/card.js': ['card.js', 'text/javascript'],
  '/keyfile.js': ['keyfile.js', 'text/javascript'],
  '/pdfsheet.js': ['pdfsheet.js', 'text/javascript'],
  '/version.js': ['version.js', 'text/javascript'],
  '/cutoffs.js': ['cutoffs.js', 'text/javascript'],
  '/config.js': ['config.js', 'text/javascript'], '/wake.js': ['wake.js', 'text/javascript'], '/sw.js': ['sw.js', 'text/javascript'], '/demo.html': ['demo.html', 'text/html'],
  '/robots.txt': ['robots.txt', 'text/plain'],
  '/favicon.ico': ['favicon.ico', 'image/x-icon'], '/icon.svg': ['icon.svg', 'image/svg+xml'], '/icon-180.png': ['icon-180.png', 'image/png'], '/icon-192.png': ['icon-192.png', 'image/png'], '/sitemap.xml': ['sitemap.xml', 'application/xml'] };

http.createServer(async (req, res) => {
  const route = req.url.split('?')[0];
  const origin = req.headers.origin;
  if (route.startsWith('/api/') && SITES.includes(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  // used by the page to see whether the server is awake
  if (route === '/api/health') return send(res, 200, 'application/json', JSON.stringify({ app: 'marksmeter' }));
  if (req.method === 'POST' && route === '/api/analyze') {
    try {
      // behind a hosting proxy, set TRUST_PROXY=1 so each visitor gets a separate limit
      const forwarded = process.env.TRUST_PROXY && req.headers['x-forwarded-for'];
      const ip = forwarded ? forwarded.split(',')[0].trim() : req.socket.remoteAddress;
      hits.set(ip, (hits.get(ip) || 0) + 1);
      if (hits.get(ip) > 20) throw new Error('Too many requests. Please try again in a minute.');
      const { url, html } = JSON.parse(await readBody(req));
      const sheet = html ? { html } : await fetchSheet(String(url || '').trim());
      const data = parseDigialm(sheet.html, sheet.url);
      if (!data.questions.length) throw new Error('No questions were found. Only TCS iON / Digialm response sheets are supported right now.');
      send(res, 200, 'application/json', JSON.stringify(data));
    } catch (e) {
      const msg = e.name === 'TimeoutError' || e.message === 'fetch failed'
        ? 'Could not connect to the website. Please save the page and use "Upload file".' : e.message;
      send(res, 400, 'application/json', JSON.stringify({ error: msg }));
    }
    return;
  }
  // This server is the API only. Its own address sends visitors (and Google) to the website so there is one page, not two copies
  const host = (req.headers.host || '').toLowerCase();
  if (SITES.length && !SITES.some(site => new URL(site).host.toLowerCase() === host)) {
    if (route === '/sw.js') { // an old copy of the app on this address removes itself
      return send(res, 200, 'text/javascript; charset=utf-8', "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.map(c=>caches.delete(c)))).then(()=>self.registration.unregister())));");
    }
    res.writeHead(301, { Location: SITES[0] + req.url, 'Cache-Control': 'no-cache', 'X-Robots-Tag': 'noindex' });
    return res.end();
  }
  const f = FILES[route];
  if (!f) return send(res, 404, 'text/plain', 'Not found');
  send(res, 200, f[1] + (/^(text|application\/xml|image\/svg)/.test(f[1]) ? '; charset=utf-8' : ''), fs.readFileSync(path.join(__dirname, 'public', f[0])));
}).listen(PORT, () => console.log(`Running at http://localhost:${PORT}`));
