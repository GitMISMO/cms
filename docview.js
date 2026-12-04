/* Document viewer for the CMS pages (AI Governance versions 1 and 2, and the example portals).
   A document opens in a panel beside the page, so the reader keeps their place: PDFs at the page named
   (Chrome's own PDF viewer), images, text, Word (.docx) and Excel (.xlsx, .xlsm) files shown as
   readable pages. Anything else can be downloaded from the panel.

   Every mention of a document is made into a link with DocView.link(escapedText): the file name, the
   file name without its extension, a cleaned-up version of it (underscores and leading numbers taken
   out) and any other names the record lists in doc.aka ("the intake form"). "p. 4", "page 4" or
   "pp. 4-6" right after a name opens that page.

   The page tells the viewer what it has:
     DocView.init({ docs: function(){ return [ {id, name, aka, received} ] },
                    (received false = only listed; stored false = received but no file kept; missing = why, in words)
                    load: function(id){ return Promise of { name, type, data (base64) } or { name, text } } })
   Word and Excel files are read with mammoth and SheetJS from cdnjs, only when one is opened, and are
   shown in a sandboxed frame, so nothing inside a company's file can run. Nothing here saves or sends. */
(function(){
"use strict";
var CFG = { docs: function(){ return []; }, load: null }, CACHE = {}, CUR = null, LIBS = {};
var PAGE_RE = "(?:,?\\s*\\(?\\s*(?:p|pp|pg|page|pages)\\.?\\s*(\\d{1,4})(?:\\s*[-–]\\s*\\d{1,4})?\\)?)?";
function can(d){ return d.received !== false && d.stored !== false; }
function why(d){ return d.missing || (d.received === false ? "Listed in their package, not received" : "Received, but the file is not kept here"); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function reEsc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function css(){
  if (document.getElementById("dv-style")) return;
  var st = document.createElement("style"); st.id = "dv-style";
  st.textContent =
    ".doclink{all:unset;cursor:pointer;color:var(--accent,#1d6fa5);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:2px}" +
    ".doclink:hover{text-decoration-thickness:2px}.doclink:focus-visible{outline:2px solid var(--accent,#1d6fa5);outline-offset:2px;border-radius:2px}" +
    ".doclink.nr{color:inherit;text-decoration-style:dotted;cursor:help}" +
    "#dv{position:fixed;top:0;right:0;bottom:0;width:min(880px,52vw);z-index:9000;background:var(--surface,#fff);color:var(--ink,#0d1b2a);border-left:1px solid var(--border-strong,#b9c4d0);box-shadow:-12px 0 32px rgba(13,49,76,.18);display:flex;flex-direction:column}" +
    "#dv[hidden]{display:none}" +
    "#dv .dvh{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--border,#d5dde5);background:var(--surface-2,#f3f6f9);flex:none}" +
    "#dv .dvt{flex:1;min-width:0}#dv .dvt b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#dv .dvt span{display:block;font-size:12px;color:var(--ink-3,#5b6b7b)}" +
    "#dv select{max-width:200px;font:inherit;font-size:12.5px;padding:5px 6px;border:1px solid var(--border-strong,#b9c4d0);border-radius:4px;background:var(--surface,#fff);color:inherit}" +
    "#dv .dvb{border:1px solid var(--border-strong,#b9c4d0);background:var(--surface,#fff);color:inherit;border-radius:4px;padding:6px 10px;font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}" +
    "#dv .dvb:hover{border-color:var(--accent,#1d6fa5)}" +
    "#dv .dvc{flex:1;min-height:0;position:relative;background:var(--surface-3,#e9eef3)}" +
    "#dv iframe{border:0;width:100%;height:100%;display:block;background:#fff}" +
    "#dv .dvmsg{padding:24px;font-size:14px;color:var(--ink-2,#33475b)}#dv .dvmsg b{display:block;margin-bottom:6px;color:var(--ink,#0d1b2a)}" +
    "#dv img{max-width:100%;display:block;margin:0 auto}#dv .dvscroll{position:absolute;inset:0;overflow:auto;padding:16px;background:var(--surface,#fff)}" +
    "#dv pre{white-space:pre-wrap;font-family:var(--mono,monospace);font-size:12.5px;margin:0}" +
    "html.dv-open body{margin-right:min(880px,52vw)}" +
    "@media (max-width:1100px){#dv{width:100vw}html.dv-open body{margin-right:0}}" +
    "@media (max-width:640px){#dv .dvh{flex-wrap:wrap}#dv .dvt{flex-basis:calc(100% - 150px)}#dv select{order:5;flex-basis:100%;max-width:none}}";
  document.head.appendChild(st);
}
function shell(){
  var p = document.getElementById("dv"); if (p) return p;
  css();
  p = document.createElement("aside"); p.id = "dv"; p.hidden = true; p.setAttribute("aria-label", "Document viewer");
  p.innerHTML = '<div class="dvh"><div class="dvt"><b id="dv-name">Document</b><span id="dv-meta"></span></div>' +
    '<select id="dv-pick" aria-label="Open another document"></select>' +
    '<button class="dvb" type="button" id="dv-dl">Download</button><button class="dvb" type="button" id="dv-x" aria-label="Close the document">Close</button></div>' +
    '<div class="dvc" id="dv-body"></div>';
  document.body.appendChild(p);
  document.getElementById("dv-x").addEventListener("click", close);
  document.getElementById("dv-dl").addEventListener("click", download);
  document.getElementById("dv-pick").addEventListener("change", function(){ if (this.value) open(this.value); });
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && !p.hidden) close(); });
  return p;
}
function close(){ var p = document.getElementById("dv"); if (p) p.hidden = true; document.documentElement.classList.remove("dv-open"); CUR = null; }
function kindOf(f){
  var n = String(f.name || "").toLowerCase(), t = String(f.type || "").toLowerCase();
  if (f.text != null) return "text";
  if (/pdf/.test(t) || /\.pdf$/.test(n)) return "pdf";
  if (/^image\//.test(t) || /\.(png|jpe?g|gif|webp|svg)$/.test(n)) return "image";
  if (/wordprocessingml/.test(t) || /\.docx$/.test(n)) return "docx";
  if (/spreadsheetml|ms-excel/.test(t) || /\.(xlsx|xlsm|xls)$/.test(n)) return "sheet";
  if (/^text\/|json|csv/.test(t) || /\.(txt|csv|md|json)$/.test(n)) return "plain";
  return "other";
}
function bytes(b64){ var s = atob(String(b64 || "").replace(/\s/g, "")), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function lib(name, url, test){
  if (test()) return Promise.resolve();
  if (LIBS[name]) return LIBS[name];
  return (LIBS[name] = new Promise(function(ok, bad){ var s = document.createElement("script"); s.src = url; s.onload = ok; s.onerror = function(){ LIBS[name] = null; bad(new Error("The reader for this file type did not load.")); }; document.head.appendChild(s); }));
}
function frame(html){
  var f = document.createElement("iframe"); f.setAttribute("sandbox", ""); f.title = "Document";
  f.srcdoc = '<!doctype html><meta charset="utf-8"><style>body{font:14px/1.5 "IBM Plex Sans",system-ui,sans-serif;color:#0d1b2a;margin:20px 24px;max-width:860px}img{max-width:100%}table{border-collapse:collapse;font-size:12.5px;margin:0 0 18px}td,th{border:1px solid #c9d3dd;padding:4px 6px;vertical-align:top}h2.sheet{font-size:15px;margin:22px 0 8px;padding-top:10px;border-top:2px solid #0d314c}h2.sheet:first-child{border:0;margin-top:0}.cut{color:#8a5a00;font-size:12px}</style>' + html;
  return f;
}
function msg(title, text){ return '<div class="dvmsg"><b>' + esc(title) + "</b>" + esc(text || "") + "</div>"; }
function paint(f, page){
  var body = document.getElementById("dv-body"), k = kindOf(f);
  document.getElementById("dv-meta").textContent = [{ pdf: "PDF", image: "Image", docx: "Word document", sheet: "Spreadsheet", plain: "Text", text: "Text", other: "File" }[k], page ? "page " + page : "", f.size ? Math.round(f.size / 1024).toLocaleString() + " KB" : ""].filter(Boolean).join(" · ");
  if (k === "text" || k === "plain"){ var t = k === "text" ? f.text : new TextDecoder("utf-8").decode(bytes(f.data)); body.innerHTML = '<div class="dvscroll"><pre>' + esc(t) + "</pre></div>"; return; }
  if (k === "pdf" || k === "image"){
    if (!f.url) f.url = URL.createObjectURL(new Blob([bytes(f.data)], { type: k === "pdf" ? "application/pdf" : (f.type || "image/png") }));
    if (k === "image"){ body.innerHTML = '<div class="dvscroll"><img alt="' + esc(f.name) + '" src="' + f.url + '"></div>'; return; }
    var fr = document.createElement("iframe"); fr.title = f.name; fr.src = f.url + "#" + (page ? "page=" + page + "&" : "") + "view=FitH";
    body.innerHTML = ""; body.appendChild(fr); return;
  }
  if (k === "docx"){
    body.innerHTML = msg("Opening " + f.name + "…");
    lib("mammoth", "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js", function(){ return !!window.mammoth; })
      .then(function(){ return window.mammoth.convertToHtml({ arrayBuffer: bytes(f.data).buffer }); })
      .then(function(r){ if (CUR !== f.id) return; body.innerHTML = ""; body.appendChild(frame(r.value || "<p>This document has no text.</p>")); })
      .catch(function(e){ if (CUR === f.id) body.innerHTML = msg("This document could not be shown here.", " " + (e.message || e) + " Use Download to open it."); });
    return;
  }
  if (k === "sheet"){
    body.innerHTML = msg("Opening " + f.name + "…");
    lib("xlsx", "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js", function(){ return !!window.XLSX; })
      .then(function(){
        if (CUR !== f.id) return;
        /* Only the cells that hold something: empty rows dropped, trailing empty columns trimmed, and at most
           MAXR rows and MAXC columns a sheet (a sheet's stated range can run to thousands of empty columns). */
        var wb = window.XLSX.read(bytes(f.data), { type: "array" }), MAXR = 1500, MAXC = 40, h = "";
        wb.SheetNames.forEach(function(sn){
          var ws = wb.Sheets[sn]; if (!ws || !ws["!ref"]) return;
          var mr = -1, mc = -1, X = window.XLSX.utils;
          Object.keys(ws).forEach(function(k){ if (k.charAt(0) === "!") return; var c = ws[k]; if (!c || c.v == null || String(c.v).trim() === "") return; var a = X.decode_cell(k); if (a.r > mr) mr = a.r; if (a.c > mc) mc = a.c; });
          if (mr < 0) return;
          var rows = X.sheet_to_json(Object.assign({}, ws, { "!ref": X.encode_range({ s: { r: 0, c: 0 }, e: { r: mr, c: Math.min(mc, MAXC) } }) }), { header: 1, blankrows: false, defval: "", raw: false });
          rows = rows.filter(function(r){ return r.some(function(c){ return String(c).trim() !== ""; }); });
          if (!rows.length) return;
          var w = 0; rows.forEach(function(r){ for (var i = r.length - 1; i >= 0; i--) if (String(r[i]).trim() !== ""){ if (i + 1 > w) w = i + 1; break; } });
          var cutR = rows.length > MAXR, cutC = mc + 1 > MAXC; w = Math.min(w, MAXC);
          h += '<h2 class="sheet">' + esc(sn) + "</h2><table>" + rows.slice(0, MAXR).map(function(r){ var t = ""; for (var i = 0; i < w; i++) t += "<td>" + esc(r[i] == null ? "" : r[i]).replace(/\n/g, "<br>") + "</td>"; return "<tr>" + t + "</tr>"; }).join("") + "</table>" +
            (cutR || cutC ? '<p class="cut">Only the first ' + (cutR ? MAXR + " rows" : "") + (cutR && cutC ? " and " : "") + (cutC ? MAXC + " columns" : "") + " are shown here. Download the file for the rest.</p>" : "");
        });
        body.innerHTML = ""; body.appendChild(frame(h || "<p>This spreadsheet is empty.</p>"));
      })
      .catch(function(e){ if (CUR === f.id) body.innerHTML = msg("This spreadsheet could not be shown here.", " " + (e.message || e) + " Use Download to open it."); });
    return;
  }
  body.innerHTML = msg("This kind of file can’t be shown here.", " Use Download to open " + f.name + ".");
}
function pickList(id){
  var sel = document.getElementById("dv-pick"), docs = (CFG.docs() || []).filter(can);
  sel.hidden = docs.length < 2;
  sel.innerHTML = docs.map(function(d){ return '<option value="' + esc(d.id) + '"' + (d.id === id ? " selected" : "") + ">" + esc(d.name) + "</option>"; }).join("");
}
function open(id, page){
  var p = shell(), d = (CFG.docs() || []).filter(function(x){ return x.id === id; })[0];
  page = page ? parseInt(page, 10) || null : null;
  if (d && !can(d)){ toast(d.name + ": " + why(d) + "."); return; }
  CUR = id; p.hidden = false; document.documentElement.classList.add("dv-open");
  document.getElementById("dv-name").textContent = d ? d.name : "Document";
  document.getElementById("dv-meta").textContent = "Opening…";
  document.getElementById("dv-body").innerHTML = msg("Opening the document…");
  pickList(id);
  var got = CACHE[id] ? Promise.resolve(CACHE[id]) : (CFG.load ? CFG.load(id) : Promise.reject(new Error("Files are not available on this page.")));
  got.then(function(f){
    if (!f){ throw new Error("The file is not there."); }
    if (!f.name) f.name = d ? d.name : "Document";
    f.id = id; CACHE[id] = f;
    if (CUR !== id) return;
    document.getElementById("dv-name").textContent = f.name;
    paint(f, page);
  }).catch(function(e){ if (CUR === id){ document.getElementById("dv-meta").textContent = ""; document.getElementById("dv-body").innerHTML = msg("The document could not be opened.", " " + (e.message || e)); } });
}
function download(){
  var f = CUR && CACHE[CUR]; if (!f) return;
  var blob = f.text != null ? new Blob([f.text], { type: "text/plain" }) : new Blob([bytes(f.data)], { type: f.type || "application/octet-stream" });
  var url = URL.createObjectURL(blob), a = document.createElement("a"); a.href = url; a.download = f.name || "document";
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 60000);
}
function toast(m){ var t = document.getElementById("toast"); if (!t){ alert(m); return; } t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function(){ t.hidden = true; }, 3200); }
/* The names a document goes by, longest first. */
function names(d){
  var n = String(d.name || ""), base = n.replace(/\.[A-Za-z0-9]{2,5}$/, ""), clean = base.replace(/[_]+/g, " ").replace(/\s+/g, " ").replace(/^\s*\d{1,3}\s*[-.\s]\s*/, "").trim();
  var out = [n, base, clean].concat(d.aka || []);
  return out.filter(function(x, i){ return x && x.length >= 5 && out.indexOf(x) === i; });
}
var RX = null, RXKEY = "";
function matcher(){
  var docs = CFG.docs() || [], all = [];
  docs.forEach(function(d){ names(d).forEach(function(n){ all.push({ n: n, d: d }); }); });
  var key = all.map(function(x){ return x.d.id + ":" + x.n; }).join("|");
  if (key === RXKEY) return RX;
  RXKEY = key; all.sort(function(a, b){ return b.n.length - a.n.length; });
  if (!all.length){ RX = null; return RX; }
  var byName = {}; all.forEach(function(x){ var k = esc(x.n).toLowerCase(); if (!byName[k]) byName[k] = x.d; });
  RX = { re: new RegExp("(^|[^A-Za-z0-9])(" + all.map(function(x){ return reEsc(esc(x.n)); }).join("|") + ")(?![A-Za-z0-9])" + PAGE_RE, "gi"), by: byName };
  return RX;
}
/* Already-escaped text in, the same text out with every document mention made a link. */
function link(html){
  var m = matcher(); if (!m || !html) return html || "";
  return String(html).replace(m.re, function(all, pre, nm, pg){
    var d = m.by[nm.toLowerCase()]; if (!d) return all;
    var rest = all.slice(pre.length + nm.length);
    if (!can(d)) return pre + '<span class="doclink nr" title="' + esc(why(d)) + '">' + nm + "</span>" + rest;
    return pre + '<button type="button" class="doclink" data-dopen="' + esc(d.id) + '"' + (pg ? ' data-dpage="' + pg + '"' : "") + ' title="Open ' + esc(d.name) + (pg ? " at page " + pg : "") + '">' + nm + rest + "</button>";
  });
}
/* One document as a link, by id. */
function chip(id, label){
  var d = (CFG.docs() || []).filter(function(x){ return x.id === id; })[0]; if (!d) return "";
  if (!can(d)) return '<span class="doclink nr" title="' + esc(why(d)) + '">' + esc(label || d.name) + "</span>";
  return '<button type="button" class="doclink" data-dopen="' + esc(d.id) + '" title="Open ' + esc(d.name) + '">' + esc(label || d.name) + "</button>";
}
document.addEventListener("click", function(e){
  var b = e.target.closest && e.target.closest("[data-dopen]"); if (!b || !CFG.load) return;
  e.preventDefault(); e.stopPropagation(); open(b.getAttribute("data-dopen"), b.getAttribute("data-dpage"));
}, true);
window.DocView = { init: function(c){ Object.assign(CFG, c || {}); RXKEY = ""; css(); }, open: open, close: close, link: link, chip: chip, names: names };
})();
