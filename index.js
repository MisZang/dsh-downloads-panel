/** Host half: tracks browser + agent downloads, serves state/settings/action routes. */
import { readFile, readdir, stat, mkdir, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

export const inject = ['webServer'];

/** Managed ego browser profile candidates: Chromium writes the CDP port here on launch. */
const HOME = homedir();
const PORT_FILE_CANDIDATES = [
  join(process.env.LOCALAPPDATA || join(HOME, 'AppData', 'Local'), 'ego-lite-linux', 'profile', 'DevToolsActivePort'),
  join(HOME, '.dsh', 'cache', 'dsh-browser-cdp', 'chrome-profile', 'DevToolsActivePort'),
  join(HOME, '.cache', 'ego-browser', 'profile', 'DevToolsActivePort'),
];
const STATE_DIR = join(HOME, '.dsh', 'cache', 'dsh-downloads-panel');
const STATE_FILE = join(STATE_DIR, 'state.json');
const SETTINGS_FILE = join(STATE_DIR, 'settings.json');
const USER_DOWNLOADS = join(HOME, 'Downloads');
const MAX_ITEMS = 200;
const WEEK_MS = 7 * 24 * 3600 * 1000;

export function apply(ctx) {
  const webServer = ctx.webServer ?? (typeof ctx.get === 'function' ? ctx.get('webServer') : undefined);

  const items = new Map(); // id -> item
  let reqId = 1;
  let ws = null;
  let connecting = false;
  let cdpConnected = false;
  const pending = new Map();
  const settings = { downloadDir: USER_DOWNLOADS, takeover: false };

  // ---------- persistence ----------
  async function persist() {
    try {
      await mkdir(STATE_DIR, { recursive: true });
      await writeFile(STATE_FILE, JSON.stringify([...items.values()]));
    } catch { /* best effort */ }
  }
  async function load() {
    try {
      const raw = JSON.parse(await readFile(STATE_FILE, 'utf8'));
      if (Array.isArray(raw)) for (const it of raw) if (it && typeof it.id === 'string') items.set(it.id, it);
    } catch { /* first run */ }
    try {
      const s = JSON.parse(await readFile(SETTINGS_FILE, 'utf8'));
      if (typeof s.downloadDir === 'string' && s.downloadDir) settings.downloadDir = s.downloadDir;
      if (typeof s.takeover === 'boolean') settings.takeover = s.takeover;
    } catch { /* defaults */ }
  }
  async function saveSettings() {
    try {
      await mkdir(STATE_DIR, { recursive: true });
      await writeFile(SETTINGS_FILE, JSON.stringify(settings));
    } catch { /* best effort */ }
  }

  // ---------- item bookkeeping ----------
  function prune() {
    const cutoff = Date.now() - WEEK_MS;
    for (const [k, v] of items) if ((v.startedAt || 0) < cutoff) items.delete(k);
    while (items.size > MAX_ITEMS) {
      let oldestKey = null;
      let oldest = null;
      for (const [k, v] of items) if (!oldest || (v.startedAt || 0) < oldest.startedAt) { oldest = v; oldestKey = k; }
      if (!oldestKey) break;
      items.delete(oldestKey);
    }
  }
  function upsert(item) { items.set(item.id, item); prune(); }
  function hasActiveDownload() {
    for (const v of items.values()) if (v.state === 'inProgress') return true;
    return false;
  }

  // ---------- CDP ----------
  function cdpSend(method, params) {
    return new Promise((resolve) => {
      if (!ws || ws.readyState !== 1) return resolve(undefined);
      const id = reqId++;
      pending.set(id, resolve);
      try { ws.send(JSON.stringify({ id, method, params })); } catch { pending.delete(id); resolve(undefined); }
    });
  }

  async function readActivePort() {
    for (const file of PORT_FILE_CANDIDATES) {
      try {
        const lines = (await readFile(file, 'utf8')).trim().split(/\r?\n/);
        const port = parseInt(lines[0], 10);
        const path = lines[1] || '';
        if (port && /^\/devtools\//.test(path)) return { port, path };
      } catch { /* try next candidate */ }
    }
    return null;
  }

  /**
   * Arm download behavior. Passive mode (takeover off) only turns on events and
   * leaves the save directory alone, so dsh-browser-cdp's per-download arming
   * (its own temp dir + saveAs) is never fought. Takeover mode points NEW
   * downloads at settings.downloadDir, but stands down while any download is
   * in flight so an armed agent download is never redirected mid-round.
   */
  function applyBehavior() {
    if (!ws || ws.readyState !== 1) return;
    if (hasActiveDownload()) return;
    const params = settings.takeover
      ? { behavior: 'allow', downloadPath: settings.downloadDir, eventsEnabled: true }
      : { behavior: 'default', eventsEnabled: true };
    cdpSend('Browser.setDownloadBehavior', params);
  }

  /** Best-effort: where did this completed download land? */
  async function locateFile(filename) {
    const now = Date.now();
    const dirs = [settings.downloadDir, USER_DOWNLOADS];
    try {
      const base = tmpdir();
      for (const e of await readdir(base, { withFileTypes: true })) {
        if (e.isDirectory() && e.name.startsWith('ego-browser-downloads-')) dirs.push(join(base, e.name));
      }
    } catch { /* no temp scan */ }
    for (const dir of dirs) {
      const full = join(dir, filename);
      try {
        const st = await stat(full);
        if (now - st.mtimeMs < 10 * 60 * 1000) return full;
      } catch { /* next */ }
    }
    return null;
  }

  function connectCdp() {
    if (ws || connecting) return;
    connecting = true;
    readActivePort().then((active) => {
      if (!active) { connecting = false; return; }
      const { port, path } = active;
      let socket;
      try { socket = new WebSocket(`ws://127.0.0.1:${port}${path}`); } catch { connecting = false; return; }
      socket.addEventListener('open', () => {
        connecting = false;
        ws = socket;
        cdpConnected = true;
        applyBehavior();
      });
      socket.addEventListener('message', (ev) => {
        let msg;
        try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : String(ev.data)); } catch { return; }
        if (msg.id && pending.has(msg.id)) {
          const r = pending.get(msg.id);
          pending.delete(msg.id);
          r(msg.result);
          return;
        }
        if (msg.method === 'Browser.downloadWillBegin') {
          const p = msg.params || {};
          upsert({
            id: `cdp:${p.guid}`,
            guid: p.guid,
            url: p.url || '',
            filename: p.suggestedFilename || 'download',
            receivedBytes: 0,
            totalBytes: 0,
            state: 'inProgress',
            source: 'cdp',
            startedAt: Date.now(),
          });
        } else if (msg.method === 'Browser.downloadProgress') {
          const p = msg.params || {};
          const it = items.get(`cdp:${p.guid}`);
          if (it) {
            if (typeof p.receivedBytes === 'number') it.receivedBytes = p.receivedBytes;
            if (typeof p.totalBytes === 'number') it.totalBytes = p.totalBytes;
            if (p.state) it.state = p.state;
            if (p.state === 'completed') {
              it.completedAt = Date.now();
              locateFile(it.filename).then((full) => {
                if (!full) return;
                it.path = full;
                it.origin = full.includes('ego-browser-downloads-') || full.startsWith(tmpdir()) ? 'agent' : 'browser';
              }).catch(() => {});
            }
          } else {
            upsert({
              id: `cdp:${p.guid}`,
              guid: p.guid,
              url: '',
              filename: 'download',
              receivedBytes: p.receivedBytes || 0,
              totalBytes: p.totalBytes || 0,
              state: p.state || 'inProgress',
              source: 'cdp',
              startedAt: Date.now(),
            });
          }
        }
      });
      const close = () => {
        connecting = false;
        if (ws === socket) { ws = null; cdpConnected = false; }
        for (const resolve of pending.values()) resolve(undefined);
        pending.clear();
        try { socket.close(); } catch { /* already closed */ }
      };
      socket.addEventListener('close', close);
      socket.addEventListener('error', close);
    }).catch(() => { connecting = false; });
  }

  // ---------- filesystem scans ----------
  /** Agent (model-initiated) downloads: ego runtime temp dirs. */
  async function scanTemp() {
    const base = tmpdir();
    let dirs = [];
    try {
      dirs = (await readdir(base, { withFileTypes: true }))
        .filter((e) => e.isDirectory() && e.name.startsWith('ego-browser-downloads-'))
        .map((e) => join(base, e.name));
    } catch { return; }
    for (const dir of dirs) {
      let files = [];
      try { files = await readdir(dir, { withFileTypes: true }); } catch { continue; }
      for (const f of files) {
        if (!f.isFile()) continue;
        const cr = f.name.endsWith('.crdownload');
        const name = cr ? f.name.slice(0, -'.crdownload'.length) : f.name;
        if (!name) continue;
        const full = join(dir, f.name);
        let st;
        try { st = await stat(full); } catch { continue; }
        if (Date.now() - st.mtimeMs > WEEK_MS) continue;
        const id = `tmp:${dir}:${name}`;
        const prev = items.get(id);
        // Skip files a CDP event already tracks under a different id.
        if (!prev) {
          let dup = false;
          for (const v of items.values()) {
            if (v.source === 'cdp' && v.filename === name && Date.now() - (v.startedAt || 0) < 3600_000) { dup = true; if (!v.path) v.path = full; break; }
          }
          if (dup) continue;
        }
        upsert({
          id,
          url: (prev && prev.url) || '',
          filename: name,
          path: full,
          receivedBytes: st.size,
          totalBytes: (prev && prev.totalBytes) || 0,
          state: cr ? 'inProgress' : 'completed',
          source: 'tmp',
          origin: 'agent',
          startedAt: (prev && prev.startedAt) || st.birthtimeMs || st.mtimeMs,
          completedAt: !cr ? ((prev && prev.completedAt) || st.mtimeMs) : (prev && prev.completedAt),
        });
      }
    }
    // A crdownload that vanished was either moved by saveAs or cleaned up.
    for (const [k, v] of [...items]) {
      if (v.source !== 'tmp' || v.state !== 'inProgress') continue;
      const finalPath = join(v.path, '..', v.filename);
      let st;
      try { st = await stat(finalPath); } catch { continue; }
      v.state = 'completed';
      v.path = finalPath;
      v.receivedBytes = st.size;
      v.completedAt = Date.now();
    }
  }

  /** User downloads in ~/Downloads (passive fallback when CDP is offline). */
  async function scanFs() {
    let entries = [];
    try { entries = await readdir(USER_DOWNLOADS, { withFileTypes: true }); } catch { return; }
    const now = Date.now();
    const seen = new Set();
    for (const e of entries) {
      if (!e.isFile() || !e.name.endsWith('.crdownload')) continue;
      const full = join(USER_DOWNLOADS, e.name);
      let st;
      try { st = await stat(full); } catch { continue; }
      if (now - (st.birthtimeMs || st.mtimeMs) > WEEK_MS) continue;
      seen.add(full);
      const id = `fs:${full}`;
      const prev = items.get(id);
      upsert({
        id,
        url: '',
        filename: e.name.slice(0, -'.crdownload'.length),
        path: full,
        receivedBytes: st.size,
        totalBytes: (prev && prev.totalBytes) || 0,
        state: 'inProgress',
        source: 'fs',
        origin: 'browser',
        startedAt: (prev && prev.startedAt) || st.birthtimeMs || now,
      });
    }
    for (const [k, v] of [...items]) {
      if (v.source !== 'fs' || v.state !== 'inProgress' || seen.has(k.slice(3))) continue;
      const finalPath = k.slice(3);
      let st;
      try { st = await stat(finalPath); } catch { items.delete(k); continue; }
      v.state = 'completed';
      v.path = finalPath;
      v.receivedBytes = st.size;
      v.totalBytes = st.size;
      v.completedAt = Date.now();
    }
  }

  // ---------- HTTP ----------
  function sendJson(res, code, obj) {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
  }
  function readBody(req) {
    return new Promise((resolve) => {
      let data = '';
      req.on('data', (c) => { data += c; if (data.length > 1e6) req.destroy(); });
      req.on('end', () => resolve(data));
      req.on('error', () => resolve(''));
    });
  }

  function stateHandler(req, res) {
    if (req.method !== 'GET') return sendJson(res, 405, { ok: false, code: 'method-not-allowed' });
    sendJson(res, 200, {
      ok: true,
      cdpConnected,
      settings,
      items: [...items.values()].sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0)).slice(0, MAX_ITEMS),
    });
  }

  async function settingsHandler(req, res) {
    if (req.method === 'GET') return sendJson(res, 200, { ok: true, settings });
    if (req.method !== 'POST') return sendJson(res, 405, { ok: false, code: 'method-not-allowed' });
    try {
      const body = JSON.parse((await readBody(req)) || '{}');
      if (typeof body.downloadDir === 'string' && body.downloadDir.trim()) settings.downloadDir = body.downloadDir.trim();
      if (typeof body.takeover === 'boolean') settings.takeover = body.takeover;
      await saveSettings();
      applyBehavior();
      sendJson(res, 200, { ok: true, settings });
    } catch (e) {
      sendJson(res, 200, { ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  }

  async function actionHandler(req, res) {
    if (req.method !== 'POST') return sendJson(res, 405, { ok: false, code: 'method-not-allowed' });
    try {
      const body = JSON.parse((await readBody(req)) || '{}');
      if (body.action === 'clear') {
        items.clear();
        await persist();
        return sendJson(res, 200, { ok: true });
      }
      if (body.action === 'open-dir') {
        await stat(settings.downloadDir);
        spawn('explorer.exe', [settings.downloadDir], { detached: true, stdio: 'ignore' }).unref();
        return sendJson(res, 200, { ok: true });
      }
      if (body.action === 'reveal') {
        const it = items.get(String(body.id || ''));
        if (!it || !it.path) return sendJson(res, 200, { ok: false, error: 'no path' });
        try { await stat(it.path); } catch { return sendJson(res, 200, { ok: false, error: 'file moved or deleted' }); }
        spawn('explorer.exe', ['/select,', it.path], { detached: true, stdio: 'ignore' }).unref();
        return sendJson(res, 200, { ok: true });
      }
      sendJson(res, 200, { ok: false, error: 'unknown action' });
    } catch (e) {
      sendJson(res, 200, { ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  }

  function registerRoutes() {
    if (!webServer || typeof webServer.register !== 'function') return undefined;
    const disposers = [];
    for (const [path, handler] of [
      ['/api/dsh-downloads/state', stateHandler],
      ['/api/dsh-downloads/settings', settingsHandler],
      ['/api/dsh-downloads/action', actionHandler],
    ]) {
      try { disposers.push(webServer.register({ kind: 'exact', path, handler })); } catch { /* ignore */ }
    }
    return () => disposers.forEach((d) => { try { d(); } catch { /* ignore */ } });
  }

  load();
  ctx.effect(() => {
    // Wrap every timer body: an exception escaping a timer would be an
    // uncaught fatal error and take the whole DSH host process down.
    const safe = (fn) => () => { try { Promise.resolve(fn()).catch(() => {}); } catch { /* never throw */ } };
    const timers = [];
    timers.push(setInterval(safe(connectCdp), 3000));
    timers.push(setInterval(safe(applyBehavior), 5000));
    timers.push(setInterval(safe(scanTemp), 3000));
    timers.push(setInterval(safe(scanFs), 2000));
    timers.push(setInterval(safe(persist), 10000));
    const disposeRoutes = registerRoutes();
    return () => {
      timers.forEach(clearInterval);
      try { if (typeof disposeRoutes === 'function') disposeRoutes(); } catch { /* ignore */ }
      if (ws) { try { ws.close(); } catch { /* ignore */ } ws = null; cdpConnected = false; }
      persist();
    };
  }, 'dsh-downloads-panel monitor');
}
