window.__ModuleLoader__.load({
  id: "dsh-file-explorer",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    function unwrapModule(mod, test) {
      if (!mod) return null;
      try { if (test(mod)) return mod; } catch (e) {}
      try { if (mod.default && test(mod.default)) return mod.default; } catch (e) {}
      return null;
    }
    var __reactMod = require("react");
    const React = unwrapModule(__reactMod, function (m) { return typeof m.createElement === "function"; }) || __reactMod;
    const h = React.createElement;
    const useCallback = React.useCallback;
    const useEffect = React.useEffect;
    const useRef = React.useRef;
    const useState = React.useState;

    var ReactDOMClient = null;
    try { ReactDOMClient = unwrapModule(require("react-dom/client"), function (m) { return typeof m.createRoot === "function"; }); } catch (e) { ReactDOMClient = null; }
    var ReactDOM = null;
    try { ReactDOM = unwrapModule(require("react-dom"), function (m) { return typeof m.createPortal === "function"; }); } catch (e) { ReactDOM = null; }
    var pvHostEl = null;
    function getPreviewHost() {
      if (typeof document === "undefined") return null;
      if (pvHostEl && pvHostEl.parentElement) return pvHostEl;
      var el = document.createElement("div");
      el.setAttribute("data-file-explorer-preview", "");
      document.body.appendChild(el);
      pvHostEl = el;
      return el;
    }
    var sessionDirs = null;
    try { sessionDirs = unwrapModule(require("@deepseek-ai/dsh-api-session-controller/client/directories"), function (m) { return typeof m.selectSessionDirectory === "function"; }); } catch (e) { sessionDirs = null; }

    var feLogN = 0;
    function feLog(msg) {
      if (feLogN++ > 60) return;
      try { console.error("[fe-debug] " + msg); } catch (e) {}
    }
    const KIND = "file-explorer";
    const ID = "dsh-file-explorer";
    const FILE_COLOR = "#8b95a7";

    const ICONS = {
      up: "M8 13V3M4 7l4-4 4 4",
      refresh: "M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3",
      home: "M2 8l6-5 6 5M4 7.2V14h8V7.2",
      file: "M4 1.6h5l3 3V14.4H4zM9 1.6v3h3",
      chevron: "M6 3.8L10.2 8 6 12.2",
      back: "M10 3.8L5.8 8 10 12.2",
      locate: "M8 5.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6M8 1.5V4M8 12v2.5M1.5 8H4M12 8h2.5",
      down: "M3.8 6L8 10.2 12.2 6",
      x: "M4 4l8 8M12 4l-8 8"
    };

    function icon(name, size, color) {
      const p = ICONS[name];
      if (!p) return null;
      return h("svg", {
        viewBox: "0 0 16 16", width: size, height: size, fill: "none",
        stroke: color || "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round",
        style: { display: "block", flex: "none" }
      }, h("path", { d: p }));
    }

    function macFolder(size) {
      return h("svg", { viewBox: "0 0 16 16", width: size, height: size, style: { display: "block", flex: "none" } },
        h("path", { d: "M1.2 4.4c0-.6.48-1.08 1.08-1.08h3.1c.32 0 .62.14.83.38l.72.88h5.79c.6 0 1.08.48 1.08 1.08v6.1c0 .6-.48 1.08-1.08 1.08H2.28c-.6 0-1.08-.48-1.08-1.08z", fill: "#6cb8ff" }),
        h("path", { d: "M1.2 6.6h13.6v4.98c0 .66-.54 1.2-1.2 1.2H2.4c-.66 0-1.2-.54-1.2-1.2z", fill: "#93ccff" })
      );
    }

    const VS_MAP = {
      js: ["JS", "#f1e05a"], mjs: ["JS", "#f1e05a"], cjs: ["JS", "#f1e05a"], jsx: ["JS", "#61dafb"],
      ts: ["TS", "#3178c6"], tsx: ["TS", "#3178c6"], mts: ["TS", "#3178c6"], cts: ["TS", "#3178c6"],
      json: ["{}", "#cbcb41"], jsonc: ["{}", "#cbcb41"],
      md: ["MD", "#519aba"], mdx: ["MD", "#519aba"], markdown: ["MD", "#519aba"],
      html: ["<>", "#e34c26"], htm: ["<>", "#e34c26"], vue: ["V", "#42b883"], svelte: ["S", "#ff3e00"],
      css: ["#", "#42a5f5"], scss: ["#", "#cf649a"], less: ["#", "#1d365d"],
      py: ["PY", "#3572A5"], rb: ["RB", "#701516"], go: ["GO", "#00ADD8"], rs: ["RS", "#dea584"],
      java: ["J", "#b07219"], kt: ["KT", "#A97BFF"], c: ["C", "#5c6bc0"], h: ["H", "#5c6bc0"], cpp: ["C++", "#f34b7d"], cs: ["C#", "#68217a"],
      php: ["PHP", "#4F5D95"], swift: ["SW", "#F05138"], lua: ["LUA", "#1e6fd9"],
      sh: ["$_", "#89e051"], bash: ["$_", "#89e051"], zsh: ["$_", "#89e051"], ps1: ["PS", "#5391fe"], bat: ["BAT", "#c1f12e"], cmd: ["BAT", "#c1f12e"],
      yml: ["YML", "#cb171e"], yaml: ["YML", "#cb171e"], toml: ["TOML", "#9c4221"], ini: ["INI", "#8c8c8c"],
      xml: ["<>", "#e34c26"], svg: ["SVG", "#ffb13b"],
      png: ["IMG", "#a074c4"], jpg: ["IMG", "#a074c4"], jpeg: ["IMG", "#a074c4"], gif: ["IMG", "#a074c4"], webp: ["IMG", "#a074c4"], bmp: ["IMG", "#a074c4"], ico: ["ICO", "#a074c4"],
      pdf: ["PDF", "#e53935"], doc: ["W", "#2b579a"], docx: ["W", "#2b579a"], xls: ["X", "#217346"], xlsx: ["X", "#217346"], csv: ["CSV", "#217346"],
      ppt: ["P", "#d24726"], pptx: ["P", "#d24726"],
      zip: ["ZIP", "#afb42b"], rar: ["ZIP", "#afb42b"], "7z": ["ZIP", "#afb42b"], tar: ["ZIP", "#afb42b"], gz: ["ZIP", "#afb42b"],
      exe: ["EXE", "#9aa0a6"], dll: ["DLL", "#9aa0a6"], lock: ["LOCK", "#8c8c8c"], txt: ["TXT", "#8c8c8c"], log: ["LOG", "#8c8c8c"]
    };

    function vsFileIcon(name) {
      const dot = name.lastIndexOf(".");
      const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
      const info = VS_MAP[ext] || ["", FILE_COLOR];
      const label = info[0];
      const color = info[1];
      const fs = label.length > 2 ? 4.2 : label.length === 2 ? 5 : 5.6;
      return h("svg", { viewBox: "0 0 16 16", width: 16, height: 16, style: { display: "block", flex: "none" } },
        h("path", { d: "M3.2 1.5h6.1l3.5 3.5v9.5H3.2z", fill: "none", stroke: "currentColor", strokeOpacity: 0.45, strokeWidth: 1, strokeLinejoin: "round" }),
        label ? h("text", { x: 8, y: 11.6, textAnchor: "middle", fontSize: fs, fontWeight: 700, fill: color, fontFamily: "ui-monospace, Menlo, Consolas, monospace" }, label) : null
      );
    }

    function fileGlyph(entry, isDir) {
      if (isDir) return macFolder(16);
      return vsFileIcon(entry.name);
    }

    const CSS = [
      ".fe-root{position:relative;display:flex;flex-direction:column;height:100%;min-height:0;font-size:14px;color:inherit;overflow:hidden}",
      ".fe-root>.fe-bar,.fe-root>.fe-nav,.fe-root>.fe-acts,.fe-root>.fe-notice,.fe-root>.fe-search,.fe-root>.fe-main{flex:none}",
      ".fe-root>.fe-main{flex:1 1 0%;min-height:0}",
      ".fe-cols,.fe-tree{flex:1 1 0%;min-height:0}",
      ".fe-main{flex:1;min-height:0;display:flex;min-width:0}",
      ".fe-resizer{position:absolute;left:0;top:0;bottom:0;width:5px;cursor:col-resize;z-index:6}",
      ".fe-root.dragging::after{content:\"松手上传到当前文件夹\";position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(77,107,254,.14);border:2px dashed #4d6bfe;border-radius:8px;font-size:14px;color:inherit;pointer-events:none}",
      ".fe-resizer:hover,.fe-resizer:active{background:var(--dsw-alias-state-business-primary,#4d6bfe);opacity:.45}",
      ".fe-bar{display:flex;align-items:center;gap:4px;padding:8px 8px 4px;flex-wrap:wrap;row-gap:4px}",
      ".fe-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;border:0;border-radius:6px;background:transparent;color:inherit;cursor:pointer;opacity:.78;padding:0}",
      ".fe-btn:hover:not(:disabled){background:rgba(127,127,127,.18);opacity:1}",
      ".fe-btn:disabled{opacity:.3;cursor:default}",
      ".fe-pathwrap{position:relative;flex:1 1 140px;min-width:120px;display:flex}",
      ".fe-path{flex:1;min-width:0;height:28px;border:1px solid rgba(127,127,127,.3);border-radius:6px;background:transparent;color:inherit;padding:0 8px;font-size:13px;outline:none}",
      ".fe-path:focus{border-color:var(--dsw-alias-state-business-primary,#4d6bfe)}",
      ".fe-sugs{position:absolute;top:29px;left:0;right:0;z-index:60;background:var(--dsw-alias-button-elevated-fill,#2b2b2d);border:1px solid rgba(127,127,127,.35);border-radius:6px;box-shadow:0 6px 18px rgba(0,0,0,.28);max-height:260px;overflow:auto;padding:4px}",
      ".fe-sug{display:flex;align-items:center;gap:6px;padding:5px 6px;border-radius:4px;cursor:pointer;white-space:nowrap;font-size:13px}",
      ".fe-sug:hover,.fe-sug.active{background:rgba(127,127,127,.2)}",
      ".fe-sug-hint{font-size:11px;opacity:.55;padding:2px 6px 4px}",
      ".fe-sug-path{overflow:hidden;text-overflow:ellipsis}",
      ".fe-nav{display:flex;align-items:center;gap:2px;padding:0 8px 6px;overflow-x:auto;white-space:nowrap;font-size:13px;opacity:.85;min-height:24px}",
      ".fe-crumb{flex:none;white-space:nowrap;border:0;background:transparent;color:inherit;cursor:pointer;padding:2px 5px;border-radius:4px;font-size:13px;max-width:180px;overflow:hidden;text-overflow:ellipsis}",
      ".fe-crumb:hover{background:rgba(127,127,127,.16)}",
      ".fe-crumb.cur{font-weight:600;cursor:default}",
      ".fe-crumb.cur:hover{background:transparent}",
      ".fe-nav-sep{opacity:.4;flex:none}",
      ".fe-cols{flex:1;min-height:0;display:flex;overflow-x:auto;overflow-y:hidden}",
      ".fe-cols.single .fe-col{width:auto;flex:1 1 auto;min-width:0;border-right:0}",
      ".fe-col{flex:none;width:230px;height:100%;overflow-y:auto;box-sizing:border-box;padding:4px 4px 8px;border-right:1px solid rgba(127,127,127,.18)}",
      ".fe-col:last-child{border-right:0}",
      ".fe-row{display:flex;align-items:center;gap:8px;padding:5px 6px;border-radius:6px;cursor:default;user-select:none;white-space:nowrap}",
      ".fe-row.dir{cursor:pointer}",
      ".fe-row:hover{background:rgba(127,127,127,.14)}",
      ".fe-row.sel{background:rgba(77,107,254,.18)}",
      ".fe-row.msel,.fe-tree-row.msel{background:rgba(77,107,254,.28);box-shadow:inset 3px 0 0 #4d6bfe}",
      ".fe-msel-tick{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:#4d6bfe;color:#fff;font-size:11px;font-weight:700;line-height:1}",
      ".fe-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}",
      ".fe-size{font-size:12px;opacity:.55;flex:none}",
      ".fe-chev{opacity:0;display:inline-flex}",
      ".fe-row.dir:hover .fe-chev,.fe-row.dir.sel .fe-chev{opacity:.6}",
      ".fe-state{padding:16px;text-align:center;opacity:.6;font-size:13px}",
      ".fe-err{color:#d9534f}",
      ".fe-pv{flex:0 0 52%;min-width:240px;min-height:0;display:flex;flex-direction:column;border-left:1px solid rgba(127,127,127,.25)}",
      ".fe-list-hidden .fe-cols,.fe-list-hidden .fe-bar,.fe-list-hidden .fe-nav{display:none !important}",
      ".fe-list-hidden .fe-pv{flex:1 1 auto;min-width:0;border-left:0}",
      ".fe-pv-head{display:flex;align-items:center;gap:6px;padding:6px 8px;border-bottom:1px solid rgba(127,127,127,.2);font-size:13px;flex:none;cursor:grab;user-select:none}",
      ".fe-pv-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}",
      ".fe-pv-body{flex:1;min-height:0;overflow:auto;margin:0;padding:10px;font-size:12.5px;line-height:1.5;white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,Menlo,Consolas,monospace;color:inherit}",
      ".fe-md{white-space:normal;word-break:normal;font-family:inherit;font-size:13.5px;line-height:1.6}",
      ".fe-md h1,.fe-md h2,.fe-md h3,.fe-md h4{margin:10px 0 6px;line-height:1.3}",
      ".fe-md h1{font-size:20px}.fe-md h2{font-size:17px}.fe-md h3{font-size:15px}",
      ".fe-md p{margin:6px 0}.fe-md ul,.fe-md ol{margin:6px 0;padding-left:20px}",
      ".fe-md code{background:rgba(127,127,127,.18);padding:1px 4px;border-radius:4px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px}",
      ".fe-md-code{background:rgba(127,127,127,.14);padding:8px;border-radius:6px;overflow:auto;white-space:pre}",
      ".fe-md-code code{background:transparent;padding:0}",
      ".fe-table{border-collapse:collapse;width:100%;font-size:12px}",
      ".fe-table th,.fe-table td{border:1px solid rgba(127,127,127,.3);padding:3px 6px;text-align:left;white-space:nowrap}",
      ".fe-table th{background:rgba(127,127,127,.15)}",
      ".fe-md-wrap{flex:1;min-height:0;display:flex;flex-direction:column;position:relative}",
      ".fe-outline{flex:none;display:flex;flex-direction:row;flex-wrap:nowrap;gap:4px;max-height:40px;overflow-x:auto;overflow-y:hidden;border-bottom:1px solid rgba(127,127,127,.2);padding:4px 6px;white-space:nowrap}",
      ".fe-md-wrap.side .fe-outline{position:absolute;left:0;top:0;bottom:0;width:180px;max-height:none;flex-direction:column;flex-wrap:nowrap;overflow-y:auto;overflow-x:hidden;border-bottom:0;border-right:1px solid rgba(127,127,127,.2);background:var(--dsw-alias-bg-base,#1e1f22);z-index:4}",
      ".fe-md-wrap.side .fe-pv-body{padding-left:190px}",
      ".fe-ol-item{flex:none;white-space:nowrap;border:0;background:transparent;color:inherit;text-align:left;font-size:12px;padding:2px 6px;border-radius:4px;cursor:pointer;opacity:.85}",
      ".fe-ol-item:hover{background:rgba(127,127,127,.16)}",
      ".fe-pv-imgwrap{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:auto;padding:8px;box-sizing:border-box}",
      ".fe-pv-img{max-width:100%;max-height:100%;object-fit:contain;display:block}",
      ".fe-pv-float{position:fixed;top:64px;right:24px;bottom:56px;width:520px;max-width:calc(100vw - 320px);min-width:320px;z-index:900;display:flex;flex-direction:column;background:var(--dsw-alias-bg-base,#1e1f22);color:var(--dsw-alias-label-primary,#e6e6e6);border:1px solid var(--dsw-alias-border-l3,rgba(127,127,127,.35));border-radius:10px;box-shadow:0 10px 34px rgba(0,0,0,.35);overflow:hidden}",
      ".fe-pv-resize{position:absolute;left:0;top:0;bottom:0;width:6px;cursor:col-resize;z-index:5}",
      ".fe-pv-resize:hover{background:var(--dsw-alias-state-business-primary,#4d6bfe);opacity:.4}",
      ".fe-modes{display:flex;gap:2px;margin-left:2px;flex:none}",
      ".fe-mode{flex:none;white-space:nowrap;border:0;background:transparent;color:inherit;font-size:12px;padding:3px 6px;border-radius:5px;cursor:pointer;opacity:.6}",
      ".fe-mode:hover{background:rgba(127,127,127,.14);opacity:1}",
      ".fe-mode.active{opacity:1;background:rgba(127,127,127,.22)}",
      ".fe-tree{flex:1;min-height:0;overflow:auto;padding:2px 4px 8px}",
      ".fe-tree-row{display:flex;align-items:center;gap:6px;padding:4px 6px;border-radius:6px;cursor:default;user-select:none;white-space:nowrap}",
      ".fe-tree-row.dir{cursor:pointer}",
      ".fe-tree-row:hover{background:rgba(127,127,127,.14)}",
      "@keyframes fe-in{from{opacity:0}to{opacity:1}}",
      ".fe-pv-float{animation:fe-in .12s ease-out}",
      ".fe-sugs{animation:fe-in .12s ease-out}",
      ".fe-row{transition:background-color .12s ease}",
      ".fe-btn,.fe-mode,.fe-crumb{transition:background-color .12s ease,opacity .12s ease}",
      ".fe-pv-iframe{flex:1;min-height:0;width:100%;border:0;background:#fff;display:block}",
      ".fe-acts{display:flex;align-items:center;gap:4px;padding:0 8px 6px;flex-wrap:wrap}",
      ".fe-act{flex:none;white-space:nowrap;border:0.5px solid var(--dsw-alias-border-l3,rgba(127,127,127,.35));background:transparent;color:inherit;font-size:12px;padding:2px 7px;border-radius:5px;cursor:pointer;opacity:.85}",
      ".fe-act:hover{background:rgba(127,127,127,.16);opacity:1}",
      ".fe-notice{font-size:12px;opacity:.75;padding:0 8px 4px;white-space:pre-wrap;word-break:break-word}",
      ".fe-search{display:flex;flex-direction:column;gap:4px;padding:0 8px 6px}",
      ".fe-search-row{display:flex;gap:4px;align-items:center}",
      ".fe-search-res{max-height:200px;overflow:auto;border:0.5px solid var(--dsw-alias-border-l3,rgba(127,127,127,.3));border-radius:6px;padding:2px}",
      ".fe-sres{display:flex;flex-direction:column;padding:3px 6px;border-radius:4px;cursor:pointer;font-size:12px}",
      ".fe-sres:hover{background:rgba(127,127,127,.16)}",
      ".fe-sres-p{opacity:.6;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".fe-git-ok{color:#3fb950} .fe-git-m{color:#d29922} .fe-git-d{color:#f85149} .fe-git-u{color:#58a6ff}",
      ".fe-git-dot{flex:none;width:7px;height:7px;border-radius:50%;display:inline-block}",
      ".fe-dlg-mask{position:fixed;inset:0;z-index:1400;background:rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center}",
      ".fe-dlg{width:360px;max-width:90vw;background:var(--dsw-alias-bg-base,#1e1f22);color:var(--dsw-alias-label-primary,#e6e6e6);border:1px solid var(--dsw-alias-border-l3,rgba(127,127,127,.35));border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.4);padding:12px;display:flex;flex-direction:column;gap:8px;font-size:13px}",
      ".fe-dlg-title{font-weight:600}",
      ".fe-ctx{position:fixed;z-index:1500;min-width:190px;padding:4px;border-radius:8px;background:var(--dsw-alias-bg-base,#1e1f22);color:var(--dsw-alias-label-primary,#e6e6e6);border:1px solid var(--dsw-alias-border-l3,rgba(127,127,127,.35));box-shadow:0 8px 26px rgba(0,0,0,.35);font-size:13px;display:flex;flex-direction:column;gap:1px}",
      ".fe-ctx-item{display:flex;align-items:center;gap:8px;border:0;background:transparent;color:inherit;text-align:left;padding:6px 10px;border-radius:5px;cursor:pointer;font-size:13px;white-space:nowrap}",
      ".fe-ctx-item:hover{background:rgba(127,127,127,.2)}",
      ".fe-ctx-sep{height:1px;background:rgba(127,127,127,.25);margin:3px 4px}",
      ".fe-dlg .fe-path{flex:none;width:100%;box-sizing:border-box}",
      ".fe-dlg .fe-pathwrap{flex:none}",
      ".fe-dlg-actions{display:flex;justify-content:flex-end;gap:6px}",
      ".fe-dlg-btn{border:0.5px solid var(--dsw-alias-border-l3,rgba(127,127,127,.35));background:transparent;color:inherit;padding:4px 10px;border-radius:6px;cursor:pointer;font-size:12px}",
      ".fe-dlg-btn:hover{background:rgba(127,127,127,.18)}",
      ".fe-edit-area{flex:1;min-height:0;width:100%;box-sizing:border-box;border:0;resize:none;background:transparent;color:inherit;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.5;padding:10px;outline:none}",
      ".fe-side-wrap{display:flex;align-items:center;gap:6px;min-width:0;width:100%}",
      ".fe-side-main{flex:1;min-width:0;display:flex}",
      ".fe-side-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;box-sizing:border-box;padding:0;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-button-elevated-fill);color:var(--dsw-alias-label-primary);cursor:pointer}",
      ".fe-side-btn:hover{background:var(--dsw-alias-button-floating-hover)}",
      ".fe-side-btn.rail{width:28px;height:28px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary)}"
    ].join("");

    async function fetchJson(url) {
      const res = await fetch(url, { credentials: "same-origin", headers: { accept: "application/json" } });
      let data = null;
      try { data = await res.json(); } catch (e) { data = null; }
      if (!res.ok) throw new Error((data && (data.message || data.error)) || ("HTTP " + res.status));
      return data;
    }

    function fmtSize(n) {
      if (n == null) return "";
      if (n < 1024) return n + " B";
      if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
      if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
      return (n / (1024 * 1024 * 1024)).toFixed(1) + " GB";
    }

    function joinPath(dir, name) {
      if (dir.endsWith("/") || dir.endsWith("\\")) return dir + name;
      return dir + (dir.includes("\\") ? "\\" : "/") + name;
    }

    function parentOf(dir) {
      const t = dir.replace(/[\\/]+$/, "");
      const i = Math.max(t.lastIndexOf("\\"), t.lastIndexOf("/"));
      if (i < 0) return null;
      if (i === 2 && t[1] === ":") return t.slice(0, 2) + "\\";
      if (i === 0) return t.slice(0, 1);
      return t.slice(0, i);
    }

    function crumbsOf(p) {
      if (!p) return [];
      if (/^[A-Za-z]:/.test(p)) {
        const drive = p.slice(0, 2) + "\\";
        const out = [{ label: p.slice(0, 2), path: drive }];
        let cur = drive;
        for (const seg of p.slice(2).split(/[\\/]+/).filter(Boolean)) {
          cur = joinPath(cur, seg);
          out.push({ label: seg, path: cur });
        }
        return out;
      }
      const out = [{ label: "/", path: "/" }];
      let cur = "/";
      for (const seg of p.split("/").filter(Boolean)) {
        cur = joinPath(cur, seg);
        out.push({ label: seg, path: cur });
      }
      return out;
    }

    function escapeHtml(s) {
      return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    async function unzipEntries(buf) {
      var dv = new DataView(buf);
      var u16 = function (o) { return dv.getUint16(o, true); };
      var u32 = function (o) { return dv.getUint32(o, true); };
      var eocd = -1;
      for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) { if (u32(i) === 0x06054b50) { eocd = i; break; } }
      if (eocd < 0) throw new Error("bad zip");
      var count = u16(eocd + 10), cdOff = u32(eocd + 16);
      var out = {};
      var off = cdOff;
      for (var n = 0; n < count; n++) {
        if (u32(off) !== 0x02014b50) break;
        var method = u16(off + 10), compSize = u32(off + 20), nameLen = u16(off + 28), extraLen = u16(off + 30), commLen = u16(off + 32), lho = u32(off + 42);
        var name = new TextDecoder().decode(new Uint8Array(buf, off + 46, nameLen));
        off += 46 + nameLen + extraLen + commLen;
        if (name.endsWith("/")) continue;
        var lNameLen = u16(lho + 26), lExtraLen = u16(lho + 28);
        var dataStart = lho + 30 + lNameLen + lExtraLen;
        var raw = new Uint8Array(buf, dataStart, compSize);
        if (method === 0) out[name] = raw;
        else if (method === 8) {
          try {
            var ds = new DecompressionStream("deflate-raw");
            var stream = new Blob([raw]).stream().pipeThrough(ds);
            var ab = await new Response(stream).arrayBuffer();
            out[name] = new Uint8Array(ab);
          } catch (e) { /* skip entry */ }
        }
      }
      return out;
    }
    function xmlText(entry) {
      if (!entry) return "";
      try { return new TextDecoder().decode(entry); } catch (e) { return ""; }
    }
    function officeDocx(entries) {
      var xml = xmlText(entries["word/document.xml"]);
      if (!xml) return null;
      var doc = new DOMParser().parseFromString(xml, "application/xml");
      var ps = doc.getElementsByTagName("w:p"), out = [];
      for (var i = 0; i < ps.length; i++) {
        var ts = ps[i].getElementsByTagName("w:t"), line = "";
        for (var j = 0; j < ts.length; j++) line += ts[j].textContent || "";
        if (line.trim()) out.push("<p>" + escapeHtml(line) + "</p>");
      }
      return out.join("") || "<p>(空文档)</p>";
    }
    function officeXlsx(entries) {
      var shared = [];
      var ss = xmlText(entries["xl/sharedStrings.xml"]);
      if (ss) { var sd = new DOMParser().parseFromString(ss, "application/xml"); var sis = sd.getElementsByTagName("si"); for (var i = 0; i < sis.length; i++) shared.push(sis[i].textContent || ""); }
      var sheets = Object.keys(entries).filter(function (k) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(k); }).sort();
      var html = "";
      for (var si = 0; si < Math.min(sheets.length, 3); si++) {
        var xml = xmlText(entries[sheets[si]]);
        if (!xml) continue;
        var doc = new DOMParser().parseFromString(xml, "application/xml");
        var rows = doc.getElementsByTagName("row");
        html += "<table class=\"fe-table\">";
        for (var r = 0; r < Math.min(rows.length, 300); r++) {
          html += "<tr>";
          var cells = rows[r].getElementsByTagName("c");
          for (var c = 0; c < Math.min(cells.length, 40); c++) {
            var cell = cells[c], t = cell.getAttribute("t"), vEl = cell.getElementsByTagName("v")[0];
            var val = "";
            if (t === "inlineStr") { var isEl = cell.getElementsByTagName("t")[0]; val = isEl ? isEl.textContent : ""; }
            else if (vEl) { val = t === "s" ? (shared[parseInt(vEl.textContent, 10)] || "") : vEl.textContent; }
            html += (r === 0 ? "<th>" : "<td>") + escapeHtml(val) + (r === 0 ? "</th>" : "</td>");
          }
          html += "</tr>";
        }
        html += "</table>";
      }
      return html || null;
    }
    function officePptx(entries) {
      var slides = Object.keys(entries).filter(function (k) { return /^ppt\/slides\/slide\d+\.xml$/.test(k); }).sort(function (a, b) { return parseInt(a.replace(/\D/g, ""), 10) - parseInt(b.replace(/\D/g, ""), 10); });
      if (!slides.length) return null;
      var html = "";
      for (var i = 0; i < Math.min(slides.length, 40); i++) {
        var xml = xmlText(entries[slides[i]]);
        if (!xml) continue;
        var doc = new DOMParser().parseFromString(xml, "application/xml");
        var ts = doc.getElementsByTagName("a:t"), lines = [];
        for (var j = 0; j < ts.length; j++) { var t = (ts[j].textContent || "").trim(); if (t) lines.push(t); }
        html += "<h3>幻灯片 " + (i + 1) + "</h3><p>" + escapeHtml(lines.join(" ")) + "</p>";
      }
      return html || null;
    }
    async function officePreview(path) {
      var res = await fetch("/file-explorer/api/raw?path=" + encodeURIComponent(path), { credentials: "same-origin" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      var buf = await res.arrayBuffer();
      var entries = await unzipEntries(buf);
      var name = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
      var html = name === "docx" ? officeDocx(entries) : name === "xlsx" ? officeXlsx(entries) : name === "pptx" ? officePptx(entries) : null;
      if (!html) throw new Error("无法解析该 Office 文件");
      return html;
    }

    function mdToHtml(src) {
      var lines = String(src).replace(/\r\n?/g, "\n").split("\n");
      var out = [], inCode = false, list = null, hIdx = 0;
            var closeList = function () { if (list) { out.push("</" + list + ">"); list = null; } };
      var inline = function (t) {
        var x = escapeHtml(t);
        x = x.replace(/`([^`]+)`/g, "<code>$1</code>");
        x = x.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
        x = x.replace(/\*([^*]+)\*/g, "<em>$1</em>");
        x = x.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, "<a href=\"$2\" target=\"_blank\" rel=\"noreferrer\">$1</a>");
        return x;
      };
      for (var i = 0; i < lines.length; i++) {
        var ln = lines[i], m;
        if (/^```/.test(ln)) { closeList(); if (inCode) { out.push("</code></pre>"); inCode = false; } else { out.push("<pre class=\"fe-md-code\"><code>"); inCode = true; } continue; }
        if (inCode) { out.push(escapeHtml(ln)); continue; }
        if ((m = /^(#{1,6})\s+(.*)$/.exec(ln))) { closeList(); var lv = m[1].length; out.push("<h" + lv + " id=\"fe-h" + (hIdx++) + "\">" + inline(m[2]) + "</h" + lv + ">"); continue; }
        if ((m = /^\s*[-*]\s+(.*)$/.exec(ln))) { if (list !== "ul") { closeList(); out.push("<ul>"); list = "ul"; } out.push("<li>" + inline(m[1]) + "</li>"); continue; }
        if ((m = /^\s*\d+\.\s+(.*)$/.exec(ln))) { if (list !== "ol") { closeList(); out.push("<ol>"); list = "ol"; } out.push("<li>" + inline(m[1]) + "</li>"); continue; }
        closeList();
        if (/^\s*$/.test(ln)) continue;
        out.push("<p>" + inline(ln) + "</p>");
      }
      closeList(); if (inCode) out.push("</code></pre>");
      return out.join("\n");
    }

    function mdOutline(src) {
      var out = [], lines = String(src).replace(/\r\n?/g, "\n").split("\n"), inCode = false;
      for (var i = 0; i < lines.length; i++) {
        var ln = lines[i];
        if (/^```/.test(ln)) { inCode = !inCode; continue; }
        if (inCode) continue;
        var mm = /^(#{1,6})\s+(.*)$/.exec(ln);
        if (mm) out.push({ lv: mm[1].length, text: mm[2].replace(/\*\*/g, "").slice(0, 80) });
      }
      return out;
    }

    function csvToHtml(src) {
      var rows = String(src).replace(/\r\n?/g, "\n").split("\n").filter(function (l) { return l.length > 0; });
      var cells = function (l) {
        var out = [], cur = "", inQ = false;
        for (var i = 0; i < l.length; i++) { var ch = l[i]; if (ch === '"') { if (inQ && l[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; } else if (ch === "," && !inQ) { out.push(cur); cur = ""; } else cur += ch; }
        out.push(cur); return out;
      };
      var html = "<table class=\"fe-table\">";
      for (var r = 0; r < rows.length && r < 500; r++) { html += "<tr>" + cells(rows[r]).map(function (c) { return (r === 0 ? "<th>" : "<td>") + escapeHtml(c) + (r === 0 ? "</th>" : "</td>"); }).join("") + "</tr>"; }
      return html + "</table>";
    }

    function ExplorerBody(props) {
      feLog("ExplorerBody render");
      const [cols, setCols] = useState([]);
      const [sel, setSel] = useState([]);
      const [draft, setDraft] = useState("");
      const [busy, setBusy] = useState(false);
      const [home, setHome] = useState("");
      const [sugs, setSugs] = useState([]);
      const [showSugs, setShowSugs] = useState(false);
      const [preview, setPreview] = useState(null);
      const [officeHtml, setOfficeHtml] = useState(null);
      const [officeErr, setOfficeErr] = useState(null);
      const [sugIdx, setSugIdx] = useState(-1);
      const [viewMode, setViewMode] = useState(function () { try { return (typeof window !== "undefined" && window.localStorage && window.localStorage.getItem("dsh-file-explorer:mode")) || "columns"; } catch (e) { return "columns"; } });
      const [treeKids, setTreeKids] = useState({});
      const [treeOpen, setTreeOpen] = useState({});
      const [pvW, setPvW] = useState(520);
      const [pvBox, setPvBox] = useState(null);
      const [selItem, setSelItem] = useState(null);
      const [dialog, setDialog] = useState(null);
      const [editing, setEditing] = useState(null);
      const [searchQ, setSearchQ] = useState("");
      const [searchRes, setSearchRes] = useState(null);
      const [searchOn, setSearchOn] = useState(false);
      const [gitMap, setGitMap] = useState({});
      const [gitBranch, setGitBranch] = useState("");
      const [notice, setNotice] = useState("");
      const refreshRef = useRef(null);
      const [ctxMenu, setCtxMenu] = useState(null);
      const [multiSel, setMultiSel] = useState([]);
      const [olDock, setOlDock] = useState("top");
      const [dragOver, setDragOver] = useState(false);
      const rootRef = useRef(null);
      const sidRef = useRef("");
      const startedRef = useRef(false);
      const anchorRef = useRef("");
      const hookCwdRef = useRef(null);
      const timerRef = useRef(0);
      const blurRef = useRef(0);

      var tabInfo = null;
      if (props && typeof props.useTabInfo === "function") {
        try { tabInfo = props.useTabInfo(); } catch (e) { tabInfo = null; }
      }
      var sid = (props && props.sessionId) || (tabInfo && tabInfo.tab && (tabInfo.tab.sessionId || (tabInfo.tab.record && tabInfo.tab.record.sessionId))) || sidRef.current || "";
      useEffect(() => { sidRef.current = sid || ""; }, [sid]);
      var hookCwd = null;
      if (props && typeof props.useSessions === "function") {
        try { hookCwd = props.useSessions(function (sessions) { return sessionDirs && sessionDirs.selectSessionDirectory ? sessionDirs.selectSessionDirectory(sessions, sid) : undefined; }); } catch (e) { hookCwd = null; }
      }
      useEffect(() => { hookCwdRef.current = hookCwd || null; }, [hookCwd]);

      const loadRoot = useCallback((dir, loadAnchor) => {
        if (loadAnchor !== false) anchorRef.current = dir || "";
        setMultiSel([]);
        setBusy(true);
        setShowSugs(false);
        const q = dir ? "?path=" + encodeURIComponent(dir) : "";
        fetchJson("/file-explorer/api/list" + q)
          .then((data) => {
            setCols([{ path: data.path || "", entries: data.entries || [], loading: false, error: null }]);
            setSel([]);
            setDraft(data.path || "");
          })
          .catch((e) => {
            setCols([{ path: dir || "", entries: [], loading: false, error: String(e && e.message ? e.message : e) }]);
            setSel([]);
          })
          .finally(() => setBusy(false));
      }, []);

      useEffect(() => {
        let alive = true;
        fetchJson("/file-explorer/api/roots")
          .then((d) => { if (alive && d && d.roots && d.roots[0]) setHome(d.roots[0].path || ""); })
          .catch(() => {});
        var pickDefault = function (cwd) {
          if (!alive || startedRef.current) return;
          startedRef.current = true;
          loadRoot(cwd || "");
        };
        if (anchorRef.current) { /* user already navigated: keep their location */ }
        else if (hookCwd) { pickDefault(hookCwd); }
        else if (sid) {
          fetchJson("/file-explorer/api/session-cwd?sessionId=" + encodeURIComponent(sid))
            .then((d) => pickDefault(d && d.cwd))
            .catch(() => pickDefault(null));
        } else {
          pickDefault(null);
        }
        return () => { alive = false; };
      }, [loadRoot, hookCwd, sid, home]);

      const loadSuggestions = (v) => {
        fetchJson("/file-explorer/api/autocomplete?q=" + encodeURIComponent(v || ""))
          .then((d) => { var items = d && d.items ? d.items : []; setSugs(items); setSugIdx(-1); setShowSugs(true); try { var dr = items.filter(function (x) { return /^[A-Za-z]:\\$/.test(x.path || ""); }).map(function (x) { return x.path; }); if (dr.length) window.__feDrives = dr; } catch (e) {} })
          .catch(() => {});
      };

      const goToSug = (s) => { if (!s) return; setShowSugs(false); loadRoot(s.path, false); };
      const fuzzyJump = (text) => {
        var q = String(text || "").trim();
        if (!q) return false;
        var ql = q.toLowerCase();
        if (/^[a-z]:?[\\/]?$/i.test(ql)) { loadRoot(ql[0].toUpperCase() + ":\\", false); return true; }
        if (typeof window !== "undefined" && window.__feDrives) {
          var ds = window.__feDrives;
          for (var i = 0; i < ds.length; i++) { if (ds[i].toLowerCase().indexOf(ql) === 0) { loadRoot(ds[i], false); return true; } }
        }
        return false;
      };
      const onDraftChange = (v) => {
        setDraft(v);
        setSugIdx(-1);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => loadSuggestions(v), 120);
      };

      const onFocus = () => {
        if (blurRef.current) clearTimeout(blurRef.current);
        loadSuggestions(draft);
      };
      const onBlur = () => {
        if (blurRef.current) clearTimeout(blurRef.current);
        blurRef.current = setTimeout(() => setShowSugs(false), 180);
      };

      const openPreviewFile = (full, name) => {
        setOlDock("top");
        setSelItem({ path: full, name: name, type: "file", dir: parentOf(full) });
        setPreview({ path: full, name: name, loading: true, error: null, kind: null, content: "", size: null, mime: null });
        setOfficeHtml(null); setOfficeErr(null);
        fetchJson("/file-explorer/api/read?path=" + encodeURIComponent(full))
          .then((d) => {
            setPreview((prev) => (prev && prev.path === full ? { path: full, name: name, loading: false, error: null, kind: d.kind, content: d.content || "", size: d.size, mime: d.mime, truncated: !!d.truncated, nextOffset: d.nextOffset != null ? d.nextOffset : null } : prev));
            var ext = name.lastIndexOf(".") > 0 ? name.slice(name.lastIndexOf(".") + 1).toLowerCase() : "";
            if (d.kind === "binary" && (ext === "docx" || ext === "xlsx" || ext === "pptx")) {
              officePreview(full).then(function (html) { setOfficeHtml(html); }).catch(function (e) { setOfficeErr(String(e && e.message ? e.message : e)); });
            }
          })
          .catch((e) => setPreview((prev) => (prev && prev.path === full ? { path: full, name: name, loading: false, error: String(e && e.message ? e.message : e), kind: null, content: "", size: null, mime: null } : prev)));
      };

      const openAt = (index, entry) => {
        const col = cols[index];
        if (!col) return;
        const nextSel = sel.slice(0, index);
        nextSel[index] = entry.name;
        setSel(nextSel);
        setSelItem({ path: joinPath(col.path, entry.name), name: entry.name, type: entry.type === "directory" ? "directory" : "file", dir: col.path });
        if (entry.type !== "directory") {
          setDraft(col.path);
          openPreviewFile(joinPath(col.path, entry.name), entry.name);
          return;
        }
        const target = joinPath(col.path, entry.name);
        setDraft(target);
        setCols((prev) => {
          const next = prev.slice(0, index + 1);
          next[index + 1] = { path: target, entries: [], loading: true, error: null };
          return next;
        });
        fetchJson("/file-explorer/api/list?path=" + encodeURIComponent(target))
          .then((data) => setCols((prev) => {
            if (!prev[index + 1] || prev[index + 1].path !== target) return prev;
            const next = prev.slice();
            next[index + 1] = { path: data.path || target, entries: data.entries || [], loading: false, error: null };
            return next;
          }))
          .catch((e) => setCols((prev) => {
            if (!prev[index + 1] || prev[index + 1].path !== target) return prev;
            const next = prev.slice();
            next[index + 1] = { path: target, entries: [], loading: false, error: String(e && e.message ? e.message : e) };
            return next;
          }));
      };

      const goUp = () => {
        anchorRef.current = "";
        if (cols.length > 1) {
          setCols((prev) => prev.slice(0, -1));
          setSel((prev) => prev.slice(0, -1));
          setDraft(cols[cols.length - 2].path || "");
          return;
        }
        const cur = cols[0] ? cols[0].path : "";
        const p = parentOf(cur);
        if (p && p !== cur) loadRoot(p, false);
      };

      const refresh = () => {
        if (!cols.length) { loadRoot(""); return; }
        setBusy(true);
        Promise.all(cols.map((c) => fetchJson("/file-explorer/api/list?path=" + encodeURIComponent(c.path))))
          .then((list) => setCols(list.map((d) => ({ path: d.path, entries: d.entries || [], loading: false, error: null }))))
          .catch(() => {})
          .finally(() => setBusy(false));
      };

      const locate = () => {
        startedRef.current = true;
        var hc = hookCwdRef.current || hookCwd;
        if (hc) { loadRoot(hc); return; }
        var sidNow = sidRef.current || sid || "";
        if (sidNow) {
          fetchJson("/file-explorer/api/session-cwd?sessionId=" + encodeURIComponent(sidNow))
            .then((d) => loadRoot(d && d.cwd ? d.cwd : (home || "")))
            .catch(() => loadRoot(home || ""));
        } else {
          loadRoot(home || "");
        }
      };

      refreshRef.current = refresh;
      useEffect(() => {
        var inFe = function (t) { return !!(t && t.closest && t.closest(".fe-root")); };
        var hasFiles = function (e) { try { var dt = e.dataTransfer; if (!dt) return false; var ty = dt.types || []; for (var i = 0; i < ty.length; i++) { if (ty[i] === "Files") return true; } return !!(dt.files && dt.files.length); } catch (err) { return false; } };
        var onOver = function (e) { if (!hasFiles(e)) return; if (inFe(e.target)) { try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); if (e.dataTransfer) e.dataTransfer.dropEffect = "copy"; } catch (err) {} } };
        var onDrop = function (e) { if (!hasFiles(e)) return; if (inFe(e.target)) { try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (err) {} uploadFiles(e.dataTransfer && e.dataTransfer.files); setDragOver(false); } };
        window.addEventListener("dragenter", onOver, true);
        window.addEventListener("dragover", onOver, true);
        window.addEventListener("drop", onDrop, true);
        document.addEventListener("dragenter", onOver, true);
        document.addEventListener("dragover", onOver, true);
        document.addEventListener("drop", onDrop, true);
        return function () { window.removeEventListener("dragenter", onOver, true); window.removeEventListener("dragover", onOver, true); window.removeEventListener("drop", onDrop, true); document.removeEventListener("dragenter", onOver, true); document.removeEventListener("dragover", onOver, true); document.removeEventListener("drop", onDrop, true); };
      }, [cols]);
      useEffect(() => { refreshGit(); }, [cols]);
      useEffect(() => {
        var onKey = function (ev) { if (ev.key === "Escape" && multiSel.length) setMultiSel([]); };
        window.addEventListener("keydown", onKey);
        return function () { window.removeEventListener("keydown", onKey); };
      }, [multiSel]);
      var prevPvRef = useRef(false);
      useEffect(() => {
        var was = prevPvRef.current; prevPvRef.current = !!preview;
        if (was && !preview && refreshRef.current) refreshRef.current();
      }, [preview]);
      useEffect(() => {
        var t = setInterval(function () { try { if (typeof document !== "undefined" && document.visibilityState === "visible" && !editing && !dialog) { if (refreshRef.current) refreshRef.current(); } } catch (e) {} }, 2500);
        return function () { clearInterval(t); };
      }, [editing, dialog]);
      const changeMode = (m) => {
        setViewMode(m);
        try { if (typeof window !== "undefined" && window.localStorage) window.localStorage.setItem("dsh-file-explorer:mode", m); } catch (e) {}
      };
      useEffect(() => {
        if (viewMode !== "tree") return;
        const root = cols.length ? cols[0].path : "";
        if (!root || treeKids[root]) return;
        let alive = true;
        fetchJson("/file-explorer/api/list?path=" + encodeURIComponent(root))
          .then((d) => { if (alive) setTreeKids((prev) => Object.assign({}, prev, { [root]: (d && d.entries) || [] })); })
          .catch(() => {});
        return () => { alive = false; };
      }, [viewMode, cols, treeKids]);
      const toggleTree = (path) => {
        const wasOpen = !!treeOpen[path];
        setTreeOpen((prev) => { const n = Object.assign({}, prev); if (n[path]) delete n[path]; else n[path] = true; return n; });
        if (!wasOpen && !treeKids[path]) {
          fetchJson("/file-explorer/api/list?path=" + encodeURIComponent(path))
            .then((d) => setTreeKids((prev) => Object.assign({}, prev, { [path]: (d && d.entries) || [] })))
            .catch(() => {});
        }
      };
      const renderTree = (path, depth) => (treeKids[path] || []).map((e) => {
        const isDir = e.type === "directory";
        const full = joinPath(path, e.name);
        const open = !!treeOpen[full];
        return h(React.Fragment, { key: full },
          h("div", {
            className: "fe-tree-row" + (isDir ? " dir" : "") + (multiSel.indexOf(full) >= 0 ? " msel" : ""),
            style: { paddingLeft: 6 + depth * 14 },
            title: e.name,
            onContextMenu: (ev) => openCtxMenu(ev, { path: full, name: e.name, type: isDir ? "directory" : "file", dir: path }),
            onClick: (ev) => {
              if (ev && (ev.ctrlKey || ev.metaKey)) { setMultiSel(function (prev) { return prev.indexOf(full) >= 0 ? prev.filter(function (x) { return x !== full; }) : prev.concat([full]); }); return; }
              if (isDir) toggleTree(full); else openPreviewFile(full, e.name);
            }
          },
            multiSel.indexOf(full) >= 0 ? h("span", { className: "fe-msel-tick" }, "✓") : null,
            h("span", { style: { display: "inline-flex", flex: "none", width: 12, opacity: 0.6 } }, isDir ? icon(open ? "down" : "chevron", 12) : null),
            gitDot(full),
            fileGlyph(e, isDir),
            h("span", { className: "fe-name" }, e.name),
            h("span", { className: "fe-size" }, isDir ? "" : fmtSize(e.size))
          ),
          isDir && open ? renderTree(full, depth + 1) : null
        );
      });
      const startPvResize = (e) => {
        try { e.preventDefault(); e.stopPropagation(); } catch (err) {}
        var startX = e.clientX, startW = pvW;
        var move = function (ev) {
          var w = Math.max(320, Math.min(1600, startW - (ev.clientX - startX)));
          setPvW(w);
          setPvBox((b) => b ? { x: b.x + (b.w - w), y: b.y, w: w, h: b.h } : b);
        };
        var up = function () { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
      };
      const startPvDrag = (e) => {
        if (e.target && e.target.closest && e.target.closest("button")) return;
        try { e.preventDefault(); } catch (err) {}
        var el = e.currentTarget && e.currentTarget.closest ? e.currentTarget.closest(".fe-pv-float") : null;
        if (!el) return;
        var r = el.getBoundingClientRect();
        var sx = e.clientX, sy = e.clientY;
        var box = { x: r.left, y: r.top, w: r.width, h: r.height };
        setPvBox(box);
        var move = function (ev) {
          setPvBox({ x: Math.max(0, box.x + (ev.clientX - sx)), y: Math.max(0, box.y + (ev.clientY - sy)), w: box.w, h: box.h });
        };
        var up = function () { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
      };

      const apiOp = (op, fields) => fetch("/file-explorer/api/op", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.assign({ op: op }, fields || {})) }).then((r) => r.json().then((j) => { if (!r.ok || (j && j.ok === false)) throw new Error((j && j.error) || ("HTTP " + r.status)); return j; }));
      const showErr = (e) => setNotice(String(e && e.message ? e.message : e));
      const askInput = (title, value, okLabel, cb) => setDialog({ title: title, value: value || "", okLabel: okLabel || "确定", input: true, onOk: cb });
      const askConfirm = (title, message, cb) => setDialog({ title: title, message: message, okLabel: "确定", input: false, onOk: cb });
      const submitDialog = () => {
        var d = dialog; if (!d) return;
        setDialog(null);
        try { var r = d.onOk ? d.onOk(d.input ? d.value : undefined) : null; if (r && r.catch) r.catch(showErr); } catch (e) { showErr(e); }
      };
      const curDirForOps = () => {
        if (selItem && selItem.type === "directory") return selItem.path;
        if (selItem && selItem.dir) return selItem.dir;
        return curPath || "";
      };
      const opNewFile = () => {
        var dir = curDirForOps();
        askInput("新建文件（在 " + dir + "）", "", "创建", (name) => {
          if (!name || !name.trim()) return null;
          return apiOp("newfile", { path: dir, name: name.trim() }).then(() => { setNotice(""); refresh(); });
        });
      };
      const opMkdir = () => {
        var dir = curDirForOps();
        askInput("新建文件夹（在 " + dir + "）", "", "创建", (name) => {
          if (!name || !name.trim()) return null;
          return apiOp("mkdir", { path: dir, name: name.trim() }).then(() => { setNotice(""); refresh(); });
        });
      };
      const opRename = () => {
        if (!selItem) { setNotice("先在列表里点选一个文件或文件夹"); return; }
        var it = selItem;
        askInput("重命名", it.name, "重命名", (name) => {
          if (!name || !name.trim() || name.trim() === it.name) return null;
          return apiOp("rename", { path: it.path, newName: name.trim() }).then(() => { setNotice(""); setSelItem(null); refresh(); });
        });
      };
      const opDelete = () => {
        if (!selItem) { setNotice("先在列表里点选一个文件或文件夹"); return; }
        var it = selItem;
        askConfirm("删除 " + it.name + " ？", it.type === "directory" ? "整个文件夹及里面内容都会被删除，不可恢复。" : "文件会被删除，不可恢复。", () => {
          return apiOp("delete", { path: it.path }).then(() => {
            setNotice(""); setSelItem(null);
            setPreview((p) => (p && (p.path === it.path || p.path.indexOf(it.path + "\\") === 0 || p.path.indexOf(it.path + "/") === 0) ? null : p));
            refresh();
          });
        });
      };
      const startEdit = () => {
        if (!selItem || selItem.type !== "file") { setNotice("先点选一个文件再编辑"); return; }
        var it = selItem;
        fetchJson("/file-explorer/api/read?path=" + encodeURIComponent(it.path)).then((d) => {
          if (d.kind !== "text") { setNotice("二进制文件不能编辑"); return; }
          if (d.truncated) { setNotice("文件较大（>" + "512KB），暂不支持编辑大文件"); return; }
          setEditing({ path: it.path, name: it.name, text: d.content || "", saving: false });
        }).catch(showErr);
      };
      const saveEdit = () => {
        if (!editing) return;
        setEditing(Object.assign({}, editing, { saving: true }));
        apiOp("write", { path: editing.path, content: editing.text }).then(() => {
          var p2 = editing; setEditing(null); setNotice("已保存"); openPreviewFile(p2.path, p2.name); refresh();
        }).catch((e) => { showErr(e); setEditing((ed) => ed ? Object.assign({}, ed, { saving: false }) : ed); });
      };
      const doSearch = () => {
        if (!searchQ || !searchQ.trim()) { setSearchRes(null); return; }
        fetchJson("/file-explorer/api/search?q=" + encodeURIComponent(searchQ.trim()) + "&path=" + encodeURIComponent(curPath || "")).then((d) => setSearchRes(d || { items: [], truncated: false })).catch(showErr);
      };
      const refreshGit = () => {
        if (!curPath) return;
        fetchJson("/file-explorer/api/git-status?path=" + encodeURIComponent(curPath)).then((d) => {
          if (d && d.ok) { setGitMap(d.files || {}); setGitBranch(d.branch || ""); }
          else { setGitMap({}); setGitBranch(""); }
        }).catch(() => {});
      };

      const copyText = (t) => {
        try {
          if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).catch(function () {}); return; }
          if (typeof document !== "undefined") { var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta); }
        } catch (e) {}
        setNotice("已复制: " + t);
      };
      const openCtxMenu = (e, item) => {
        try { e.preventDefault(); e.stopPropagation(); } catch (err) {}
        var x = e.clientX || 0, y = e.clientY || 0;
        setCtxMenu({ x: Math.min(x, (typeof window !== "undefined" ? window.innerWidth : 1200) - 210), y: Math.min(y, (typeof window !== "undefined" ? window.innerHeight : 800) - 260), item: item });
      };
      const closeCtxMenu = () => setCtxMenu(null);
      useEffect(() => {
        if (!ctxMenu) return;
        var onKey = function (ev) { if (ev.key === "Escape") setCtxMenu(null); };
        window.addEventListener("keydown", onKey);
        window.addEventListener("mousedown", closeCtxMenu);
        return function () { window.removeEventListener("keydown", onKey); window.removeEventListener("mousedown", closeCtxMenu); };
      }, [ctxMenu]);
      const downloadZip = () => {
        if (!multiSel.length) return;
        fetch("/file-explorer/api/zip?paths=" + encodeURIComponent(multiSel.join("\n")), { credentials: "same-origin" })
          .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.blob(); })
          .then(function (blob) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "selection.zip"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); })
          .catch(showErr);
      };
      const uploadFiles = (fileList) => {
        var files = fileList ? Array.prototype.slice.call(fileList) : [];
        if (!files.length) return;
        var dir = curPath || "";
        Promise.all(files.map(function (f) { return fetch("/file-explorer/api/upload?dir=" + encodeURIComponent(dir) + "&name=" + encodeURIComponent(f.name), { method: "POST", credentials: "same-origin", body: f }).then(function (r) { return r.json(); }); }))
          .then(function () { setNotice("已上传 " + files.length + " 个文件"); if (refreshRef.current) refreshRef.current(); })
          .catch(showErr);
      };
      const onDropFiles = (ev) => {
        try { ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation && ev.stopImmediatePropagation(); } catch (e) {}
        setDragOver(false);
        uploadFiles(ev.dataTransfer && ev.dataTransfer.files);
      };
      const gitDot = (fullPath) => {
        var code = gitMap[fullPath] || gitMap[String(fullPath).replace(/\\/g, "/")];
        if (!code) return null;
        var ch = code[0];
        var col = ch === "?" ? "#58a6ff" : ch === "A" ? "#3fb950" : ch === "D" ? "#f85149" : "#d29922";
        return h("span", { className: "fe-git-dot", title: "git: " + code, style: { background: col } });
      };
      const loadMore = () => {
        if (!preview || preview.nextOffset == null) return;
        var p2 = preview.path, nm = preview.name, off = preview.nextOffset;
        fetchJson("/file-explorer/api/read?path=" + encodeURIComponent(p2) + "&offset=" + off).then((d) => {
          setPreview((prev) => (prev && prev.path === p2 ? Object.assign({}, prev, { content: prev.content + (d.content || ""), nextOffset: d.nextOffset != null ? d.nextOffset : null, truncated: !!d.truncated }) : prev));
        }).catch(showErr);
      };
      const btn = (name, title, onClick, disabled) => h("button", {
        type: "button", className: "fe-btn", title: title, "aria-label": title, onClick: onClick, disabled: !!disabled
      }, icon(name, 15));

      const curPath = cols.length ? cols[cols.length - 1].path : "";
      const crumbs = crumbsOf(curPath);
      const pvHost = typeof document !== "undefined" ? getPreviewHost() : null;
      const pvStyle = pvBox ? { left: pvBox.x + "px", top: pvBox.y + "px", width: pvBox.w + "px", height: pvBox.h + "px", right: "auto", bottom: "auto" } : { width: pvW + "px" };
      const previewPanel = (preview || editing) ? h("div", { className: "fe-pv-float", style: pvStyle },
        h("div", { className: "fe-pv-resize", title: "拖动调整宽度", onMouseDown: startPvResize }),
              h("div", { className: "fe-pv-head", onMouseDown: startPvDrag },
                h("button", { type: "button", className: "fe-btn", title: "关闭预览", "aria-label": "关闭预览", onClick: () => { setPreview(null); setEditing(null); } }, icon("x", 14)),
                h("span", { className: "fe-pv-name", title: editing ? editing.path : preview.path }, editing ? editing.name : preview.name),
                h("span", { className: "fe-size" }, !editing && preview && preview.size != null ? fmtSize(preview.size) : "")
              ),
              editing
                ? h(React.Fragment, null,
                    h("textarea", { className: "fe-edit-area", value: editing.text, spellCheck: false, onChange: (e) => setEditing(Object.assign({}, editing, { text: e.target.value })) }),
                    h("div", { className: "fe-acts" },
                      h("button", { type: "button", className: "fe-act", disabled: editing.saving, onClick: saveEdit }, editing.saving ? "保存中…" : "保存"),
                      h("button", { type: "button", className: "fe-act", onClick: () => setEditing(null) }, "取消")
                    )
                  )
                : preview.loading
                ? h("div", { className: "fe-state" }, "Loading...")
                : preview.error
                  ? h("div", { className: "fe-state fe-err" }, preview.error)
                  : preview.kind === "text"
                    ? (function () {
                        var dot = preview.name.lastIndexOf(".");
                        var ext = dot > 0 ? preview.name.slice(dot + 1).toLowerCase() : "";
                        if (ext === "md" || ext === "markdown" || ext === "mdx") {
                        var ol = mdOutline(preview.content);
                        var hasOl = ol.length > 2;
                        return h("div", { className: "fe-md-wrap" + (hasOl && olDock === "side" ? " side" : "") },
                          hasOl ? h("div", { className: "fe-outline" }, ol.map(function (hh, hi) { return h("button", { key: hi, type: "button", className: "fe-ol-item", style: olDock === "side" ? { paddingLeft: (6 + (hh.lv - 1) * 10) + "px" } : undefined, onClick: function () { var el = document.getElementById("fe-h" + hi); if (el && el.scrollIntoView) el.scrollIntoView({ block: "start" }); } }, hh.text); })) : null,
                          h("div", { className: "fe-pv-body fe-md", onScroll: function (ev) { setOlDock(ev.currentTarget.scrollTop > 40 ? "side" : "top"); }, dangerouslySetInnerHTML: { __html: mdToHtml(preview.content) } })
                        );
                      }
                        if (ext === "csv" || ext === "tsv") return h("div", { className: "fe-pv-body fe-md", dangerouslySetInnerHTML: { __html: csvToHtml(preview.content) } });
                        if (ext === "html" || ext === "htm") return h("iframe", { className: "fe-pv-iframe", sandbox: "", srcDoc: preview.content, title: preview.name });
                        if (ext === "json") { var pretty = preview.content; try { pretty = JSON.stringify(JSON.parse(preview.content), null, 2); } catch (e) {} return h("pre", { className: "fe-pv-body" }, pretty); }
                        if (ext === "jsonl" || ext === "ndjson") { var jrows = preview.content.split("\n").filter(function (l) { return l.trim(); }).slice(0, 200).map(function (l) { try { return JSON.stringify(JSON.parse(l), null, 2); } catch (e) { return l; } }); return h("div", { className: "fe-pv-body fe-md" }, jrows.map(function (r, li) { return h("pre", { key: li, style: { margin: "0 0 8px", padding: "6px", background: "rgba(127,127,127,.12)", borderRadius: "6px", whiteSpace: "pre-wrap", wordBreak: "break-word" } }, r); })); }
                        return h(React.Fragment, null, h("pre", { className: "fe-pv-body" }, preview.content), preview.nextOffset != null ? h("div", { className: "fe-acts" }, h("button", { type: "button", className: "fe-act", onClick: loadMore }, "加载更多")) : null);
                      })()
                    : preview.mime === "application/pdf"
                    ? h("iframe", { className: "fe-pv-iframe", src: "/file-explorer/api/raw?path=" + encodeURIComponent(preview.path), title: preview.name })
                    : (preview.mime && preview.mime.indexOf("image/") === 0)
                      ? h("div", { className: "fe-pv-imgwrap" }, h("img", { className: "fe-pv-img", src: "/file-explorer/api/raw?path=" + encodeURIComponent(preview.path), alt: preview.name }))
                      : (preview.name && /\.(docx|xlsx|pptx)$/i.test(preview.name))
                        ? (officeErr ? h("div", { className: "fe-state fe-err" }, "Office 解析失败: " + officeErr)
                          : officeHtml ? h("div", { className: "fe-pv-body fe-md", dangerouslySetInnerHTML: { __html: officeHtml } })
                          : h("div", { className: "fe-state" }, "正在解析 Office 文件..."))
                        : h("div", { className: "fe-state" }, "（二进制文件，暂不支持预览）")
            ) : null;
      return h(React.Fragment, null,
        h("div", { className: "fe-root" + (dragOver ? " dragging" : ""), ref: rootRef,
          onDragEnter: (e) => { try { e.preventDefault(); e.stopPropagation(); } catch (err) {} setDragOver(true); },
          onDragOver: (e) => { try { e.preventDefault(); e.stopPropagation(); if (e.dataTransfer) e.dataTransfer.dropEffect = "copy"; } catch (err) {} },
          onDragLeave: (e) => { try { if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(false); } catch (err) {} },
          onDrop: onDropFiles },
        h("style", null, CSS),
        h("div", { className: "fe-resizer", title: "拖动调整宽度", onMouseDown: startResize }),
        h("div", { className: "fe-bar" },
          btn("home", "主页 " + (home || "C:\\Users\\Administrator"), () => loadRoot(home || "", false)),
          btn("up", "上一级", goUp, busy || (cols.length <= 1 && !parentOf(curPath))),
          btn("refresh", "刷新", refresh, busy),
          btn("locate", "定位到当前项目文件夹", locate, false),
          h("button", { type: "button", className: "fe-act", title: "在当前目录下搜索文件名/内容", onClick: () => { setSearchOn(!searchOn); } }, "搜"),
          multiSel.length ? h("button", { type: "button", className: "fe-act", title: "下载所选（zip）", onClick: downloadZip }, "下载(" + multiSel.length + ")") : null,
          h("div", { className: "fe-modes", title: "显示模式" },
            h("button", { type: "button", className: "fe-mode" + (viewMode === "columns" ? " active" : ""), onClick: () => changeMode("columns") }, "多列"),
            h("button", { type: "button", className: "fe-mode" + (viewMode === "list" ? " active" : ""), onClick: () => changeMode("list") }, "列表"),
            h("button", { type: "button", className: "fe-mode" + (viewMode === "tree" ? " active" : ""), onClick: () => changeMode("tree") }, "树")
          ),
          h("div", { className: "fe-pathwrap" },
            h("input", {
              className: "fe-path", value: draft, spellCheck: false, title: curPath,
              onChange: (e) => onDraftChange(e.target.value),
              onFocus: onFocus, onBlur: onBlur,
              onKeyDown: (e) => {
                if (e.key === "ArrowDown") { if (sugs.length) { e.preventDefault(); setShowSugs(true); setSugIdx((i) => (i + 1) % sugs.length); } }
                else if (e.key === "ArrowUp") { if (sugs.length) { e.preventDefault(); setShowSugs(true); setSugIdx((i) => (i <= 0 ? sugs.length - 1 : i - 1)); } }
                else if (e.key === "Enter") {
                  e.preventDefault();
                  if (showSugs && sugs.length) {
                    var pick = sugIdx >= 0 ? sugs[sugIdx] : (sugs.length === 1 ? sugs[0] : null);
                    if (pick) { goToSug(pick); return; }
                  }
                  if (fuzzyJump(draft)) return;
                  loadRoot(draft, false);
                } else if (e.key === "Escape") { setShowSugs(false); }
              }
            }),
            showSugs && sugs.length
              ? h("div", { className: "fe-sugs" },
                  h("div", { className: "fe-sug-hint" }, "↑↓ 选择，Enter 打开，Esc 关闭"),
                  sugs.map((s, si) =>
                    h("div", {
                      key: s.path,
                      className: "fe-sug" + (si === sugIdx ? " active" : ""),
                      onMouseEnter: () => setSugIdx(si),
                      onMouseDown: (e) => { e.preventDefault(); goToSug(s); },
                      title: s.path
                    },
                      icon("file", 12),
                      h("span", { className: "fe-sug-path" }, s.path)
                    )))
              : null
          )
        ),
        h("div", { className: "fe-nav" },
          crumbs.map((c, i) => h(React.Fragment, { key: c.path },
            i > 0 ? h("span", { className: "fe-nav-sep" }, "/") : null,
            h("button", {
              type: "button",
              className: "fe-crumb" + (i === crumbs.length - 1 ? " cur" : ""),
              title: c.path,
              onClick: () => { if (i < crumbs.length - 1) loadRoot(c.path, false); }
            }, c.label)
          ))
        ),
        (gitBranch || searchOn) ? h("div", { className: "fe-acts" },
          gitBranch ? h("span", { className: "fe-size", title: "git 分支" }, "git: " + gitBranch) : null
        ) : null,
        notice ? h("div", { className: "fe-notice" }, notice) : null,
        searchOn ? h("div", { className: "fe-search" },
          h("div", { className: "fe-search-row" },
            h("input", { className: "fe-path", value: searchQ, placeholder: "搜索文件名/内容（当前目录下）", onChange: (e) => setSearchQ(e.target.value), onKeyDown: (e) => { if (e.key === "Enter") doSearch(); } }),
            h("button", { type: "button", className: "fe-act", onClick: doSearch }, "搜索")
          ),
          searchRes ? h("div", { className: "fe-search-res" },
            (searchRes.items || []).length === 0 ? h("div", { className: "fe-state" }, "无匹配")
            : (searchRes.items || []).map((it, si) => h("div", { key: it.path + ":" + si, className: "fe-sres", title: it.path, onClick: () => { if (it.type === "directory") loadRoot(it.path, false); else openPreviewFile(it.path, it.name); } },
                h("span", null, (it.type === "directory" ? "[目录] " : "") + it.name + (it.line ? ("  :" + it.line) : "")),
                h("span", { className: "fe-sres-p" }, it.path + (it.snippet ? ("  ·  " + it.snippet) : ""))
              ))
          ) : null
        ) : null,
        h("div", { className: "fe-main", key: preview ? "main-pv" : "main-list", onContextMenu: (ev) => { if (ev.target === ev.currentTarget) openCtxMenu(ev, null); } },
          viewMode === "tree" ? h("div", { className: "fe-tree" }, renderTree(cols.length ? cols[0].path : "", 0)) :
          h("div", { className: "fe-cols" + ((viewMode === "list" || cols.length <= 1) ? " single" : "") },
            (viewMode === "list" && cols.length ? [[cols[cols.length - 1], cols.length - 1]] : cols.map((c2, i2) => [c2, i2])).map((pair) => {
              var col = pair[0]; var ci = pair[1];
              return h("div", { className: "fe-col", key: ci },
                col.loading
                  ? h("div", { className: "fe-state" }, "Loading...")
                  : col.error
                    ? h("div", { className: "fe-state fe-err" }, col.error)
                    : col.entries.length === 0
                      ? h("div", { className: "fe-state" }, "(empty)")
                      : col.entries.map((e) => {
                          const isDir = e.type === "directory";
                          const selected = viewMode !== "list" && sel[ci] === e.name;
                          return h("div", {
                            key: e.name,
                            className: "fe-row" + (isDir ? " dir" : "") + (selected ? " sel" : "") + (multiSel.indexOf(joinPath(col.path, e.name)) >= 0 ? " msel" : ""),
                            title: e.name,
                            onContextMenu: (ev) => openCtxMenu(ev, { path: joinPath(col.path, e.name), name: e.name, type: isDir ? "directory" : "file", dir: col.path }),
                            onClick: (ev) => {
                              if (ev && (ev.ctrlKey || ev.metaKey)) {
                                var tp = joinPath(col.path, e.name);
                                setMultiSel(function (prev) { return prev.indexOf(tp) >= 0 ? prev.filter(function (x) { return x !== tp; }) : prev.concat([tp]); });
                                return;
                              }
                              if (viewMode === "list") {
                                if (isDir) loadRoot(joinPath(col.path, e.name), false);
                                else openPreviewFile(joinPath(col.path, e.name), e.name);
                              } else openAt(ci, e);
                            }
                          },
                            gitDot(joinPath(col.path, e.name)),
                            multiSel.indexOf(joinPath(col.path, e.name)) >= 0 ? h("span", { className: "fe-msel-tick" }, "✓") : null,
                            fileGlyph(e, isDir),
                            h("span", { className: "fe-name" }, e.name),
                            h("span", { className: "fe-size" }, isDir ? "" : fmtSize(e.size)),
                            h("span", { className: "fe-chev" }, isDir ? icon("chevron", 12) : null)
                          );
                        })
              );
            })
          )
        )
        ),
        ctxMenu ? h("div", { className: "fe-ctx", style: { left: ctxMenu.x + "px", top: ctxMenu.y + "px" }, onMouseDown: (e) => e.stopPropagation() },
          h("button", { type: "button", className: "fe-ctx-item", onClick: () => { var it = ctxMenu.item; setCtxMenu(null); setSelItem(it); var dir = it && it.type === "directory" ? it.path : (it && it.dir) || curPath; var dir = curPath; askInput("新建文件（在 " + dir + "）", "", "创建", function (name) { if (!name || !name.trim()) return null; return apiOp("newfile", { path: dir, name: name.trim() }).then(function () { setNotice(""); refresh(); }); }); } }, "新建文件"),
          h("button", { type: "button", className: "fe-ctx-item", onClick: () => { var it = ctxMenu.item; setCtxMenu(null); setSelItem(it); var dir = it && it.type === "directory" ? it.path : (it && it.dir) || curPath; var dir = curPath; askInput("新建文件夹（在 " + dir + "）", "", "创建", function (name) { if (!name || !name.trim()) return null; return apiOp("mkdir", { path: dir, name: name.trim() }).then(function () { setNotice(""); refresh(); }); }); } }, "新建文件夹"),
          ctxMenu.item ? h(React.Fragment, null,
            h("div", { className: "fe-ctx-sep" }),
            h("button", { type: "button", className: "fe-ctx-item", onClick: () => { var it = ctxMenu.item; setCtxMenu(null); setSelItem(it); setPreview(null); if (it.type === "directory") loadRoot(it.path, false); else openPreviewFile(it.path, it.name); } }, ctxMenu.item.type === "directory" ? "打开" : "预览"),
            h("button", { type: "button", className: "fe-ctx-item", onClick: () => { var it = ctxMenu.item; setCtxMenu(null); setSelItem(it); askInput("重命名", it.name, "重命名", function (name) { if (!name || !name.trim() || name.trim() === it.name) return null; return apiOp("rename", { path: it.path, newName: name.trim() }).then(function () { setNotice(""); setSelItem(null); refresh(); }); }); } }, "重命名"),
            h("button", { type: "button", className: "fe-ctx-item", onClick: () => { var it = ctxMenu.item; setCtxMenu(null); setSelItem(it); askConfirm("删除 " + it.name + " ？", it.type === "directory" ? "整个文件夹及里面内容都会被删除，不可恢复。" : "文件会被删除，不可恢复。", function () { return apiOp("delete", { path: it.path }).then(function () { setNotice(""); setSelItem(null); setPreview(function (p) { return p && (p.path === it.path || p.path.indexOf(it.path + "\\") === 0 || p.path.indexOf(it.path + "/") === 0) ? null : p; }); refresh(); }); }); } }, "删除"),
            ctxMenu.item.type === "file" ? h("button", { type: "button", className: "fe-ctx-item", onClick: () => { var it = ctxMenu.item; setCtxMenu(null); setSelItem(it); startEdit(); } }, "编辑") : null,
            h("button", { type: "button", className: "fe-ctx-item", onClick: () => { var it = ctxMenu.item; setCtxMenu(null); fetchJson("/file-explorer/api/open?path=" + encodeURIComponent(it.path)).then(function () { setNotice("已用默认应用打开"); }).catch(showErr); } }, "用默认应用打开"),
            h("div", { className: "fe-ctx-sep" }),
            h("button", { type: "button", className: "fe-ctx-item", onClick: () => { var it = ctxMenu.item; setCtxMenu(null); copyText(it.path); } }, "复制路径"),
            h("button", { type: "button", className: "fe-ctx-item", onClick: () => { var it = ctxMenu.item; setCtxMenu(null); var dir = it.type === "directory" ? it.path : (it.dir || it.path); setSearchRes(null); setSearchOn(true); setTimeout(function () { var el = document.querySelector(".fe-search input"); if (el) el.focus(); }, 30); } }, "在此目录搜索")
          ) : null
        ) : null,
        dialog ? h("div", { className: "fe-dlg-mask", onClick: () => setDialog(null) },
          h("div", { className: "fe-dlg", onClick: (e) => e.stopPropagation() },
            h("div", { className: "fe-dlg-title" }, dialog.title),
            dialog.message ? h("div", null, dialog.message) : null,
            dialog.input ? h("input", { className: "fe-path", autoFocus: true, value: dialog.value, onChange: (e) => setDialog(Object.assign({}, dialog, { value: e.target.value })), onKeyDown: (e) => { if (e.key === "Enter") submitDialog(); else if (e.key === "Escape") setDialog(null); } }) : null,
            h("div", { className: "fe-dlg-actions" },
              h("button", { type: "button", className: "fe-dlg-btn", onClick: () => setDialog(null) }, "取消"),
              h("button", { type: "button", className: "fe-dlg-btn", onClick: submitDialog }, dialog.okLabel || "确定")
            )
          )
        ) : null,
        previewPanel && pvHost && ReactDOM && ReactDOM.createPortal ? ReactDOM.createPortal(previewPanel, pvHost) : null
      );
    }
    function makeSidebarAction(openExplorer) {
      return function SidebarFileAction(props) {
        const children = props && props.children;
        const rail = props && props.wide === false;
        try { if (props && props.sessionId && props.sessionId !== colState.sid) { colState.sid = props.sessionId; scheduleCheck(); } } catch (e) {}
        return h(React.Fragment, null,
          h("style", null, CSS),
          h("div", { className: "fe-side-wrap" },
            h("div", { className: "fe-side-main" }, children),
            h("button", {
              type: "button",
              title: "File Explorer",
              "aria-label": "File Explorer",
              className: "fe-side-btn" + (rail ? " rail" : ""),
              onClick: openExplorer
            }, macFolder(rail ? 16 : 18))
          )
        );
      };
    }

    // ---- 4th column (DOM hack): inserts a grid column between center and rightbar ----
    var colState = { el: null, root: null, visible: true, observer: null, scheduled: false, width: 340, prePv: 0, previewOpen: false };
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        if (window.localStorage.getItem("dsh-file-explorer:visible") === "0") colState.visible = false;
        var savedW = parseInt(window.localStorage.getItem("dsh-file-explorer:width") || "", 10);
        if (savedW >= 220 && savedW <= 1000) colState.width = savedW;
      }
    } catch (e) {}

    function findFrameEl() {
      if (typeof document === "undefined") return null;
      var bottom = document.querySelector("[data-shell-bottom]");
      return bottom && bottom.parentElement ? bottom.parentElement : null;
    }

    function findRightbarEl(frame) {
      var bottom = frame.querySelector(":scope > [data-shell-bottom]");
      if (!bottom) return null;
      return bottom.previousElementSibling;
    }

    function splitTracks(tpl) {
      var tokens = [], depth = 0, cur = "";
      for (var i = 0; i < tpl.length; i++) {
        var ch = tpl[i];
        if (ch === "(") depth++;
        if (ch === ")") depth--;
        if (ch === " " && depth === 0) { if (cur) { tokens.push(cur); cur = ""; } }
        else cur += ch;
      }
      if (cur) tokens.push(cur);
      return tokens;
    }

    function findCol(el) {
      var bottom = el && el.parentElement ? el.parentElement.querySelector(":scope > [data-shell-bottom]") : null;
      if (!bottom) return null;
      var rb = bottom.previousElementSibling;
      return rb && rb.previousElementSibling && rb.previousElementSibling.previousElementSibling ? rb.previousElementSibling.previousElementSibling : null;
    }
    function applyTracks(frame) {
      var tpl = frame.style.gridTemplateColumns;
      if (!tpl) return;
      var toks = splitTracks(tpl);
      var w = (colState.width || 340) + "px";
      var next = null;
      if (toks.length === 3) next = toks[0] + " " + toks[1] + " " + w + " " + toks[2];
      else if (toks.length === 4) next = toks[0] + " " + toks[1] + " " + w + " " + toks[3];
      if (next && frame.style.gridTemplateColumns !== next) frame.style.gridTemplateColumns = next;
    }

    function removeTracks(frame) {
      var toks = splitTracks(frame.style.gridTemplateColumns || "");
      if (toks.length === 4) frame.style.gridTemplateColumns = toks[0] + " " + toks[1] + " " + toks[3];
    }

    function currentMountedSid() {
      try {
        var m = ctxRef.sidebarRight && ctxRef.sidebarRight.mounted;
        if (m && typeof m.getSnapshot === "function") return m.getSnapshot();
      } catch (e) {}
      return undefined;
    }

    var ctxRef = null;

    function ColumnApp() {
      feLog("ColumnApp render");
      var sid = undefined;
      try {
        var m = ctxRef && ctxRef.sidebarRight && ctxRef.sidebarRight.mounted;
        if (React.useSyncExternalStore && m && typeof m.subscribe === "function" && typeof m.getSnapshot === "function") {
          sid = React.useSyncExternalStore(function (cb) { return m.subscribe(cb); }, function () { try { return m.getSnapshot(); } catch (e) { return undefined; } }, function () { return undefined; });
        }
      } catch (e) { sid = undefined; }
      if (sid === undefined) sid = colState.sid;
      feLog("ColumnApp sid=" + sid);
      return h(ExplorerBody, { sessionId: sid });
    }

    function ensureColumnEl() {
      if (colState.el) return colState.el;
      var el = document.createElement("div");
      el.setAttribute("data-file-explorer-column", "");
      el.style.cssText = "display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);border-left:0.5px solid var(--dsw-alias-border-l3);grid-column:3;grid-row:1;";
      colState.el = el;
      return el;
    }

    function mountColumn() {
      if (!colState.visible) return;
      var frame = findFrameEl();
      if (!frame) { feLog("no frame"); return; }
      var rightbar = findRightbarEl(frame);
      if (!rightbar) { feLog("no rightbar"); return; }
      var el = ensureColumnEl();
      if (el.parentElement !== frame || el.nextElementSibling !== rightbar) frame.insertBefore(el, rightbar);
      el.style.display = "flex";
      if (el.classList) el.classList.toggle("fe-list-hidden", !colState.visible);
      if (rightbar.style.gridColumn !== "4") rightbar.style.gridColumn = "4";
      if (colState.sid !== undefined && colState.lastSid !== colState.sid && colState.root) { colState.lastSid = colState.sid; try { colState.root.render(h(ExplorerBody, { sessionId: colState.sid })); feLog("re-render with sid=" + colState.sid); } catch (e) {} }
      if (!colState.loggedInsert) { colState.loggedInsert = true; feLog("el inserted; rc=" + (ReactDOMClient ? "yes" : "no") + " root=" + (colState.root ? "yes" : "no")); }
      if (!colState.root) {
        if (ReactDOMClient && ReactDOMClient.createRoot) {
          try {
            el.textContent = "File Explorer loading...";
            feLog("createRoot calling");
            colState.root = ReactDOMClient.createRoot(el, { onUncaughtError: function (err) { feLog("uncaught: " + (err && err.message ? err.message : err)); try { el.textContent = "File Explorer error: " + (err && err.message ? err.message : err); el.style.color = "inherit"; el.style.padding = "12px"; el.style.fontSize = "14px"; } catch (e) {} } });
            colState.root.render(h(ColumnApp, null));
            feLog("render called");
          } catch (e) {
            feLog("createRoot threw: " + (e && e.message ? e.message : e));
            colState.root = null;
            el.textContent = "File Explorer error: " + (e && e.message ? e.message : e);
            el.style.color = "inherit";
            el.style.padding = "12px";
            el.style.fontSize = "14px";
          }
        } else {
          el.textContent = "File Explorer: react-dom/client unavailable";
          el.style.color = "inherit";
          el.style.padding = "12px";
          el.style.fontSize = "14px";
        }
      }
      applyTracks(frame);
      if (!colState.loggedTpl) { colState.loggedTpl = frame.style.gridTemplateColumns; feLog("tpl=" + colState.loggedTpl); }
    }

    function setColumnWidth(w) {
      colState.width = Math.max(220, Math.min(1000, Math.round(w)));
      try { if (typeof window !== "undefined" && window.localStorage) window.localStorage.setItem("dsh-file-explorer:width", String(colState.width)); } catch (e) {}
      var frame = findFrameEl();
      if (frame) applyTracks(frame);
    }

    function startResize(e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (err) {}
      var startX = e.clientX;
      var startW = colState.width || 340;
      var move = function (ev) { setColumnWidth(startW - (ev.clientX - startX)); };
      var up = function () { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
      window.addEventListener("mousemove", move);
      window.addEventListener("mouseup", up);
    }

    function scheduleCheck() {
      if (typeof window === "undefined") return;
      if (colState.scheduled) return;
      colState.scheduled = true;
      var run = function () { colState.scheduled = false; if (colState.visible) mountColumn(); };
      if (window.requestAnimationFrame) window.requestAnimationFrame(run); else setTimeout(run, 30);
    }

    function startColumnObserver() {
      if (colState.observer || typeof MutationObserver === "undefined" || typeof document === "undefined") return;
      colState.observer = new MutationObserver(scheduleCheck);
      colState.observer.observe(document.body, { subtree: true, childList: true, attributes: true });
      feLog("observer started");
      scheduleCheck();
    }

    function setColumnVisible(v) {
      colState.visible = !!v;
      try { if (typeof window !== "undefined" && window.localStorage) window.localStorage.setItem("dsh-file-explorer:visible", colState.visible ? "1" : "0"); } catch (e) {}
      if (colState.visible) {
        startColumnObserver();
        scheduleCheck();
      } else {
        if (colState.el) colState.el.style.display = "none";
        var frame = findFrameEl();
        if (frame) { removeTracks(frame); var rb = findRightbarEl(frame); if (rb) rb.style.gridColumn = ""; }
      }
    }

    function stopColumn() {
      try { if (colState.observer) { colState.observer.disconnect(); colState.observer = null; } } catch (e) {}
      try { if (colState.root && colState.root.unmount) colState.root.unmount(); } catch (e) {}
      if (colState.el && colState.el.parentElement) colState.el.parentElement.removeChild(colState.el);
      colState.el = null; colState.root = null;
    }

    function apply(ctx) {
      ctxRef = ctx;
      feLog("apply: doc=" + (typeof document) + " rc=" + (ReactDOMClient ? "yes" : "no"));
      ctx.effect(function () {
        var openExplorer = function () { setColumnVisible(!colState.visible); };
        var disposes = [];
        disposes.push(ctx.effect(() => ctx.sidebarRightTabs.register({
          id: ID,
          kind: KIND,
          priority: "extension",
          title: () => "File Explorer",
          guide: [{ id: "file-explorer", order: 60, title: () => "File Explorer", description: () => "Browse host directories" }]
        }), "file-explorer: tab type"));
        disposes.push(ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register(
          { name: "sidebar.right.pane.tab", key: ID },
          ExplorerBody
        )), "file-explorer: tab body"));
        disposes.push(ctx.effect(() => ctx.slots.inject("sidebar.session.action", () => ctx.slots.register(
          { name: "sidebar.session.action", id: ID },
          makeSidebarAction(openExplorer)
        )), "file-explorer: sidebar button"));
        startColumnObserver();
        if (typeof document !== "undefined") {
          if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scheduleCheck);
          else setTimeout(scheduleCheck, 300);
        }
        return function () {
          for (var i = 0; i < disposes.length; i++) { try { if (typeof disposes[i] === "function") disposes[i](); } catch (e) {} }
          stopColumn();
        };
      }, "file-explorer: lifecycle");
    }

    exports.inject = ["slots", "sidebarRightTabs", "sidebarRight", "locale"];
    exports.apply = apply;
    return module.exports;
  }
});
