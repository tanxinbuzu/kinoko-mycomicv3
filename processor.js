var USER_AGENT = "Mozilla/5.0 (Linux; Android 4.4; Nexus 5 Build/KRT16M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/85.0.4183.102 Mobile Safari/537.36";
var HTML_HEADERS = { "User-Agent": USER_AGENT, "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.7", "Referer": "https://mycomic.com/cn" };
var IMAGE_HEADERS = { "User-Agent": USER_AGENT, "Accept": "image/avif,image/webp,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5", "Referer": "https://mycomic.com/" };
function cleanUrl(u) { u = String(u || "").replace(/\\\//g,"/").replace(/&amp;/g,"&").trim(); if (u.indexOf("//") === 0) u = "https:" + u; return u; }
function decodeEntities(s) { return String(s || "").replace(/&quot;/g,'"').replace(/&#039;/g,"'").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">"); }
function parseImages(html) {
  var pages = [];
  var seen = {};
  var re = /<img\b[^>]*(?:x-ref|data-src|src)[^>]*>/ig;
  var m;
  while ((m = re.exec(html)) !== null) {
    var tag = decodeEntities(m[0]);
    if (tag.indexOf("x-ref") < 0 && tag.indexOf("/chapters/") < 0 && tag.indexOf("biccam") < 0) continue;
    var sm = tag.match(/(?:src|data-src|data-original|data-lazy-src)=["']([^"']+)["']/i);
    if (!sm) continue;
    var src = cleanUrl(sm[1]);
    if (!src || seen[src]) continue;
    if (!/^https?:\/\//i.test(src)) continue;
    pages.push({ url: src, headers: IMAGE_HEADERS });
    seen[src] = true;
  }
  if (pages.length === 0) {
    var r2 = /https?:\\?\/\\?\/[^"'<>\s]+\.(?:jpg|jpeg|png|webp|avif)(?:\?[^"'<>\s]*)?/ig;
    var mm;
    while ((mm = r2.exec(html)) !== null) {
      var u = cleanUrl(mm[0]);
      if (seen[u]) continue;
      pages.push({ url: u, headers: IMAGE_HEADERS });
      seen[u] = true;
    }
  }
  return pages;
}
function fetchText(url) { return fetch(url, { headers: HTML_HEADERS }).then(function (res) { return res.text(); }); }

function MangaProcessor() {
  Processor.call(this);
}

MangaProcessor.prototype = Object.create(Processor.prototype);
MangaProcessor.prototype.constructor = MangaProcessor;

MangaProcessor.prototype.getKey = function () {
  return this.data && this.data.link ? this.data.link : "";
};

MangaProcessor.prototype.load = function (state) {
  var self = this;
  this.data = state || this.data || {};
  var url = this.data.link || this.data.key;
  fetchText(url).then(function (html) {
    var pages = parseImages(html);
    var i;
    for (i = 0; i < pages.length; i++) self.setDataAt(pages[i], i);
    self.save(true, self.data);
    if (pages.length === 0) { try { showToast("图片解析为空：可能需要 Cloudflare 验证或选择器已变化"); } catch (_) {} }
  }).catch(function (e) {
    try { console.log(String(e) + "\n" + e.stack); } catch (_) {}
    try { showToast(String(e)); } catch (_) {}
    self.save(false, self.data);
  });
};
MangaProcessor.prototype.unload = function () {};
MangaProcessor.prototype.checkNew = function () { return null; };

module.exports = MangaProcessor;
