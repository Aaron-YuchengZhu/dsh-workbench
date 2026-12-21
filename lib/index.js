import os from 'node:os';
import { promises as fsp } from 'node:fs';
import path from 'node:path';

export const name = 'dsh-file-explorer';
export const inject = ['webServer', 'fs', 'sessions'];

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function rawList(dir) {
  const dirents = await fsp.readdir(dir, { withFileTypes: true });
  const entries = [];
  for (const d of dirents) {
    let type = 'other';
    let size = null;
    try {
      if (d.isSymbolicLink()) {
        const st = await fsp.stat(path.join(dir, d.name));
        type = st.isDirectory() ? 'directory' : st.isFile() ? 'file' : 'other';
        if (st.isFile()) size = st.size;
      } else if (d.isDirectory()) {
        type = 'directory';
      } else if (d.isFile()) {
        type = 'file';
        size = (await fsp.stat(path.join(dir, d.name))).size;
      }
    } catch {
      // unreadable child
    }
    entries.push({ name: d.name, type, size });
  }
  entries.sort((a, b) => {
    const da = a.type === 'directory' ? 0 : 1;
    const db = b.type === 'directory' ? 0 : 1;
    return da - db || a.name.localeCompare(b.name);
  });
  return entries;
}

async function driveRoots() {
  if (process.platform !== 'win32') return ['/'];
  const out = [];
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  await Promise.all([...letters].map(async (L) => {
    const root = L + ':\\';
    try { await fsp.access(root); out.push(root); } catch { /* absent drive */ }
  }));
  out.sort();
  return out;
}

function mimeOf(p) {
  const ext = path.extname(p).toLowerCase();
  const m = {
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
    '.svg': 'image/svg+xml', '.bmp': 'image/bmp', '.ico': 'image/x-icon', '.pdf': 'application/pdf',
  };
  return m[ext] || 'application/octet-stream';
}

const SKIP_DIRS = /^(node_modules|\.git|\.svn|\.hg|\$RECYCLE\.BIN|System Volume Information|~~\$.*)$/i;
let dirIndex = { at: 0, list: [] };

async function ensureDirIndex() {
  if (dirIndex.list.length && Date.now() - dirIndex.at < 5 * 60 * 1000) return dirIndex.list;
  const roots = await driveRoots();
  const queue = roots.map((r) => ({ dir: r, depth: 0 }));
  const list = [];
  let visited = 0;
  const started = Date.now();
  while (queue.length && list.length < 20000 && visited < 25000 && Date.now() - started < 3500) {
    const cur = queue.shift();
    let ents;
    try { ents = await fsp.readdir(cur.dir, { withFileTypes: true }); } catch { continue; }
    for (const d of ents) {
      if (!d.isDirectory()) continue;
      if (SKIP_DIRS.test(d.name)) continue;
      const full = cur.dir.endsWith('\\') || cur.dir.endsWith('/') ? cur.dir + d.name : cur.dir + path.sep + d.name;
      list.push({ name: d.name, path: full + '\\' });
      visited++;
      if (cur.depth < 4) queue.push({ dir: full, depth: cur.depth + 1 });
    }
  }
  dirIndex = { at: Date.now(), list };
  return list;
}

export function apply(ctx, config = {}) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/file-explorer/api/list',
    auth: 'required',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const raw = url.searchParams.get('path') || os.homedir();
        let target = null;
        let info = null;
        try {
          target = await ctx.fs.resolve(raw);
          info = await ctx.fs.stat(target);
        } catch { /* fall through */ }
        const isDir = info ? info.type === 'directory' : (await fsp.stat(raw).catch(() => null))?.isDirectory() === true;
        if (!isDir) { sendJson(res, 400, { error: 'not-a-directory', path: raw }); return; }
        let entries;
        if (target && info) {
          try {
            entries = (await ctx.fs.listDir(target)).map((e) => ({ name: e.name, type: e.type, size: e.size ?? null }));
          } catch {
            entries = await rawList(raw);
          }
        } else {
          entries = await rawList(raw);
        }
        sendJson(res, 200, { path: raw, entries });
      } catch (err) {
        sendJson(res, 500, { error: 'fs-error', message: String(err && err.message ? err.message : err) });
      }
    },
  }), 'file-explorer: list route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/file-explorer/api/roots',
    auth: 'required',
    handler: (req, res) => {
      sendJson(res, 200, { roots: [{ id: 'home', label: 'Home', path: os.homedir() }] });
    },
  }), 'file-explorer: roots route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/file-explorer/api/session-cwd',
    auth: 'required',
    handler: (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const sessionId = url.searchParams.get('sessionId') || '';
        let cwd = null;
        if (sessionId && ctx.sessions && typeof ctx.sessions.get === 'function') {
          const s = ctx.sessions.get(sessionId);
          const header = s && s.header;
          if (header && typeof header.cwd === 'string' && header.cwd) cwd = header.cwd;
        }
        sendJson(res, 200, { cwd });
      } catch (err) {
        sendJson(res, 200, { cwd: null });
      }
    },
  }), 'file-explorer: session-cwd route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/file-explorer/api/autocomplete',
    auth: 'required',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const q = url.searchParams.get('q') || '';
        const drives = await driveRoots();
        const items = [];
        if (/^[A-Za-z]?:?$/.test(q)) {
          for (const d of drives) {
            if (!q || d[0].toLowerCase() === q[0].toLowerCase()) items.push({ path: d, type: 'directory' });
          }
          if (q) {
            const idx = await ensureDirIndex();
            const ql = q.toLowerCase();
            for (const it of idx) {
              if (items.length >= 14) break;
              if (it.name.toLowerCase().startsWith(ql)) items.push({ path: it.path, type: 'directory' });
            }
          }
          sendJson(res, 200, { items });
          return;
        }
        if (q && (q.includes('\\') || q.includes('/'))) {
          const sepIdx = Math.max(q.lastIndexOf('\\'), q.lastIndexOf('/'));
          const parent = q.slice(0, sepIdx + 1);
          const prefix = q.slice(sepIdx + 1);
          const low = prefix.toLowerCase();
          try {
            const ents = await fsp.readdir(parent, { withFileTypes: true });
            const dirs = ents.filter((d) => d.isDirectory() && d.name.toLowerCase().startsWith(low));
            const files = ents.filter((d) => !d.isDirectory() && d.name.toLowerCase().startsWith(low));
            for (const d of dirs.concat(files)) {
              if (items.length >= 14) break;
              const full = parent.endsWith('\\') || parent.endsWith('/') ? parent + d.name : parent + path.sep + d.name;
              items.push({ path: d.isDirectory() ? full + '\\' : full, type: d.isDirectory() ? 'directory' : 'file' });
            }
          } catch { /* unreadable parent */ }
          sendJson(res, 200, { items });
          return;
        }
        if (q) {
          const ql = q.toLowerCase();
          const idx = await ensureDirIndex();
          for (const it of idx) {
            if (items.length >= 14) break;
            if (it.name.toLowerCase().includes(ql)) items.push({ path: it.path, type: 'directory' });
          }
          sendJson(res, 200, { items });
          return;
        }
        sendJson(res, 200, { items: drives.map((d) => ({ path: d, type: 'directory' })) });
      } catch (err) {
        sendJson(res, 200, { items: [] });
      }
    },
  }), 'file-explorer: autocomplete route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/file-explorer/api/read',
    auth: 'required',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const raw = url.searchParams.get('path') || '';
        const st = await fsp.stat(raw);
        if (!st.isFile()) { sendJson(res, 400, { error: 'not-a-file', path: raw }); return; }
        const max = 512 * 1024;
        const buf = await fsp.readFile(raw);
        const head = buf.subarray(0, 4096);
        const isBinary = head.includes(0);
        if (isBinary) {
          sendJson(res, 200, { kind: 'binary', size: st.size, mime: mimeOf(raw) });
        } else {
          sendJson(res, 200, { kind: 'text', size: st.size, mime: mimeOf(raw), truncated: buf.length > max, content: buf.subarray(0, max).toString('utf8') });
        }
      } catch (err) {
        sendJson(res, 500, { error: 'read-error', message: String(err && err.message ? err.message : err) });
      }
    },
  }), 'file-explorer: read route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/file-explorer/api/raw',
    auth: 'required',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const raw = url.searchParams.get('path') || '';
        const st = await fsp.stat(raw);
        if (!st.isFile() || st.size > 16 * 1024 * 1024) { res.writeHead(404); res.end(); return; }
        const data = await fsp.readFile(raw);
        res.writeHead(200, { 'content-type': mimeOf(raw), 'content-length': data.length, 'cache-control': 'no-store' });
        res.end(data);
      } catch {
        res.writeHead(404); res.end();
      }
    },
  }), 'file-explorer: raw route');
}
