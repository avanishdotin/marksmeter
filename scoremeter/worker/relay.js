// Cloudflare Worker: opens digialm response sheet links and returns the page.
// Deploy at dash.cloudflare.com > Workers & Pages > Create > Hello World > paste this > Deploy.
export default {
  async fetch(req) {
    const t = new URL(req.url).searchParams.get('u');
    let u;
    try { u = new URL(t); } catch { return new Response('bad link', { status: 400 }); }
    if (u.protocol !== 'https:' || !(u.hostname === 'digialm.com' || u.hostname.endsWith('.digialm.com')))
      return new Response('not allowed', { status: 403 });
    const r = await fetch(u.href, { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) Chrome/124 Mobile Safari/537.36' } });
    return new Response(r.body, { status: r.status, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
};
