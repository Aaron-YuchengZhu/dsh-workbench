import os from 'node:os';
import { promises as fsp } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const name = 'dsh-file-explorer';
export const inject = ['webServer', 'fs', 'sessions'];

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    let s = '';
    req.on('data', (c) => { s += c; if (s.length > 4 * 1024 * 1024) req.destroy(); });
    req.on('end', () => resolve(s));
    req.on('error', () => resolve(s));
  });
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
    } catch { /* unreadable child */ }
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
    '.html': 'text/html', '.htm': 'text/html', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.wav': 'audio/wav',
  };
  return m[ext] || 'application/octet-stream';
}

function safeName(name) {
  return typeof name === 'string' && name.length > 0 && name.length < 255 && !/[\\/]/.test(name) && name !== '.' && name !== '..';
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

async function searchPaths(root, q, withContent) {
  const items = [];
  const ql = String(q || '').toLowerCase();
  if (!ql) return { items, truncated: false };
  const queue = [root];
  let visited = 0;
  const started = Date.now();
  while (queue.length && items.length < 80 && visited < 4000 && Date.now() - started < 3000) {
    const dir = queue.shift();
    let ents;
    try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch { continue; }
    for (const d of ents) {
      if (visited++ > 4000) break;
      if (SKIP_DIRS.test(d.name)) continue;
      const full = path.join(dir, d.name);
      if (d.isDirectory()) {
        queue.push(full);
        if (d.name.toLowerCase().includes(ql)) items.push({ path: full, name: d.name, type: 'directory' });
      } else if (d.isFile()) {
        if (d.name.toLowerCase().includes(ql)) items.push({ path: full, name: d.name, type: 'file' });
        else if (withContent && ql.length >= 2) {
          try {
            const st = await fsp.stat(full);
            if (st.size <= 512 * 1024) {
              const buf = await fsp.readFile(full);
              if (!buf.subarray(0, 2048).includes(0)) {
                const text = buf.toString('utf8');
                const i = text.toLowerCase().indexOf(ql);
                if (i >= 0) {
                  const lineNo = text.slice(0, i).split('\n').length;
                  items.push({ path: full, name: d.name, type: 'file', line: lineNo, snippet: text.slice(i - 30 < 0 ? 0 : i - 30, i + 60).replace(/\s+/g, ' ') });
                }
              }
            }
          } catch { /* skip unreadable */ }
        }
      }
    }
  }
  return { items, truncated: queue.length > 0 };
}

function gitStatusFor(p) {
  try {
    let cwd = p;
    try { const st = require && null; } catch { /* noop */ }
    const root = execFileSync('git', ['-C', cwd, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', timeout: 4000, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }).trim();
    let branch = '';
    try { branch = execFileSync('git', ['-C', root, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8', timeout: 4000, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }).trim(); } catch { branch = ''; }
    const out = execFileSync('git', ['-C', root, 'status', '--porcelain', '--untracked-files=all'], { encoding: 'utf8', timeout: 6000, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    const files = {};
    for (const line of out.split('\n')) {
      if (!line || line.length < 4) continue;
      const code = line.slice(0, 2);
      let rel = line.slice(3).trim();
      const arrow = rel.indexOf(' -> ');
      if (arrow >= 0) rel = rel.slice(arrow + 4);
      if (rel.startsWith('"') && rel.endsWith('"')) rel = rel.slice(1, -1);
      const abs = path.resolve(root, rel);
      files[abs] = code.trim() || '?';
      files[abs.replace(/\\/g, '/')] = code.trim() || '?';
    }
    return { ok: true, root, branch, files };
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : e).slice(0, 200) };
  }
}

export function apply(ctx, config = {}) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/file-explorer/api/list', auth: 'required',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const raw = url.searchParams.get('path') || os.homedir();
        let target = null, info = null;
        try { target = await ctx.fs.resolve(raw); info = await ctx.fs.stat(target); } catch { /* fallback below */ }
        const isDir = info ? info.type === 'directory' : (await fsp.stat(raw).catch(() => null))?.isDirectory() === true;
        if (!isDir) { sendJson(res, 400, { error: 'not-a-directory', path: raw }); return; }
        let entries;
        if (target && info) {
          try { entries = (await ctx.fs.listDir(target)).map((e) => ({ name: e.name, type: e.type, size: e.size ?? null })); }
          catch { entries = await rawList(raw); }
        } else entries = await rawList(raw);
        sendJson(res, 200, { path: raw, entries });
      } catch (err) {
        sendJson(res, 500, { error: 'fs-error', message: String(err && err.message ? err.message : err) });
      }
    },
  }), 'file-explorer: list route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/file-explorer/api/roots', auth: 'required',
    handler: (req, res) => { sendJson(res, 200, { roots: [{ id: 'home', label: 'Home', path: os.homedir() }] }); },
  }), 'file-explorer: roots route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/file-explorer/api/session-cwd', auth: 'required',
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
      } catch { sendJson(res, 200, { cwd: null }); }
    },
  }), 'file-explorer: session-cwd route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/file-explorer/api/autocomplete', auth: 'required',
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
            for (const it of idx) { if (items.length >= 14) break; if (it.name.toLowerCase().startsWith(ql)) items.push({ path: it.path, type: 'directory' }); }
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
          for (const it of idx) { if (items.length >= 14) break; if (it.name.toLowerCase().includes(ql)) items.push({ path: it.path, type: 'directory' }); }
          sendJson(res, 200, { items });
          return;
        }
        sendJson(res, 200, { items: drives.map((d) => ({ path: d, type: 'directory' })) });
      } catch { sendJson(res, 200, { items: [] }); }
    },
  }), 'file-explorer: autocomplete route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/file-explorer/api/read', auth: 'required',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const raw = url.searchParams.get('path') || '';
        const start = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);
        const st = await fsp.stat(raw);
        if (!st.isFile()) { sendJson(res, 400, { error: 'not-a-file', path: raw }); return; }
        const CH = 512 * 1024;
        const fh = await fsp.open(raw, 'r');
        try {
          const head = Buffer.alloc(Math.min(4096, st.size));
          if (head.length) await fh.read(head, 0, head.length, 0);
          if (head.includes(0)) { sendJson(res, 200, { kind: 'binary', size: st.size, mime: mimeOf(raw) }); return; }
          const len = Math.min(CH, Math.max(0, st.size - start));
          const buf = Buffer.alloc(len);
          if (len) await fh.read(buf, 0, len, start);
          sendJson(res, 200, { kind: 'text', size: st.size, mime: mimeOf(raw), start, content: buf.toString('utf8'), nextOffset: start + len < st.size ? start + len : null, truncated: start + len < st.size });
        } finally { await fh.close(); }
      } catch (err) {
        sendJson(res, 500, { error: 'read-error', message: String(err && err.message ? err.message : err) });
      }
    },
  }), 'file-explorer: read route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/file-explorer/api/raw', auth: 'required',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const raw = url.searchParams.get('path') || '';
        const st = await fsp.stat(raw);
        if (!st.isFile() || st.size > 16 * 1024 * 1024) { res.writeHead(404); res.end(); return; }
        const data = await fsp.readFile(raw);
        res.writeHead(200, { 'content-type': mimeOf(raw), 'content-length': data.length, 'cache-control': 'no-store' });
        res.end(data);
      } catch { res.writeHead(404); res.end(); }
    },
  }), 'file-explorer: raw route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/file-explorer/api/op', auth: 'required',
    handler: async (req, res) => {
      try {
        const body = JSON.parse((await readBody(req)) || '{}');
        const op = body.op;
        const target = String(body.path || '');
        if (!target) { sendJson(res, 400, { ok: false, error: 'path required' }); return; }
        if (op === 'newfile') {
          if (!safeName(body.name)) { sendJson(res, 400, { ok: false, error: 'bad name' }); return; }
          const p = path.join(target, body.name);
          await fsp.writeFile(p, body.content != null ? String(body.content) : '', { encoding: 'utf8', flag: 'wx' });
          sendJson(res, 200, { ok: true, path: p });
        } else if (op === 'mkdir') {
          if (!safeName(body.name)) { sendJson(res, 400, { ok: false, error: 'bad name' }); return; }
          const p = path.join(target, body.name);
          await fsp.mkdir(p);
          sendJson(res, 200, { ok: true, path: p });
        } else if (op === 'rename') {
          if (!safeName(body.newName)) { sendJson(res, 400, { ok: false, error: 'bad name' }); return; }
          const p = path.join(path.dirname(target), body.newName);
          await fsp.rename(target, p);
          sendJson(res, 200, { ok: true, path: p });
        } else if (op === 'delete') {
          await fsp.rm(target, { recursive: true, force: false });
          sendJson(res, 200, { ok: true });
        } else if (op === 'write') {
          await fsp.writeFile(target, body.content != null ? String(body.content) : '', 'utf8');
          sendJson(res, 200, { ok: true });
        } else {
          sendJson(res, 400, { ok: false, error: 'unknown op' });
        }
      } catch (err) {
        sendJson(res, 500, { ok: false, error: String(err && err.message ? err.message : err) });
      }
    },
  }), 'file-explorer: op route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/file-explorer/api/search', auth: 'required',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const q = url.searchParams.get('q') || '';
        const root = url.searchParams.get('path') || os.homedir();
        const content = url.searchParams.get('content') !== '0';
        const r = await searchPaths(root, q, content);
        sendJson(res, 200, r);
      } catch (err) {
        sendJson(res, 500, { items: [], error: String(err && err.message ? err.message : err) });
      }
    },
  }), 'file-explorer: search route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/file-explorer/api/git-status', auth: 'required',
    handler: (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const p = url.searchParams.get('path') || os.homedir();
        sendJson(res, 200, gitStatusFor(p));
      } catch (err) {
        sendJson(res, 200, { ok: false, error: String(err && err.message ? err.message : err) });
      }
    },
  }), 'file-explorer: git-status route');

  function readBodyBuf(req) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let len = 0;
      req.on('data', (c) => { chunks.push(c); len += c.length; if (len > 100 * 1024 * 1024) req.destroy(); });
      req.on('end', () => resolve(Buffer.concat(chunks)));
      req.on('error', reject);
    });
  }

  function crc32(buf) {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      let c = (crc ^ buf[i]) & 0xff;
      for (let k = 0; k < 8; k++) c = (c & 1) ? ((c >>> 1) ^ 0xEDB88320) : (c >>> 1);
      crc = (crc >>> 8) ^ c;
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function makeZip(entries) {
    const chunks = [], central = [];
    let offset = 0;
    for (const e of entries) {
      const nameBuf = Buffer.from(e.name, 'utf8');
      const data = e.data;
      const crc = crc32(data);
      const local = Buffer.alloc(30);
      local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
      local.writeUInt16LE(0, 8); local.writeUInt16LE(0, 10); local.writeUInt16LE(0, 12);
      local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22);
      local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
      chunks.push(local, nameBuf, data);
      const cd = Buffer.alloc(46);
      cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 4); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(0x0800, 8);
      cd.writeUInt16LE(0, 10); cd.writeUInt16LE(0, 12); cd.writeUInt16LE(0, 14);
      cd.writeUInt32LE(crc, 16); cd.writeUInt32LE(data.length, 20); cd.writeUInt32LE(data.length, 24);
      cd.writeUInt16LE(nameBuf.length, 28); cd.writeUInt32LE(offset, 42);
      central.push(Buffer.concat([cd, nameBuf]));
      offset += 30 + nameBuf.length + data.length;
    }
    const cdBuf = Buffer.concat(central);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
    end.writeUInt32LE(cdBuf.length, 12); end.writeUInt32LE(offset, 16);
    return Buffer.concat([...chunks, cdBuf, end]);
  }

  async function collectFiles(target, relBase, out) {
    const st = await fsp.stat(target);
    if (st.isDirectory()) {
      const ents = await fsp.readdir(target, { withFileTypes: true });
      for (const d of ents) await collectFiles(path.join(target, d.name), relBase ? relBase + '/' + d.name : d.name, out);
    } else if (st.isFile()) {
      out.push({ name: relBase || path.basename(target), data: await fsp.readFile(target) });
    }
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/file-explorer/api/upload', auth: 'required',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const dir = url.searchParams.get('dir') || '';
        const name = url.searchParams.get('name') || '';
        if (!dir || !safeName(name)) { sendJson(res, 400, { ok: false, error: 'bad upload target' }); return; }
        const buf = await readBodyBuf(req);
        await fsp.writeFile(path.join(dir, name), buf);
        sendJson(res, 200, { ok: true, name, size: buf.length });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: String(err && err.message ? err.message : err) });
      }
    },
  }), 'file-explorer: upload route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/file-explorer/api/zip', auth: 'required',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const list = (url.searchParams.get('paths') || '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 200);
        const entries = [];
        for (const p of list) { try { await collectFiles(p, '', entries); } catch { /* skip unreadable */ } }
        const zip = makeZip(entries);
        res.writeHead(200, { 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="selection.zip"', 'cache-control': 'no-store' });
        res.end(zip);
      } catch (err) {
        sendJson(res, 500, { ok: false, error: String(err && err.message ? err.message : err) });
      }
    },
  }), 'file-explorer: zip route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/file-explorer/api/open', auth: 'required',
    handler: (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const p = url.searchParams.get('path') || '';
        if (!p) { sendJson(res, 400, { ok: false, error: 'path required' }); return; }
        if (process.platform === 'win32') execFileSync('explorer.exe', [p], { timeout: 3000, stdio: 'ignore' });
        sendJson(res, 200, { ok: true });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: String(err && err.message ? err.message : err) });
      }
    },
  }), 'file-explorer: open route');
}