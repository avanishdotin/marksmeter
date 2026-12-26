// Free hosting puts the server to sleep when nobody visits. This wakes it quietly in the background.
(() => {
  const FRESH = 10 * 60 * 1000;   // the server stays awake for about 15 minutes
  const GIVE_UP = 150000;
  const API = String(window.API_BASE || '').trim().replace(/\/+$/, '');
  window.apiUrl = path => API + path;
  let lastOk = 0, pending = null;

  async function ping() {
    try {
      const r = await fetch(apiUrl('/api/health'), { cache: 'no-store', signal: AbortSignal.timeout(10000) });
      return r.ok && (await r.json()).app === 'marksmeter';
    } catch { return false; } // asleep, offline, or the host is still starting it
  }
  async function wake() {
    const start = Date.now();
    while (Date.now() - start < GIVE_UP) {
      if (await ping()) { lastOk = Date.now(); return; }
      await new Promise(r => setTimeout(r, 3000));
    }
    throw new Error('The server did not respond. Please check your internet and try again.');
  }
  window.serverReady = () => {
    if (Date.now() - lastOk < FRESH) return Promise.resolve();
    pending = pending || wake().finally(() => { pending = null; });
    return pending;
  };
  const check = () => { serverReady().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  // when this server also serves the page, keep a copy so it opens even while the server sleeps
  if ('serviceWorker' in navigator && (!API || API === location.origin)) navigator.serviceWorker.register('/sw.js').catch(() => {});
  check();
})();
