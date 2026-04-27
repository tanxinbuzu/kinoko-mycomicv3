var SITE = "https://mycomic.com";
var USER_AGENT = "Mozilla/5.0 (Linux; Android 4.4; Nexus 5 Build/KRT16M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/85.0.4183.102 Mobile Safari/537.36";
var HTML_HEADERS = { "User-Agent": USER_AGENT, "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.7", "Referer": "https://mycomic.com/cn" };
function cleanText(s) { s = String(s || "").replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&#039;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g," ").trim(); return s; }
function absUrl(u) { u = String(u || "").replace(/\\\//g,"/").replace(/&amp;/g,"&").trim(); if (!u) return ""; if (u.indexOf("//") === 0) return "https:" + u; if (/^https?:\/\//i.test(u)) return u; if (u.charAt(0) === "/") return SITE + u; return SITE + "/" + u; }
function decodeEntities(s) { return String(s || "").replace(/&quot;/g,'"').replace(/&#039;/g,"'").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">"); }
function getTitle(html, fallback) { var m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i); if (m) return cleanText(m[1]).replace(/\s*-\s*MYCOMIC.*$/i,""); return fallback || "MyComic"; }
function fallbackChapters(url) { return [{ title: "[诊断] 已进入详情页，但未解析到章节", subtitle: "可能章节由页面 JS/x-data 生成，或 Android 4.4 抓取被拦截", link: url, key: url }]; }
function parseChapters(html) {
  var out = [];
  var seen = {};
  var blockRe = /x-data=["']([\s\S]*?chapters[\s\S]*?)["']\s*>/ig;
  var bm;
  while ((bm = blockRe.exec(html)) !== null) {
    var raw = decodeEntities(bm[1]);
    var itemRe = /[\{,]\s*(?:"id"|id)\s*:\s*(\d+)[\s\S]*?(?:"title"|title)\s*:\s*["']([^"']+)["']/ig;
    var im;
    while ((im = itemRe.exec(raw)) !== null) {
      var id = im[1];
      var title = cleanText(im[2]);
      var link = "https://mycomic.com/cn/chapters/" + id;
      if (!seen[link]) { out.push({ title: title, subtitle: link, link: link, key: link }); seen[link] = true; }
    }
  }
  var aRe = /<a\b[^>]*href=["']([^"']*\/cn\/chapters\/(\d+)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/ig;
  var m;
  while ((m = aRe.exec(html)) !== null) {
    var link2 = absUrl(m[1]);
    if (seen[link2]) continue;
    var title2 = cleanText(m[3]) || ("章节 " + m[2]);
    out.push({ title: title2, subtitle: link2, link: link2, key: link2 });
    seen[link2] = true;
  }
  return out.reverse();
}
function fetchText(url) { return fetch(url, { headers: HTML_HEADERS }).then(function (res) { return res.text(); }); }
function toast(e) { try { showToast(String(e && e.stack ? e + "\n" + e.stack : e)); } catch (_) {} try { console.log(e); } catch (_) {} }

function BookController() {
  Controller.call(this);
}

BookController.prototype = Object.create(Controller.prototype);
BookController.prototype.constructor = BookController;

BookController.prototype.getBookInfo = function () {
  return {
    key: this.url,
    title: this.data.title,
    subtitle: this.data.subtitle,
    picture: this.data.picture,
    page: "book",
    data: { link: this.url, title: this.data.title, subtitle: this.data.subtitle, picture: this.data.picture }
  };
};

BookController.prototype.load = function (data) {
  data = data || {};
  this.url = data.link || data.key || "https://mycomic.com/cn/comics/1";
  this.data = { title: data.title || "MyComic", subtitle: data.subtitle || this.url, picture: data.picture || "", loading: false, list: fallbackChapters(this.url) };
  try { this.addHistory(this.getBookInfo()); } catch (e) {}
  this.reload();
};

BookController.prototype.reload = function () {
  var self = this;
  this.setState(function () { self.data.loading = true; });
  fetchText(this.url).then(function (html) {
    var title = getTitle(html, self.data.title);
    var list = parseChapters(html);
    if (!list || list.length === 0) list = fallbackChapters(self.url);
    self.setState(function () { self.data.title = title; self.data.list = list; self.data.loading = false; });
    if (list.length === 1 && list[0].title.indexOf("[诊断]") === 0) { try { showToast("详情页未解析到章节"); } catch (_) {} }
  }).catch(function (e) {
    toast(e);
    self.setState(function () { self.data.list = fallbackChapters(self.url); self.data.loading = false; });
  });
};

BookController.prototype.onRefresh = function () { this.reload(); };
BookController.prototype.onPressed = function (idx) {
  try { this.openBook({ key: this.url, list: this.data.list, index: idx }); } catch (e) { toast(e); }
};
BookController.prototype.onFavoritePressed = function () {
  try {
    this.addFavorite(this.getBookInfo(), this.data.list && this.data.list.length ? {
      title: this.data.list[this.data.list.length - 1].title,
      key: this.data.list[this.data.list.length - 1].link
    } : null);
  } catch (e) { toast(e); }
};

module.exports = BookController;
