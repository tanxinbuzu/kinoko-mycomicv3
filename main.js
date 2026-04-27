var SITE = "https://mycomic.com";
var USER_AGENT = "Mozilla/5.0 (Linux; Android 4.4; Nexus 5 Build/KRT16M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/85.0.4183.102 Mobile Safari/537.36";
var HTML_HEADERS = {
  "User-Agent": USER_AGENT,
  "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
  "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.7",
  "Referer": "https://mycomic.com/cn"
};
var IMAGE_HEADERS = {
  "User-Agent": USER_AGENT,
  "Accept": "image/webp,image/apng,image/*,*/*;q=0.8",
  "Referer": "https://mycomic.com/"
};

function cleanText(s) {
  s = String(s || "");
  s = s.replace(/<script[\s\S]*?<\/script>/gi, " ");
  s = s.replace(/<style[\s\S]*?<\/style>/gi, " ");
  s = s.replace(/<[^>]+>/g, " ");
  s = s.replace(/&nbsp;/g, " ");
  s = s.replace(/&amp;/g, "&");
  s = s.replace(/&#039;/g, "'");
  s = s.replace(/&quot;/g, '"');
  s = s.replace(/\s+/g, " ");
  return s.trim();
}
function absUrl(u) {
  u = String(u || "").replace(/\\\//g, "/").replace(/&amp;/g, "&").trim();
  if (!u) return "";
  if (u.indexOf("//") === 0) return "https:" + u;
  if (/^https?:\/\//i.test(u)) return u;
  if (u.charAt(0) === "/") return SITE + u;
  return SITE + "/" + u;
}
function isBadTitle(t) {
  t = cleanText(t);
  if (!t) return true;
  if (/^(第|vol|chapter|ch\.?|#)?\s*[0-9０-９]+/.test(t)) return true;
  if (/^(短篇|番外|预览|預覽|外传|全一|连载|連載)/.test(t)) return true;
  if (/^(最新上架|最近更新|最高人气|漫画资料库|主页|搜寻|返回最顶|下一页|上一页|所有)$/.test(t)) return true;
  return false;
}
function fallbackItems(prefix) {
  return [
    { title: "[诊断] 插件列表 UI 已渲染", subtitle: "看到这行说明 Git 克隆、config、index、main.xml 基本正常", link: "https://mycomic.com/cn/comics/1", picture: "", pictureHeaders: IMAGE_HEADERS },
    { title: "A PRESTO破碎的记忆", subtitle: prefix || "内置测试条目：点开测试详情页", link: "https://mycomic.com/cn/comics/1", picture: "", pictureHeaders: IMAGE_HEADERS },
    { title: "一弦定音！", subtitle: prefix || "内置测试条目：点开测试详情页", link: "https://mycomic.com/cn/comics/6591", picture: "", pictureHeaders: IMAGE_HEADERS }
  ];
}
function parseList(html) {
  var list = [];
  var seen = {};
  var re = /<a\b[^>]*href=["']([^"']*\/cn\/comics\/(\d+)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/ig;
  var m;
  while ((m = re.exec(html)) !== null) {
    var href = m[1];
    var id = m[2];
    var link = absUrl(href.split('#')[0]);
    if (seen[link]) continue;
    var inner = m[3] || "";
    var title = "";
    var am = inner.match(/alt=["']([^"']+)["']/i) || inner.match(/title=["']([^"']+)["']/i);
    if (am) title = cleanText(am[1]);
    if (!title) title = cleanText(inner);
    if (isBadTitle(title)) {
      var near = html.substr(re.lastIndex, 420);
      near = near.replace(/<a\b[\s\S]*?<\/a>/i, " ");
      var nt = cleanText(near);
      var parts = nt.split(/\s+/);
      var i;
      for (i = 0; i < parts.length; i++) {
        if (!isBadTitle(parts[i]) && !/^\d{1,2}月\d{1,2}日$/.test(parts[i]) && !/^\d+$/.test(parts[i])) {
          title = parts[i];
          break;
        }
      }
    }
    if (!title) title = "MyComic #" + id;
    var pic = "";
    var im = inner.match(/(?:data-src|data-original|data-lazy-src|src)=["']([^"']+)["']/i);
    if (im) pic = absUrl(im[1]);
    list.push({ title: title, subtitle: link, link: link, key: link, picture: pic, pictureHeaders: IMAGE_HEADERS });
    seen[link] = true;
    if (list.length >= 60) break;
  }
  return list;
}
function fetchText(url) {
  return fetch(url, { headers: HTML_HEADERS }).then(function (res) {
    return res.text();
  });
}
function toast(e) {
  var msg = String(e && e.stack ? e + "\n" + e.stack : e);
  try { showToast(msg); } catch (_) {}
  try { console.log(msg); } catch (_) {}
}

function MainController() {
  Controller.call(this);
}

MainController.prototype = Object.create(Controller.prototype);
MainController.prototype.constructor = MainController;

MainController.prototype.load = function (data) {
  this.id = data && data.id ? data.id : "debug";
  this.url = data && data.url ? data.url : "static";
  this.page = 0;
  this.data = { list: fallbackItems("正在初始化"), loading: false, hasMore: false };
  if (this.id === "debug" || this.url === "static") return;
  this.reload();
};

MainController.prototype.makeURL = function (page) {
  var n = page + 1;
  if (this.url.indexOf("{0}") >= 0) return this.url.replace("{0}", n);
  if (page === 0) return this.url;
  return this.url + (this.url.indexOf("?") >= 0 ? "&" : "?") + "page=" + n;
};

MainController.prototype.reload = function () {
  var self = this;
  this.setState(function () { self.data.loading = true; });
  var url = this.makeURL(0);
  fetchText(url).then(function (html) {
    var items = parseList(html);
    if (!items || items.length === 0) {
      items = fallbackItems("抓取成功但列表解析为空：" + url);
      try { showToast("MyComic 列表解析为空，已显示诊断条目"); } catch (_) {}
    }
    self.page = 0;
    self.setState(function () {
      self.data.list = items;
      self.data.loading = false;
      self.data.hasMore = items.length > 20;
    });
  }).catch(function (e) {
    toast(e);
    self.setState(function () {
      self.data.list = fallbackItems("抓取失败：可能是 TLS/Cloudflare/网络问题");
      self.data.loading = false;
      self.data.hasMore = false;
    });
  });
};

MainController.prototype.onRefresh = function () { this.reload(); };

MainController.prototype.onLoadMore = function () {
  var self = this;
  if (this.id === "debug" || this.url === "static") return;
  this.setState(function () { self.data.loading = true; });
  var p = this.page + 1;
  var pageUrl = this.makeURL(p);
  fetchText(pageUrl).then(function (html) {
    var items = parseList(html);
    var i;
    self.page = p;
    self.setState(function () {
      for (i = 0; i < items.length; i++) self.data.list.push(items[i]);
      self.data.loading = false;
      self.data.hasMore = items.length > 0;
    });
  }).catch(function (e) {
    toast(e);
    self.setState(function () {
      self.data.loading = false;
      self.data.hasMore = false;
    });
  });
};

MainController.prototype.onPressed = function (index) {
  var self = this;
  var item = self.data.list[index];
  try {
    var p = self.navigateTo("book", { data: item });
    if (p && typeof p.then === "function") {
      p.catch(function () {
        try { self.navigator.push("book", item); } catch (_) { try { showToast("无法打开详情页：navigateTo/book 不可用"); } catch (e3) {} }
      });
    }
    return;
  } catch (e) {}
  try { self.navigator.push("book", item); return; } catch (e2) {}
  try { showToast("无法打开详情页：navigateTo/book 不可用"); } catch (e4) {}
};

module.exports = MainController;
